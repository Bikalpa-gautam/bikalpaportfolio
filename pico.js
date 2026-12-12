// SPDX-License-Identifier: MIT
import {decode,clean} from './model/net.js?v=7';
import {examples} from './model/questions.js?v=7';
import {replies} from './replies.js?v=7';
const cards=Object.entries(examples).map(([id,q])=>[id,q,...replies[id]]);
let predict;
export function install(buffer){predict=decode(buffer,Object.keys(examples))}
const ignore=new Set('a an and are at by can could did do does for give has have he her him his how i in is it its me more of on please s show tell the to was what which with you your bikalpa gautam about'.split(' '));
function features(text){
  const words=clean(text).split(' ').filter(x=>x&&!ignore.has(x));
  const tokens=new Map();
  for(let w of words){
    tokens.set('w:'+w,2.6);
    if(w.length>=4){
      const word='^'+w+'$';
      for(let j=0;j<word.length-2;j++)tokens.set(word.slice(j,j+3),1);
    }
  }
  return tokens;
}
function train(examples){
  const samples=[],df=new Map();
  for(const card of examples)for(const q of card[1].split('|')){
    const raw=features(q);
    if(!raw.size)continue;
    for(const k of raw.keys())df.set(k,(df.get(k)||0)+1);
    samples.push({card,raw});
  }
  function vector(raw){
    const values=new Map();let sq=0;
    for(const [key,tf] of raw){
      const v=tf*(1+Math.log((samples.length+1)/((df.get(key)||0)+1)));
      sq+=v*v;values.set(key,v);
    }
    for(const [key,v] of values)values.set(key,v/Math.sqrt(sq));
    return values;
  }
  for(const example of samples)example.vec=vector(example.raw);
  return text=>{
    const q=vector(features(text));
    let score=0,best;
    for(const {vec,card} of samples){
      let sim=0;
      for(const [k,v] of vec)sim+=v*(q.get(k)||0);
      if(sim>score){score=sim;best=card}
    }
    return {best,score};
  };
}
const match=train(cards);
const byKey=Object.fromEntries(cards.map(c=>[c[0],c]));
const exact=new Map(cards.flatMap(c=>c[1].split('|').map(q=>[clean(q),c])));
const more={
 smart:['Abaqus showed the edges of the mesh, but they disappeared on export. He converted them into tiny tubes so the edges travelled with the animation. That’s the sort of practical fix I had in mind.','He also compared two ways to model pedestrians on a footbridge and checked them against measured motion in Québec.'],
 bio:['He grew up in Nepal, earned a University Gold Medal at VIT in India and now studies structures and construction management in Zürich.'],
 uvito:['Start at 2010, then move to 2021. The mapped footprint count goes from 110 to 241 on the same terrain. Those are detections, so they don’t tell us how many people live there.'],
 unity:['Three loads multiplied by three result fields and two mesh settings gave 18 files. He turned mesh lines into thin tubes so they survived the trip from ParaView to Unity.'],
 projects:['For his Unity project he turned engineering simulations into animated objects. For the pavilion his team started with reclaimed parts and let those dimensions guide the design.'],
 research:['In Singapore he compared BERT and Llama 2 with manual keywords in sustainability reports. In Québec he checked bridge simulations against measurements.'],
 fun:['He’s learning German. Here’s one for the table tennis table. “Du bist dran” means “It’s your turn.”'],
 joke:['What did the structural engineer bring to the picnic? A cantilever, in case the table needed a little extra support.','My first design for a bridge was a complete failure. I got over it.'],
 cld:['Keeping the north attic unheated meant they could insulate its floor. Their estimated greenhouse gas payback with district heat was 2.2 years for that floor.'],
 bridge:['His model included five natural frequencies. Varying the walking pace helped him compare the acceleration at midspan with what the instruments measured.'],
 standout:['The other example I’d pick is the circular pavilion. His team fitted a design to the reclaimed parts they could actually get and won the Student Choice Award.'],
 education:['At ETH Zürich, he also helps teach sustainable development in the built environment.'],
 awards:['His team also won the Student Choice Award at ETH for a pavilion built from reclaimed materials.'],
 character:['As a programme representative at VIT, he brought student concerns to the department and helped put together its newsletter.'],
 skills:['For example, he used Python to process Abaqus outputs, Blender to animate them and Unity to let someone explore them.'],
 pico:['A neural classifier recognises the topic of a question and a text matcher checks for familiar wording. My replies are written in advance.']
};
const unknown=['unknown','','I’m not sure about that one. I know Bikalpa’s work, studies and a few things he enjoys. You can also ask me for a joke or a game.','Browse his CV','cv.html'];
function math(input){
  let s=input.toLowerCase().trim().replace(/^(?:what(?:'s| is)|calculate|solve|compute|how much is)\s+/,'').replace(/[?=]+$/,'')
    .replace(/plus/g,'+').replace(/minus/g,'-').replace(/times|×|multiplied by|x/g,'*').replace(/÷|divided by/g,'/').replace(/\s/g,'');
  if(!/^[\d.+*/()-]{3,80}$/.test(s)||!/[+*/-]/.test(s))return;
  let i=0;
  function atom(){
    if(s[i]==='-'){i++;return -atom()}
    if(s[i]==='('){i++;const v=sum();return s[i++]===')'?v:NaN}
    const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);
    if(!m)return NaN;
    i+=m[0].length;return Number(m[0]);
  }
  function term(){
    let v=atom();
    while(s[i]==='*'||s[i]==='/'){const op=s[i++],n=atom();v=op==='*'?v*n:v/n}
    return v;
  }
  function sum(){
    let v=term();
    while(s[i]==='+'||s[i]==='-'){const op=s[i++],n=term();v+=op==='+'?n:-n}
    return v;
  }
  const value=sum();
  if(i===s.length&&Number.isFinite(value))return ['math','',s+' = '+Number(value.toPrecision(12))];
}
export function answer(question,previous='',turn=0){
  const q=clean(question);
  if(!q&&question.trim()==='नमस्ते')return byKey.hello;
  const calculation=math(question);if(calculation)return calculation;
  if(/\b(student id|student number|phone|address|birthday|salary|weather forecast|weather today|weather like|password|age|old|height|tall|iq|net worth|rich|married|dating|single|girlfriend|boyfriend|religion|wife|private|personal number|family|favourite food|favorite food|favourite color|favorite color)\b/.test(q)&&!/\b(email address|mail address)\b/.test(q)){
    return ['unknown','','I don’t have that information to share. For a professional enquiry, you can reach Bikalpa by email.','Contact Bikalpa','#contact'];
  }
  if(/^(why|how so|really|why so|are you sure|example|give me an example|tell me more|more|go on|yes|and|and why|continue|prove it|what else|another|another one|why do you (think|say) (that|so)|what happened|what did he do|explain|and then|what makes you say that)$/.test(q)){
    if(more[previous]){
      const lines=more[previous];
      return [previous,'',lines[turn%lines.length],...byKey[previous].slice(3)];
    }
    return previous==='play'?byKey.rally:previous==='place'?byKey.road:previous==='hello'?byKey.bio:byKey.projects;
  }
  if(/\b(what time|local time|time in|time is it|current time)\b/.test(q)){
    const [place,timeZone]=q.includes('nepal')?['Nepal','Asia/Kathmandu']:q.includes('medellin')?['Medellín','America/Bogota']:['Zürich','Europe/Zurich'];
    return ['clock','','It’s '+new Intl.DateTimeFormat('en-GB',{timeZone,timeStyle:'short'}).format(new Date())+' in '+place+'.'];
  }
  if(/^(show (me )?|take me to |visit |go to |switch to )?(nepal|swiss alps|medellin|night mode|day mode)( scene)?$/.test(q)&&(/mode|scene|show |visit |to /.test(q))){
    const id=q.includes('nepal')?1:q.includes('medellin')?2:q.includes('night')?'night':q.includes('day')?'day':0;
    return ['scene','','Ready when you are.','Show '+(['the Swiss Alps','Nepal','Medellín'][id]||id+' mode'),'#top',id];
  }
  if(/^(who (is|s) (he|bikalpa( gautam)?)|bikalpa( gautam)?|about( him| bikalpa)?|tell me about (him|bikalpa( gautam)?))$/.test(q))return byKey.bio;
  if(/^(how are (you|u)|how r u)\b/.test(q))return byKey.mood;
  if(/^(how is he|what does he do for a living|what does bikalpa do for a living)$/.test(q))return byKey.bio;
  if(q==='are you artificial intelligence')return byKey.maker;
  if(/\b(smart|clever|brilliant|intelligent|genius)\b/.test(q)&&/\b(he|bikalpa|gautam|guy|creator)\b/.test(q))return byKey.smart;
  if(/\b(work (with|for) (him|bikalpa)|collaborate|available for hire)\b/.test(q))return byKey.contact;
  if(/\b(medellin|colombia|el uvito|la palma)\b/.test(q))return byKey.uvito;
  if(/\b(tell me|know) (a (bit|little) |more )?about (bikalpa( gautam)?|him)$/.test(q))return byKey.bio;
  if(/\byour name\b/.test(q))return byKey.pico;
  if(/^(how s|hows|how is) (he|bikalpa) doing$/.test(q))return ['status','','I can’t check in on him in real time. He’s studying at ETH Zürich and working on interactive engineering projects.','Explore the projects','#work'];
  if(/\b(chess|football|soccer|cricket|basketball)\b/.test(q))return ['sport','','I can’t confirm that one. The sport I know he plays is table tennis.','Try a rally','#rally'];
  if(/^(what s up|how goes it|hows it going|how s it going|how is everything|how have you been)( pico)?$/.test(q))return byKey.mood;
  if(/^(what about you|about you|introduce yourself|tell me (more )?about yourself)$/.test(q))return byKey.pico;
  if(/\bgood at (his job|his work|what he does)\b/.test(q))return byKey.standout;
  if(/\b(railway|train ride|drag the train|train game|red train|train)\b/.test(q)&&!/\b(model|trained)\b/.test(q))return ['scene','','You can drag the red train along the viaduct. Flick it backwards or give it a tap to speed it up.','Visit the Swiss Alps','#top',0];
  if(exact.has(q))return exact.get(q);
  const {best,score}=match(q);
  if(best?.[0]==='bio'&&/^who /.test(q)&&!/\b(he|him|bikalpa|gautam|this)\b/.test(q))return unknown;
  const neural=predict?.(q);
  if(neural&&neural.probability>.63&&score>.20)return byKey[neural.label];
  if(score>.40 || (score>.28&&neural?.label===best?.[0]))return best;
  return unknown;
}
export function mountGuide(scene){
  let previous='',turn=0;
  fetch('model/pico.bin?v=7').then(r=>r.arrayBuffer()).then(install).catch(()=>{});
  const chat=document.getElementById('chat'),log=document.getElementById('history');
  const form=document.getElementById('question'),input=form.querySelector('input');
  const prompts=document.getElementById('prompts');
  document.getElementById('ask').onclick=()=>{chat.showModal();input.focus({preventScroll:true})};
  function add(text,cls=''){
    const p=document.createElement('p');p.textContent=text;p.className=cls;log.append(p);return p;
  }
  function suggest(options){
    prompts.replaceChildren();
    for(const text of options){
      const button=document.createElement('button');button.textContent=text;
      button.onclick=()=>ask(text);prompts.append(button);
    }
  }
  function ask(text){
    if(!text.trim())return;
    add(text,'sent');
    const [id,,reply,label,url,action]=answer(text,previous,turn);
    turn=previous===id?turn+1:0;
    previous=id;
    const p=add(reply);
    if(url){
      const link=document.createElement('a');link.href=url;link.textContent=label+' ↗';
      link.onclick=()=>{
        chat.close();
        if(action!==undefined){
          if(typeof action==='number')scene.choose(action);
          else scene.setNight(action==='night');
        }
      };
      p.append(link);
    }
    input.value='';
    const follow={projects:['El Uvito','Unity','Carbon city'],smart:['Why?','Awards','Can he code?'],joke:['Another one','Play a game'],hello:['Is he smart?','Projects','Fun fact'],play:['Rally','Shake table','Fly']};
    suggest((follow[id]||[more[id]?'Tell me more':'Is he smart?','Show Nepal','Contact']).filter(x=>clean(x)!==clean(text)));
    log.scrollTop=log.scrollHeight;
  }
  form.onsubmit=e=>{e.preventDefault();ask(input.value)};
  suggest(['Is he smart?','Projects','Tell a joke']);
}
