import * as THREE from 'three';
import {MAPS} from './maps.js?v=4';
import {Player} from './player.js?v=4';
import {WORK,cover} from './content.js?v=4';
import {WIND,SKY,ss,mix,field,paint} from './common.js?v=4';
import {mountGate} from './gate.js?v=4';
import {people} from './people.js?v=4';
import {mountBot} from '../bot.js?v=4';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const touch=matchMedia('(pointer:coarse)').matches;
const gate=mountGate($('#gate-canvas'));

/* ---------- renderer ---------- */
const canvas=$('#world');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const PR_MAX=Math.min(devicePixelRatio,touch?1.5:1.75);let pr=PR_MAX;renderer.setPixelRatio(pr);
// keep the frame rate up on slower GPUs: step the resolution down (or back up) from the measured frame time
const perf={n:0,sum:0,last:0},ADAPT=!/[?&]debug/.test(location.search)||/[?&]adapt/.test(location.search);
function adapt(dt){if(!ADAPT||document.hidden||!started)return;perf.n++;perf.sum+=dt;const now=performance.now();if(now-perf.last<2500||perf.n<40)return;
  const avg=perf.sum/perf.n;perf.n=0;perf.sum=0;perf.last=now;let next=pr;
  if(avg>.034&&pr>.75)next=Math.max(.75,pr-.25);else if(avg<.018&&pr<PR_MAX)next=Math.min(PR_MAX,pr+.25);
  if(next!==pr){pr=next;renderer.setPixelRatio(pr);resize();}}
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
  float low=1.-smoothstep(.0,.35,sd.y);c+=sunCol*(smoothstep(.9994,.9997,s)*3.+pow(s,12.)*.25+pow(s,3.)*.12*low*(1.-smoothstep(0.,.25,vP.y)));
  float m=max(dot(vP,-sd*vec3(1.,-1.,1.)),0.);c+=vec3(.85,.88,1.)*smoothstep(.9993,.9996,m)*moon;gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(3200,32,16),skyMat);sky.renderOrder=-3;
