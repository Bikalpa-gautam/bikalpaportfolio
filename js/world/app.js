import * as THREE from 'three';
import {MAPS} from './maps.js?v=3';
import {Player} from './player.js?v=3';
import {WORK,cover} from './content.js?v=3';
import {WIND,ss,mix} from './common.js?v=3';
import {mountGate} from './gate.js?v=3';
import {mountBot} from '../bot.js?v=3';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const touch=matchMedia('(pointer:coarse)').matches;
const gate=mountGate($('#gate-canvas'));

/* ---------- renderer ---------- */
const canvas=$('#world');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
const camera=new THREE.PerspectiveCamera(60,1,.4,7000);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

/* ---------- sky with a moving sun and moon ---------- */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()},moon:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir;uniform float moon;varying vec3 vP;
  void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.5));vec3 sd=normalize(sunDir);float s=max(dot(vP,sd),0.);
  c+=sunCol*(smoothstep(.9994,.9997,s)*3.+pow(s,12.)*.25);float m=max(dot(vP,-sd*vec3(1.,-1.,1.)),0.);c+=vec3(.85,.88,1.)*smoothstep(.9993,.9996,m)*moon;gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(3200,32,16),skyMat);
const hemi=new THREE.HemisphereLight(0xe6eef7,0x6b7a4f,1.1),sun=new THREE.DirectionalLight(0xfff0d8,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;
const fog=new THREE.Fog(0xffffff,250,2600);
const KEYS=[[-14,'#0a1430','#1f2a4c'],[-6,'#26335f','#b07a78'],[0,'#5b78b4','#f0a070'],[10,'#7395cc','#f6cfa3'],[25,'#6f9fd8','#f1e3cf'],[90,'#5e93d6','#eef0ec']];
function skyAt(el){let i=0;while(i<KEYS.length-2&&el>KEYS[i+1][0])i++;const [a,ta,ha]=KEYS[i],[b,tb,hb]=KEYS[i+1],t=ss(a,b,el);
  return[new THREE.Color(ta).lerp(new THREE.Color(tb),t),new THREE.Color(ha).lerp(new THREE.Color(hb),t)];}

/* ---------- state ---------- */
const player=new Player();
let scene=null,map=null,ctx=null,started=false,uiOpen=false,clock=new THREE.Clock(),hour=15.2,hourTarget=null,intro=0,labels=[];
const env={sun:1,night:0,wind:WIND,lift:()=>0};
const input={x:0,y:0,run:false,jump:false};const keys=new Set();

function dispose(s){s.traverse(o=>{if(o===player.group)return;o.geometry&&o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{x.map&&x.map.dispose();x.dispose();});});}
function load(id){
  if(scene){scene.remove(player.group);dispose(scene);}
  map=MAPS[id];scene=new THREE.Scene();scene.fog=fog;scene.add(sky,hemi,sun,sun.target,player.group);
  ctx={upd:[],night:[],col:[],plat:[],thermals:map.thermals.map(([x,z])=>({x,z,y:map.height(x,z)}))};
  map.build(scene,ctx);player.setMap(map,ctx);buildLabels();drawMinimap();buildGoto();lightAt(hour);
  document.body.dataset.place=id;camera.position.copy(player.pos).add(new THREE.Vector3(0,160,40));intro=1;
}
function lightAt(h){
  const maxEl=90-map.lat,el=maxEl*Math.sin(Math.PI*(h-6)/12),az=Math.PI*(h-6)/12;
  const er=el*Math.PI/180,dir=new THREE.Vector3(Math.cos(az)*Math.cos(er),Math.sin(er),Math.sin(az)*Math.cos(er)).normalize();
  const [top,hor]=skyAt(el);skyMat.uniforms.top.value.copy(top);skyMat.uniforms.hor.value.copy(hor);skyMat.uniforms.sunDir.value.copy(dir);
  const k=ss(4,-8,el);env.night=k;env.sun=ss(3,25,el);
  skyMat.uniforms.sunCol.value.set(el<12?'#ffb070':'#fff1d6').multiplyScalar(ss(-3,2,el));skyMat.uniforms.moon.value=k;
  fog.color.copy(hor);fog.far=mix(2600,1500,k);
  const light=el>-2?dir:new THREE.Vector3(-dir.x,Math.abs(dir.y)+.4,-dir.z).normalize();sun.userData.dir=light;
  sun.intensity=el>-2?mix(.4,2.7,ss(-2,25,el)):mix(0,.32,ss(-2,-10,el));sun.color.set(el>-2?(el<10?'#ffbf86':'#fff0d8'):'#a9bcff');
  hemi.intensity=mix(1.1,.2,k);hemi.color.set(k>.5?'#7d8fc4':'#e6eef7');hemi.groundColor.set(k>.5?'#1d2233':'#6b7a4f');
  player.light.intensity=k*2.4;renderer.toneMappingExposure=mix(1.05,1.3,k);
  ctx&&ctx.night.forEach(f=>f(k));$('#time-btn').setAttribute('aria-pressed',k>.5);
}
function windAt(t){
  const d=map.windDir+Math.sin(t*.013)*.5+Math.sin(t*.031)*.2,g=Math.max(0,Math.sin(t*.21)*Math.sin(t*.073+1)),sp=map.windBase*(.75+.5*Math.sin(t*.017))+g*3.5;
  WIND.x=Math.cos(d);WIND.z=Math.sin(d);WIND.speed=sp;WIND.w.value.set(WIND.x*sp*.06,WIND.z*sp*.06);WIND.t.value=t;
}
env.lift=(x,y,z)=>{
  let L=0;const gh=map.height(x,z),agl=y-gh;
  for(const th of ctx.thermals){const ox=th.x+WIND.x*WIND.speed*(y-th.y)*.12,oz=th.z+WIND.z*WIND.speed*(y-th.y)*.12,d2=(x-ox)**2+(z-oz)**2;if(d2<6400&&y<th.y+420)L+=5.4*env.sun*Math.exp(-d2/1100);}
  if(agl<160){const gx=(map.height(x+5,z)-map.height(x-5,z))/10,gz=(map.height(x,z+5)-map.height(x,z-5))/10,up=-(WIND.x*gx+WIND.z*gz)*WIND.speed;L+=Math.max(-1.5,Math.min(5,up*1.4))*ss(160,25,agl);}
  return L;
};

