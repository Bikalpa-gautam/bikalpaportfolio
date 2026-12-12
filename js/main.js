import {mountHero} from './hero.js?v=1';
import {mountWork,mountIndex} from './work.js?v=1';
import {mountBot} from './bot.js?v=1';

const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ---------- boot sequence (once per session) ---------- */
function boot(){
  const el=$('#boot');
  const done=()=>{el.classList.add('done');document.body.classList.remove('booting');setTimeout(()=>el.remove(),1000);};
  let seen=false;try{seen=sessionStorage.getItem('booted')==='1';sessionStorage.setItem('booted','1');}catch{}
  if(seen||reduced){el.remove();document.body.classList.remove('booting');return;}
  const lines=['> BG-OS 26.12  ·  ETH ZÜRICH  ·  47.3769 N  8.5417 E','> loading geometry ............ name_mesh.inp','> meshing ...................... T3/truss hybrid','> assembling K ................. sparse, symmetric','> applying boundary conditions .. pointer = load','> checking interests ........... concrete, hillsides, signals','> solving K·u = f'];
  const box=$('.boot-lines',el),bar=$('.boot-bar i',el),num=$('.boot-num',el);
  let i=0,t0=performance.now();const T=1700;
  const add=setInterval(()=>{if(i<lines.length){box.innerHTML+=lines[i]+(i>0&&i<lines.length-1?'  <span class="ok">OK</span>':'')+'\n';i++;}},190);
  (function tick(now){
    const p=Math.min(1,(now-t0)/T),e=1-Math.pow(1-p,3);
    bar.style.width=(e*100)+'%';num.textContent=String(Math.round(e*100)).padStart(3,'0');
    if(p<1)requestAnimationFrame(tick);else{clearInterval(add);box.innerHTML+='> <span class="ok">CONVERGED</span> in 1 iteration. Welcome.\n';setTimeout(done,320);}
  })(t0);
  el.addEventListener('click',()=>{clearInterval(add);done();},{once:true});
}

/* ---------- cursor ---------- */
function cursor(){
  if(!fine||reduced)return;
  const c=$('#cursor'),dot=$('.dot',c),ring=$('.ring',c),label=$('span',ring);
  document.body.classList.add('cursor-on');
  let x=innerWidth/2,y=innerHeight/2,rx=x,ry=y;
  addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;c.classList.remove('hide');},{passive:true});
  document.addEventListener('pointerleave',()=>c.classList.add('hide'));
  (function loop(){
    rx+=(x-rx)*.18;ry+=(y-ry)*.18;
    dot.style.transform=`translate(${x}px,${y}px)`;ring.style.transform=`translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover',e=>{
    const t=e.target.closest('[data-cursor],.card,a,button');
    if(!t){c.classList.remove('big');return;}
    const word=t.dataset.cursor||(t.classList.contains('card')?'open':'');
    if(word){label.textContent=word;c.classList.add('big');}else c.classList.remove('big');
  });
}

/* ---------- clock ---------- */
function clock(){
  const el=$('#clock');
  const f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const tick=()=>{el.textContent=f.format(new Date());};tick();setInterval(tick,1000);
}

/* ---------- text scramble on hover ---------- */
const GLYPHS='01#%&*+=<>/\\|ABCDEFGHKMNPRSTUVWXYZ';
export function scramble(el,final=el.dataset.text||el.textContent){
  el.dataset.text=final;let f=0;const n=final.length;
  cancelAnimationFrame(el._raf);
  (function step(){
    let out='';for(let i=0;i<n;i++){out+=i<f/2.2||final[i]===' '?final[i]:GLYPHS[(Math.random()*GLYPHS.length)|0];}
    el.textContent=out;if(f++<n*2.2)el._raf=requestAnimationFrame(step);else el.textContent=final;
  })();
}
function scrambles(){
  if(reduced)return;
  $$('[data-scramble]').forEach(el=>{const host=el.closest('a')||el;host.addEventListener('pointerenter',()=>scramble(el));});
}

/* ---------- reveals ---------- */
function splitTitles(){
  $$('.split-title').forEach(h=>{
    const lines=h.innerHTML.split(/<br\s*\/?>/i);let k=0;
    h.innerHTML=lines.map(l=>'<span class="ln">'+[...l.trim()].map(ch=>`<span class="ch" style="transition-delay:${(k++)*28}ms">${ch===' '?'&nbsp;':ch}</span>`).join('')+'</span>').join('<br>');
  });
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.25});
  $$('.split-title,[data-reveal]').forEach(el=>io.observe(el));
}
function readAlong(){
  const p=$('[data-read]');if(!p)return;
  p.innerHTML=p.textContent.trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');
  const words=$$('.w',p);
  if(reduced){words.forEach(w=>w.classList.add('on'));return;}
  const update=()=>{
    const r=p.getBoundingClientRect(),vh=innerHeight;
    const prog=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));
    const n=Math.round(prog*words.length);
    words.forEach((w,i)=>w.classList.toggle('on',i<n));
  };
  addEventListener('scroll',update,{passive:true});update();
}
function counters(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;io.unobserve(e.target);
    const el=e.target,to=+el.dataset.count,dec=+(el.dataset.dec||0),pre=el.dataset.pre||'';
    const t0=performance.now(),T=reduced?1:1600;
    (function f(now){const p=Math.min(1,(now-t0)/T),v=to*(1-Math.pow(1-p,4));el.textContent=pre+v.toFixed(dec);if(p<1)requestAnimationFrame(f);})(t0);
  }),{threshold:.6});
  $$('[data-count]').forEach(el=>io.observe(el));
}

/* ---------- marquee skew from scroll velocity ---------- */
function marquee(){
  if(reduced)return;
  const t=$('.track');let last=scrollY,v=0;
  (function loop(){const d=scrollY-last;last=scrollY;v+=(d-v)*.1;t.style.setProperty('--skew',Math.max(-14,Math.min(14,-v*.5))+'deg');requestAnimationFrame(loop);})();
}

/* ---------- magnetic buttons ---------- */
function magnets(){
  if(!fine||reduced)return;
  $$('.mag,#bot-btn').forEach(b=>{
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.3}px,${(e.clientY-r.top-r.height/2)*.4}px)`;});
    b.addEventListener('pointerleave',()=>{b.style.transform='';});
  });
}

/* ---------- lazy-mount heavy figures ---------- */
function lazy(sel,loader){
  const el=$(sel);if(!el)return;
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();loader().catch(err=>console.warn(sel,err));}},{rootMargin:'600px 0px'});
  io.observe(el);
}

boot();cursor();clock();splitTitles();readAlong();counters();marquee();scrambles();magnets();
mountHero(document.getElementById('mesh'),reduced);
mountWork(reduced);mountIndex();mountBot();
lazy('#frame-lab',()=>import('./lab-frame.js?v=1').then(m=>m.mount(reduced)));
lazy('#bridge-lab',()=>import('./lab-bridge.js?v=1').then(m=>m.mount(reduced)));
lazy('#terrain-lab',()=>import('./lab-terrain.js?v=1').then(m=>m.mount(reduced)));
lazy('#route',()=>import('./route.js?v=1').then(m=>m.mount(reduced)));
