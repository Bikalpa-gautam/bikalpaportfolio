import * as THREE from 'three';
import {MAPS} from './maps.js?v=2';
import {Player} from './player.js?v=2';
import {WORK,ABOUT} from './content.js?v=2';
import {mountBot} from '../bot.js?v=2';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const touch=matchMedia('(pointer:coarse)').matches;
const lerpC=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);

/* ---------- renderer ---------- */
const canvas=$('#world');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch(e){document.body.classList.add('no-gl');$('#gate-status').textContent='Your browser could not start WebGL. The menu still works.';$('#gate').classList.add('ready');}
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;
const camera=new THREE.PerspectiveCamera(60,1,.4,4000);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

/* ---------- sky, lights ---------- */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,hor,sunCol,sunDir;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(vP,normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*2.+pow(s,10.)*.22);gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(2000,32,16),skyMat);
const hemi=new THREE.HemisphereLight(0xe6eef7,0x6b7a4f,1.1),sun=new THREE.DirectionalLight(0xfff0d8,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:500});sun.shadow.bias=-.0006;sun.shadow.normalBias=.4;
const fog=new THREE.Fog(0xffffff,180,1500);

/* ---------- state ---------- */
const player=new Player();
let scene=null,map=null,ctx=null,night=0,nightTarget=0,clock=new THREE.Clock(),intro=0,labels=[],uiOpen=false,started=false;
const input={x:0,y:0,run:false,jump:false};const keys=new Set();

function dispose(s){s.traverse(o=>{if(o===player.group)return;o.geometry&&o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{x.map&&x.map.dispose();x.dispose();});});}
function load(id){
  if(scene){scene.remove(player.group);dispose(scene);}
  map=MAPS[id];scene=new THREE.Scene();scene.fog=fog;scene.add(sky,hemi,sun,sun.target,player.group);
  ctx={upd:[],night:[],col:[],plat:[]};map.build(scene,ctx);player.setMap(map,ctx);
  applySky(true);buildLabels();drawMinimap();
  $('#place-name').textContent=map.name;$('#place-sub').textContent=map.sub;
  document.body.dataset.place=id;
  camera.position.copy(player.pos).add(new THREE.Vector3(0,140,0));intro=1;
}
function applySky(){
  const s=map.sky,k=night;
  skyMat.uniforms.top.value.copy(lerpC(s.top,'#0a1430',k));skyMat.uniforms.hor.value.copy(lerpC(s.hor,'#27345a',k));
  skyMat.uniforms.sunCol.value.copy(lerpC('#fff1d6','#9fb6ff',k)).multiplyScalar(1-k*.6);
  skyMat.uniforms.sunDir.value.set(...s.sun).normalize();
  fog.color.copy(skyMat.uniforms.hor.value);fog.far=mix(1500,900,k);
  hemi.intensity=mix(1.1,.22,k);hemi.color.copy(lerpC('#e6eef7','#7d8fc4',k));hemi.groundColor.copy(lerpC('#6b7a4f','#1d2233',k));
  sun.intensity=mix(2.6,.35,k);sun.color.copy(lerpC('#fff0d8','#a9bcff',k));
  player.light.intensity=k*2.2;renderer.toneMappingExposure=mix(1.05,1.25,k);
  ctx&&ctx.night.forEach(f=>f(k));
}
const mix=(a,b,t)=>a+(b-a)*t;