/* ---------- labels, in-world prompts and cards ---------- */
const card=$('#card');let near=null,cardFor=null;
function buildLabels(){
  const box=$('#labels');box.innerHTML='';
  labels=map.places.map(p=>{const el=document.createElement('button');el.className='label'+(p.far?' far':'')+(p.r?' act':'');el.tabIndex=-1;
    el.innerHTML=`<span><kbd>${touch?'Tap':'E'}</kbd>${esc(p.name)}</span>`;box.append(el);
    if(p.r)el.addEventListener('click',()=>openCard(p));
    const y=p.far?map.height(...p.pos)+40:map.height(...p.pos)+(p.id==='eth'?32:p.r?7:24);return{p,el,v:new THREE.Vector3(p.pos[0],y,p.pos[1])};});
  closeCard();
}
const v3=new THREE.Vector3();
function project(v){v3.copy(v).project(camera);return v3.z<1&&Math.abs(v3.x)<1.15&&Math.abs(v3.y)<1.15?[(v3.x*.5+.5)*innerWidth,(-v3.y*.5+.5)*innerHeight]:null;}
function updateHud(){
  near=null;let bd=1e9;
  for(const p of map.places){if(!p.r)continue;const d=Math.hypot(player.pos.x-p.pos[0],player.pos.z-p.pos[1]);if(d<p.r&&d<bd&&player.mode==='walk'){bd=d;near=p;}}
  for(const L of labels){
    const d=camera.position.distanceTo(L.v),s=project(L.v),lim=L.p.far?1e9:L.p.r?120:520,vis=s&&d<lim;
    L.el.classList.toggle('near',L.p===near&&cardFor!==L.p);
    L.el.style.opacity=vis&&cardFor!==L.p?(L.p.far?.9:Math.min(1,(lim-d)/60)):0;
    if(s)L.el.style.transform=`translate(${s[0]}px,${s[1]}px)`;
  }
  if(cardFor){const L=labels.find(l=>l.p===cardFor),s=project(L.v),d=Math.hypot(player.pos.x-cardFor.pos[0],player.pos.z-cardFor.pos[1]);
    if(!s||d>cardFor.r*1.6)closeCard();else card.style.transform=`translate(${Math.min(innerWidth-card.offsetWidth/2-12,Math.max(card.offsetWidth/2+12,s[0]))}px,${Math.max(card.offsetHeight+12,s[1])}px)`;}
}
const linksHtml=l=>l&&l.length?`<div class="plinks">${l.map(([t,h])=>`<a href="${h}"${h.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)}</a>`).join('')}</div>`:'';
function openCard(p){cardFor=p;card.innerHTML=`<button class="x" aria-label="Close">✕</button><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p>${linksHtml(p.links)}`;card.classList.add('on');
  card.querySelector('.x').onclick=closeCard;card.querySelectorAll('a[href="#work"]').forEach(a=>a.onclick=e=>{e.preventDefault();closeCard();openWork();});}
