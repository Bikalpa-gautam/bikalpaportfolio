import {KB,SMALL} from './kb.js?v=1';
const TF='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const EMB='Xenova/all-MiniLM-L6-v2',LLM='HuggingFaceTB/SmolLM2-135M-Instruct';
const $=s=>document.querySelector(s);
const strip=h=>h.replace(/<[^>]+>/g,'');
const STOP=new Set('a an the is are was were be of to in on for and or with by at from as it this that what which who whom how why when where does do did his him he her she they them about tell me please can you i my your there any has have had'.split(' '));
const toks=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9*]+/g,' ').split(' ').filter(w=>w&&!STOP.has(w)).map(w=>w.length>4?w.replace(/(ing|ed|es|s)$/,''):w);

// lexical BM25 over title + questions + answer
const docs=KB.map(e=>toks(e.t+' '+e.q.join(' ')+' '+e.q.join(' ')+' '+strip(e.a)));
const df={};docs.forEach(d=>new Set(d).forEach(w=>df[w]=(df[w]||0)+1));
const avg=docs.reduce((s,d)=>s+d.length,0)/docs.length;
function bm25(q){const qs=toks(q);return docs.map(d=>{let s=0;const tf={};d.forEach(w=>tf[w]=(tf[w]||0)+1);for(const w of qs){if(!tf[w])continue;const idf=Math.log(1+(KB.length-df[w]+.5)/(df[w]+.5));s+=idf*tf[w]*2.2/(tf[w]+1.2*(.25+.75*d.length/avg));}return s;});}

let embed=null,vecs=null,vecOwner=null,gen=null,genLoading=null,tf=null;
async function lib(){
  if(tf)return tf;tf=await import(TF);
  tf.env.allowLocalModels=true;tf.env.allowRemoteModels=true; // prefer files in /models, fall back to the Hub
  tf.env.localModelPath=new URL('models/',location.href).href;
  return tf;
}
async function loadEmbed(status){
  try{
    const {pipeline}=await lib();
    embed=await pipeline('feature-extraction',EMB,{dtype:'q8'});
    const pre=await fetch('models/kb-emb.json').then(r=>r.ok?r.json():null).catch(()=>null);
    if(pre&&pre.n===KB.reduce((s,e)=>s+e.q.length+1,0)){vecOwner=pre.owner;vecs=pre.v.map(s=>{const b=atob(s),a=new Float32Array(b.length);for(let i=0;i<b.length;i++)a[i]=((b.charCodeAt(i)<<24)>>24)/127;return a;});}
    else{
      const texts=[],own=[];KB.forEach((e,i)=>{e.q.forEach(q=>{texts.push(q);own.push(i);});texts.push(e.t+'. '+strip(e.a));own.push(i);});
      const out=await embed(texts,{pooling:'mean',normalize:true});vecs=[];for(let i=0;i<texts.length;i++)vecs.push(out.data.slice(i*384,(i+1)*384));vecOwner=own;
    }
    status('MiniLM-L6 semantic search · on-device');
  }catch(err){console.warn(err);embed=null;status('Keyword search (model unavailable)');}
}
async function semantic(q){
  const out=await embed([q],{pooling:'mean',normalize:true}),v=out.data,best=new Array(KB.length).fill(0);
  vecs.forEach((u,j)=>{let d=0;for(let k=0;k<384;k++)d+=u[k]*v[k];const o=vecOwner[j];if(d>best[o])best[o]=d;});
  return best;
}
async function loadGen(status){
  if(gen)return gen;if(genLoading)return genLoading;
  genLoading=(async()=>{
    const {pipeline}=await lib();
    const seen={};
    gen=await pipeline('text-generation',LLM,{dtype:'q8',progress_callback:p=>{if(p.status==='progress'&&p.total){seen[p.file]=[p.loaded,p.total];const L=Object.values(seen).reduce((a,b)=>a+b[0],0),T=Object.values(seen).reduce((a,b)=>a+b[1],0);status(`Loading SmolLM2-135M… ${Math.round(L/T*100)}%`);}}});
    status('MiniLM search + SmolLM2-135M writer · on-device');return gen;
  })();
  return genLoading;
}