/* ---------- labels, prompt, minimap ---------- */
function buildLabels(){
  const box=$('#labels');box.innerHTML='';
  labels=map.places.map(p=>{const el=document.createElement('div');el.className='label'+(p.far?' far':'');el.innerHTML=`<span>${esc(p.name)}</span>`;box.append(el);
    const y=p.far?map.height(...p.pos)+30:map.height(...p.pos)+(p.r?16:26);return{p,el,v:new THREE.Vector3(p.pos[0],y,p.pos[1])};});
}
let near=null;
function updateHud(){
  const v=new THREE.Vector3();
  for(const L of labels){
    const d=camera.position.distanceTo(L.v);v.copy(L.v).project(camera);
    const vis=v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1&&(L.p.far||d<260);
    L.el.style.opacity=vis?(L.p.far?.85:Math.min(1,(260-d)/80)):0;
    if(vis)L.el.style.transform=`translate(${(v.x*.5+.5)*innerWidth}px,${(-v.y*.5+.5)*innerHeight}px)`;
  }
  let best=null,bd=1e9;for(const p of map.places){if(!p.r)continue;const d=Math.hypot(player.pos.x-p.pos[0],player.pos.z-p.pos[1]);if(d<p.r&&d<bd){bd=d;best=p;}}
  if(best!==near){near=best;const pr=$('#prompt');if(best){pr.innerHTML=`<kbd>${touch?'Tap':'E'}</kbd><b>${esc(best.name)}</b>${best.sub?`<small>${esc(best.sub)}</small>`:''}`;pr.classList.add('on');}else pr.classList.remove('on');}
}
let mini=null;
function drawMinimap(){
  const S=180,R=map.bound,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),img=g.createImageData(S,S),o=[0,0,0];
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i/S*2-1)*R,z=(j/S*2-1)*R,h=map.height(x,z);let r,gg,b;
    if(h<-.5){r=.42;gg=.66;b=.78;}else{map.color(x,z,h,0,o);[r,gg,b]=o;const s=.85+Math.max(-.25,Math.min(.25,(map.height(x-3,z-3)-h)*.05));r*=s;gg*=s;b*=s;}
    const k=(j*S+i)*4;img.data[k]=r*255;img.data[k+1]=gg*255;img.data[k+2]=b*255;img.data[k+3]=255;}
  g.putImageData(img,0,0);mini={c,S,R};
}
function updateMinimap(){
  const cv=$('#minimap'),g=cv.getContext('2d'),W=cv.width;g.clearRect(0,0,W,W);
  g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.clip();g.drawImage(mini.c,0,0,W,W);
  const P=(x,z)=>[(x/mini.R*.5+.5)*W,(z/mini.R*.5+.5)*W];
  for(const p of map.places){if(p.far)continue;const [x,y]=P(...p.pos);g.fillStyle=p.r?'#1d2230':'rgba(29,34,48,.45)';g.beginPath();g.arc(x,y,p.r?3.2:2.2,0,7);g.fill();}
  const [px,py]=P(player.pos.x,player.pos.z);g.translate(px,py);g.rotate(-player.yaw+Math.PI);
  g.fillStyle='#d9633b';g.strokeStyle='#f4efe6';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-7);g.lineTo(5,6);g.lineTo(0,3);g.lineTo(-5,6);g.closePath();g.fill();g.stroke();
  g.restore();
}

/* ---------- panels and menu ---------- */
const panel=$('#panel'),pbody=$('#panel-body');
function openPanel(html,cls=''){pbody.innerHTML=html;panel.className='on '+cls;uiOpen=true;}
function closePanel(){panel.className='';uiOpen=$('#menu').classList.contains('on');if(location.hash)history.replaceState(null,'',location.pathname);}
const linksHtml=l=>l&&l.length?`<div class="plinks">${l.map(([t,h])=>`<a href="${h}"${h.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)} <i>↗</i></a>`).join('')}</div>`:'';
function placePanel(p){openPanel(`<small class="kick">${esc(p.sub||map.name)}</small><h2>${esc(p.name)}</h2><p>${esc(p.text)}</p>${linksHtml(p.links)}`);}
function workPanel(){
  openPanel(`<small class="kick">Selected work</small><h2>Work</h2><ol class="work">${WORK.map((w,i)=>`<li><button data-w="${i}"><span class="n">${String(i+1).padStart(2,'0')}</span><b>${esc(w.t)}</b><small>${esc(w.k)}</small><em>${w.y}</em></button><div class="more">${w.img?`<img src="assets/${w.img}.webp" alt="" loading="lazy">`:''}<p>${esc(w.d)}</p>${linksHtml(w.l)}</div></li>`).join('')}</ol>`,'wide');
  pbody.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const li=b.parentElement,open=li.classList.contains('open');pbody.querySelectorAll('li.open').forEach(x=>x.classList.remove('open'));if(!open)li.classList.add('open');});
}
const aboutPanel=()=>openPanel(`<small class="kick">About</small><h2>Hi, I’m Bikalpa.</h2><p>${esc(ABOUT)}</p>${linksHtml([['CV','cv.html'],['GitHub','https://github.com/Bikalpa-gautam'],['LinkedIn','https://www.linkedin.com/in/bikalpa-gautam/']])}`);
const contactPanel=()=>openPanel(`<small class="kick">Contact</small><h2>Say hello.</h2><a class="mail" href="mailto:bgautam@ethz.ch">bgautam@ethz.ch</a>${linksHtml([['GitHub','https://github.com/Bikalpa-gautam'],['LinkedIn','https://www.linkedin.com/in/bikalpa-gautam/'],['CV','cv.html']])}`);
$('#panel-close').onclick=closePanel;
const menu=$('#menu');
function toggleMenu(on=!menu.classList.contains('on')){menu.classList.toggle('on',on);$('#menu-btn').setAttribute('aria-expanded',on);uiOpen=on||panel.classList.contains('on');}
$('#menu-btn').onclick=()=>toggleMenu();
menu.addEventListener('click',e=>{
  const a=e.target.closest('[data-go]');if(!a)return;const go=a.dataset.go;
  if(go==='lab')return;e.preventDefault();toggleMenu(false);
  if(go==='zurich'||go==='pokhara'){if(map.id!==go)travel(go);}
  else if(go==='work')workPanel();else if(go==='about')aboutPanel();else if(go==='contact')contactPanel();else if(go==='ask')bot.open();
});
function route(){const h=location.hash.slice(1);if(h==='work')workPanel();else if(h==='about')aboutPanel();else if(h==='contact')contactPanel();}
addEventListener('hashchange',route);
// clocks in the menu
const fmt=tz=>new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit'});
const fz=fmt('Europe/Zurich'),fp=fmt('Asia/Kathmandu');
setInterval(()=>{$('#t-zrh').textContent=fz.format(new Date());$('#t-pkr').textContent=fp.format(new Date());},1000);