function closeCard(){cardFor=null;card.classList.remove('on');}

/* ---------- minimap ---------- */
let mini=null;
function drawMinimap(){
  const S=220,R=map.bound,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),img=g.createImageData(S,S),o=[0,0,0];
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i/S*2-1)*R,z=(j/S*2-1)*R,h=map.height(x,z);let r,gg,b;
    if(h<-.5){r=.42;gg=.66;b=.78;}else{map.color(x,z,h,0,o);[r,gg,b]=o;const s=.85+Math.max(-.25,Math.min(.25,(map.height(x-8,z-8)-h)*.03));r*=s;gg*=s;b*=s;}
    const k=(j*S+i)*4;img.data[k]=r*255;img.data[k+1]=gg*255;img.data[k+2]=b*255;img.data[k+3]=255;}
  g.putImageData(img,0,0);mini={c,R};
}
function updateMinimap(){
  const cv=$('#minimap'),g=cv.getContext('2d'),W=cv.width;g.clearRect(0,0,W,W);
  g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.clip();g.drawImage(mini.c,0,0,W,W);
  const P=(x,z)=>[(x/mini.R*.5+.5)*W,(z/mini.R*.5+.5)*W];
  for(const p of map.places){if(p.far)continue;const [x,y]=P(...p.pos);g.fillStyle=p.r?'#d9633b':'#1d2230';g.beginPath();g.arc(x,y,p.r?4:3,0,7);g.fill();}
  const [px,py]=P(player.pos.x,player.pos.z);g.translate(px,py);g.rotate(-player.yaw+Math.PI);
  g.fillStyle=player.mode==='fly'?'#1d2230':'#d9633b';g.strokeStyle='#f4efe6';g.lineWidth=2;g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();
  g.restore();
}

/* ---------- menu, work, contact ---------- */
const menu=$('#menu');
function syncUi(){uiOpen=menu.classList.contains('on')||$('#work').classList.contains('on')||$('#panel').classList.contains('on');}
function toggleMenu(on=!menu.classList.contains('on')){menu.classList.toggle('on',on);$('#menu-btn').setAttribute('aria-expanded',on);syncUi();}
$('#menu-btn').onclick=()=>toggleMenu();
function buildGoto(){$('#m-goto').innerHTML=map.goto.map(([n],i)=>`<a href="#" data-goto="${i}">${esc(n)}</a>`).join('');}
menu.addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]');if(g){e.preventDefault();toggleMenu(false);const p=map.goto[+g.dataset.goto][1];fade(()=>{player.teleport(p[0],p[1]);camera.position.copy(player.pos).add(new THREE.Vector3(0,30,-20));});return;}
  const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();toggleMenu(false);const go=a.dataset.go;
  if(go==='zurich'||go==='pokhara'){if(map.id!==go)travel(go);}else if(go==='work')openWork();else if(go==='contact')openContact();else if(go==='ask')bot.open();
});
const panel=$('#panel');
function openContact(){$('#panel-body').innerHTML=`<h2>Say hello.</h2><a class="mail" href="mailto:bgautam@ethz.ch">bgautam@ethz.ch</a>${linksHtml([['GitHub','https://github.com/Bikalpa-gautam'],['LinkedIn','https://www.linkedin.com/in/bikalpa-gautam/'],['CV','cv.html']])}`;panel.classList.add('on');syncUi();}
$('#panel-close').onclick=()=>{panel.classList.remove('on');syncUi();};
const work=$('#work'),wl=$('#w-list'),wv=$('#w-view');let wSel=-1,wRaf=0;
wl.innerHTML=WORK.map((w,i)=>`<li><button data-i="${i}"><b>${esc(w.t)}</b><em>${w.y}</em></button></li>`).join('');
function showWork(i){if(i===wSel)return;wSel=i;const w=WORK[i];wl.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i));
  wv.innerHTML=`<div class="w-art">${w.img?`<img src="assets/${w.img}.webp" alt="">`:'<canvas width="1200" height="800"></canvas>'}</div><div class="w-text"><h3>${esc(w.t)}</h3><p>${esc(w.d)}</p>${linksHtml(w.l)}</div>`;
  wv.classList.remove('in');void wv.offsetWidth;wv.classList.add('in');
  cancelAnimationFrame(wRaf);const cv=wv.querySelector('canvas');if(cv){const t0=performance.now();(function f(){cover(w.art,cv,(performance.now()-t0)/1000);if(['qubits','truss','modes'].includes(w.art))wRaf=requestAnimationFrame(f);})();}}
