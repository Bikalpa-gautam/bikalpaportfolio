// SPDX-License-Identifier: MIT
// A small, local nearest-neighbour model. Each example represents a question
// a visitor might ask. Answers and destinations are curated independently.
const cards=[
 ['bio','who is bikalpa|name|background|introduce yourself|about you|about him|bikalpa gautam|tell me about bikalpa',
  'Bikalpa is a civil engineer from Nepal studying at ETH Zürich. He builds interactive models to explain things like bridge motion and hillside development.','About Bikalpa','#about'],
 ['education','education|study|graduate|where did he graduate from|where does he study|what is he studying|studies|degree|masters|msc|bachelor|college|university|eth zurich|vit vellore|studied|civil engineering|specialization',
  'He earned his BTech in Civil Engineering at VIT Vellore, where he ranked first in his department. At ETH Zürich he’s pursuing an MSc in Civil Engineering, focusing on structures and construction management.','Read the CV','cv.html'],
 ['place','where does he live|based|location|where from|where is bikalpa|nepal|switzerland|home|grew up|country|hometown',
  'He grew up in Nepal and is now based in Zürich, Switzerland. The globe shows a few places connected to his work.','Spin the globe','#about'],
 ['cv','cv|resume|curriculum vitae|download cv|qualifications',
  'The public CV covers education, research roles, teaching, awards and publications. Use Print / Save PDF there for a copy.','View CV','cv.html'],
 ['contact','contact|email|reach|hire|connect|work together|collaborate|job|availability|available|how do I get in touch|linkedin|message|recruit',
  'Email Bikalpa at bgautam@ethz.ch to ask about a project or availability. His LinkedIn and GitHub are in the contact section.','Contact Bikalpa','#contact'],
 ['projects','projects|project|working|currently working on|what has he built|selected work|portfolio|what are his best projects|see his work|what does he do',
  'Try the El Uvito terrain model, the Unity viewer or the CLD retrofit. For something hands-on, change the span in the bridge lab.','Browse projects','#work'],
 ['uvito','el uvito|la palma|medellin|colombia|terrain|3d map|climate risk|mapping|hillside|flood|hazards|informal settlements|gis|landslide|urban growth|neighbourhoods|2040',
  'El Uvito and La Palma are hillside neighbourhoods in Medellín. Bikalpa built a 3D tool to compare buildings, streams and hazard layers and explore growth scenarios through 2040.','Explore the project','#el-uvito'],
 ['unity','finite element|fem|fea|unity|abaqus|ar|augmented reality|simulation results|glb|stress|displacement|visualisation|visualization|blender|paraview',
  'Bikalpa converted Abaqus results into 18 animated GLB files with ParaView and Blender. Unity lets you compare three loads, three result fields and two mesh settings. AR deployment is a future extension.','See the viewer','#unity'],
 ['cld','cld|retrofit|roof|thermal|refurbishment|hempcrete|building envelope|insulation|attic|renovation|facade|payback',
  'Group K proposed two insulation strategies for the CLD building. They placed insulation at the south roof slope above offices and at floor level below the unheated north attic.','See the details','#cld'],
 ['steel','steel|carport|tekla|connections|drawing|formwork|detailing',
  'The carport drawing connects a steel frame to its concrete base and an existing wall. Bikalpa prepared plans, sections and connection details in Tekla Structures.','Open the steel study','#steel'],
 ['earth','earth|soil|shmp|water demand|dispersant|materials testing|shrinkage|building material|laboratory',
  'In Group K’s earth tests, average water demand fell from 18.9% to 10.0% with a dispersant at a comparable consistency. Each mix was tested three times.','See the tests','#earth'],
 ['pavilion','student choice award|pavilion|circular|reclaimed|reuse|recycled|circular construction|sustainable construction',
  'Bikalpa and his team designed and built a pavilion from reclaimed materials in Prof. Catherine De Wolf’s course. It received the Student Choice Award.','Read about the pavilion','#pavilion'],
 ['settlement','settlement|uncertainty|pce|surrogate|polynomial chaos|geotechnical',
  'He fitted a polynomial chaos surrogate to a five-input settlement model. It worked well for typical cases and underestimated some larger settlements.','Read about the model','#settlement'],
 ['bridge','bridge|bridges|footbridge|pedestrian|walking loads|quebec|canada|laval|vibration|dynamics|moving force|mitacs',
  'At Université Laval, Bikalpa studied a 12.2 m footbridge. He compared simulated midspan accelerations at different walking speeds with measurements.','Read about the study','#footbridge'],
 ['lab','bridge lab|play|demo|take a walk|walk across|interactive bridge|experiment|deflection|span|bend|load position|formula|how does the lab work',
  'Drag me along the beam. Try a centred load with a 6 m span, then change it to 12 m. The static deflection becomes eight times as large.','Open bridge lab','#lab'],
 ['awards','awards|medal|medals|gold medal|prize|scholarship|honours|achievements|rank|recognition',
  'His awards include the VIT University Gold Medal in Civil Engineering, a Mitacs Globalink internship and the Singapore International Pre-Graduate Award.','Selected awards','cv.html#awards'],
 ['skills','skills|software|programming|technical skills|tools|coding|languages|tech stack|python|javascript|c++|matlab|revit',
  'Bikalpa uses Python and MATLAB for modelling, Abaqus for finite elements, ParaView and Blender for visualisation, and Unity and JavaScript for interactive work.','Tools and experience','cv.html'],
 ['papers','publication|publications|seismic|earthquake|paper|papers|published|worker safety|scream|conference',
  'His publications cover reinforcement and displacement under seven seismic codes, and detecting and locating distress calls on construction sites.','View publications','cv.html#publications'],
 ['research','research experience|research|experience|work history|internships|internship|positions|previous jobs|universities',
  'His research has taken him from accident reports at IIT Madras to bridge dynamics at Université Laval, sustainability reports at SIMTech and school vulnerability at UCL.','Research experience','cv.html#experience'],
 ['singapore','singapore|simtech|machine learning|ai|bert|llama|sustainability reports|knowledge graph|nlp',
  'At SIMTech, he used BERT and Llama 2 to extract sustainability information, compared the results with manual keywords and helped build a knowledge graph.','Experience','cv.html#experience'],
 ['london','ucl|london|school buildings|school|schools|disaster|vulnerability|uk',
  'At University College London he reviewed disaster reports to document damage to schools, injuries and economic losses.','Experience','cv.html#experience'],
 ['teaching','teach|teaching|ta|courses|teaching assistant|sustainable development',
  'At ETH Zürich he is a teaching assistant for An Introduction to Sustainable Development in the Built Environment.','About Bikalpa','#about'],
 ['fun','like|hobbies|hobby|outside work|spare time|free time|sports|german|table tennis|fun fact',
  'Away from engineering, Bikalpa plays table tennis, explores Switzerland and is learning German.','About Bikalpa','#about'],
 ['code','github|source code|repository|repos',
  'His public GitHub includes this portfolio and the terrain model for El Uvito and La Palma.','Visit GitHub','https://github.com/Bikalpa-gautam'],
 ['pico','pico|bot|who are you|how do you work|privacy|what can you do|help|guide',
  'I’m a small local guide. I match your question to a collection of project and CV notes. I can also show you a scene. Try “show Nepal” or “night mode”.','Explore projects','#work']
];
const ignore=new Set('a an and are at by can could did do does for give has have he her him his how i in is it its me more of on please s show tell the to was what which with you your bikalpa gautam about'.split(' '));
const clean=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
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
    return score>=.32?best:null;
  };
}
const match=train(cards);
export function answer(question){
  const q=clean(question);
  if(/\b(student id|student number|phone|home address|birthday|salary|weather|password|age)\b/.test(q))return ['unknown','','I can help with public projects, research and professional contact details.','Contact Bikalpa','#contact'];
  if(q==='who are you'||q==='what is your name'||q==='tell me your name'||q==='are you artificial intelligence')return cards.find(c=>c[0]==='pico');
  if(/^(hi|hey|hello|hallo|namaste|hi pico|hello pico)$/.test(q))return ['hello','','Hello! Want to see a 3D map, try the bridge lab or find Bikalpa’s CV?'];
  if(/^(thank you|thanks|great|cool|cheers)$/.test(q))return ['thanks','','Glad to help. You can ask about another project anytime.'];
  if(/^(show |take me to |visit |go to |switch to )?(nepal|swiss alps|medellin|night mode|day mode)( scene)?$/.test(q)&&(/mode|scene|show |visit |to /.test(q))){
    let id=q.includes('nepal')?1:q.includes('medellin')?2:q.includes('night')?'night':q.includes('day')?'day':0;
    return ['scene','','Here’s the view you asked for.','Show '+(['the Swiss Alps','Nepal','Medellín'][id]||id+' mode'),'#top',id];
  }
  if(/^(who (is|s) (he|bikalpa.*)|bikalpa( gautam)?|about( him| bikalpa)?|tell me about (him|bikalpa.*))$/.test(q)&&q.split(' ').length<=5)return cards[0];
  return match(question)||['unknown','','I don’t have a reliable answer for that. Try a project name, “research experience” or “contact”.','Browse the CV','cv.html'];
}
export function mountGuide(scene){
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
    const [id,,reply,label,url,action]=answer(text);
    const p=add(reply);
    if(url){
      const link=document.createElement('a');link.href=url;link.textContent=label+' ↗';
      link.onclick=()=>{
        chat.close();
        if(id==='scene'){
          if(typeof action==='number')scene.choose(action);
          else scene.setNight(action==='night');
        }
      };
      p.append(link);
    }
    input.value='';
    suggest(id==='projects'?['Unity','El Uvito','Bridge lab']:['Show Nepal','Experience','Email'].filter(x=>clean(x)!==clean(text)));
    log.scrollTop=log.scrollHeight;
  }
  form.onsubmit=e=>{e.preventDefault();ask(input.value)};
  suggest(['Who is Bikalpa?','Projects','Contact']);
}