/* ---------- travel ---------- */
const hav=(a,b)=>{const r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*6371*Math.asin(Math.sqrt(x));};
const KM=Math.round(hav([47.3769,8.5417],[28.2096,83.9856]));
function travel(id){
  const t=$('#travel');$('#travel-from').textContent=map.name;$('#travel-to').textContent=MAPS[id].name;$('#travel-km').textContent=KM.toLocaleString('en').replace(',',' ')+' km';
  t.classList.add('on');closePanel();
  setTimeout(()=>{load(id);setTimeout(()=>t.classList.remove('on'),500);},1100);
}

/* ---------- controls ---------- */
const typing=e=>e.target.closest&&e.target.closest('input,textarea');
addEventListener('keydown',e=>{
  if(typing(e))return;const k=e.key.toLowerCase();
  if(k==='escape'){if(panel.classList.contains('on'))closePanel();else toggleMenu(false);return;}
  if(k==='m'){toggleMenu();return;}
  if(uiOpen)return;
  keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(k==='f'&&!e.repeat){player.toggleFly();sfx.whoosh();hideHint();}
  if(k==='e'&&near)placePanel(near);
  if(k==='n')setNight(nightTarget?0:1);
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>keys.clear());
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
  player.camYaw-=dx*.005;if(player.mode==='fly')player.yaw=player.camYaw;player.camPitch=Math.max(.04,Math.min(1.25,player.camPitch+dy*.004));});
canvas.addEventListener('pointerup',e=>{if(drag&&drag.moved<6&&near&&touch)placePanel(near);drag=null;});
canvas.addEventListener('wheel',e=>{player.camDist=Math.max(5,Math.min(26,player.camDist+e.deltaY*.01));},{passive:true});
$('#prompt').onclick=()=>near&&placePanel(near);
// touch joystick
const stick=$('#stick'),knob=$('#stick i');let sv=null;
stick.addEventListener('pointerdown',e=>{sv={id:e.pointerId};stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(sv&&sv.id===e.pointerId)moveStick(e);});
const endStick=()=>{sv=null;input.tx=input.ty=0;knob.style.transform='';};stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
function moveStick(e){const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.min(1,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);
  input.tx=Math.cos(a)*l;input.ty=-Math.sin(a)*l;knob.style.transform=`translate(${Math.cos(a)*l*34}px,${Math.sin(a)*l*34}px)`;hideHint();}
$('#jump-btn').addEventListener('pointerdown',()=>{input.tjump=true;setTimeout(()=>input.tjump=false,200);});
$('#fly-btn').onclick=()=>{player.toggleFly();sfx.whoosh();};
function setNight(v){nightTarget=v;$('#night-btn').setAttribute('aria-pressed',!!v);}
$('#night-btn').onclick=()=>setNight(nightTarget?0:1);
let hintTimer=setTimeout(hideHint,16000);function hideHint(){$('#hint').classList.add('off');}