wl.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&!touch)showWork(+b.dataset.i);});
wl.addEventListener('click',e=>{const b=e.target.closest('button');if(b){wSel=-1;showWork(+b.dataset.i);work.classList.add('detail');}});
function openWork(){work.classList.add('on');work.classList.remove('detail');wSel=-1;showWork(0);syncUi();}
$('#w-close').onclick=()=>{work.classList.remove('on');cancelAnimationFrame(wRaf);syncUi();};
$('#w-back').onclick=()=>work.classList.remove('detail');
const fmt=tz=>new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit'});
const fz=fmt('Europe/Zurich'),fp=fmt('Asia/Kathmandu');
setInterval(()=>{$('#t-zrh').textContent=fz.format(new Date());$('#t-pkr').textContent=fp.format(new Date());},1000);

/* ---------- travel and fades ---------- */
const hav=(a,b)=>{const r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*6371*Math.asin(Math.sqrt(x));};
const KM=Math.round(hav([47.3769,8.5417],[28.2096,83.9856]));
function travel(id){
  const t=$('#travel');$('#travel-from').textContent=map.name;$('#travel-to').textContent=MAPS[id].name;$('#travel-km').textContent=KM.toLocaleString('en').replace(',',' ')+' km';
  t.classList.add('on');closeCard();setTimeout(()=>{load(id);setTimeout(()=>t.classList.remove('on'),500);},1100);
}
function fade(fn){const f=$('#fade');f.classList.add('on');closeCard();setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),250);},350);}

/* ---------- controls ---------- */
const typing=e=>e.target.closest&&e.target.closest('input,textarea');
addEventListener('keydown',e=>{
  if(typing(e)||!started)return;const k=e.key.toLowerCase();
  if(k==='escape'){if(cardFor)closeCard();else if(work.classList.contains('on'))$('#w-close').click();else if(panel.classList.contains('on'))$('#panel-close').click();else toggleMenu(false);return;}
  if(k==='m'){toggleMenu();return;}
  if(uiOpen)return;
  keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(k==='f'&&!e.repeat){player.toggleFly();sfx.whoosh();cue(false);}
  if(k==='e'&&near){cardFor===near?closeCard():openCard(near);}
  if(k==='t')skipTime();
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  player.camYaw-=dx*.005;player.camPitch=Math.max(.04,Math.min(1.25,player.camPitch+dy*.004));});
canvas.addEventListener('pointerup',()=>{drag=null;});
canvas.addEventListener('wheel',e=>{player.camDist=Math.max(5,Math.min(30,player.camDist+e.deltaY*.012));},{passive:true});
const stick=$('#stick'),knob=$('#stick i');let sv=null;
stick.addEventListener('pointerdown',e=>{sv=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(sv===e.pointerId)moveStick(e);});
const endStick=()=>{sv=null;input.tx=input.ty=0;knob.style.transform='';};stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
function moveStick(e){const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.min(1,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);
  input.tx=Math.cos(a)*l;input.ty=-Math.sin(a)*l;knob.style.transform=`translate(${Math.cos(a)*l*34}px,${Math.sin(a)*l*34}px)`;}
$('#jump-btn').addEventListener('pointerdown',()=>{input.tjump=true;});$('#jump-btn').addEventListener('pointerup',()=>{input.tjump=false;});$('#jump-btn').addEventListener('pointerleave',()=>{input.tjump=false;});
$('#fly-btn').onclick=()=>{player.toggleFly();sfx.whoosh();cue(false);};
function skipTime(){const night=env.night>.5;hourTarget=night?(hour<9?9:33):(hour<21?21.5:45.5);}
$('#time-btn').onclick=skipTime;
function cue(on){$('#cue').classList.toggle('on',on);}

