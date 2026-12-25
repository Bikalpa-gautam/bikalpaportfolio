import {KB,SMALL} from './kb.js?v=11';
// Answers come from hand-written notes. all-MiniLM-L6-v2 (23 MB, in /models) matches the question to a note; BM25 keyword search is the fallback.
const TF='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1',EMB='Xenova/all-MiniLM-L6-v2';
const $=s=>document.querySelector(s);
const strip=h=>h.replace(/<[^>]+>/g,'');
const STOP=new Set('a an the is are was were be of to in on for and or with by at from as it this that what which who whom how why when where does do did his him he her she they them about tell me please can you i my your there any has have had'.split(' '));
const toks=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9*]+/g,' ').split(' ').filter(w=>w&&!STOP.has(w)).map(w=>w.length>4?w.replace(/(ing|ed|es|s)$/,''):w);
const docs=KB.map(e=>toks(e.t+' '+e.q.join(' ')+' '+e.q.join(' ')+' '+strip(e.a)));
const df={};docs.forEach(d=>new Set(d).forEach(w=>df[w]=(df[w]||0)+1));
const avg=docs.reduce((s,d)=>s+d.length,0)/docs.length;
function bm25(q){const qs=toks(q);return docs.map(d=>{let s=0;const tf={};d.forEach(w=>tf[w]=(tf[w]||0)+1);for(const w of qs){if(!tf[w])continue;const idf=Math.log(1+(KB.length-df[w]+.5)/(df[w]+.5));s+=idf*tf[w]*2.2/(tf[w]+1.2*(.25+.75*d.length/avg));}return s;});}
let embed=null,vecs=null,owner=null;
async function loadEmbed(){
  try{const tf=await import(TF);tf.env.allowLocalModels=true;tf.env.allowRemoteModels=true;tf.env.localModelPath=new URL('models/',location.href).href;
    embed=await tf.pipeline('feature-extraction',EMB,{dtype:'q8'});
    const pre=await fetch('models/kb-emb.json').then(r=>r.ok?r.json():null).catch(()=>null);
    if(pre&&pre.n===KB.reduce((s,e)=>s+e.q.length+1,0)){owner=pre.owner;vecs=pre.v.map(s=>{const b=atob(s),a=new Float32Array(b.length);for(let i=0;i<b.length;i++)a[i]=((b.charCodeAt(i)<<24)>>24)/127;return a;});}
    else{const texts=[],own=[];KB.forEach((e,i)=>{e.q.forEach(q=>{texts.push(q);own.push(i);});texts.push(e.t+'. '+strip(e.a));own.push(i);});
      const out=await embed(texts,{pooling:'mean',normalize:true});vecs=[];for(let i=0;i<texts.length;i++)vecs.push(out.data.slice(i*384,(i+1)*384));owner=own;}
  }catch(err){console.warn(err);embed=null;}
}
async function semantic(q){const v=(await embed([q],{pooling:'mean',normalize:true})).data,best=new Array(KB.length).fill(0);
  vecs.forEach((u,j)=>{let d=0;for(let k=0;k<384;k++)d+=u[k]*v[k];if(d>best[owner[j]])best[owner[j]]=d;});return best;}
export function mountBot(){
  const panel=$('#bot'),log=$('#bot-log'),form=$('#bot-form'),input=$('#bot-in'),chips=$('#bot-chips');
  let started=false,ctx=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function say(html,who='it'){const m=document.createElement('div');m.className='msg '+who;log.append(m);
    if(who==='me'||reduced){m.innerHTML=html;log.scrollTop=log.scrollHeight;return;}
    const plain=strip(html);let i=0;m.classList.add('typing');const tick=()=>{i+=Math.max(2,plain.length/50|0);m.textContent=plain.slice(0,i);log.scrollTop=log.scrollHeight;if(i<plain.length)setTimeout(tick,16);else{m.classList.remove('typing');m.innerHTML=html;}};tick();}
  function open(){panel.hidden=false;input.focus({preventScroll:true});
    if(!started){started=true;say('Namaste! Ask about Bikalpa’s work, studies or where he is from.');
      ['His thesis?','Publications','Experience','Where is he from?'].forEach(q=>{const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);chips.append(b);});loadEmbed();}}
  function close(){panel.hidden=true;}
  $('#bot-close').onclick=close;
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close();});
  log.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))close();});
  async function ask(q){
    q=q.trim();if(!q)return;say(q.replace(/</g,'&lt;'),'me');input.value='';
    for(const [re,ans] of SMALL)if(re.test(q)&&q.split(/\s+/).length<6){say(ans);return;}
    const lex=bm25(q),lmax=Math.max(...lex,1e-6);let scores=lex.map(s=>s/Math.max(lmax,3.5));
    if(embed&&vecs){try{const sem=await semantic(q);scores=sem.map((s,i)=>.78*s+.22*scores[i]);}catch(e){console.warn(e);}}
    if(ctx!==null&&/^(more|tell me more|and\??|go on|details?|why\??|how\??)$/i.test(q))scores[ctx]+=1;
    let ti=0;scores.forEach((s,i)=>{if(s>scores[ti])ti=i;});
    const weak=embed?(scores[ti]<.38&&lmax<2):lmax<1.2;
    if(weak){say('I don’t have a note on that. Try his thesis, projects, papers or experience, or write to <a href="mailto:bgautam@ethz.ch">bgautam@ethz.ch</a>.');return;}
    ctx=ti;say(KB[ti].a);
  }
  form.addEventListener('submit',e=>{e.preventDefault();ask(input.value);});
  return {open,close};
}