// crepuscular rays: a camera-facing fan around a low sun
const rayMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{uCol:{value:new THREE.Color()},uK:{value:0},uT:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 uCol;uniform float uK,uT;varying vec2 vU;
  float h(float x){return fract(sin(x*91.17)*4375.85);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  void main(){float r=length(vU),a=atan(vU.y,vU.x);float k=n(a*9.+uT*.05)*.6+n(a*23.-uT*.03)*.4;k=smoothstep(.45,.95,k);
  float fall=(1.-smoothstep(.04,1.,r))*smoothstep(.0,.06,r);float down=.55+.45*smoothstep(.3,-.6,vU.y);
  gl_FragColor=vec4(uCol*k*fall*down*uK,1.);}`});
const rays=new THREE.Mesh(new THREE.PlaneGeometry(1,1),rayMat);rays.frustumCulled=false;rays.renderOrder=-1;
const hemi=new THREE.HemisphereLight(0xe6eef7,0x6b7a4f,1.1),sun=new THREE.DirectionalLight(0xfff0d8,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:2048,touch?1024:2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;
const fog=new THREE.Fog(0xffffff,320,2900);
const KEYS=[[-14,'#0a1430','#1f2a4c'],[-6,'#26335f','#b07a78'],[0,'#5b78b4','#f0a070'],[10,'#7395cc','#f6cfa3'],[25,'#6f9fd8','#f1e3cf'],[90,'#5e93d6','#eef0ec']].map(([e,a,b])=>[e,new THREE.Color(a),new THREE.Color(b)]);
const cTop=new THREE.Color(),cHor=new THREE.Color(),cTmp=new THREE.Color(),sunDir=new THREE.Vector3(),lightDir=new THREE.Vector3();
function skyAt(el){let i=0;while(i<KEYS.length-2&&el>KEYS[i+1][0])i++;const [a,ta,ha]=KEYS[i],[b,tb,hb]=KEYS[i+1],t=ss(a,b,el);cTop.copy(ta).lerp(tb,t);cHor.copy(ha).lerp(hb,t);}

/* ---------- state ---------- */
const player=new Player();
let scene=null,map=null,ctx=null,started=false,uiOpen=false,clock=new THREE.Clock(),hour=15.2,hourTarget=null,intro=0;
const env={sun:1,night:0,wind:WIND,lift:()=>0,hour:15,el:30,hor:new THREE.Color(),light:new THREE.Color(1,1,1)};
const input={x:0,y:0,run:false,jump:false};const keys=new Set();

function dispose(s){s.traverse(o=>{if(o===player.group||o===sky||o===rays)return;o.geometry&&o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{x.map&&x.map.dispose();x.dispose();});});}
function load(id){
  if(scene){scene.remove(player.group);dispose(scene);map&&map.depthTex&&map.depthTex.dispose();folk&&folk.stop();}
  map=MAPS[id];scene=new THREE.Scene();scene.fog=fog;scene.add(sky,rays,hemi,sun,sun.target,player.group);
  ctx={upd:[],night:[],col:[],plat:[],thermals:map.thermals.map(([x,z])=>({x,z,y:map.height(x,z)}))};
  map.build(scene,ctx);player.setMap(map,ctx);drawMinimap();buildGoto();lightAt(hour);nearName='';
  document.body.dataset.place=id;camera.position.copy(player.pos).add(new THREE.Vector3(0,160,40));intro=1;
}
function lightAt(h){
  const maxEl=90-map.lat,el=maxEl*Math.sin(Math.PI*(h-6)/12),az=Math.PI*(h-6)/12;
  const er=el*Math.PI/180;sunDir.set(Math.cos(az)*Math.cos(er),Math.sin(er),Math.sin(az)*Math.cos(er)).normalize();
  skyAt(el);skyMat.uniforms.top.value.copy(cTop);skyMat.uniforms.hor.value.copy(cHor);skyMat.uniforms.sunDir.value.copy(sunDir);
  SKY.top.value.copy(cTop);SKY.hor.value.copy(cHor);SKY.sun.value.copy(sunDir);SKY.sunCol.value.set(el<10?'#ffb070':'#fff1d6').multiplyScalar(ss(-2,3,el));
  const k=ss(4,-8,el);env.night=k;env.sun=ss(3,25,el);env.hour=h;env.el=el;
  skyMat.uniforms.sunCol.value.set(el<12?'#ffb070':'#fff1d6').multiplyScalar(ss(-3,2,el));skyMat.uniforms.moon.value=k;
  fog.color.copy(cHor);fog.far=mix(2900,1600,k);fog.near=mix(320,180,k);env.hor.copy(cHor);
  if(el>-2)lightDir.copy(sunDir);else lightDir.set(-sunDir.x,Math.abs(sunDir.y)+.4,-sunDir.z).normalize();sun.userData.dir=lightDir;
  sun.intensity=el>-2?mix(.4,2.7,ss(-2,25,el)):mix(0,.32,ss(-2,-10,el));sun.color.set(el>-2?(el<10?'#ffbf86':'#fff0d8'):'#a9bcff');
  hemi.intensity=mix(1.1,.2,k);hemi.color.set(k>.5?'#7d8fc4':'#e6eef7');hemi.groundColor.set(k>.5?'#1d2233':'#6b7a4f');
  env.light.setRGB(1,1,1).lerp(cTmp.set(el<12?'#ffd2a8':'#ffffff'),1-ss(6,16,el)).multiplyScalar(mix(1,.16,k));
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

/* ---------- minimap: the nearest place is written around the rim; click it for the whole map ---------- */
let mini=null,nearName='';
const nameEl=$('#mini-name textPath'),atlas=$('#atlas'),acv=$('#atlas-map');
function mapImage(S){
  const R=map.bound,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),img=g.createImageData(S,S),o=[0,0,0,0,0],st=R*2/S;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i/S*2-1)*R,z=(j/S*2-1)*R,h=map.height(x,z);let r,gg,b;
    if(h<-.5){const d=Math.min(1,-h/5);r=mix(.62,.33,d);gg=mix(.82,.6,d);b=mix(.82,.74,d);}else{o[3]=o[4]=0;map.color(x,z,h,0,o,0,0);if(o[3]>0&&map.fieldPal){const f=field(x,z,map.fieldPal,...(map.fieldSize||[46,30]));if(f.on<.84)paint(o,f.c.replace('*',''),Math.min(1,o[3]*1.3));}if(o[4]>0)paint(o,'#8fb653',o[4]*.6);[r,gg,b]=o;const s=.86+Math.max(-.25,Math.min(.25,(map.height(x-st,z-st)-h)*.6/st));r*=s;gg*=s;b*=s;}
    const k=(j*S+i)*4;img.data[k]=r*255;img.data[k+1]=gg*255;img.data[k+2]=b*255;img.data[k+3]=255;}
  g.putImageData(img,0,0);return c;
}
function drawMinimap(){mini={c:mapImage(200),R:map.bound,big:null};}
const P2=(x,z,W)=>[(x/mini.R*.5+.5)*W,(z/mini.R*.5+.5)*W];
function arrow(g,W,s){const [px,py]=P2(player.pos.x,player.pos.z,W);g.save();g.translate(px,py);g.rotate(-player.yaw+Math.PI);g.scale(s,s);
  g.fillStyle=player.mode==='fly'?'#1d2230':'#d9633b';g.strokeStyle='#f4efe6';g.lineWidth=2.4/s;g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore();}
function updateMinimap(){
  const cv=$('#minimap'),g=cv.getContext('2d'),W=cv.width;g.clearRect(0,0,W,W);
  g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.clip();g.drawImage(mini.c,0,0,W,W);
  let best=null,bd=1e9;
  for(const p of map.places){const d=Math.hypot(player.pos.x-p.pos[0],player.pos.z-p.pos[1])*(p.far?1.6:1);if(d<bd){bd=d;best=p;}if(p.far)continue;
    const [x,y]=P2(...p.pos,W);g.fillStyle='#1d2230';g.beginPath();g.arc(x,y,4.5,0,7);g.fill();g.fillStyle='#f4efe6';g.beginPath();g.arc(x,y,2,0,7);g.fill();}
  if(best&&!best.far){const [x,y]=P2(...best.pos,W);g.strokeStyle='#d9633b';g.lineWidth=3;g.beginPath();g.arc(x,y,9,0,7);g.stroke();}
  arrow(g,W,1.25);g.restore();
  const nm=best?best.name:map.name;if(nm!==nearName){nearName=nm;const svg=$('#mini-name');svg.classList.remove('in');void svg.getBoundingClientRect();nameEl.textContent=nm;svg.classList.add('in');}
  if(atlas.classList.contains('on'))drawAtlas();
}
function openAtlas(){if(!mini.big)mini.big=mapImage(460);atlas.classList.add('on');syncUi();
  const box=$('#atlas-names');box.innerHTML=map.places.map((p,i)=>{if(p.far)return '';const [x,y]=P2(...p.pos,100);return `<i style="left:${x}%;top:${y}%"></i><button data-p="${i}" data-x="${x}" data-y="${y}"><span>${esc(p.name)}</span></button>`;}).join('');
  drawAtlas();requestAnimationFrame(()=>declutter(box));}
// labels go above their dot when there is room, otherwise below, beside or further out with a leader line
function declutter(box){const W=box.clientWidth,placed=[],gap=6;
  for(const b of box.querySelectorAll('button')){const w=b.offsetWidth,h=b.offsetHeight,x=+b.dataset.x/100*W,y=+b.dataset.y/100*W;let best=null;
    const C=[[0,-1],[0,1],[1,0],[-1,0]];for(let k=1;k<9;k++)for(let a=0;a<16;a++){const an=a/16*Math.PI*2-Math.PI/2;C.push([Math.cos(an)*k*.9,Math.sin(an)*k*1.25]);}
    for(const [dx,dy] of C){
      const cx=x+dx*(w/2+12),cy=y+dy*(h/2+10),r={l:cx-w/2,t:cy-h/2,r:cx+w/2,b:cy+h/2};
      if(r.l<4||r.r>W-4||r.t<4||r.b>W-4)continue;if(placed.some(q=>r.l<q.r+gap&&r.r>q.l-gap&&r.t<q.b+gap&&r.b>q.t-gap))continue;best={r,cx,cy};break;}
    if(!best){const cx=x,cy=y-h/2-10;best={r:{l:cx-w/2,t:cy-h/2,r:cx+w/2,b:cy+h/2},cx,cy};}
    placed.push(best.r);b.style.left=best.cx+'px';b.style.top=best.cy+'px';
    const far=Math.hypot(best.cx-x,best.cy-y)>h*1.2;if(far){const ln=document.createElement('u');const a=Math.atan2(best.cy-y,best.cx-x),L=Math.hypot(best.cx-x,best.cy-y)-h/2;ln.style.cssText=`left:${x}px;top:${y}px;width:${Math.max(0,L)}px;transform:rotate(${a}rad)`;box.prepend(ln);}}}
function drawAtlas(){const W=acv.width,g=acv.getContext('2d');g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.clip();g.drawImage(mini.big,0,0,W,W);arrow(g,W,2.4);g.restore();}
function closeAtlas(){atlas.classList.remove('on');syncUi();}
$('#minimap-btn').onclick=openAtlas;$('#atlas-close').onclick=closeAtlas;
atlas.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){const p=map.places[+b.dataset.p];closeAtlas();goNear(p.pos);return;}if(e.target===atlas||e.target.classList.contains('atlas-in'))closeAtlas();});
function goNear([x,z]){let px=x,pz=z;for(let k=0;k<80;k++){const a=k*2.4,r=9+k*.9,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;if(map.height(cx,cz)>.8&&!ctx.col.some(([qx,qz,qr])=>Math.hypot(cx-qx,cz-qz)<qr+1.5)){px=cx;pz=cz;break;}}
  fade(()=>{player.teleport(px,pz,Math.atan2(x-px,z-pz));camera.position.copy(player.pos).add(new THREE.Vector3(0,30,-20));});}

/* ---------- menu, work, contact ---------- */
const menu=$('#menu');
function syncUi(){uiOpen=menu.classList.contains('on')||$('#work').classList.contains('on')||$('#panel').classList.contains('on')||atlas.classList.contains('on');}
function toggleMenu(on=!menu.classList.contains('on')){menu.classList.toggle('on',on);$('#menu-btn').setAttribute('aria-expanded',on);syncUi();}
$('#menu-btn').onclick=()=>toggleMenu();
function buildGoto(){$('#m-goto').innerHTML=map.goto.map(([n],i)=>`<a href="#" data-goto="${i}">${esc(n)}</a>`).join('');}
menu.addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]');if(g){e.preventDefault();toggleMenu(false);const p=map.goto[+g.dataset.goto][1];fade(()=>{player.teleport(p[0],p[1]);camera.position.copy(player.pos).add(new THREE.Vector3(0,30,-20));});return;}
  const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();toggleMenu(false);const go=a.dataset.go;
  if(go==='zurich'||go==='pokhara'){if(map.id!==go)travel(go);}else if(go==='work')openWork();else if(go==='contact')openContact();else if(go==='ask')bot.open();
});
const linksHtml=l=>l&&l.length?`<div class="plinks">${l.map(([t,h])=>`<a href="${h}"${h.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)}</a>`).join('')}</div>`:'';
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
// the route between the two places on a dotted map, drawn while the next place loads
let land=null;fetch('assets/world-land.json').then(r=>r.ok?r.json():null).then(j=>{land=j;}).catch(()=>{});
const LL={zurich:[8.54,47.38],pokhara:[83.99,28.21]};
function routeMap(from,to,dur){
  const cv=$('#travel-map'),dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const k=Math.cos(38*Math.PI/180),L0=-6,L1=102,B0=8,B1=62,sc=Math.min(W*.92/((L1-L0)*k),H*.62/(B1-B0)),ox=(W-(L1-L0)*k*sc)/2,oy=H*.08;
  const P=(lon,lat)=>[ox+(lon-L0)*k*sc,oy+(B1-lat)*sc];
  const off=document.createElement('canvas');off.width=W;off.height=H;const o=off.getContext('2d');o.fillStyle='#000';
  if(land)for(const poly of land.coordinates){o.beginPath();for(const ring of poly){ring.forEach(([lo,la],i)=>{const [x,y]=P(lo,la);i?o.lineTo(x,y):o.moveTo(x,y);});o.closePath();}o.fill('evenodd');}
  const img=o.getImageData(0,0,W,H).data,step=Math.max(7,Math.round(sc*.95)),dots=[];
  for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step)if(img[((y|0)*W+(x|0))*4+3]>100)dots.push(x,y);
  const v=([lo,la])=>{const a=lo*Math.PI/180,b=la*Math.PI/180;return [Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)];};
  const A=v(LL[from]),B=v(LL[to]),om=Math.acos(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]);
  const at=t=>{const s1=Math.sin((1-t)*om)/Math.sin(om),s2=Math.sin(t*om)/Math.sin(om),q=[A[0]*s1+B[0]*s2,A[1]*s1+B[1]*s2,A[2]*s1+B[2]*s2];return P(Math.atan2(q[1],q[0])*180/Math.PI,Math.asin(q[2])*180/Math.PI);};
  const t0=performance.now();
  (function draw(){const u=Math.min(1,(performance.now()-t0)/dur),e=u<.5?2*u*u:1-(-2*u+2)**2/2;g.clearRect(0,0,W,H);
    g.fillStyle='rgba(29,34,48,.26)';const dr=Math.max(1.3,step*.2);for(let i=0;i<dots.length;i+=2){g.beginPath();g.arc(dots[i],dots[i+1],dr,0,7);g.fill();}
    g.strokeStyle='#d9633b';g.lineWidth=2.5;g.beginPath();for(let i=0;i<=60;i++){const [x,y]=at(e*i/60);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    for(const [pt,on] of [[LL[from],1],[LL[to],e>.98]]){const [x,y]=P(...pt);g.fillStyle=on?'#d9633b':'rgba(29,34,48,.35)';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.strokeStyle='#f4efe6';g.lineWidth=2;g.stroke();}
    const [hx,hy]=at(e),[nx,ny]=at(Math.min(1,e+.01)),ang=Math.atan2(ny-hy,nx-hx);g.save();g.translate(hx,hy);g.rotate(ang+Math.PI/2);
    g.strokeStyle='#d9633b';g.lineWidth=5;g.lineCap='round';g.beginPath();g.arc(0,8,13,Math.PI*1.18,Math.PI*1.82);g.stroke();g.strokeStyle='#1d2230';g.lineWidth=1;g.beginPath();g.moveTo(-10,1);g.lineTo(0,14);g.lineTo(10,1);g.stroke();g.fillStyle='#1d2230';g.beginPath();g.arc(0,15,2.6,0,7);g.fill();g.restore();
    if(u<1&&$('#travel').classList.contains('on'))requestAnimationFrame(draw);})();
}
function travel(id){
  const t=$('#travel');$('#travel-from').textContent=map.name;$('#travel-to').textContent=MAPS[id].name;$('#travel-km').textContent=KM.toLocaleString('en').replace(',',' ')+' km';
  t.classList.add('on');routeMap(map.id,id,1500);setTimeout(()=>{load(id);setTimeout(()=>t.classList.remove('on'),400);},1750);
}
function fade(fn){const f=$('#fade');f.classList.add('on');setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),250);},350);}

/* ---------- controls ---------- */
const typing=e=>e.target.closest&&e.target.closest('input,textarea');
addEventListener('keydown',e=>{
  if(typing(e)||!started)return;const k=e.key.toLowerCase();
  if(k==='escape'){if(atlas.classList.contains('on'))closeAtlas();else if(work.classList.contains('on'))$('#w-close').click();else if(panel.classList.contains('on'))$('#panel-close').click();else toggleMenu(false);return;}
  if(k==='m'){toggleMenu();return;}
  if(uiOpen)return;
  keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(k==='f'&&!e.repeat){player.toggleFly();sfx.whoosh();cue(false);}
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
  let ac=null,wind=null,windF=null,motor=null,on=false,bellT=0,water=null,waterF=null,wT=0;
  function start(){
    ac=new (window.AudioContext||window.webkitAudioContext)();
    const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.5;}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;windF=ac.createBiquadFilter();windF.type='lowpass';windF.frequency.value=420;wind=ac.createGain();wind.gain.value=0;
    src.connect(windF).connect(wind).connect(ac.destination);src.start();
    // water: the same noise through a band-pass, louder near lakes and rivers, loudest at the falls
    const ws=ac.createBufferSource();ws.buffer=buf;ws.loop=true;ws.playbackRate.value=1.7;waterF=ac.createBiquadFilter();waterF.type='bandpass';waterF.frequency.value=700;waterF.Q.value=.6;water=ac.createGain();water.gain.value=0;
    ws.connect(waterF).connect(water).connect(ac.destination);ws.start();
    const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=70;const mf=ac.createBiquadFilter();mf.type='lowpass';mf.frequency.value=300;motor=ac.createGain();motor.gain.value=0;o.connect(mf).connect(motor).connect(ac.destination);o.start();motor.o=o;
    setInterval(()=>{if(!on)return;env.night>.5?cricket():Math.random()<.5&&chirp();},1700);
  }
  function env_(g,t,a,p,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  function chirp(){const t=ac.currentTime;for(let i=0;i<2+Math.random()*3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.13;o.frequency.setValueAtTime(2600+Math.random()*900,s);o.frequency.exponentialRampToValueAtTime(4200+Math.random()*900,s+.08);env_(g,s,.01,.016,.09);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.15);}}
  function cricket(){const t=ac.currentTime;for(let i=0;i<4;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.06;o.type='triangle';o.frequency.value=4300;env_(g,s,.005,.006,.03);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+.05);}}
  // a cowbell: a few inharmonic partials with a fast decay
  function bell(vol){const t=ac.currentTime,f=520+Math.random()*260;for(const [r,a] of [[1,1],[2.76,.5],[5.4,.25]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*r;env_(g,t,.004,.05*vol*a,.7/r+.3);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.2);}}
  return{
    get on(){return on;},
    toggle(v=!on){on=v;if(on&&!ac)start();if(ac)(on?ac.resume():ac.suspend());$('#sound-btn').setAttribute('aria-pressed',on);if(on)folk.unlock();else folk.stop();},
    frame(dt){if(!ac||!on)return;const f=player.mode==='fly',t=ac.currentTime;wind.gain.setTargetAtTime((f?.1:.03)+WIND.speed*.006,t,.4);windF.frequency.setTargetAtTime(f?900+player.air*20:380+WIND.speed*20,t,.4);
      motor.gain.setTargetAtTime(f?player.throttle*.05:0,t,.15);motor.o.frequency.setTargetAtTime(60+player.throttle*50,t,.2);
      if((wT-=dt)<0){wT=.5;let wet=0;const px=player.pos.x,pz=player.pos.z;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(map.height(px+Math.cos(a)*18,pz+Math.sin(a)*18)<-.5)wet++;}
        const agl=player.pos.y-map.height(px,pz),fall=map.id==='zurich'?ss(140,20,Math.hypot(px+120,pz-(-860+Math.sin(-120*.004)*45))):0;
        water.gain.setTargetAtTime((wet/8*.05+fall*.16)*ss(60,5,agl+fall*40),t,.6);waterF.frequency.setTargetAtTime(500+fall*500+Math.sin(t*.7)*120,t,.4);}
      if(ctx.bells&&(bellT-=dt)<0){bellT=.25;let best=1e9;for(const herd of ctx.bells)for(const c of herd){const d=Math.hypot(c.x-player.pos.x,(c.y||0)-player.pos.y,c.z-player.pos.z);if(d<best)best=d;}
        if(best<60&&Math.random()<.35)bell(ss(60,6,best));}},
    step(){if(!ac||!on)return;const t=ac.currentTime,n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.06,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);n.buffer=b;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=ac.createGain();g.gain.value=.12;n.connect(f).connect(g).connect(ac.destination);n.start(t);},
    whoosh(){if(!ac||!on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(70,t+.4);env_(g,t,.02,.05,.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5);}
  };
})();
const folk=people();
player.onStep=()=>sfx.step();$('#sound-btn').onclick=()=>sfx.toggle();

/* ---------- loop ---------- */
const lookAt=new THREE.Vector3();
function frame(){
  requestAnimationFrame(frame);if(!scene)return;
  const raw=clock.getDelta(),dt=Math.min(.05,raw),t=clock.elapsedTime;adapt(raw);
  if(hourTarget!==null){hour+=Math.min(hourTarget-hour,dt*7);if(hourTarget-hour<.01){hour=hourTarget%24;hourTarget=null;}}else hour=(hour+dt/50)%24;
  lightAt(hour%24);windAt(t);
  const kb=k=>keys.has(k);
  input.x=uiOpen?0:(kb('d')||kb('arrowright')?1:0)-(kb('a')||kb('arrowleft')?1:0)+(input.tx||0);
  input.y=uiOpen?0:(kb('w')||kb('arrowup')?1:0)-(kb('s')||kb('arrowdown')?1:0)+(input.ty||0);
  input.run=kb('shift');input.jump=kb(' ')||!!input.tjump;
  if(started&&(input.x||input.y))cue(false);
  if(started)player.update(dt,input,env);
  if(started){player.camera(camera,intro>0?dt*(1-intro*.92):dt);intro=Math.max(0,intro-dt*.45);}
  else{const a=t*.04;camera.position.set(player.pos.x+Math.sin(a)*110,player.pos.y+70,player.pos.z+Math.cos(a)*110);camera.lookAt(lookAt.set(player.pos.x,player.pos.y+10,player.pos.z));}
  for(const f of ctx.upd)f(t,dt,started?player:null,env,camera);
  sky.position.copy(camera.position);
  rayMat.uniforms.uK.value=ss(-3,2,env.el)*(1-ss(6,16,env.el))*.42;rays.visible=rayMat.uniforms.uK.value>.005;
  if(rays.visible){rays.position.copy(camera.position).addScaledVector(sunDir,2600);rays.quaternion.copy(camera.quaternion);rays.scale.setScalar(3400);rayMat.uniforms.uCol.value.set('#ffc890');rayMat.uniforms.uT.value=t;}
  sun.position.copy(player.pos).addScaledVector(sun.userData.dir,300);sun.target.position.copy(player.pos);
  if(started){updateMinimap();sfx.frame(dt);if(!uiOpen)folk.frame(dt,ctx.people,player,map.id,sfx.on);}
  renderer.render(scene,camera);
}

/* ---------- boot ---------- */
const bot=mountBot();$('#ask-btn').onclick=()=>bot.open();
if(/[?&]debug/.test(location.search))window.__w={player,camera,load,folk,setHour:h=>{hour=h;},get map(){return map;},get scene(){return scene;},get ctx(){return ctx;},renderer};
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