/* ---------- sound (opt-in) ---------- */
const sfx=(()=>{
  let ac=null,wind=null,windF=null,on=false,birds=0;
  function start(){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.5;}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;windF=ac.createBiquadFilter();windF.type='lowpass';windF.frequency.value=420;wind=ac.createGain();wind.gain.value=0;
    src.connect(windF).connect(wind).connect(ac.destination);src.start();
    birds=setInterval(()=>{if(!on)return;night>.5?cricket():Math.random()<.5&&chirp();},1700);
  }
  function env(g,t,a,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec);}
  function chirp(){const t=ac.currentTime;for(let i=0;i<2+Math.random()*3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.13;o.frequency.setValueAtTime(2600+Math.random()*900,s);o.frequency.exponentialRampToValueAtTime(4200+Math.random()*900,s+.08);env(g,s,.01,.018,.09);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.15);}}
  function cricket(){const t=ac.currentTime;for(let i=0;i<4;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.06;o.type='triangle';o.frequency.value=4300;env(g,s,.005,.006,.03);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.05);}}
  return{
    toggle(v=!on){on=v;if(on&&!ac)start();if(ac)(on?ac.resume():ac.suspend());$('#sound-btn').setAttribute('aria-pressed',on);},
    frame(){if(!ac||!on)return;const f=player.mode==='fly';wind.gain.setTargetAtTime(f?.16:.045,ac.currentTime,.4);windF.frequency.setTargetAtTime(f?1100:420,ac.currentTime,.4);},
    step(){if(!ac||!on)return;const t=ac.currentTime,n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.06,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=ac.createGain();g.gain.value=.12;n.connect(f).connect(g).connect(ac.destination);n.start(t);},
    whoosh(){if(!ac||!on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(70,t+.4);env(g,t,.02,.05,.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5);}
  };
})();
player.onStep=()=>sfx.step();
$('#sound-btn').onclick=()=>sfx.toggle();

/* ---------- loop ---------- */
function frame(){
  requestAnimationFrame(frame);if(!scene)return;
  const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
  if(Math.abs(night-nightTarget)>.001){night+=(nightTarget-night)*Math.min(1,dt*1.6);applySky();}
  const kb=k=>keys.has(k);
  input.x=uiOpen?0:(kb('d')||kb('arrowright')?1:0)-(kb('a')||kb('arrowleft')?1:0)+(input.tx||0);
  input.y=uiOpen?0:(kb('w')||kb('arrowup')?1:0)-(kb('s')||kb('arrowdown')?1:0)+(input.ty||0);
  input.run=kb('shift');input.jump=kb(' ')||!!input.tjump;
  if(started&&(input.x||input.y))hideHint();
  if(started)player.update(dt,input);else{player.group.position.copy(player.pos);}
  for(const f of ctx.upd)f(t,dt,started?player:null);
  if(intro>0&&started){intro=Math.max(0,intro-dt*.45);const want=camera.position.clone();player.camera(camera,dt*(1-intro*.9));}
  else if(started)player.camera(camera,dt);
  else{const a=t*.05;camera.position.set(player.pos.x+Math.sin(a)*90,player.pos.y+55,player.pos.z+Math.cos(a)*90);camera.lookAt(player.pos.x,player.pos.y+10,player.pos.z);}
  sky.position.copy(camera.position);
  sun.position.copy(player.pos).addScaledVector(skyMat.uniforms.sunDir.value,220);sun.target.position.copy(player.pos);
  if(started){updateHud();updateMinimap();sfx.frame();}
  renderer.render(scene,camera);
}

/* ---------- boot ---------- */
const bot=mountBot();
$('#ask-btn').onclick=()=>bot.open();
function begin(sound){
  started=true;document.body.classList.add('started');$('#gate').classList.add('gone');setTimeout(()=>$('#gate').remove(),1400);
  if(sound)sfx.toggle(true);if(touch)document.body.classList.add('touch');route();
}
$('#enter-sound').onclick=()=>begin(true);$('#enter-quiet').onclick=()=>begin(false);
requestAnimationFrame(()=>{
  $('#gate-status').textContent='Building Zürich…';
  setTimeout(()=>{
    try{load('zurich');$('#gate-status').textContent='Ready';$('#gate').classList.add('ready');frame();}
    catch(err){console.error(err);$('#gate-status').textContent='Something went wrong building the world. The menu still works.';$('#gate').classList.add('ready');}
  },60);
});
