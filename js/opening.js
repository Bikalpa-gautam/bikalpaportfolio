// The first thing on the screen, and running long before the world's own code has arrived: a glider over a sea of clouds
// (js/world/sky-worker.js, in a worker of its own). BGOpen.sky() makes such a sky, also for the journeys between the places.
(function(){'use strict';
const O=window.BGOpen=window.BGOpen||{},D=document,SRC='js/world/sky-worker.js?v=23',calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
O.want=null;
O.sky=function(host,ref,o){ // o: pal (colours of a place), trip (a journey), lv (how coarse to begin)
  const S={frames:0,lv:0,ms:0,alive:true,by:'',fail:null,ring:null,first:null},wide=()=>({w:innerWidth,h:innerHeight,dpr:devicePixelRatio||1});let c,w=null,m=null;
  const sheet=()=>{if(c)c.remove();c=S.canvas=D.createElement('canvas');c.className='sky';c.setAttribute('aria-hidden','true');host.insertBefore(c,ref);};
  const hear=e=>{if(e.t==='n'){S.frames=e.n;S.lv=e.lv;S.ms=e.ms;O.lv=e.lv;}else if(e.t==='first'){S.frames=1;c.classList.add('in');host.classList.add('flying');S.first&&S.first();}else if(e.t==='white'){S.white&&S.white();}else if(e.t==='ring')S.ring&&S.ring();else if(e.t==='fail'){if(S.alive&&S.by==='worker')here(e.m);else lost(e.m);}else if(e.t==='end'){if(w)w.terminate();w=null;}};
  const go=()=>({t:'go',pal:o.pal,trip:o.trip,lv:o.lv||(matchMedia('(pointer: coarse)').matches?2:1),...wide()});
  const lost=why=>{if(!S.alive)return;console.info('sky:',why);close();host.classList.remove('flying');S.fail&&S.fail();};
  // no drawing in workers here: the same scene on the page itself
  function here(why){if(w)w.terminate();w=null;S.by='page';sheet();const run=()=>{if(!S.alive)return;try{m=window.BGSky(c,hear);}catch(e){why=e;}if(!m)return lost(why||'no webgl');m.msg(go());for(const q of late)m.msg(q);late=[];};
    if(window.BGSky)run();else{const s=D.createElement('script');s.src=SRC;s.onload=run;s.onerror=()=>lost('no script');D.head.appendChild(s);}}
  let late=[];const say=q=>{if(!S.alive)return;if(w)w.postMessage(q);else if(m)m.msg(q);else late.push(q);};
  // steering: mouse, finger, arrows or WASD
  const K={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,1],w:[0,1],arrowdown:[0,-1],s:[0,-1]},held=new Set();let kt=0;
  const push=()=>{let x=0,y=0;for(const k of held){x+=K[k][0];y+=K[k][1];}say({t:'in',x,y});},pt=e=>say({t:'in',x:Math.max(-1,Math.min(1,(e.clientX/innerWidth*2-1)*1.35)),y:Math.max(-1,Math.min(1,(.55-e.clientY/innerHeight)*2.4))});
  const kd=e=>{const k=e.key&&e.key.toLowerCase();if(K[k]&&!held.has(k)){held.add(k);push();if(!kt)kt=setInterval(()=>held.size&&push(),200);}},ku=e=>{const k=e.key&&e.key.toLowerCase();if(held.delete(k))push();},sz=()=>say({t:'size',...wide()});
  addEventListener('pointermove',pt,{passive:true});addEventListener('pointerdown',pt,{passive:true});addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('resize',sz);
  function close(){S.alive=false;clearInterval(kt);removeEventListener('pointermove',pt);removeEventListener('pointerdown',pt);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('resize',sz);const v=w,k=c;if(v){v.postMessage({t:'stop'});setTimeout(()=>v.terminate(),800);}else if(m)m.msg({t:'stop'});w=m=null;if(k)k.remove();}
  S.p=k=>say({t:'p',k});S.clear=()=>say({t:'clear'});
  // into the cloud; then() comes when there is nothing but mist (or after a while in any case)
  S.dive=then=>{let done=0;const go=()=>{if(!done){done=1;then();}};S.white=go;say({t:'dive'});setTimeout(go,S.alive?2800:0);};S.stop=()=>{if(S.alive)close();};
  // no sky for people who asked for little motion, nor in tests that hold the world's pictures (window.__sky=1 brings it back)
  if(calm||window.__hold&&!window.__sky){S.alive=false;return null;}
  sheet();try{if(!c.transferControlToOffscreen||!window.Worker||/[?&]page/.test(location.search))throw 0;w=new Worker(SRC);S.by='worker';w.onmessage=e=>hear(e.data);w.onerror=e=>{e.preventDefault&&e.preventDefault();if(S.alive&&S.by==='worker')here('worker');};const f=c.transferControlToOffscreen();w.postMessage({...go(),canvas:f},[f]);}catch(e){here('');}
  return S;
};
// How far the world is: never backwards, never quite still, and without numbers. The sun rises with it and the name lights up.
let real=0,shown=0,since=0,timer=0;
function sweep(){const l=D.getElementById('gate-lit');if(!l)return;const x=(1-shown)*96,c=l.firstElementChild;l.style.transform=`translateX(${-x}%)`;if(c)c.style.transform=`translateX(${x}%)`;}
O.progress=k=>{if(k>real){real=Math.min(1,k);since=performance.now();}};
function creep(){const g=D.getElementById('gate');if(!g){clearInterval(timer);return;}const s=(performance.now()-since)/1000,goal=real>=1?1:Math.min(.985,real+(1-real)*.16*(1-Math.exp(-s/5)));if(goal>shown){shown+=(goal-shown)*(real>=1?.5:.22);if(real>=1&&shown>.995)shown=1;sweep();O.gate&&O.gate.p(shown);}if(shown>=1)clearInterval(timer);}
// a press before the world is there is kept: its button waits in a ring of light
O.hold=s=>{O.want=s;const g=D.getElementById('gate');g.classList.add('wait');for(const [i,v] of [['enter-sound',true],['enter-quiet',false]])D.getElementById(i).classList.toggle('sel',v===s);};
function begin(){const g=D.getElementById('gate');if(!g||!D.getElementById('enter-quiet'))return setTimeout(begin,8);
  const h=D.documentElement.dataset,s=O.sky(g,g.querySelector('.gate-shade'),{pal:h.first||'naya'});if(s){O.gate=s;s.fail=()=>{g.classList.add('still');O.gate=null;};if(!s.alive)s.fail();}else g.classList.add('still');
  since=performance.now();timer=setInterval(creep,200);
  g.addEventListener('click',e=>{const b=e.target.closest('#enter-sound,#enter-quiet');if(b&&!O.app)O.hold(b.id==='enter-sound');});
  addEventListener('keydown',e=>{if(!O.app&&(e.key==='Enter'||e.key===' ')&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();O.hold(true);}});}
begin();
})();