export function mountBot(){
  const panel=$('#bot'),btn=$('#bot-btn'),log=$('#bot-log'),form=$('#bot-form'),input=$('#bot-in'),chips=$('#bot-chips'),st=$('#bot-status'),gt=$('#gen-toggle');
  const status=t=>{st.textContent=t;};
  let started=false,ctx=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function say(html,who='it',src){
    const m=document.createElement('div');m.className='msg '+who;log.append(m);
    if(who==='me'||reduced){m.innerHTML=html;}
    else{const plain=strip(html);let i=0;m.classList.add('typing');const tick=()=>{i+=Math.max(2,plain.length/60|0);m.textContent=plain.slice(0,i);log.scrollTop=log.scrollHeight;if(i<plain.length)setTimeout(tick,16);else{m.classList.remove('typing');m.innerHTML=html+(src?`<span class="src">${src}</span>`:'');log.scrollTop=log.scrollHeight;}};tick();return m;}
    if(src)m.innerHTML+=`<span class="src">${src}</span>`;log.scrollTop=log.scrollHeight;return m;
  }
  function open(){
    panel.hidden=false;btn.hidden=true;input.focus({preventScroll:true});
    if(!started){started=true;
      say('Namaste! I can answer questions about Bikalpa: his thesis, projects, papers, experience or how to reach him. What would you like to know?');
      ['What is his thesis about?','Publications?','Experience','How was this site built?','Hobbies'].forEach(q=>{const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);chips.append(b);});
      status('Keyword search · loading MiniLM (23 MB)…');loadEmbed(status);
    }
  }
  function close(){panel.hidden=true;btn.hidden=false;btn.focus();}
  btn.onclick=open;$('#open-bot2').onclick=open;$('#bot-close').onclick=close;
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close();if(e.key==='/'&&panel.hidden&&!e.target.closest('input,textarea')){e.preventDefault();open();}});
  log.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&innerWidth<700)close();});
  gt.addEventListener('change',()=>{if(gt.checked)loadGen(status).catch(err=>{console.warn(err);gt.checked=false;status('Could not load SmolLM2; using written answers');});});

  async function ask(q){
    q=q.trim();if(!q)return;say(q.replace(/</g,'&lt;'),'me');input.value='';
    for(const [re,ans] of SMALL)if(re.test(q)&&q.split(/\s+/).length<6){say(ans);return;}
    let lex=bm25(q),lmax=Math.max(...lex,1e-6),scores=lex.map(s=>s/Math.max(lmax,3.5));
    let semBest=0;
    if(embed&&vecs){try{const sem=await semantic(q);semBest=Math.max(...sem);scores=sem.map((s,i)=>.78*s+.22*scores[i]);}catch(e){console.warn(e);}}
    // follow-ups like "tell me more" stay on the last topic
    if(ctx!==null&&/^(more|tell me more|and\??|go on|details?|why\??|how\??)$/i.test(q)){scores[ctx]+=1;}
    const ranked=scores.map((s,i)=>[s,i]).sort((a,b)=>b[0]-a[0]);
    const [top,ti]=ranked[0];
    const weak=embed?(top<.38&&Math.max(...lex)<2):Math.max(...lex)<1.2;
    if(weak){say('I don’t have a note on that. Try asking about his thesis, projects, papers or experience, or email him at <a href="mailto:bgautam@ethz.ch">bgautam@ethz.ch</a>.');return;}
    ctx=ti;const e=KB[ti],also=ranked.slice(1,3).filter(r=>r[0]>top*.82).map(r=>KB[r[1]].t);
    const src='Note: '+e.t+(also.length?' · related: '+also.join(', '):'');
    if(gt.checked&&gen){
      const m=say('…');m.classList.add('typing');
      try{
        const facts=[e,...ranked.slice(1,2).filter(r=>r[0]>top*.85).map(r=>KB[r[1]])].map(k=>'- '+strip(k.a)).join('\n');
        const msgs=[{role:'system',content:'You answer questions about Bikalpa Gautam for his personal website. Use only the facts given. Answer in one or two short sentences. If the facts do not answer the question, say you do not know.'},{role:'user',content:`Facts:\n${facts}\n\nQuestion: ${q}`}];
        const out=await gen(msgs,{max_new_tokens:90,do_sample:false,repetition_penalty:1.15});
        const text=out[0].generated_text.at(-1).content.trim();
        m.classList.remove('typing');m.innerHTML=text.replace(/</g,'&lt;')+`<span class="src">Written by SmolLM2-135M from: ${e.t}. Check the note: </span>`;
        const det=document.createElement('details');det.innerHTML=`<summary style="cursor:pointer;font:11px var(--mono);color:var(--dim)">Show the written note</summary>${e.a}`;m.append(det);
      }catch(err){console.warn(err);m.classList.remove('typing');m.innerHTML=e.a+`<span class="src">${src}</span>`;}
      log.scrollTop=log.scrollHeight;return;
    }
    say(e.a,'it',src+(semBest?` · match ${semBest.toFixed(2)}`:''));
  }
  form.addEventListener('submit',e=>{e.preventDefault();ask(input.value);});
}