/* ---------- sound ---------- */
const sfx=(()=>{
  let ac=null,wind=null,windF=null,motor=null,on=false;
  function start(){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.5;}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;windF=ac.createBiquadFilter();windF.type='lowpass';windF.frequency.value=420;wind=ac.createGain();wind.gain.value=0;
    src.connect(windF).connect(wind).connect(ac.destination);src.start();
    const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=70;const mf=ac.createBiquadFilter();mf.type='lowpass';mf.frequency.value=300;motor=ac.createGain();motor.gain.value=0;o.connect(mf).connect(motor).connect(ac.destination);o.start();motor.o=o;
    setInterval(()=>{if(!on)return;env.night>.5?cricket():Math.random()<.5&&chirp();},1700);
  }
  function env_(g,t,a,p,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  function chirp(){const t=ac.currentTime;for(let i=0;i<2+Math.random()*3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.13;o.frequency.setValueAtTime(2600+Math.random()*900,s);o.frequency.exponentialRampToValueAtTime(4200+Math.random()*900,s+.08);env_(g,s,.01,.016,.09);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.15);}}
  function cricket(){const t=ac.currentTime;for(let i=0;i<4;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.06;o.type='triangle';o.frequency.value=4300;env_(g,s,.005,.006,.03);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.05);}}
  return{
    toggle(v=!on){on=v;if(on&&!ac)start();if(ac)(on?ac.resume():ac.suspend());$('#sound-btn').setAttribute('aria-pressed',on);},
    frame(){if(!ac||!on)return;const f=player.mode==='fly',t=ac.currentTime;wind.gain.setTargetAtTime((f?.1:.03)+WIND.speed*.006,t,.4);windF.frequency.setTargetAtTime(f?900+player.air*20:380+WIND.speed*20,t,.4);
      motor.gain.setTargetAtTime(f?player.throttle*.05:0,t,.15);motor.o.frequency.setTargetAtTime(60+player.throttle*50,t,.2);},
    step(){if(!ac||!on)return;const t=ac.currentTime,n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.06,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=ac.createGain();g.gain.value=.12;n.connect(f).connect(g).connect(ac.destination);n.start(t);},
    whoosh(){if(!ac||!on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(70,t+.4);env_(g,t,.02,.05,.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5);}
  };
})();
player.onStep=()=>sfx.step();$('#sound-btn').onclick=()=>sfx.toggle();

/* ---------- loop ---------- */
function frame(){
  requestAnimationFrame(frame);if(!scene)return;
  const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
  if(hourTarget!==null){hour+=Math.min(hourTarget-hour,dt*7);if(hourTarget-hour<.01){hour=hourTarget%24;hourTarget=null;}}else hour=(hour+dt/50)%24;
  lightAt(hour%24);windAt(t);
  const kb=k=>keys.has(k);
  input.x=uiOpen?0:(kb('d')||kb('arrowright')?1:0)-(kb('a')||kb('arrowleft')?1:0)+(input.tx||0);
  input.y=uiOpen?0:(kb('w')||kb('arrowup')?1:0)-(kb('s')||kb('arrowdown')?1:0)+(input.ty||0);
  input.run=kb('shift');input.jump=kb(' ')||!!input.tjump;
  if(started&&(input.x||input.y))cue(false);
  if(started)player.update(dt,input,env);
  for(const f of ctx.upd)f(t,dt,started?player:null,env);
  if(started){player.camera(camera,intro>0?dt*(1-intro*.92):dt);intro=Math.max(0,intro-dt*.45);}
  else{const a=t*.04;camera.position.set(player.pos.x+Math.sin(a)*110,player.pos.y+70,player.pos.z+Math.cos(a)*110);camera.lookAt(player.pos.x,player.pos.y+10,player.pos.z);}
  sky.position.copy(camera.position);
  const ld=sun.userData.dir||skyMat.uniforms.sunDir.value;sun.position.copy(player.pos).addScaledVector(ld,300);sun.target.position.copy(player.pos);
  if(started){updateHud();updateMinimap();sfx.frame();}
  renderer.render(scene,camera);
}

/* ---------- boot ---------- */
const bot=mountBot();$('#ask-btn').onclick=()=>bot.open();
function begin(sound){
  started=true;gate.stop();document.body.classList.add('started');$('#gate').classList.add('gone');setTimeout(()=>$('#gate').remove(),1400);
  if(sound)sfx.toggle(true);if(touch)document.body.classList.add('touch');else{cue(true);setTimeout(()=>cue(false),9000);}
  if(location.hash==='#work')openWork();if(location.hash==='#contact')openContact();
}
$('#enter-sound').onclick=()=>begin(true);$('#enter-quiet').onclick=()=>begin(false);
setTimeout(()=>{
  try{load('zurich');$('#gate').classList.add('ready');frame();}
  catch(err){console.error(err);$('#gate').classList.add('ready','broken');}
},1500);
