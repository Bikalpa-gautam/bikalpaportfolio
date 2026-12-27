import {solidify,stones,dodge,low} from './walls.js?v=24';
import * as THREE from 'three';
import {MAPS as OLD,LOCAL} from './maps.js?v=24';
import {NAYA,PLOTS,plotAt} from './naya.js?v=24';
import {ZERMATT} from './zermatt.js?v=24';
import {AMAZON} from './amazon.js?v=24';
import {Loot} from './loot.js?v=24';
import {Bodies} from './bodies.js?v=24';
import {Survive,ARMS} from './survive.js?v=24';
import {Hunt} from './hunt.js?v=24';
import {Match} from './monsoon.js?v=24';
import {chute} from './storm.js?v=24';
import {Skiing} from './ski.js?v=24';
import {Player} from './player.js?v=24';
import {WORK} from './content.js?v=24';
import {lampsOff} from './lamp.js?v=24';
import {GFX,setGFX,EYE,noise,WIND,SKY,SEASON,ss,mix,field,meshH} from './common.js?v=24';
import {post,LOOKS} from './post.js?v=24';
import {skyMaterial,envMaterial,cloudscape,skyAt as skyOf} from './sky.js?v=24';
import {loadSurfaces} from './surface.js?v=24';
import {haze,HAZE} from './haze.js?v=24';
import {loadLeaves,HERO} from './foliage.js?v=24';
import {weather,xmas,winter} from './weather.js?v=24';
import {sound} from './audio.js?v=24';
import {Fleet,model} from './vehicles.js?v=24';
import {Puffs} from './fx.js?v=24';
import {furnish} from './extras.js?v=24';
import {details} from './details.js?v=24';
import {Builder,PALETTE,PLANS,BL,ID} from './build.js?v=24';
import {eth} from './eth.js?v=24';
import {UG} from './voxel.js?v=24';
import {Play,RACES,progress,save as keep,time} from './play.js?v=24';
import {piste} from './maps.js?v=24';
import {ICON,STAMP,icon} from './icons.js?v=24';
import {mountGate} from './gate.js?v=24';
import {people} from './people.js?v=24';
import {loadPeople,staff,stranger} from './human.js?v=24';
import {JOB,rest,bits,start,end} from './slice.js?v=24';
import {carsSoon} from './cars.js?v=24';
import {mountBot} from '../bot.js?v=24';
import {Action,JOBS} from './action.js?v=24';
import {Phone} from './phone.js?v=24';
import {Net,lookOf,poseOf} from './net.js?v=24';

const MAPS={naya:NAYA,alps:ZERMATT,amazon:AMAZON,...OLD};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const touch=matchMedia('(pointer:coarse)').matches;
const gate=mountGate($('#gate-canvas'));

/* ---------- renderer ---------- */
const canvas=$('#world');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
// The screen keeps its pixels; the scene behind it may be drawn with fewer and is then enlarged and sharpened (post.js).
// Steps from best to lightest: [scene pixels per CSS pixel, reflections and contact shading, glow, renew shadows every n-th frame].
// Effects go first and sharpness last, and never below one pixel per CSS pixel unless the device is far too slow.
const DPR=devicePixelRatio||1,PR=Math.min(DPR,touch?2.25:1.75);renderer.setPixelRatio(PR);
try{const g=localStorage.getItem('bg-gfx');if(localStorage.getItem('bg-gfx-try'))localStorage.removeItem('bg-gfx');else if(/^(light|high|ultra)$/.test(g))setGFX(g);}catch(e){}
const STEPS=(touch?[[2,1,1,1],[1.75,1,1,2],[1.6,0,1,2],[1.45,0,1,3],[1.3,0,0,3],[1.1,0,0,4],[.85,0,0,4]]:[[PR,1,1,1],[PR,0,1,1],[1.5,0,1,2],[1.25,0,1,2],[1,0,0,2],[.8,0,0,3]]).filter((s,i,a)=>touch||!i||s[0]<=PR&&!(i>1&&s[0]===a[i-1][0]&&s[1]===a[i-1][1]&&s[2]===a[i-1][2]));
const perf={q:touch?1:0,t:[],since:0,ban:0,wait:0,was:null},ADAPT=!/[?&]debug/.test(location.search)||/[?&]adapt/.test(location.search);
function quality(q){perf.q=q=Math.max(0,Math.min(STEPS.length-1,q));const [p,deep,glow,shade]=STEPS[q];fx.scale=Math.min(1,p/PR);fx.deep=!touch&&!!deep;fx.mirror=!!deep;fx.glow=!!glow;fx.shade=shade;calm(1.2);}
/* Graphics, from the menu. auto: follows the frame rate (above). light: little of everything. high: all effects, always.
   ultra: more pixels than the screen has, larger and finer shadows, a wide meadow, detailed trees far out, more people and traffic. */
const SHADOW={auto:[touch?1024:2048,95],light:[1024,95],high:[touch?2048:3072,120],ultra:[4096,190]};
function ratio(){const n=GFX.name;if(n==='auto')return PR;if(n==='light')return Math.min(DPR,touch?2:1.25);if(n==='high')return Math.min(DPR,touch?2.5:2);return Math.max(1,Math.min(Math.max(1.5,Math.min(DPR,2.5)),Math.sqrt(7.5e6/(innerWidth*innerHeight))));}
function tuneGFX(){const n=GFX.name,[m,r]=SHADOW[n];renderer.setPixelRatio(ratio());
  if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}sun.userData.wide=r;sun.userData.close=-1;
  fx.tune(n==='ultra'?{ao:28,steps:72,grow:1.1,half:1,wet:1}:n==='high'?{ao:16,steps:40,grow:1.2,half:2,wet:1.5}:{ao:touch?8:12,steps:touch?18:34,grow:touch?1.52:1.24,half:2,wet:touch?2:1.5});
  if(n==='auto')quality(touch?1:0);else{const lo=n==='light';fx.scale=lo&&touch?.6:1;fx.deep=fx.mirror=fx.glow=!lo;fx.shade=lo?3:1;}
  resize();}
// change it on the spot: the same place is built again with more or less in it, and one goes on where one stood
function graphics(n){if(n===GFX.name||building)return;leave();fade(async()=>{const fl=player.mode==='fly',p=player.pos.clone(),yaw=player.yaw,cy=player.camYaw,cp=player.camPitch,c=camera.position.clone();setGFX(n);try{n==='auto'?localStorage.removeItem('bg-gfx'):localStorage.setItem('bg-gfx',n);}catch(e){}watch();tuneGFX();await load(map.id);
  player.teleport(p.x,p.z,yaw);player.pos.y=p.y+.05;if(fl){player.toggleFly();player.pos.y=p.y;}player.camYaw=cy;player.camPitch=cp;camera.position.copy(c);intro=0;gfxMenu();});}
// if a heavy setting brings the page down, or almost to a halt, the next start is back on auto
let watchT=0,crawl=0;function watch(){clearTimeout(watchT);crawl=0;if(!/high|ultra/.test(GFX.name))return safe();try{localStorage.setItem('bg-gfx-try','1');}catch(e){}watchT=setTimeout(safe,9000);}
function safe(){try{localStorage.removeItem('bg-gfx-try');}catch(e){}}addEventListener('pagehide',safe);
function heavy(dt){if(!/high|ultra/.test(GFX.name)||document.hidden||!started||uiOpen||performance.now()<perf.since)return;crawl=dt>.14?crawl+Math.min(dt,1):Math.max(0,crawl-dt*2);if(crawl>6){crawl=0;toast('Graphics: Auto');graphics('auto');}}
function gfxMenu(){for(const b of document.querySelectorAll('.m-gfx button'))b.setAttribute('aria-checked',b.dataset.gfx===GFX.name);}
// loading, travelling and a tab that was away say nothing about the device
function calm(s=4){perf.t.length=0;perf.since=performance.now()+s*1000;}
function adapt(dt){if(!ADAPT||GFX.name!=='auto'||document.hidden||!started)return;const now=performance.now();if(dt>.4){calm(1);return;}if(now<perf.since)return;perf.t.push(dt*1000);if(perf.t.length<36||now-perf.since<1800)return;
  const a=perf.t.slice().sort((x,y)=>x-y),m=a[a.length>>1];perf.t.length=0;perf.since=now;perf.ms=m;
  const last=perf.q===STEPS.length-1,slow=touch?(perf.q>=STEPS.length-2?55:37):(perf.q>=STEPS.length-2?45:31);
  // did stepping down help at all? Screens show frames in fixed beats, so one step more is tried before giving up; if that does nothing either,
  // the pixels were not the problem: take it back and leave it there for a while
  if(perf.was){const w=perf.was;if(m>w.ms*.93){if(!w.again&&!last&&m>slow){w.again=1;quality(perf.q+1);}else{perf.was=null;perf.ban=now+90000;quality(w.q);}return;}perf.was=null;}
  if(m>slow&&!last&&now>perf.ban){perf.was={q:perf.q,ms:m};perf.wait=now+20000;quality(perf.q+(m>slow*1.6&&perf.q<STEPS.length-3?2:1));}
  else if(m<19&&perf.q>0&&now>perf.wait){perf.wait=now+9000;quality(perf.q-1);}}
document.addEventListener('visibilitychange',()=>calm(2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
// phones: soft shadow edges from four look-ups instead of some twenty
if(touch){const S=THREE.ShaderChunk,k='shadowmap_pars_fragment',a='#if defined( SHADOWMAP_TYPE_PCF )',i=S[k].indexOf(a),j=S[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if(i>0&&j>i){renderer.shadowMap.type=THREE.PCFShadowMap;S[k]=S[k].slice(0,i)+a+`
    vec2 ts=1./shadowMapSize,st=shadowCoord.xy*shadowMapSize-.5,fi=floor(st),ff=st-fi;fi=(fi+.5)*ts;
    shadow=mix(mix(texture2DCompare(shadowMap,fi,shadowCoord.z),texture2DCompare(shadowMap,fi+vec2(ts.x,0.),shadowCoord.z),ff.x),mix(texture2DCompare(shadowMap,fi+vec2(0.,ts.y),shadowCoord.z),texture2DCompare(shadowMap,fi+ts,shadowCoord.z),ff.x),ff.y);
    `+S[k].slice(j);}}
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
// shadows of clouds that drift over land, houses and people alike: they dim the sun, wherever it shines
const CLOUDS=new Float32Array(4);{const S=THREE.ShaderChunk,u={value:CLOUDS},a='getDirectionalLightInfo( directionalLight, directLight );';for(const k of ['standard','physical'])THREE.ShaderLib[k].uniforms.uCl=u;
  S.lights_pars_begin=`uniform vec4 uCl;float clH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float clN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(clH(i),clH(i+vec2(1.,0.)),f.x),mix(clH(i+vec2(0.,1.)),clH(i+1.),f.x),f.y);}
  float cloudShade(vec3 v){if(uCl.z<.01)return 1.;vec2 p=(cameraPosition+v*mat3(viewMatrix)).xz*.0056+uCl.xy;return 1.-uCl.z*smoothstep(.52,.68,clN(p)*.68+clN(p*2.7+5.)*.32);}
  `+S.lights_pars_begin;S.lights_fragment_begin=S.lights_fragment_begin.replace(a,a+'\n\t\tdirectLight.color*=cloudShade(geometryPosition);');}
haze();const fx=post(renderer,touch);
const camera=new THREE.PerspectiveCamera(60,1,.4,7000);
function resize(){calm(1);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',()=>{if(GFX.name==='ultra')renderer.setPixelRatio(ratio());resize();});resize();

/* ---------- sky with a moving sun and moon ---------- */
const skyMat=skyMaterial(touch),envMat=envMaterial(skyMat),heap=cloudscape(renderer,skyMat,touch),blown={x:0,z:0};
const envScene=new THREE.Scene();envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10,24,16),envMat));const pmrem=touch?null:new THREE.PMREMGenerator(renderer);let envRT=null,envKey='';
function reflect(force){if(!pmrem||!scene)return;const k=[Math.round(env.el*(env.el>18?.25:.6)),Math.round(wx.W.grey*4),SEASON.snow.value>.4,map.id,env.night>.5].join();if(!force&&k===envKey)return;envKey=k;envMat.uniforms.gnd.value.set(SEASON.snow.value>.4&&map.snowy?'#a9b0bd':'#6b7a4f').convertSRGBToLinear();const r=pmrem.fromScene(envScene,0,.1,50);scene.environment=r.texture;if(envRT)envRT.dispose();envRT=r;}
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
const cTop=new THREE.Color(),cHor=new THREE.Color(),cTmp=new THREE.Color(),sunDir=new THREE.Vector3(),lightDir=new THREE.Vector3();
const skyAt=el=>skyOf(el,cTop,cHor);

/* ---------- state ---------- */
const player=new Player();
let scene=null,map=null,ctx=null,started=false,uiOpen=false,clock=new THREE.Clock(),hour=15.2,hourTarget=null,intro=0;
const env={t:0,sun:1,night:0,wind:WIND,lift:()=>0,hour:15,el:30,hor:new THREE.Color(),light:new THREE.Color(1,1,1),dir:sunDir};
const input={x:0,y:0,run:false,jump:false};const keys=new Set();

function dispose(s){s.traverse(o=>{if(o===player.group||o===sky||o===rays)return;o.geometry&&o.geometry.dispose();const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>{x.map&&x.map.dispose();x.dispose();});});}
const folk=people();let puffs=null;
const wx=weather({thunder:d=>sfx.thunder(d)});
const sfx=sound({env,player,map:()=>map,ctx:()=>ctx,weather:wx,snow:()=>SEASON.snow.value*(map&&map.snowy?1:0),onSong:n=>{toast(n);phone.redraw();},onToggle:on=>{$('#sound-btn').setAttribute('aria-pressed',on);if(on){folk.unlock();if(player.veh&&player.veh.k.engine)sfx.radioOn();}else folk.stop();}});
const say=(kind,w,d)=>folk.shout(map.id,kind,sfx.on,w,d);
const fleet=new Fleet({player,sfx,say,get puffs(){return puffs;},snow:(y,x,z)=>{const p=map.id==='zurich'&&piste(x,z);return p&&p[0]<12.5?1:Math.max(map.id==='zurich'?ss(185,205,y):ss(250,280,y),SEASON.snow.value*ss(SEASON.snowY.value-14,SEASON.snowY.value+14,y));},wet:()=>SEASON.wet.value,lift:(x,y,z)=>env.lift(x,y,z),dodge:(w,d)=>say('sorry',w,d),trick:(v,e)=>skiing.trick(v,e),land:(v,p,air)=>{sfx.thud(p);if(air>1.1&&v.k.type==='ground'&&!v.k.ski)toast(air.toFixed(1)+' s');},onEnter:onEnter,onExit:onExit,hosts:()=>net.hosts(),taken:f=>net.taken(f),crash:(v,p)=>action.hit(v,p),bump:p=>action.bump(p)});
const action=new Action({player,fleet,sfx,env,get play(){return play;},puffs:()=>puffs,model,gh:(x,z,y=1e9)=>fleet.gh(x,z,y),toast,task,clock:(t,i,n,em)=>{raceClock(t,i<0?-1:i+1,n);$('#task em').textContent=em||'';ckT='';},money(n,why,big){cashUp(n,why,big);if(n>0&&fleet.cur)for(const f of net.riders())net.send(['k',f.seat,'cash',Math.min(n,3000),why||'']);},stars:showStars,hidden:v=>$('#stars').classList.toggle('hide',v),drifting,busted,still:()=>!!(play.race||fleet.zip||fleet.ride),busy:()=>!!play.race||!started});
const play=new Play({unski:()=>{const v=skiing.board;if(v)skiing.off(v);},player,sfx,say,fleet,get puffs(){return puffs;},gh:(x,z,y=1e9)=>fleet.gh(x,z,y),ghost,toast,task,clock:raceClock,count,medal(m,t,b,rec){medal(m,t,b,rec);if(m>=0)action.pay([600,350,180][m],'',true);const q=play.last;if(q&&rec)net.send(['r',q,Math.round(t*1000)]);},paid,stamp:stampIn,sheet:i=>{setTimeout(()=>note(WORK[i].t,'',()=>openWork(i)),900);}});
$('#gear-btn').onclick=()=>skiing.toggle();
const HOOK={hunting:()=>hunt.on,player,fleet,toast,sfx,input,puffs:()=>puffs,cue:k=>cue(k),money:(n,w)=>action.pay(n,w,false),shake:v=>{fleet.shake=v;}},skiing=new Skiing(HOOK);let builder=null;const survive=new Survive(HOOK,armsUi());HOOK.survive=survive;HOOK.cost=n=>'$'+n;HOOK.shop=()=>shop();HOOK.zoomed=()=>survive.zoom>1;HOOK.said=L=>{if(L.length)toast(L.join('   '));};HOOK.air=()=>{sfx.beast('drop',1);toast('Supplies');};const loot=HOOK.loot=new Loot(HOOK);HOOK.friends=()=>net.F.values();HOOK.pose=poseOf;HOOK.seat=()=>net.me?net.me.seat:-1;HOOK.tell=(to,w,...a)=>net.send(['f',to,w,...a.map(v=>typeof v==='number'&&isFinite(v)?Math.round(v*100)/100:0)]);HOOK.zoo=L=>net.send(['z',L]);HOOK.act=(k,o,d)=>{if(net.on&&[...net.F.values()].some(f=>f.on&&f.map===map.id))net.send(['y',k,o.x,o.y,o.z,d.x,d.y,d.z].map((v,i)=>i<2?v:Math.round(v*1000)/1000));};HOOK.kill=k=>hunt.kill(k);HOOK.stamp=id=>stampIn({id,name:'Golden mask'});
builder=HOOK.builder=new Builder({player,sfx,puffs:()=>puffs,snow:(y,x,z)=>map.cold||map.id==='zurich'&&winter()?.8:ss(120,150,y)*(map.id==='pokhara'?1:0),onToggle:onBuild,onPick:onPick,may:(x,z)=>!(map&&map.id==='naya')||net.may(x,z),shared:(x,z)=>!!map&&map.id==='naya'&&!!plotAt(x+.5,z+.5),edit:(x,y,z,v)=>{if(map.id==='naya')net.edit(x,y,z,v);},home(x,y,z){progress.home={map:map.id,x,y,z};keep();buildGoto();},gem(k){progress.n.gems=(progress.n.gems||0)+1;keep();sfx.chime(k==='gold'?6:8);toast('◆ '+progress.n.gems);}});player.vox=builder.vox;let hall=null;const UP_=new THREE.Vector3(0,1,0);
function canopy(c){const g=new THREE.Group(),arc=Math.PI*.62,t=new THREE.TorusGeometry(4,.42,6,22,arc);t.rotateZ((Math.PI-arc)/2);t.scale(1,1,3.2);const m=new THREE.Mesh(t,new THREE.MeshStandardMaterial({color:c,roughness:.8,flatShading:true}));m.position.y=2.4;m.castShadow=true;g.add(m);
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([-3.5,3.5,-2,2].flatMap((x,i)=>[new THREE.Vector3(0,1.6,0),new THREE.Vector3(x,i<2?4.2:5.8,0)])),new THREE.LineBasicMaterial({color:0x333333})));return g;}
function ghost(kind){const g=new THREE.Group(),b=kind==='fly'?canopy('#ffffff'):model(kind,'#ffffff').g,m=new THREE.MeshBasicMaterial({color:0xf4efe6,transparent:true,opacity:.34,depthWrite:false});b.traverse(o=>{if(o.isMesh){o.material=m;o.castShadow=false;}});g.add(b);g.dy=kind==='fly'?0:.6;return g;}
const outfit=()=>({skin:'#c08a62',hair:'#1d1713',shirt:'#d9633b',pants:'#2b3346',shoe:'#f4efe6',extra:map&&map.id==='pokhara'?'#b8352c':'#3f6a8a',st:map&&(map.cold||map.id==='zurich'&&winter())?38:34,...(progress.n.look||{})});
// all shaders are made side by side while the loading or travel screen still stands, instead of one after the other in the first picture
let brewing=false;const told=k=>gate.progress?gate.progress(k):0;
async function brew(step){if(window.__fast)return;brewing=true;try{
  if(renderer.extensions.has('KHR_parallel_shader_compile')){renderer.debug.checkShaderErrors=/[?&]debug/.test(location.search);const t0=performance.now(),had=new Set();
    // a few materials at a time: only writing the shaders down already takes a while. What carries lamps comes last, with everything together
    for(const o of [...scene.children]){let neu=0,lamp=0;o.traverse(m=>{if(m.isLight)lamp=1;for(const q of m.material?[].concat(m.material):[])if(!had.has(q)){had.add(q);neu=1;}});if(neu&&!lamp&&o.visible){renderer.compile(o,camera,scene);await rest();}}
    const id=step&&setInterval(()=>step(.5*(1-Math.exp((t0-performance.now())/2500))),60);await Promise.race([renderer.compileAsync(scene,camera),new Promise(q=>setTimeout(q,20000))]);clearInterval(id);}
  await warm(step);}catch(e){console.warn(e);}brewing=false;}
// Pictures and shapes go to the graphics card one after the other, then the scene is drawn in portions: the first real picture finds everything ready
async function warm(step){const T=new Set(),hid=[],say=k=>step&&step(.5+.5*k);scene.traverse(o=>{const m=o.material;if(m)for(const q of Array.isArray(m)?m:[m]){for(const k in q){const t=q[k];if(t&&t.isTexture&&!t.isRenderTargetTexture)T.add(t);}if(q.uniforms)for(const k in q.uniforms){const t=q.uniforms[k].value;if(t&&t.isTexture&&!t.isRenderTargetTexture)T.add(t);}}});
  const t1=performance.now();let n=0;for(const t of T){if(performance.now()-t1>5000)break;if(t.image&&(t.image.width||t.image.data||t.image.complete))renderer.initTexture(t);say(.3*++n/T.size);await rest(n%6===0);}
  const C=scene.children.filter(o=>o.visible&&!o.isLight),K=Math.max(24,Math.ceil(C.length/22)),fs=fx.scale,su=renderer.shadowMap.autoUpdate;for(const o of C)o.visible=false;fx.scale=.12;renderer.shadowMap.autoUpdate=false;try{for(let i=0;i<C.length&&performance.now()-t1<9000;i+=K){const P=C.slice(i,i+K);for(const o of P)o.visible=true;draw();for(const o of P)o.visible=false;say(.3+.7*(i+K)/C.length);await rest(1);}}finally{for(const o of C)o.visible=true;renderer.shadowMap.autoUpdate=su;draw();fx.scale=fs;}void hid;}
let building=false;// how many portions a place has: known from the last visit, or roughly
const PARTS={naya:2400,zurich:4600,alps:1700,pokhara:4200,amazon:2600},partsOf=id=>{try{return +localStorage.getItem('bg-parts-'+id)||0;}catch(e){return 0;}};
async function load(id,step){
  building=true;start(partsOf(id)||PARTS[id]*(GFX.lite?.8:1),step);
  if(scene){scene.remove(player.group,fleet.beam,fleet.beam.target);dispose(scene);map&&map.depthTex&&map.depthTex.dispose();folk.stop();}
  lampsOff();map=MAPS[id];scene=new THREE.Scene();scene.fog=fog;scene.add(sky,rays,hemi,sun,sun.target,player.group,player.light);
  calm(5);ctx={cut:[],upd:[],night:[],col:[],plat:[],cars:[],rides:[],herds:[],honk:v=>{const d=Math.hypot(v.x-player.pos.x,v.z-player.pos.z);if(d<60)sfx.honk('car',.6*(1-d/60));},thermals:map.thermals.map(([x,z])=>({x,z,y:map.height(x,z)}))};
  map.houses=[];map.waters=[];map.rocks=[];ctx.h=HOOK;const crew=ctx.crew=staff(scene);if(!map.own||map.town)await carsSoon(map.id==='naya'?['sedan','suv','van','muscle','super','cabrio']:['sedan','suv','van','muscle']);await map.build(scene,ctx);await rest();player.setMap(map,ctx);if(crew&&!player.fig)player.embody(crew,lookOf(outfit()));else player.restyle(lookOf(outfit()));puffs=new Puffs(scene);fleet.map=map;fleet.ctx=ctx;wx.attach(scene,map);await rest();
  if(!map.own)await furnish(scene,ctx,map,{gh:(x,z)=>fleet.gh(x,z,1e9),model,wing:canopy});await rest();if(id==='zurich'){hall=ctx.hall=await eth(scene,ctx,map,{img:w=>`assets/${w.img}.webp`,work:i=>openWork(i),cv:()=>visitPage('cv.html'),sfx,puffs:()=>puffs,sun:()=>sunDir});}else hall=null;player.walls=hall?p=>hall.walls(p):null;player.room=null;
  await rest();if(!map.own)await details(scene,ctx,map,{model,puffs:()=>puffs,flap:d=>sfx.flap(d)});await rest();
  if(!map.own||map.town){await bits(solidify(ctx,map));if(ctx.trees)for(const r of [...ctx.trees.rec])if(ctx.solids.inside(r.x,meshH(map,r.x,r.z)+1.4,r.z,.1))ctx.trees.remove(r);await rest();for(const o of ctx.cut.list||[])if(ctx.solids.inside(o.x,o.y+1,o.z,.3)||map.road&&map.road(o.x,o.z)>-1e8||(ctx.park||[]).some(p=>Math.hypot(p[1]-o.x,p[2]-o.z)<3.6))ctx.cut.forEach(f=>f(o.x,o.z));player.solids=ctx.solids;player.col=ctx.col;player.teleport(map.spawn[0],map.spawn[1],map.yaw);}else{low(ctx,map,ctx.boxes);await rest();ctx.col.push(...stones(ctx,map));}
  await rest();await bits(dodge(ctx,map,map.own?1.6:1.1));await fleet.attach(scene,ctx,map);await rest();play.attach(scene,ctx,map);await rest();builder.attach(scene,ctx,map);await rest();action.attach(scene,ctx,map);net.attach();await rest();street();skiing.attach(ctx,map);survive.attach(scene,ctx,map);loot.attach(scene,ctx,map);await rest();if(hunt.on&&map.wild)loot.round(hunt.r);ctx.touched=(x,z)=>hall&&x>58&&x<90&&z>-73&&z<-15||!!builder.vox.edited(Math.floor(x),Math.floor(z));
  {const cold=map.cold||id==='zurich'&&winter();player.wear(id==='pokhara'?'topi':cold?'beanie':'hair');player.scarf.visible=cold;}player.group.visible=true;
  await bits(drawMinimap());buildGoto();lightAt(hour);nearName='';syncDash();
  document.body.dataset.place=id;camera.position.copy(player.pos).add(new THREE.Vector3(0,160,40));intro=1;
  const n=end();try{localStorage.setItem('bg-parts-'+id,n);}catch(e){}if(/[?&]debug/.test(location.search))console.info(id,n,'portions');building=false;net.flush();
}
const cGlow=new THREE.Color(.175,.142,.150),cSun=new THREE.Color();
const G1=new THREE.Color(.70,.745,.785),G2=new THREE.Color(.86,.88,.895),SR=h=>{const c=new THREE.Color(h);return c.convertLinearToSRGB();},NIGHT=SR('#0c1026');
function lightAt(h){
  const maxEl=90-map.lat,el=maxEl*Math.sin(Math.PI*(h-6)/12),az=Math.PI*(h-6)/12;
  const er=el*Math.PI/180;sunDir.set(Math.cos(az)*Math.cos(er),Math.sin(er),Math.sin(az)*Math.cos(er)).normalize();
  skyAt(el);
  const k=ss(4,-8,el),W=wx.W,g=W.grey;if(g>.01){const q=mix(1,.12,k)*(1-(1-W.dim)*.3);cTmp.copy(G1).multiplyScalar(q);cTop.lerp(cTmp,g);cTmp.copy(G2).multiplyScalar(q);cHor.lerp(cTmp,g*.92);}if(W.flash>.02){cTop.lerp(G2,W.flash*.6);cHor.lerp(G2,W.flash*.5);}
  // the lamps of a city light up the haze above it
  // light that has come through leaves is green and warm, and the blue of the sky hardly gets down here
  if(map&&map.wild){const u=map.shade_||0;hemi.intensity*=(1.95-.5*k)*(1+.30*u);hemi.color.lerp(cTmp.set('#e4eeb4'),(.35+.45*u)*(1-k));hemi.groundColor.lerp(cTmp.set('#8f9650'),(.5+.3*u)*(1-k));if(scene)scene.environmentIntensity*=1-.62*u*(1-k);}if(map&&map.glow){const q=ss(-3,-10,el)*(1-g*.6);cTop.lerp(NIGHT,q*.6);cHor.lerp(cTmp.copy(cGlow),q*.8);}
  env.night=k;env.sun=ss(3,25,el)*mix(1,.15,g);skyMat.uniforms.top.value.copy(cTop);skyMat.uniforms.hor.value.copy(cHor);skyMat.uniforms.sunDir.value.copy(sunDir);skyMat.uniforms.uGrey.value=g;skyMat.uniforms.uBow.value=W.bow*ss(1,8,el)*ss(44,34,el);
  const low=ss(14,1,el),up=ss(-1.5,2.5,el);cSun.setRGB(1,mix(.945,.62,low),mix(.86,.3,low));
  SKY.top.value.copy(cTop).convertSRGBToLinear();SKY.hor.value.copy(cHor).convertSRGBToLinear();SKY.sun.value.copy(sunDir);SKY.sunCol.value.copy(cSun).multiplyScalar(ss(-2,3,el)*(1-g));env.hour=h;env.el=el;
  skyMat.uniforms.sunCol.value.setRGB(1,mix(.95,.68,low),mix(.88,.42,low)).multiplyScalar(ss(-5,3,el)*(1-g*.96)*mix(1,.92,low));skyMat.uniforms.moon.value=k;
  fog.color.copy(cHor);env.hor.copy(cHor);HAZE.set({sun:sunDir,k:(1-g*.8)*ss(-4,2,el),col:skyMat.uniforms.sunCol.value,low,thick:mix(1/mix(5200,3600,k),1/330,W.fog)*(1+g*.7),high:mix(700,2600,Math.max(W.fog,g*.7))});
  // damp air under the trees
  if(map&&map.wild){const u=(map.shade_||0)*(1-k*.6);if(u>.01){fog.color.lerp(cTmp.set(k>.5?'#141c22':'#8fa287'),u*.8);HAZE.A[4]+=u/(GFX.lite?300:260);HAZE.A[5]=mix(HAZE.A[5],90,u);}}
  if(el>-2)lightDir.copy(sunDir);else lightDir.set(-sunDir.x,Math.abs(sunDir.y)+.4,-sunDir.z).normalize();sun.userData.dir=lightDir;
  // strong sun, blue shade: the ratio a photograph has
  sun.intensity=el>-2?mix(.0,4.6,ss(-2,20,el)):mix(0,.62,ss(-2,-10,el));sun.intensity*=1-(1-W.dim)*1.25*(1-k*.4);if(el>-2)sun.color.copy(cSun);else sun.color.set('#9fb4ff');
  hemi.intensity=(mix(1.0+g*.75,.5,k)+W.flash*2.6)*(pmrem?.5:1.05);if(scene){scene.environmentIntensity=mix(.8,.75,k);reflect();}hemi.color.set('#e0e6ec').lerp(cTmp.set('#e9d4c4'),low*(1-k)*.5).lerp(cTmp.set('#8094d6'),k);hemi.groundColor.set(SEASON.snow.value>.4&&map&&map.snowy?'#a9b0bd':'#8a8474').lerp(cTmp.set('#3a4260'),k);if(map&&map.glow){hemi.intensity*=1+k*1.1;hemi.color.lerp(cTmp.set('#b9a8b4'),k*.5);hemi.groundColor.lerp(cTmp.set('#a07c58'),k*.7);}void up;
  env.light.setRGB(1,1,1).lerp(cTmp.set(el<12?'#ffd2a8':'#ffffff'),1-ss(6,16,el)).multiplyScalar(mix(1,.26,k)*(1-(1-W.dim)*.5));
  UG.value=mix(.55,.46,k);if(builder.on)player.light.position.copy(camera.position).addScaledVector(UP_,.35);else player.light.position.set(player.pos.x,player.pos.y+2.6,player.pos.z);player.light.intensity=player.veh?0:builder.on?Math.max(k*1.5,wx.W.roof?.8:0):Math.max(player.room?0:k*2.4,player.room?.12+k*.5:0,wx.W.roof?1.1:0);renderer.toneMappingExposure=mix(mix(.92,1.06,low),1.5,k)*(1+.42*(map&&map.shade_||0)*(1-k))*(map&&map.runs?mix(.84,1,Math.max(k,low*.6)):1);
  ctx&&ctx.night.forEach(f=>f(k));
}
// eyes get used to the shade of a narrow lane: look from the head towards the sun, and if a house stands in between open up a little
let eyeT=0,shadeTo=0;
function adjust(dt){if(!map||map.wild||!ctx||!ctx.solids)return;if((eyeT-=dt)<0){eyeT=.25;shadeTo=0;const p=camera.position;if((map.id==='zurich'||map.id==='pokhara')&&sunDir.y>.02)for(let d=1.5;d<34;d+=1.5)if(ctx.solids.inside(p.x+sunDir.x*d,p.y+sunDir.y*d,p.z+sunDir.z*d)){shadeTo=.7;break;}}map.shade_=(map.shade_||0)+(shadeTo-(map.shade_||0))*Math.min(1,dt*1.3);}
function windAt(t){
  const d=map.windDir+Math.sin(t*.013)*.5+Math.sin(t*.031)*.2,g=Math.max(0,Math.sin(t*.21)*Math.sin(t*.073+1));let sp=map.windBase*(.75+.5*Math.sin(t*.017))+g*3.5;sp*=wx.W.wind;
  WIND.x=Math.cos(d);WIND.z=Math.sin(d);WIND.speed=sp;WIND.w.value.set(WIND.x*sp*.06,WIND.z*sp*.06);WIND.t.value=t;
}
env.lift=(x,y,z)=>{
  let L=0;const gh=map.height(x,z),agl=y-gh;
  for(const th of ctx.thermals){const ox=th.x+WIND.x*WIND.speed*(y-th.y)*.12,oz=th.z+WIND.z*WIND.speed*(y-th.y)*.12,d2=(x-ox)**2+(z-oz)**2;if(d2<6400&&y<th.y+420)L+=5.4*env.sun*Math.exp(-d2/1100);}
  if(agl<160){const gx=(map.height(x+5,z)-map.height(x-5,z))/10,gz=(map.height(x,z+5)-map.height(x,z-5))/10,up=-(WIND.x*gx+WIND.z*gz)*WIND.speed;L+=Math.max(-1.5,Math.min(5,up*1.4))*ss(160,25,agl);}
  return L;
};

/* ---------- minimap: the nearest place is written around the rim; click it for the whole map ---------- */
let mini=null,nearName='',zoom=130;
const nameEl=$('#mini-name textPath'),atlas=$('#atlas'),acv=$('#atlas-map'),MS=1356;
// one picture of the whole place, made from the ground that is already built, with streets and roofs on top
function* drawMinimap(){
  const C=map.col,M=map.mask,h2=map.size/2,W=Math.min(760,Math.round(map.size/5.8)),cell=map.size/(W-1),c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d'),img=g.createImageData(W,W),D=img.data,snow=SEASON.snow.value*(map.snowy?1:0),sr=v=>v<=.0031?v*12.92:1.055*Math.pow(v,.4167)-.055;
  const hex=h=>{const n=parseInt(h.slice(1,7),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};let H=new Float32Array(W),H0=null;
  for(let j=0;j<W;j++){const z=Math.min(h2-.01,-h2+j*cell);for(let i=0;i<W;i++)H[i]=meshH(map,Math.min(h2-.01,-h2+i*cell),z);for(let i=0;i<W;i++){const x=Math.min(h2-.01,-h2+i*cell),k=map.near(x,z),h=H[i],o=(j*W+i)*4;let r,q,b;
    if(h<-.5){const d=Math.min(1,-h/5);r=mix(.62,.33,d);q=mix(.82,.6,d);b=mix(.82,.74,d);}
    else{r=sr(C[k*3]);q=sr(C[k*3+1]);b=sr(C[k*3+2]);const m=M[k*2],te=M[k*2+1];if(m>.05&&map.fieldPal){const f=field(x,z,map.fieldPal,...(map.fieldSize||[46,30]));if(f.on<.84){const e=hex(f.c),t=Math.min(1,m*1.3);r=mix(r,e[0],t);q=mix(q,e[1],t);b=mix(b,e[2],t);}}if(te>.05){r=mix(r,.56,te*.6);q=mix(q,.71,te*.6);b=mix(b,.33,te*.6);}
      if(snow>.3){r=mix(r,.9,.6);q=mix(q,.93,.6);b=mix(b,.97,.6);}if(map.wild&&h>.7){const k=map.open(x,z)?.15:Math.min(1,(h-.7)*1.2)*.9,n=.86+.3*Math.sin(x*.05+Math.sin(z*.043)*2)*Math.sin(z*.06);r=mix(r,.25*n,k);q=mix(q,.43*n,k);b=mix(b,.22*n,k);}const s=.9+Math.max(-.28,Math.min(.25,((H0&&i?H0[i-1]:h)-h)*.07*5.8/cell));r*=s;q*=s;b*=s;}
    D[o]=r*255;D[o+1]=q*255;D[o+2]=b*255;D[o+3]=255;}[H0,H]=[H,H0||new Float32Array(W)];yield;}
  g.putImageData(img,0,0);const big=document.createElement('canvas');big.width=big.height=MS;const o=big.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(c,0,0,MS,MS);const X=v=>(v/map.size+.5)*MS;
  o.fillStyle=map.id==='zurich'?'rgba(122,74,60,.75)':'rgba(120,92,84,.6)';for(const [x,z,r] of ctx.plan||ctx.col)if(r>1.6){const w=Math.max(1.6,r*1.5/map.size*MS);o.fillRect(X(x)-w/2,X(z)-w/2,w,w);}
  o.lineCap=o.lineJoin='round';if(map.runs){for(const r of map.runs){o.strokeStyle=r.c;o.lineWidth=Math.max(2.2,r.w*.34);o.beginPath();r.P.forEach((p,i)=>i?o.lineTo(X(p[0]),X(p[1])):o.moveTo(X(p[0]),X(p[1])));o.stroke();}o.strokeStyle='#1d2230';o.lineWidth=1.6;o.setLineDash([5,4]);for(const [a,b] of map.lifts){o.beginPath();o.moveTo(X(a[0]),X(a[1]));o.lineTo(X(b[0]),X(b[1]));o.stroke();}o.setLineDash([]);}
  const P=new THREE.Vector3();for(const pass of [0,1])for(const {curve,L,w} of ctx.roads.curves){o.beginPath();const n=Math.max(2,L/12|0);for(let i=0;i<=n;i++){curve.getPointAt(i/n,P);i?o.lineTo(X(P.x),X(P.z)):o.moveTo(X(P.x),X(P.z));}o.strokeStyle=w<3?(pass?'#e9cfa4':'rgba(120,90,60,.35)'):pass?'#fbf7ee':'rgba(70,66,70,.55)';o.lineWidth=(w<3?1.1:w*.62)+(pass?0:1.6);o.stroke();}
  mini={big,R:map.bound};}
const px=v=>(v/map.size+.5)*MS;
function pointer(g,s,a,fill){g.save();g.rotate(a);g.scale(s,s);g.fillStyle=fill;g.strokeStyle='#f4efe6';g.lineWidth=2.4/s;g.beginPath();g.moveTo(0,-9);g.lineTo(6.4,7);g.lineTo(0,3);g.lineTo(-6.4,7);g.closePath();g.fill();g.stroke();g.restore();}
const badge=(g,x,y,r,c,ic)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#f4efe6';g.lineWidth=r*.2;g.stroke();if(ic){g.save();g.translate(x-r*.66,y-r*.66);g.scale(r*1.32/24,r*1.32/24);g.strokeStyle='#f4efe6';g.lineWidth=2.2;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(ICON[ic]));g.restore();}};
const spots=()=>{const out=[];if(match.on)return match.spots();if(play.race){const p=play.race.pts[play.race.i];if(p)out.push([p[0],p[1],'#d9633b','flag',1]);return out;}
  for(const s of play.starts)out.push([s.x,s.z,'#d9633b','flag',0]);for(const s of play.sheets)if(s.g.visible)out.push([s.x,s.z,'#3568a8','sheet',0]);for(const z of ctx.zips)out.push([z.base[0],z.base[1],'#1d2230','zip',0]);
  for(const v of fleet.list)if(v!==fleet.cur&&!v.from&&!v.cop)out.push([v.x,v.z,v===action.mine?'#e85d9a':'#1d2230',VIC[v.name]||'car',0]);for(const u of action.units)if(!u.done)out.push([u.v.x,u.v.z,(performance.now()/300|0)%2?'#1f6bff':'#d9433b','star',1]);for(const f of net.F.values())if(f.on&&f.map===map.id&&f.x!==undefined)out.push([f.x,f.z,/^#[0-9a-f]{6}$/i.test(f.look.shirt||'')?f.look.shirt:'#3fb6a8','friends',1]);if(action.garage)out.push([action.garage[0],action.garage[1],'#e85d9a','wrench',0]);if(play.guest)out.push([play.guest.x,play.guest.z,'#e0a92c','hand',0]);if(play.pin)out.push([play.pin[0],play.pin[1],'#e0a92c','pin',1]);if(map.wild)out.push(...loot.spots());return out;};
const VIC={roadster:'car',sedan:'car',super:'car',muscle:'car',suv:'car',van:'car',taxi:'car',police:'car',jeep:'car',plane:'plane',jetski:'boat',bus:'bus',moto:'moto',bike:'bike',boat:'boat',heli:'heli',balloon:'balloon',cow:'cow',ski:'ski'};
function updateMinimap(){
  const cv=$('#minimap'),g=cv.getContext('2d'),W=cv.width,c=W/2,v=player.veh,want=match.on&&player.mode==='air'?640:player.mode==='fly'||v&&v.k.type!=='ground'?330:v||fleet.ride?230:135;zoom+=(want-zoom)*.04;const s=W/2/zoom,a=player.camYaw+Math.PI,ca=Math.cos(a),sa=Math.sin(a),K=map.size/MS;
  g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(c,c,c-2,0,7);g.clip();g.fillStyle='#bfcfe0';g.fillRect(0,0,W,W);g.translate(c,c);g.rotate(a);g.scale(s*K,s*K);g.translate(-px(player.pos.x),-px(player.pos.z));g.drawImage(mini.big,0,0);
  const R=play.route;if(R&&R.length>1){g.beginPath();R.forEach(([x,z],i)=>i?g.lineTo(px(x),px(z)):g.moveTo(px(x),px(z)));g.lineCap=g.lineJoin='round';g.strokeStyle='#d9633b';g.lineWidth=5.5/(s*K);g.stroke();}
  if(play.race){g.beginPath();play.race.pts.slice(play.race.i-1).forEach(([x,z],i)=>i?g.lineTo(px(x),px(z)):g.moveTo(px(x),px(z)));g.strokeStyle='rgba(217,99,59,.75)';g.lineWidth=4/(s*K);g.setLineDash([9/(s*K),7/(s*K)]);g.stroke();g.setLineDash([]);}
  match.paint(g,(x,z)=>[px(x),px(z)],1/K,3/(s*K));g.restore();
  for(const [x,z,col,ic,rim] of spots()){const dx=(x-player.pos.x)*s,dz=(z-player.pos.z)*s;let X=dx*ca-dz*sa,Y=dx*sa+dz*ca;const d=Math.hypot(X,Y),m=c-22;if(d>m){if(!rim)continue;X*=m/d;Y*=m/d;}badge(g,c+X,c+Y,rim?17:14,col,ic);}
  { const X=-(-1)*0,Z=-1,nx=X*ca-Z*sa,ny=X*sa+Z*ca;g.fillStyle='#d9633b';g.beginPath();g.arc(c+nx*(c-9),c+ny*(c-9),6,0,7);g.fill(); } // north
  g.save();g.translate(c,c);pointer(g,1.7,player.camYaw-player.yaw,player.mode==='fly'?'#1d2230':'#d9633b');g.restore();
  let best=null,bd=1e9;for(const p of map.places){const d=Math.hypot(player.pos.x-p.pos[0],player.pos.z-p.pos[1])*(p.far?1.6:1);if(d<bd){bd=d;best=p;}}
  const nm=best?best.name:map.name;if(nm!==nearName){nearName=nm;const svg=$('#mini-name');svg.classList.remove('in');void svg.getBoundingClientRect();nameEl.textContent=nm;nameEl.parentNode.style.fontSize=nm.length>14?'22px':'';svg.classList.add('in');}
  if(atlas.classList.contains('on'))drawAtlas();
}
// in a match the big map shows the field alone
const VW=()=>match.on?match.view:[0,0,map.bound],P2=(x,z,W)=>{const [a,b,r]=VW();return [((x-a)/r*.5+.5)*W,((z-b)/r*.5+.5)*W];};
function openAtlas(){atlas.classList.add('on');syncUi();
  const box=$('#atlas-names');box.innerHTML=map.places.map((p,i)=>{if(p.far)return '';const [x,y]=P2(...p.pos,100);if(Math.hypot(x-50,y-50)>49)return '';return `<i style="left:${x}%;top:${y}%"></i><button data-p="${i}" data-x="${x}" data-y="${y}"><span>${esc(p.name)}</span></button>`;}).join('');
  drawAtlas();requestAnimationFrame(()=>declutter(box));}
// labels go above their dot when there is room, otherwise below, beside or further out with a leader line
function declutter(box){const W=box.clientWidth,placed=[],gap=6;
  for(const b of box.querySelectorAll('button')){const w=b.offsetWidth,h=b.offsetHeight,x=+b.dataset.x/100*W,y=+b.dataset.y/100*W;let best=null;
    const C=[[0,-1],[0,1],[1,0],[-1,0]];for(let k=1;k<18;k++)for(let a=0;a<24;a++){const an=a/24*Math.PI*2-Math.PI/2;C.push([Math.cos(an)*k*.55,Math.sin(an)*k*.8]);}
    for(const [dx,dy] of C){
      const cx=x+dx*(w/2+12),cy=y+dy*(h/2+10),r={l:cx-w/2,t:cy-h/2,r:cx+w/2,b:cy+h/2};
      if(r.l<4||r.r>W-4||r.t<4||r.b>W-4)continue;if(placed.some(q=>r.l<q.r+gap&&r.r>q.l-gap&&r.t<q.b+gap&&r.b>q.t-gap))continue;best={r,cx,cy};break;}
    if(!best){const cx=x,cy=y-h/2-10;best={r:{l:cx-w/2,t:cy-h/2,r:cx+w/2,b:cy+h/2},cx,cy};}
    placed.push(best.r);b.style.left=best.cx+'px';b.style.top=best.cy+'px';
    const far=Math.hypot(best.cx-x,best.cy-y)>h*1.2;if(far){const ln=document.createElement('u');const a=Math.atan2(best.cy-y,best.cx-x),L=Math.hypot(best.cx-x,best.cy-y)-h/2;ln.style.cssText=`left:${x}px;top:${y}px;width:${Math.max(0,L)}px;transform:rotate(${a}rad)`;box.prepend(ln);}}}
function drawAtlas(){const W=acv.width,g=acv.getContext('2d'),[va,vb,vr]=VW(),o=px(va-vr),o2=px(vb-vr),w=px(va+vr)-o;g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.clip();g.drawImage(mini.big,o,o2,w,w,0,0,W,W);
  const R=play.route;if(R&&R.length>1){g.beginPath();R.forEach(([x,z],i)=>{const q=P2(x,z,W);i?g.lineTo(...q):g.moveTo(...q);});g.lineCap=g.lineJoin='round';g.strokeStyle='#d9633b';g.lineWidth=6;g.stroke();}
  match.paint(g,(x,z)=>P2(x,z,W),W/2/vr,3);for(const [x,z,col,ic,rim] of spots())badge(g,...P2(x,z,W),rim?17:13,col,ic);const [x,y]=P2(player.pos.x,player.pos.z,W);g.translate(x,y);pointer(g,2.4,-player.yaw+Math.PI,'#d9633b');g.restore();}
function closeAtlas(){atlas.classList.remove('on');syncUi();}
$('#minimap-btn').onclick=openAtlas;$('#atlas-close').onclick=closeAtlas;
atlas.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){const p=map.places[+b.dataset.p];closeAtlas();if(match.on){match.pin(...p.pos);return;}goNear(p.pos);return;}if(e.target===acv){const r=acv.getBoundingClientRect(),[va,vb,vr]=VW(),x=((e.clientX-r.left)/r.width*2-1)*vr+va,z=((e.clientY-r.top)/r.height*2-1)*vr+vb;if(match.on){match.pin(x,z);sfx.chime(0);closeAtlas();return;}if(Math.hypot(x,z)<map.bound&&!play.race&&!play.fare){play.aim(x,z);sfx.chime(0);closeAtlas();}return;}if(e.target===atlas||e.target.classList.contains('atlas-in'))closeAtlas();});
function leave(){if(match.on)match.leave(true);play.quit();if(builder.on)buildMode(false);if(fleet.cur||fleet.ride||fleet.zip){fleet.exit();}}
function goHome(){const h=progress.home;if(!h)return;const put=()=>{let x=h.x+.5,z=h.z+.5,y=h.y;for(const [a,c] of [[1,0],[-1,0],[0,-1],[0,1],[1,1],[-1,1],[2,0],[-2,0]]){if(!builder.vox.solid(h.x+a,h.y,h.z+c)&&!builder.vox.solid(h.x+a,h.y+1,h.z+c)){x+=a;z+=c;break;}}player.teleport(x,z,Math.PI);player.pos.y=y+.1;camera.position.copy(player.pos).add(new THREE.Vector3(0,2,1));};leave();if(map.id!==h.map)travel(h.map,put);else fade(put);}
function goNear([x,z]){leave();let px=x,pz=z;for(let k=0;k<80;k++){const a=k*2.4,r=9+k*.9,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;if(map.height(cx,cz)>.8&&!ctx.col.some(([qx,qz,qr])=>Math.hypot(cx-qx,cz-qz)<qr+1.5)){px=cx;pz=cz;break;}}
  fade(()=>{player.teleport(px,pz,Math.atan2(x-px,z-pz));camera.position.copy(player.pos).add(new THREE.Vector3(0,30,-20));});}

/* ---------- menu, work, contact ---------- */
const menu=$('#menu');
function syncUi(){const free_=()=>{if(uiOpen&&!builder.on&&document.pointerLockElement)document.exitPointerLock();};setTimeout(free_,0);uiOpen=menu.classList.contains('on')||$('#panel').classList.contains('on')||atlas.classList.contains('on')||$('#passport').classList.contains('on')||$('#blocks').classList.contains('on')||$('#mzl')?.classList.contains('on')||photo.on;}
// pictures of the places: fetched once somebody is in the world, or opens the menu
let picsIn=false;function pics(){if(picsIn)return;picsIn=true;for(const e of document.querySelectorAll('[data-pic]')){const u=`assets/ui/${e.dataset.pic}.webp?v=24`,m=new Image();m.onload=()=>{e.style.backgroundImage=`url(${u})`;e.classList.add('in');};m.src=u;}}
function here(){for(const w of document.querySelectorAll('.world')){const on=map&&w.dataset.w===map.id;w.classList.toggle('on',on);if(on)w.append($('#m-goto'));}}
let tickEl=null;menu.addEventListener('pointerover',e=>{const a=e.target.closest('a,button');if(a!==tickEl){tickEl=a;if(a&&e.pointerType==='mouse')sfx.tick();}});menu.addEventListener('click',e=>{if(e.target.closest('a,button'))sfx.beep(true);});
function toggleMenu(on=!menu.classList.contains('on')){if(on){pics();here();if(!menu.classList.contains('on'))sfx.beep(false);}menu.classList.toggle('on',on);document.body.classList.toggle('menu-on',on);$('#menu-btn').setAttribute('aria-expanded',on);$('#menu-btn span').textContent=on?'Close':'Menu';syncUi();}
$('#menu-btn').onclick=()=>toggleMenu();
/* ---------- the whole screen, where the browser allows it ---------- */
{const root=document.documentElement,b=$('#full-btn'),ask=root.requestFullscreen||root.webkitRequestFullscreen,leave=document.exitFullscreen||document.webkitExitFullscreen,is=()=>!!(document.fullscreenElement||document.webkitFullscreenElement),show=()=>b.setAttribute('aria-pressed',is());
  if(ask&&leave&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)){b.hidden=false;b.onclick=()=>{toggleMenu(false);try{const r=is()?leave.call(document):ask.call(root,{navigationUI:'hide'});r&&r.catch&&r.catch(()=>{});}catch(e){}};for(const n of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,show);}}
function buildGoto(){const h=progress.home;$('#m-goto').innerHTML=(h?`<a href="#" class="home" data-home>My home</a>`:'')+map.goto.map(([n],i)=>`<a href="#" data-goto="${i}">${esc(n)}</a>`).join('');}
menu.addEventListener('click',e=>{
  const gb=e.target.closest('[data-gfx]');if(gb){toggleMenu(false);graphics(gb.dataset.gfx);return;}
  if(e.target.closest('[data-home]')){e.preventDefault();toggleMenu(false);goHome();return;}
  const g=e.target.closest('[data-goto]');if(g){e.preventDefault();toggleMenu(false);const p=map.goto[+g.dataset.goto][1];leave();fade(()=>{player.teleport(p[0],p[1]);camera.position.copy(player.pos).add(new THREE.Vector3(0,30,-20));});return;}
  const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();toggleMenu(false);const go=a.dataset.go;if(go==='monsoon'){const o=()=>match.scr.lobby();if(map.id==='amazon')o();else travel('amazon',()=>setTimeout(o,1500));return;}
  if(MAPS[go]){if(map.id!==go)travel(go);}else if(go==='work')openWork();else if(go==='contact')openContact();else if(go==='ask')bot.open();else if(go==='passport')openPassport();
});
const linksHtml=l=>l&&l.length?`<div class="plinks">${l.map(([t,h])=>`<a href="${h}"${h.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)}</a>`).join('')}</div>`:'';
const panel=$('#panel');
function openContact(){$('#panel-body').innerHTML=`<h2>Say hello.</h2><a class="mail" href="mailto:bgautam@ethz.ch">bgautam@ethz.ch</a>${linksHtml([['GitHub','https://github.com/Bikalpa-gautam'],['LinkedIn','https://www.linkedin.com/in/bikalpa-gautam/'],['CV','cv.html']])}`;panel.classList.add('on');syncUi();}
$('#panel-close').onclick=()=>{panel.classList.remove('on');syncUi();};
/* ---------- to the other pages and back ---------- */
// work, lab and CV are places of their own; one comes back to the same spot, the same hour and the same music
function keepSpot(){if(!started||!map)return;try{const p=player.pos;sessionStorage.setItem('bg-back',JSON.stringify({m:map.id,x:p.x,y:p.y,z:p.z,yaw:player.yaw,cy:player.camYaw,cp:player.camPitch,h:hour,w:wx.W.kind,f:player.mode==='fly'?1:0,s:sfx.on?1:0}));}catch(e){}}
function visitPage(u){keepSpot();fade(()=>{location.href=u;},true);}
addEventListener('pagehide',keepSpot);
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href$=".html"]');if(!a||a.target||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();visitPage(a.getAttribute('href'));});
function openWork(i=-1){visitPage('work.html'+(i>=0?'#'+(i+1):''));}
const fmt=tz=>new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit'});
const fz=fmt('Europe/Zurich'),fp=fmt('Asia/Kathmandu');
setInterval(()=>{$('#t-zrh').textContent=fz.format(new Date());$('#t-pkr').textContent=fp.format(new Date());},1000);

/* ---------- travel and fades ---------- */
const hav=(a,b)=>{const r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*6371*Math.asin(Math.sqrt(x));};
// the route between the two places on a dotted map, drawn while the next place loads
let land=null;fetch('assets/world-land.json').then(r=>r.ok?r.json():null).then(j=>{land=j;}).catch(()=>{});
const LL={amazon:[-60.2,-3.1],alps:[7.75,46.02],zurich:[8.54,47.38],pokhara:[83.99,28.21],naya:[64.5,11.5]};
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
    g.fillStyle='rgba(255,240,222,.42)';const dr=Math.max(1.3,step*.2);for(let i=0;i<dots.length;i+=2){g.beginPath();g.arc(dots[i],dots[i+1],dr,0,7);g.fill();}
    g.strokeStyle='#ffb08a';g.lineWidth=2.5;g.beginPath();for(let i=0;i<=60;i++){const [x,y]=at(e*i/60);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    for(const [pt,on] of [[LL[from],1],[LL[to],e>.98]]){const [x,y]=P(...pt);g.fillStyle=on?'#ff8a5c':'rgba(255,240,222,.5)';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.strokeStyle='#f4efe6';g.lineWidth=2;g.stroke();}
    const [hx,hy]=at(e),[nx,ny]=at(Math.min(1,e+.01)),ang=Math.atan2(ny-hy,nx-hx);g.save();g.translate(hx,hy);g.rotate(ang+Math.PI/2);
    g.strokeStyle='#d9633b';g.lineWidth=5;g.lineCap='round';g.beginPath();g.arc(0,8,13,Math.PI*1.18,Math.PI*1.82);g.stroke();g.strokeStyle='#fff0de';g.lineWidth=1;g.beginPath();g.moveTo(-10,1);g.lineTo(0,14);g.lineTo(10,1);g.stroke();g.fillStyle='#fff0de';g.beginPath();g.arc(0,15,2.6,0,7);g.fill();g.restore();
    if(u<1&&$('#travel').classList.contains('on'))requestAnimationFrame(draw);})();
}
// the journey: a glider over the clouds (js/opening.js), the place behind an opening in the sky; at the end through the mist into it.
// Without that sky the route is drawn on a dotted map
let going=false;
function travel(id,after){
  if(building||brewing||going)return;going=true;if(match.on)match.leave(true);leave();{const e=$('#travel-pic'),m=new Image(),u=`assets/ui/${id}.webp?v=24`;e.classList.remove('in');m.onload=()=>{e.style.backgroundImage=`url(${u})`;e.classList.add('in');};m.src=u;}
  const t=$('#travel'),from=map.id,O=window.BGOpen,S=O&&O.sky&&!O.none&&O.sky(t,$('#travel-map'),{pal:id,trip:1,lv:O.lv});$('#travel-from').textContent=map.name;$('#travel-to').textContent=MAPS[id].name;$('#travel-km').textContent=Math.round(hav([...LL[map.id]].reverse(),[...LL[id]].reverse())).toLocaleString('en').replace(',',' ')+' km';
  const bar=$('#travel i b'),plain=()=>{t.classList.remove('sea');bar.style.transform='';routeMap(from,id,1500);};t.classList.remove('thin');t.classList.toggle('sea',!!S);t.dataset.to=id;bar.style.transform=S?'scaleX(0)':'';t.classList.add('on');if(S)S.fail=()=>{O.none=1;plain();};else plain();const live=()=>S&&S.alive,say=k=>{if(live()){S.p(k);bar.style.transform=`scaleX(${Math.min(1,k*1.04)})`;}};
  setTimeout(async()=>{try{await load(id,k=>say(.04+.72*k));}finally{going=false;}cloud();if(!after&&!still){titleT=0;title(0);if(id==='naya'){hour=SHOTS.naya.h;hourTarget=null;}dive(id==='naya'?17.1:undefined);}else if(id==='naya'&&!after){hour=17.1;hourTarget=null;}after&&after();going=true;
    brew(k=>say(.76+.24*k)).then(()=>{if(!live()){going=false;setTimeout(()=>t.classList.remove('on'),400);return;}
      S.dive(()=>{S.clear();t.classList.add('thin');t.classList.remove('on');if(swoop)swoop.t=0;going=false;calm(4);setTimeout(()=>{S.stop();if(t.classList.contains('on'))return;t.style.transition='none';t.classList.remove('thin','sea','flying');void t.offsetWidth;t.style.transition='';},1600);});});},850);
}
function fade(fn,stay){const f=$('#fade');f.classList.add('on');setTimeout(async()=>{await fn();setTimeout(()=>f.classList.remove('on'),stay?4000:250);},350);}

/* ---------- controls ---------- */
const typing=e=>e.target.closest&&e.target.closest('input,textarea');
const KON=['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'];let kon=0;
function act(){if(uiOpen||!started||builder.on)return;if(survive.held){survive.press(1);return;}if(survive.down())return;if(action.atGarage()&&target&&!phone.on){target.go();return;}if(target&&skiing.board){target.go();return;}if(fleet.cur||fleet.ride||fleet.zip){play.race&&play.quit();fleet.exit();return;}if(target)target.go();}
function fly(){if(fleet.zip||player.room)return;if(builder.on)buildMode(false);if(play.race)play.quit();if(fleet.cur||fleet.ride)fleet.exit(true);else player.toggleFly();sfx.whoosh();cue(player.mode==='fly'?'fly':null);}
// behind, further back, bonnet, film; whoever only rides along has no use for a bonnet
function nextCam(){const m=fleet.camMode,ride=!!fleet.ride;fleet.camMode=ride?(m===3?0:3):(m+1)%4;sfx.tick();}
// a friend on the passenger seat throws confetti
let popT=0;function confetti(x,y,z,sp=0,yaw=0){const C=[[1,.55,.3],[1,.3,.62],[.25,.88,1],[1,.85,.3],[.62,.45,1],[.35,.95,.6]];for(let i=0;i<46;i++){const c=C[i%6],a=Math.random()*6.28,q=1+Math.random()*3.4;puffs.add(x,y+.7,z,Math.cos(a)*q+Math.sin(yaw)*sp*.8,3.4+Math.random()*5,Math.sin(a)*q+Math.cos(yaw)*sp*.8,1.5+Math.random()*1.4,.13+Math.random()*.1,...c,1.6,0,1.3,4.2);}sfx.pop();}
function pop(){const n=performance.now();if(n-popT<650||!fleet.ride||!fleet.ride.f)return;popT=n;const q=player.pos;confetti(q.x,q.y+1,q.z,player.speed,player.yaw);net.send(['e','pop']);}
let honks=[];
function horn(){const v=fleet.cur,n0=performance.now();if(v){if(v.k.horn==='siren'){v.siren=!v.siren;}else if(v.k.horn)sfx.honk(v.k.horn==='bus'?'bus_'+map.id:v.k.horn);for(const w of ctx.people||[])if(w.x!==undefined&&Math.hypot(w.x-v.x,w.z-v.z)<11){w.hold=1.1;w.hop=.45;w.face=Math.atan2(v.x-w.x,v.z-w.z);}
    const n=performance.now();honks=honks.filter(t=>n-t<9000);honks.push(n);if(env.night>.6&&honks.length>3&&v.k.engine){honks=[];toast(LOCAL[map.id].hush);setTimeout(()=>say('ssh'),300);}}
  if(v&&v.k.pax)for(const f of net.F.values())if(f.here&&f.with<0&&!f.v&&Math.hypot(f.x-v.x,f.z-v.z)<34&&n0-(f.called||0)>6000){f.called=n0;net.send(['k',f.seat,'ride']);}
  if(!v&&!fleet.ride){sfx.honk('bike');for(const d of ctx.dogs)if(d.friend)d.jump=.7;}}
function nextRadio(){if(!sfx.on)sfx.toggle(true);action.venue=false;sfx.radio&&sfx.radio.loud(1);const n=sfx.nextStation();toast(n||'♪ –');syncDash();}
function nextWeather(){let k=wx.cycle();if(k==='snow'&&(map.id==='naya'||map.wild)){wx.set('clear');k='clear';}toast({clear:'Clear',rain:'Rain',storm:'Storm',snow:'Snow'}[k]);}
addEventListener('keydown',e=>{
  if(typing(e)||!started||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='enter'&&!e.repeat&&!phone.on&&!photo.on&&hunt.r&&hunt.r.over){e.preventDefault();hunt.again();return;}
  if(k==='escape'){if($('#mzl').classList.contains('on'))match.scr.shut();else if(phone.on)phone.toggle(false);else if($('#blocks').classList.contains('on'))closeBlocks();else if(builder.on)buildMode(false);else if(photo.on)photo.set(false);else if($('#polaroid').classList.contains('on'))$('#polaroid').classList.remove('on');else if($('#passport').classList.contains('on'))$('#pp-close').click();else if(atlas.classList.contains('on'))closeAtlas();else if(panel.classList.contains('on'))$('#panel-close').click();else if(play.race)play.quit();else if(play.pin&&!play.fare)play.clear();else toggleMenu(false);return;}
  if(!e.repeat){kon=k===KON[kon]?kon+1:k===KON[0]?1:0;if(kon===KON.length){kon=0;player.moon=!player.moon;toast(player.moon?'Moon':'Earth');sfx.chime(9);}}
  if(photo.on){if(k==='p')photo.set(false);else if(k===' '||k==='enter'){e.preventDefault();if(!e.repeat)photo.shoot();}else if(k==='l')photo.look();else keys.add(k);return;}
  if(k==='q'&&!e.repeat&&(builder.on)){$('#blocks').classList.contains('on')?closeBlocks():openBlocks();return;}
  if(k==='m'&&!e.repeat){if(builder.on)buildMode(false);toggleMenu();return;}
  if(uiOpen)return;
  if(k===' '&&!e.repeat)pop();if(k==='v')fleet.behind=true;keys.add(k);if([' ','arrowup','arrowdown','arrowleft','arrowright','tab'].includes(k))e.preventDefault();if(e.repeat)return;
  if(match.key(k,e))return;
  if(k==='g'){buildMode();return;}if(builder.on){if(/^[1-9]$/.test(k))builder.pick(+k-1);else if(k==='e')builder.place();return;}
  if(k==='z'&&survive.on&&survive.arm==='dart')survive.turn();else if(k==='f')fly();else if(k==='e'||k==='enter')act();else if(k==='h')horn();else if(k==='r')nextRadio();else if(k==='c'&&survive.on&&player.mode==='walk')survive.duck();else if(k==='c')nextCam();else if(survive.on&&/^[1-4]$/.test(k)){const a=ARMS[+k-1];survive.pick(a);arm();}else if(survive.on&&k==='q'){survive.cycle();arm();}else if(k==='p')photo.set(true);else if(k==='t')skipTime();else if(k==='n')nextWeather();else if(k==='j'){if(locked()&&!builder.on)document.exitPointerLock();phone.toggle();}else if(k==='k')skiing.toggle();else if(k==='tab'||k==='x')openAtlas();else if(k==='b')openPassport();
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(k);if(k==='v')fleet.behind=false;});addEventListener('blur',()=>{keys.clear();fleet.behind=false;});
let drag=null;
/* ---------- digging and building ---------- */
const locked=()=>document.pointerLockElement===canvas,lock=()=>{try{const r=canvas.requestPointerLock();r&&r.catch&&r.catch(()=>{});}catch(e){}};let moved=0,icons={},lockT=0;
const armed=()=>survive.on&&!!survive.arm&&!(builder&&builder.on);function arm(){if(touch)return;if(armed()&&!uiOpen)lock();else if(locked()&&!builder.on)document.exitPointerLock();}
function buildMode(v=!builder.on){if(v&&(uiOpen||play.race||survive.held))return;if(v&&(fleet.cur||fleet.ride||fleet.zip))fleet.exit();if(v&&player.mode==='fly')player.toggleFly();builder.toggle(v);if(builder.on&&!touch)lock();}
function onBuild(v){document.body.classList.toggle('build',v);$('#build-btn').setAttribute('aria-pressed',v);camera.near=v?.07:.4;camera.updateProjectionMatrix();keys.clear();if(v){if(!Object.keys(icons).length)icons=builder.thumbs(renderer);drawBar();cue('build');sfx.block('wood');player.ey=undefined;}else{builder.hold=0;if(locked())document.exitPointerLock();$('#blocks').classList.remove('on');syncUi();cue(null);camera.position.copy(player.pos).add(new THREE.Vector3(-Math.sin(player.camYaw)*3,2.6,-Math.cos(player.camYaw)*3));}}
function onPick(){drawBar();}
function drawBar(){$('#hotbar').innerHTML=builder.bar.map((q,i)=>`<button data-slot="${i}" class="${i===builder.slot?'on':''}" aria-label="${esc(q.replace('plan:',''))}"><img src="${icons[q]||''}" alt=""></button>`).join('')+`<button data-more aria-label="All blocks">${icon('grid')}</button>`;}
function openBlocks(){$('#blocks .plans').innerHTML=['villa','cabin','modern','chalet','nepal'].map(q=>PLANS.find(p=>p.id===q)).map(p=>`<button data-b="plan:${p.id}" aria-label="${p.id}"><img src="${icons['plan:'+p.id]}" alt=""></button>`).join('');$('#blocks .all').innerHTML=PALETTE.map(q=>`<button data-b="${q}" aria-label="${q}"><img src="${icons[q]||''}" alt=""></button>`).join('');$('#blocks').classList.add('on');if(locked())document.exitPointerLock();syncUi();}
function closeBlocks(){$('#blocks').classList.remove('on');syncUi();if(builder.on&&!touch)lock();}
$('#blocks').addEventListener('click',e=>{const q=e.target.closest('[data-b]');if(q){builder.assign(q.dataset.b);sfx.block('wood');closeBlocks();}else if(e.target.id==='blocks'||e.target.closest('.x'))closeBlocks();});
$('#hotbar').addEventListener('click',e=>{const q=e.target.closest('[data-slot]');if(e.target.closest('[data-more]')||q&&+q.dataset.slot===builder.slot)openBlocks();else if(q)builder.pick(+q.dataset.slot);});
$('#build-btn').onclick=()=>buildMode();for(const [id,k] of [['#dig-btn',1],['#place-btn',2]]){const q=$(id);q.addEventListener('pointerdown',()=>{builder.hold=k;});for(const e of ['pointerup','pointerleave','pointercancel'])q.addEventListener(e,()=>{builder.hold=0;});}
document.addEventListener('pointerlockchange',()=>{if(locked()&&!builder.on&&!armed()){document.exitPointerLock();return;}if(locked())lockT=1;else if(lockT){lockT=0;if(builder.on&&!$('#blocks').classList.contains('on'))buildMode(false);else if(armed()&&!uiOpen&&!builder.on)survive.pick(null);}});
document.addEventListener('mousemove',e=>{if(!locked()||!builder.on&&!armed())return;const zm=survive.zoom,mk=zm>1?.85/zm:survive.aiming?.6:1;survive.mv=Math.min(1,(survive.mv||0)+(Math.abs(e.movementX)+Math.abs(e.movementY))*.03);player.camYaw-=e.movementX*.0023*mk;fleet.dragT=0;player.camPitch=Math.max(builder.on?-1.5:-.7,Math.min(1.5,player.camPitch+e.movementY*.0023*mk));});
canvas.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('mouseup',e=>{if(!touch){builder.hold=0;survive.release(e.button===2?2:1);}});
canvas.addEventListener('pointerdown',e=>{moved=0;if(builder.on&&locked()){builder.hold=e.button===2?2:1;return;}if(armed()&&!touch&&locked())return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
// a second mouse button only counts as a press of its own here, not as a new pointer
canvas.addEventListener('mousedown',e=>{if(touch||!armed()||uiOpen)return;const b=e.button===2?2:1;if(locked()){survive.press(b);return;}lock();setTimeout(()=>{if(!locked()&&armed()&&!uiOpen)survive.press(b);},140);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  {const zm=survive.zoom;if(zm>1){player.camYaw-=dx*.005/zm*1.3;player.camPitch=Math.max(-.7,Math.min(1.3,player.camPitch+dy*.004/zm*1.3));moved+=9;return;}}player.camYaw-=dx*.005;player.camPitch=Math.max(builder.on?-1.5:photo.on||player.room?-.5:-.12,Math.min(builder.on?1.5:1.3,player.camPitch+dy*.004));fleet.dragT=0;moved+=Math.abs(dx)+Math.abs(dy);});
canvas.addEventListener('pointerup',e=>{drag=null;if(builder.on&&!locked()&&!touch&&moved<6){if(e.button===2)builder.place();else builder.dig();}});
canvas.addEventListener('wheel',e=>{if(survive.on&&survive.arm==='dart'&&survive.aiming){if(performance.now()-(survive.wh||0)>170){survive.wh=performance.now();survive.turn(e.deltaY>0?-1:1);}}else if(builder.on)builder.pick(builder.slot+(e.deltaY>0?1:-1));else if(photo.on)photo.d=Math.max(1.6,Math.min(70,photo.d*(1+e.deltaY*.0011)));else player.camDist=Math.max(5,Math.min(30,player.camDist+e.deltaY*.012));if(e.ctrlKey)e.preventDefault();},{passive:false});
canvas.addEventListener('pointercancel',()=>{drag=null;});
/* the page itself stays unzoomed; see touch-action in world.css */
{const V=window.visualViewport,H=document.documentElement,on=()=>H.classList.toggle('zoomed',!!V&&H.clientWidth/V.width>1.03);if(V){V.addEventListener('resize',on);on();}addEventListener('gesturestart',e=>{if(!H.classList.contains('zoomed'))e.preventDefault();},{passive:false});}
const stick=$('#stick'),knob=$('#stick i');let sv=null;
stick.addEventListener('pointerdown',e=>{sv=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(sv===e.pointerId)moveStick(e);});
const endStick=()=>{sv=null;input.tx=input.ty=0;knob.style.transform='';};stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
function moveStick(e){const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.min(1,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);
  input.tx=Math.cos(a)*l;input.ty=-Math.sin(a)*l;input.stick=1;knob.style.transform=`translate(${Math.cos(a)*l*34}px,${Math.sin(a)*l*34}px)`;}
$('#jump-btn').addEventListener('pointerdown',()=>{input.tjump=true;pop();});$('#jump-btn').addEventListener('pointerup',()=>{input.tjump=false;});$('#jump-btn').addEventListener('pointerleave',()=>{input.tjump=false;});
$('#cam-btn').onclick=nextCam;
// pedals: the right thumb gives gas and brakes, the stick only steers
for(const [id,k] of [['#gas-btn','gas'],['#brk-btn','brk']]){const q=$(id);q.addEventListener('pointerdown',e=>{input[k]=1;input.feet=1;q.classList.add('on');try{q.setPointerCapture(e.pointerId);}catch(x){}});for(const e of ['pointerup','pointercancel','lostpointercapture'])q.addEventListener(e,()=>{input[k]=0;q.classList.remove('on');});}
$('#fly-btn').onclick=fly;$('#act').onclick=act;$('#horn-btn').onclick=horn;$('#radio-btn').onclick=nextRadio;
const nb=$('#nos-btn');nb.addEventListener('pointerdown',()=>{input.tdown=true;});for(const e of ['pointerup','pointerleave','pointercancel'])nb.addEventListener(e,()=>{input.tdown=false;});
const dn=$('#down-btn');dn.addEventListener('pointerdown',()=>{input.tdown=true;});for(const e of ['pointerup','pointerleave','pointercancel'])dn.addEventListener(e,()=>{input.tdown=false;});
function skipTime(){const night=env.night>.5;hourTarget=night?(hour<9?9:33):(hour<21?21.5:45.5);}

/* ---------- the wild: strength, being seen, tools ---------- */
function armsUi(){const E=$('#eye'),hp=$('#hp .v'),hb=$('#hp'),A=$('#arms'),hurt=$('#hurt'),G=$('#grip'),hit=$('#hit-btn');A.innerHTML=ARMS.map((k,i)=>`<button data-a="${k}" aria-label="${{blade:'Machete',bow:'Bow',dart:'Rifle',torch:'Torch'}[k]}">${icon(k)}<kbd>${i+1}</kbd><em></em></button>`).join('')+`<button class="zm" data-zm aria-label="Scope"><kbd>Z</kbd><b></b></button><button class="bg" data-shop aria-label="Shop">${icon('bag')}</button>`;
  let hx=0,hy=0;const ui={touch,aimHold:0,arms(S){for(const b of A.children){const k=b.dataset.a;if(!k)continue;b.classList.toggle('on',S.arm===k);b.lastChild.textContent=k in S.stock?S.stock[k]:'';b.classList.toggle('low',k in S.stock&&S.stock[k]<4);}const zt=S.scope?S.scope+'×':'1×';A.querySelector('[data-zm] b').textContent=zt;$('#scope-btn').textContent=zt;document.body.classList.toggle('rifle',S.arm==='dart');if(S.arm==='dart'&&ui.had!=='dart'&&started){const n=progress.n;if((n.tip=n.tip||0)<2){n.tip++;keep();setTimeout(()=>toast(touch?'Hold to aim, let go to shoot':'Right click to aim, Z for the next scope'),500);}}ui.had=S.arm;document.body.classList.toggle('armed',!!S.arm);document.body.classList.toggle('aims',!!S.arm&&S.far);document.body.classList.toggle('ducks',!!S.crouch);$('#arm-btn').innerHTML=icon(S.arm||'blade')+(S.arm in S.stock?`<em>${S.stock[S.arm]}</em>`:'');$('#arm-btn').classList.toggle('on',!!S.arm);$('#hide-btn').classList.toggle('on',!!S.crouch);},
    show(S){hp.style.strokeDashoffset=100-S.hp;hb.classList.toggle('low',S.hp<35);hb.classList.toggle('sick',S.poison>0);hb.classList.toggle('full',S.hp>=100&&!S.hl);E.style.setProperty('--v',Math.min(1,S.vis).toFixed(2));E.classList.toggle('seen',S.hl===1);E.classList.toggle('hunt',S.hl===2);hurt.style.opacity=Math.max(S.flash||0,S.hp<35?(35-S.hp)/60:0,S.poison>0?.22:0);hurt.classList.toggle('sick',S.poison>0&&!(S.flash>.2));},
    mark(){const c=$('#cross');c.classList.remove('hit');void c.offsetWidth;c.classList.add('hit');},lock(v){$('#cross').classList.toggle('lock',v);$('#scope').classList.toggle('lock',v);},scoped(z){document.body.classList.toggle('scoped',z>1);$('#scope').dataset.z=z;if(z>1)sfx.block('stone');},empty(k){if(performance.now()-(ui.et||0)<9000){return;}ui.et=performance.now();if(touch)note(k==='bow'?'No arrows left':'No bullets left','Open the shop',shop);else toast(k==='bow'?'No arrows left':'No bullets left');$('[data-shop]').classList.add('call');setTimeout(()=>$('[data-shop]').classList.remove('call'),6000);},grip(v){G.classList.toggle('on',v);if(v)gripAt0();},gripAt(k){G.style.setProperty('--k',Math.min(1,k));},sleep(f){fade(f);}};const gripAt0=()=>G.style.setProperty('--k',0);
  A.addEventListener('click',e=>{if(e.target.closest('[data-shop]')){shop();return;}if(e.target.closest('[data-zm]')){survive.turn();arm();return;}const b=e.target.closest('[data-a]');if(b){survive.pick(b.dataset.a);arm();}});G.addEventListener('pointerdown',e=>{e.preventDefault();survive.press(1);});$('#arm-btn').addEventListener('click',()=>survive.cycle());$('#scope-btn').addEventListener('click',()=>survive.turn());$('#hide-btn').addEventListener('click',()=>survive.duck());
  hit.addEventListener('pointerdown',e=>{try{hit.setPointerCapture(e.pointerId);}catch(x){}hit.classList.add('on');if(survive.far){ui.aimHold=1;clearTimeout(ui.at);clearTimeout(ui.off);ui.at=setTimeout(()=>{if(ui.aimHold)ui.aimHold=2;},240);hx=e.clientX;hy=e.clientY;}else survive.press(1);});hit.addEventListener('pointermove',e=>{if(!ui.aimHold)return;const dx=e.clientX-hx,dy=e.clientY-hy,z=survive.zoom,m=z>1?1.2/z:.8;hx=e.clientX;hy=e.clientY;player.camYaw-=dx*.005*m;player.camPitch=Math.max(-.7,Math.min(1.3,player.camPitch+dy*.004*m));survive.mv=Math.min(1,(survive.mv||0)+(Math.abs(dx)+Math.abs(dy))*.04);});for(const n of ['pointerup','pointercancel'])hit.addEventListener(n,e=>{hit.classList.remove('on');clearTimeout(ui.at);if(ui.aimHold){if(n==='pointerup')survive.press(1);ui.off=setTimeout(()=>{ui.aimHold=0;},450);}void e;});return ui;}
// the shop: on the phone, or at the trader's table by the river station
function shop(){shop.arm=survive.arm;if(locked()&&!builder.on)document.exitPointerLock();if(!phone.on)phone.toggle(true);phone.go('shop');}
function aimShow(){$('#aim-btn').setAttribute('aria-checked',progress.n.aim!==0);}$('#aim-btn').onclick=()=>{progress.n.aim=progress.n.aim===0?1:0;keep();aimShow();};
/* ---------- what the screen says, briefly ---------- */
const KEYS_={mz:[['Right-click','scope'],['R','bullet'],['C','eye'],['E','hand'],['Z','scope'],['Tab','pin']],wild:[['1 2 3 4','blade'],['Z','scope'],['C','eye'],['E','tree'],['G','shovel'],['Shift','flame']],build:[['Click','shovel'],['E','cube'],['Q','grid'],['G','out']],snow:[['K','ski'],['W A S D','move'],['Space','jump'],['E','hand']],walk:[['W A S D','move'],['Space','jump'],['E','hand'],['F','wing'],['G','cube'],['J','phone']],ground:[['W A S D','wheel'],['Space','brake'],['Shift','flame'],['C','cine'],['R','note'],['E','out']],plane:[['W S','up'],['A D','wheel'],['Space','up'],['Shift','down'],['E','out']],hop:[['W A S D','move'],['Space','jump'],['H','horn'],['E','out']],ski:[['A D','ski'],['Space','jump'],['Shift','hand'],['K','grid'],['E','out']],lift:[['E','out']],boat:[['W A S D','wheel'],['H','horn'],['R','note'],['E','out']],heli:[['W A S D','move'],['Space','up'],['Shift','down'],['F','wing'],['E','out']],balloon:[['Space','flame'],['Shift','down'],['F','wing'],['E','out']],ride:[['C','cine'],['F','wing'],['E','out']],friend:[['C','cine'],['Space','pop'],['F','wing'],['E','out']],zip:[],fly:[['W A S D','wing'],['Space','up'],['Shift','down'],['F','out']]};
let cueT=0;
function cue(k){if(k==='walk'&&map&&map.wild)k='wild';const c=$('#cue');clearTimeout(cueT);if(!k||touch||!KEYS_[k]||!KEYS_[k].length){c.classList.remove('on');return;}
  {const n=progress.n.cue||(progress.n.cue={});if((n[k]=(n[k]||0)+1)>3||play.race){c.classList.remove('on');return;}}
  c.innerHTML=KEYS_[k].map(([q,i])=>`<span class="keys">${q.split(' ').map(x=>`<kbd${x.length>1?' class="wide"':''}>${x}</kbd>`).join('')}${icon(i)}</span>`).join('');c.classList.add('on');cueT=setTimeout(()=>c.classList.remove('on'),k==='walk'||k==='wild'?9000:6500);}
let toastT=0;function toast(t){const e=$('#toast');clearTimeout(toastT);if(!t){e.classList.remove('on');return;}e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');toastT=setTimeout(()=>e.classList.remove('on'),2600);}
function onEnter(name){const v=fleet.cur,k=v&&v.k;cue(!v?(name==='zip'||name==='friend'?name:'ride'):k.ski?'ski':k.hop?'hop':k.type);if(k&&k.engine&&sfx.on)setTimeout(()=>{if(fleet.cur===v){const s=sfx.radioOn();if(s)toast(s);syncDash();}},900);fleet.dragT=v||name==='friend'?.8:0;if(fleet.ride&&(fleet.camMode===2||fleet.camMode===1))fleet.camMode=0;input.feet=0;sfx.whoosh();syncDash();}
function onExit(){sfx.radioOff();input.gas=input.brk=0;action.slow=1;cue(null);syncDash();camera.fov=60;camera.updateProjectionMatrix();}
function syncDash(){const v=fleet.cur;document.body.dataset.seat=v?v.k.ski?'ski':v.k.type:fleet.ride?fleet.ride.f?'friend':'ride':'';$('#radio-btn').classList.toggle('live',!!sfx.station);document.body.classList.toggle('car',!!(v&&(v.k.car||v.k.two&&v.k.engine)));}
let spT=0;function dash(dt){const v=fleet.cur||player.host,f=player.mode==='fly',on=!!(v||f||fleet.zip||fleet.ride&&fleet.ride.k!=='tree');{const film=fleet.camMode===3&&!!(fleet.cur||fleet.ride);if(film!==dash.film){dash.film=film;document.body.classList.toggle('film',film);}}$('#dash').classList.toggle('on',on&&!photo.on);$('#minimap-btn').classList.toggle('go',on);if(!on||(spT-=dt)>0)return;spT=.09;{const q=f?Math.hypot(player.vel.x,player.vel.z):player.speed;$('#spd').textContent=Math.round(q*3.6);$('#minimap-btn').style.setProperty('--v',Math.min(1,q/(f?22:v&&v.k.max?v.k.max*1.12:30)).toFixed(3));}const a=f||v&&(v.k.type==='heli'||v.k.type==='balloon');$('#alt').textContent=a?Math.max(0,Math.round(player.pos.y-Math.max(0,map.height(player.pos.x,player.pos.z))))+' m':'';}
/* ---------- money, stars, drift: said once, then gone ---------- */
let cashT=0,cashV=null;function cashUp(n,why,big){const e=$('#cash');cashV??=action.cash-n;const from=cashV,to=action.cash,t0=performance.now();e.classList.toggle('minus',n<0);e.querySelector('i').textContent=(n<0?'−$':'+$')+Math.abs(n).toLocaleString('en');e.querySelector('em').textContent=why||'';e.classList.remove('pop');void e.offsetWidth;e.classList.add('on','pop');(function f(){const u=Math.min(1,(performance.now()-t0)/700);cashV=Math.round(from+(to-from)*(1-(1-u)**3));e.querySelector('b').textContent='$'+cashV.toLocaleString('en');if(u<1)requestAnimationFrame(f);})();if(n>0)sfx.coin();if(big)sfx.chime(5);clearTimeout(cashT);cashT=setTimeout(()=>e.classList.remove('on'),big?4200:2600);cloud();}
function showStars(n){const e=$('#stars');e.innerHTML=[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}">${icon('star')}</i>`).join('');e.classList.toggle('on',n>0);e.classList.remove('hide');}
let drV=0;function drifting(n){if(n===drV)return;drV=n;const e=$('#drift');if(n)e.textContent=n;e.classList.toggle('on',n>0);}
function busted(){const e=$('#busted');e.classList.add('on');sfx.chime(-9);setTimeout(()=>{if(fleet.cur){fleet.cur.vx=fleet.cur.vz=0;fleet.exit();}if(player.mode==='fly')player.toggleFly();const s=map.id==='naya'?[-34,-52]:map.spawn;player.teleport(s[0],s[1]);camera.position.copy(player.pos).add(new THREE.Vector3(0,9,-9));setTimeout(()=>e.classList.remove('on'),500);},1700);}
function task(on){$('#task').classList.toggle('on',on);if(!on)$('#count').classList.remove('on');}
let ckT='';function raceClock(t,i,n,best){const s=time(t)+'|'+i;if(s===ckT)return;ckT=s;$('#task b').textContent=time(t);$('#task i').textContent=i<0?'':`${i} / ${n}`;$('#task em').textContent=best&&i>=0?time(best):'';}
function count(n){const c=$('#count');c.textContent=n||'Go';c.classList.remove('on');void c.offsetWidth;c.classList.add('on');}
const MED=['#e2b13c','#b9c0c9','#c07a4a'];
function medal(m,t,best,rec){const e=$('#medal');e.style.setProperty('--m',m>=0?MED[m]:'#767b8a');e.querySelector('b').textContent=time(t);e.querySelector('i').textContent=best?(rec?'−'+(best-t).toFixed(1):'+'+(t-best).toFixed(1)):'';e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
function paid(){action.pay(28+Math.random()*50,'Fare',true);}
// a stamp lands on the screen the first time you reach a place
function stampSvg(q,id,on=true,u=on?'':'p'){const hk=(q.name.length*7+q.name.charCodeAt(1))%5,hue=on?['#b8432f','#2f5f94','#3a7a55','#8a5a2f','#7a4a86'][hk]:'currentColor';return `<svg viewBox="0 0 200 200" style="color:${hue};--lt:${['#ffab86','#a8d8ff','#a6e6c4','#f7d58c','#e6bcf6'][hk]};--r:${((q.name.charCodeAt(0)*13)%17)-8}deg"><defs><path id="a-${u}${id}-${q.id}" d="M 28,100 A 72,72 0 0 1 172,100"/><path id="b-${u}${id}-${q.id}" d="M 18,100 A 82,82 0 0 0 182,100"/></defs><g fill="none" stroke="currentColor"><circle cx="100" cy="100" r="95" stroke-width="4"/><circle cx="100" cy="100" r="60" stroke-width="2.5"/><g transform="translate(64 62) scale(1.5)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${STAMP[q.id]||STAMP.home}"/></g></g><g fill="currentColor" style="font:400 ${q.name.length>14?21:26}px var(--serif)"><text><textPath href="#a-${u}${id}-${q.id}" startOffset="50%" text-anchor="middle">${esc(q.name)}</textPath></text><text><textPath href="#b-${u}${id}-${q.id}" startOffset="50%" text-anchor="middle">${LOCAL[id].land}</textPath></text></g></svg>`;}
function stampIn(q){const e=$('#stamp');e.innerHTML=stampSvg(q,map.id);e.classList.remove('on');void e.offsetWidth;e.classList.add('on');setTimeout(()=>sfx.stamp(),260);}
/* ---------- passport ---------- */
const pp=$('#passport');
function openPassport(){const S=progress,all=[...Object.values(MAPS)].reduce((n,m)=>n+m.places.length,0)+RACES.length+WORK.length,got=Object.keys(S.v).length+RACES.filter(r=>S.r[r.id]).length+Object.keys(S.b).length;
  const page=m=>`<section><h2>${m.name}</h2><div class="stamps">${m.places.map(q=>`<div class="${S.v[m.id+'.'+q.id]?'got':''}">${stampSvg(q,m.id,!!S.v[m.id+'.'+q.id])}</div>`).join('')}</div><ul class="races">${RACES.filter(r=>r.map===m.id).map(r=>{const t=S.r[r.id],k=t?r.medals.findIndex(x=>t<=x):-1;return `<li><button data-race="${r.id}">${icon({fly:'wing',roadster:'car',super:'car',muscle:'car',plane:'plane',jetski:'boat',moto:'moto',boat:'boat',ski:'ski',heli:'heli'}[r.kind])}<b>${esc(r.name)}</b><em style="--m:${k>=0?MED[k]:'transparent'}">${t?time(t):time(r.medals[0])}</em></button></li>`;}).join('')}</ul></section>`;
  $('#pp-body').innerHTML=`<div class="pp-sheets">${WORK.map((w,i)=>`<button data-sheet="${i}" class="${S.b[i]?'got':''}" aria-label="${S.b[i]?esc(w.t):'Not found yet'}">${icon('sheet')}<span>${S.b[i]?esc(w.t):'?'}</span></button>`).join('')}</div>${Object.values(MAPS).map(page).join('')}`;$('#pp-n').textContent=Math.round(got/all*100)+'%';pp.classList.add('on');syncUi();}
$('#pp-close').onclick=()=>{pp.classList.remove('on');syncUi();};
pp.addEventListener('click',e=>{const s=e.target.closest('[data-sheet].got');if(s){openWork(+s.dataset.sheet);return;}const r=e.target.closest('[data-race]');if(r){const q=RACES.find(x=>x.id===r.dataset.race),go=()=>{const s=play.starts.find(x=>x.r===q);leave();player.teleport(s.x,s.z-1.2,0);play.begin(s);camera.position.copy(player.pos).add(new THREE.Vector3(0,14,-10));};pp.classList.remove('on');syncUi();if(map.id!==q.map)travel(q.map,go);else fade(go);}});
/* ---------- photo mode ---------- */
const photo={on:false,d:9,o:new THREE.Vector3(),want:0,
  set(v){this.on=v;document.body.classList.toggle('photo',v);keys.clear();if(v){this.d=fleet.cur?fleet.cur.k.cam[0]:9;this.o.set(0,0,0);}else{fx.look=this.keep||0;$('#polaroid').classList.remove('on');}syncUi();cue(null);},
  look(){fx.look=(fx.look+1)%LOOKS.length;this.keep=0;$('#look-btn').dataset.look=LOOKS[fx.look];sfx.shutter();},
  shoot(){this.want=1;},
  move(dt){const c=player.camYaw,f=keys.has('shift')?18:7,x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+(input.tx||0),y=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+(input.ty||0),u=(keys.has('q')?-1:0)+(keys.has('e')?1:0);
    this.o.x+=(Math.sin(c)*y-Math.cos(c)*x)*f*dt;this.o.z+=(Math.cos(c)*y+Math.sin(c)*x)*f*dt;this.o.y+=u*f*dt;this.o.clampLength(0,60);const p=player.camPitch,k=Math.cos(p),X=player.pos.x+this.o.x,Y=player.pos.y+1.4+this.o.y,Z=player.pos.z+this.o.z;camera.position.set(X-Math.sin(c)*k*this.d,Y+Math.sin(p)*this.d,Z-Math.cos(c)*k*this.d);const g=Math.max(-.2,map.height(camera.position.x,camera.position.z))+.35;if(camera.position.y<g)camera.position.y=g;camera.lookAt(X,Y,Z);}};
function develop(o={}){ // the frame that was just drawn, on a card
  const w=renderer.domElement.width,h=renderer.domElement.height,W=1600,H=Math.round(W*h/w),b=o.fine?0:44,c=document.createElement('canvas'),m=o.fine?0:150;c.width=W+b*2;c.height=H+b+(m||b);const g=c.getContext('2d');g.fillStyle='#f8f5ee';g.fillRect(0,0,c.width,c.height);if(o.fine)g.filter='grayscale(1) contrast(1.35) brightness(1.1)';g.drawImage(renderer.domElement,b,b,W,H);g.filter='none';
  if(!o.fine){g.fillStyle='#1d2230';g.font='italic 400 66px "Instrument Serif",serif';g.textBaseline='middle';g.fillText(nearName,b+6,H+b+74);g.textAlign='right';g.font='400 54px "Instrument Serif",serif';g.fillStyle='#767b8a';g.fillText('bikalpagautam.com.np',b+W-6,H+b+76);}return c;}
function card(c,html,save){const e=$('#polaroid');e.querySelector('div').innerHTML='';c.className='pic';e.querySelector('div').append(c);e.querySelector('p').innerHTML=html;const a=e.querySelector('a');a.hidden=!save;if(save)c.toBlob(b=>{if(a.href.startsWith('blob:'))URL.revokeObjectURL(a.href);a.href=URL.createObjectURL(b);a.download=nearName.replace(/[^\p{L}\p{N}]+/gu,'-')+'.png';},'image/png');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}
$('#polaroid button').onclick=()=>$('#polaroid').classList.remove('on');$('#shoot-btn').onclick=()=>photo.shoot();$('#look-btn').onclick=()=>photo.look();$('#photo-close').onclick=()=>photo.set(false);
const blink=()=>{const f=$('#flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');};
// caught: the box takes its own picture from where it stands
let caught=null;function radars(dt){const v=fleet.cur;for(const r of ctx.radars){r.cool-=dt;if(r.cool>0||!v||!v.k.engine||v.k.type!=='ground'||play.race)continue;const k=player.speed*3.6;if(k>r.limit+4&&Math.hypot(v.x-r.x,v.z-r.z)<13){r.cool=25;caught={r,k:Math.round(k)-3,v};}}}
function fine(){const {r,k,v}=caught;caught=null;const keep=[camera.position.clone(),camera.quaternion.clone(),camera.fov];camera.position.set(r.x,r.y,r.z);camera.fov=Math.max(16,Math.min(50,300/Math.hypot(v.x-r.x,v.z-r.z)));camera.updateProjectionMatrix();camera.lookAt(v.x,v.y+.8,v.z);renderer.setRenderTarget(null);renderer.render(scene,camera);const c=develop({fine:1});camera.position.copy(keep[0]);camera.quaternion.copy(keep[1]);camera.fov=keep[2];camera.updateProjectionMatrix();
  const o=k-r.limit;blink();sfx.shutter();setTimeout(()=>card(c,`<b>${k} km/h</b><i>${o<=5?'CHF 40.–':o<=10?'CHF 120.–':o<=15?'CHF 250.–':'Führerausweis, bitte.'}</i>`,false),650);setTimeout(()=>{if(!photo.on)$('#polaroid').classList.remove('on');},5600);}
/* ---------- the real place, right now ---------- */
async function now(id){toggleMenu(false);const go=async()=>{const [h,m]=(id==='zurich'?fz:fp).format(new Date()).split(':').map(Number);hourTarget=null;hour=h+m/60;try{const w=await wx.real(map);wx.set(w.k);toast(`${map.name}, ${w.t}°`);}catch(e){toast(map.name);}};if(map.id!==id)travel(id,go);else go();}
document.querySelectorAll('[data-now]').forEach(b=>b.onclick=()=>now(b.dataset.now));
player.onStep=()=>{sfx.step();const s=SEASON.snow.value*(map.snowy?1:0);if(s>.4&&player.onGround&&!player.onPlat){const y=player.yaw,k=(player.ft=-(player.ft||1)),x=player.pos.x+Math.cos(y)*.16*k,z=player.pos.z-Math.sin(y)*.16*k;if(!(ctx.surf(x,z)===2)){const t=fleet.tr;t.lift_('f'+k);t.mark('f'+k,x-Math.sin(y)*.17,fleet.gh(x,z,player.pos.y+1),z-Math.cos(y)*.17,Math.cos(y)*.085,-Math.sin(y)*.085,.6,.67,.79,.8,70);t.mark('f'+k,x+Math.sin(y)*.17,fleet.gh(x,z,player.pos.y+1),z+Math.cos(y)*.17,Math.cos(y)*.085,-Math.sin(y)*.085,.6,.67,.79,.8,70);}}};
player.onBump=p=>sfx.thud(p*.6);player.onSplash=()=>{sfx.splash();for(let i=0;i<24;i++)puffs.add(player.pos.x,.1,player.pos.z,(Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5,.8,.22,.92,.97,1,.8,.3,1,9);};
$('#sound-btn').onclick=()=>sfx.toggle();
// a controller works too: left stick and triggers to go, right stick to look
function pad(){const g=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(!g)return null;const z=v=>Math.abs(v)<.16?0:v,b=i=>g.buttons[i]&&g.buttons[i].pressed,q=pad.q||(pad.q={}),hit=(i,f)=>{const n=b(i);if(n&&!q[i])f();q[i]=n;};const rx=z(g.axes[2]||0),ry=z(g.axes[3]||0);if(rx||ry){player.camYaw-=rx*.045;player.camPitch=Math.max(-.12,Math.min(1.3,player.camPitch+ry*.03));fleet.dragT=0;}
  hit(3,act);hit(2,horn);hit(1,fly);hit(5,nextRadio);hit(9,()=>toggleMenu());hit(8,()=>atlas.classList.contains('on')?closeAtlas():openAtlas());hit(11,nextCam);const t=(g.buttons[7]?.value||0)-(g.buttons[6]?.value||0);return {x:z(g.axes[0]||0),y:fleet.cur&&fleet.cur.k.type!=='heli'&&t?t:-z(g.axes[1]||0),jump:b(0),run:b(4)||(!fleet.cur&&b(10))||(fleet.cur&&fleet.cur.k.type==='heli'&&b(6))};}

// a bed of one's own: sleep until morning
function bedNear(){const V=builder.vox;if(!V.any)return null;const p=player.pos,X=Math.floor(p.x),Y=Math.floor(p.y+.1),Z=Math.floor(p.z);for(let x=X-2;x<=X+2;x++)for(let z=Z-2;z<=Z+2;z++){const v=V.at(x,Y,z);if(v>0&&BL[v&63].bed&&Math.hypot(x+.5-p.x,z+.5-p.z)<2.3)return {x:x+.5,y:Y+1.5,z:z+.5,go(){fade(()=>{hourTarget=null;hour=7.2;sfx.chime(1);toast(LOCAL[map.id].morning);});}};}return null;}
/* ---------- the title: the place itself under a slow camera; whoever starts is carried down to the player ---------- */
// where the camera stands, what it looks at, how wide, how far it drifts, the hour; tall screens have their own framing
const SHOTS={amazon:{h:17.2,p:[250,17,96],t:[-300,30,-330],f:56,d:[10,3,4],tall:{t:[-260,64,-330],f:66}},alps:{h:16.4,p:[70,60,560],t:[190,330,-900],f:52,d:[8,4,-14],tall:{t:[250,420,-1100],f:64}},naya:{h:17.66,p:[545,15,40],t:[0,128,-62],f:50,d:[4,3,52],tall:{p:[600,15,10],t:[-20,104,-92],f:58}},zurich:{h:17.15,p:[40,13,122],t:[31,54,-200],f:50,d:[5,2,-9],tall:{t:[34,74,-200],f:62}},pokhara:{h:17.1,p:[0,12,128],t:[6,170,-420],f:60,d:[14,2,-6],tall:{t:[6,150,-420],f:72}}};
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let titleT=0,swoop=null;const camB=new THREE.PerspectiveCamera();
function title(dt){titleT+=dt;const Q=SHOTS[map.id],q=innerWidth<innerHeight*.9?{...Q,...Q.tall}:Q,a=still?0:Math.sin(titleT*.05),[x,y,z]=q.p,[dx,dy,dz]=q.d;camera.position.set(x+dx*a,y+dy*(still?0:Math.sin(titleT*.083)*.5+.5),z+dz*a);camera.lookAt(q.t[0]+dx*a*.3,q.t[1],q.t[2]+dz*a*.55);if(camera.fov!==q.f){camera.fov=q.f;camera.updateProjectionMatrix();}
  const g=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(g&&document.querySelector('#gate.ready')&&(g.buttons[0]?.pressed||g.buttons[9]?.pressed))begin(true);}
function dive(to){const c=player.camYaw,p=player.camPitch;camB.position.copy(player.pos).add(new THREE.Vector3(-Math.sin(c)*8.5,1.45+Math.sin(p)*8.5,-Math.cos(c)*8.5));swoop={t:0,p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov,h:to===undefined?null:hour,to};document.body.classList.add('landing');}
function descend(dt){const s=swoop;s.t=Math.min(1,s.t+dt/3.3);player.camera(camB,dt);const u=s.t,e=u<.5?4*u*u*u:1-(-2*u+2)**3/2;camera.position.lerpVectors(s.p,camB.position,e);camera.position.y+=Math.sin(Math.PI*e)*(map.id==='naya'?34:18);camera.quaternion.slerpQuaternions(s.q,camB.quaternion,ss(0,1,e));camera.fov=mix(s.f,60,e);camera.updateProjectionMatrix();if(s.h!==null)hour=mix(s.h,s.to,e);if(u>=1){swoop=null;intro=0;document.body.classList.remove('landing');if(!touch)cue('walk');}}
/* ---------- loop ---------- */
const lookAt=new THREE.Vector3(),chip=$('#act'),v3=new THREE.Vector3(),shown=new Map();let target=null,tT=0,simT=0,spd=0,lastH=0;
function step(dt){ // everything that moves
  simT+=dt;const t=env.t=simT;EYE.copy(camera.position);
  if(hourTarget!==null){hour+=Math.min(hourTarget-hour,dt*7);if(hourTarget-hour<.01){hour=hourTarget%24;hourTarget=null;}}else if(started&&!swoop)hour=(hour+dt*(env.night>.5?1/24:1/50)*(match.on?.18:1))%24;
  wx.update(dt,t,camera,env,map);adjust(dt);lightAt(hour%24);windAt(t);
  if(started&&xmas()&&lastH>23&&hour<1)play.festival(...(map.id==='zurich'?[70,46,150]:map.id==='naya'?[260,40,-40]:[20,46,40]));lastH=hour;
  const kb=k=>keys.has(k),g=started?pad():null;
  input.x=uiOpen||swoop?0:(kb('d')||kb('arrowright')?1:0)-(kb('a')||kb('arrowleft')?1:0)+(input.tx||0)+(g?g.x:0);input.y=uiOpen||swoop?0:(kb('w')||kb('arrowup')?1:0)-(kb('s')||kb('arrowdown')?1:0)+(input.ty||0)+(g?g.y:0);
  input.x=Math.max(-1,Math.min(1,input.x));input.y=Math.max(-1,Math.min(1,input.y));input.ana=!!(g&&(g.x||g.y))||!!input.tx;
  if(touch&&fleet.cur&&!fleet.cur.k.ski&&/ground|boat/.test(fleet.cur.k.type)&&!uiOpen){const a=input.ty||0,x=input.tx||0;input.x=Math.sign(x)*Math.pow(Math.min(1,Math.abs(x)*1.08),1.5);input.y=input.brk?-1:input.gas?1:input.feet?0:a>.45?1:a<-.45?-1:0;}
  input.run=!uiOpen&&(kb('shift')||!!input.tdown||!!(g&&g.run));input.jump=!uiOpen&&(kb(' ')||!!input.tjump||!!(g&&g.jump));
  {const inn=!!hall&&player.mode==='walk'&&hall.within(player.pos);if(inn!==!!player.room){player.room=inn?q=>hall.room(q):null;if(inn&&player.camDist>7){player.wide=player.camDist;player.camDist=6;}else if(!inn&&player.wide){player.camDist=player.wide;player.wide=0;}if(!builder.on){camera.near=inn?.12:.4;camera.updateProjectionMatrix();}}
    wx.W.roof=inn||builder.vox.any&&player.mode==='walk'&&builder.vox.covered(player.pos.x,player.pos.y,player.pos.z);const c=inn||builder.on||wx.W.roof?1:GFX.lite?0:player.pos.y-map.height(player.pos.x,player.pos.z)>(sun.userData.close===2?22:30)?2:0;if(c!==sun.userData.close){sun.userData.close=c;const w=sun.userData.wide||95,r=c===1?34:c?w*2.6:w;sun.userData.far=c===2?w*4:300;sun.shadow.camera.far=sun.userData.far*2.4;const q=sun.shadow;Object.assign(q.camera,{left:-r,right:r,top:r,bottom:-r});q.camera.updateProjectionMatrix();q.normalBias=c===1?.1:c?1.3:.5;q.bias=c===1?-.0012:-.0006;}}
  if(started&&(player.mode!=='seat'))player.update(dt,input,env);
  for(const f of ctx.upd)f(t,dt,started?player:null,env,camera);
  if(started){net.update(dt,t);fleet.update(dt,input,env,t);net.people();bodies.update(ctx);play.update(dt,player,env,t);skiing.update(dt,input,env);survive.update(dt,input,env);match.update(dt,input);loot.update(dt);hunt.update(dt);action.update(dt,t);phone.frame(dt);if(player.host)tuneIn(dt);if(action.job)$('#task').classList.add('on');radars(dt);if(!uiOpen)folk.frame(dt,ctx.people,player,map.id,sfx.on);}
  puffs.update(dt,env,renderer.domElement.height*fx.scale);
  if(!started)title(dt);else if(swoop)descend(dt);
  if(started&&!swoop){if(fleet.cur||fleet.ride||fleet.zip)fleet.camera(camera,dt,env);else player.camera(camera,intro>0?dt*(1-intro*.92):dt);const zm=survive.on?survive.zoom:1;survive.look(camera);intro=Math.max(0,intro-dt*.45);
    const s=player.speed,hv=fleet.cur||player.host,F=zm>1?2*Math.atan(Math.tan(Math.PI/6)/zm)*57.2958:60+(builder.on?10:player.room?6:0)+(hv&&hv.k.type!=='balloon'?ss(8,42,s)*15+(hv.bst||0)*5:player.mode==='fly'?4:0)+(fleet.zip?14:0);if(!(fleet.camMode===3&&(fleet.cur||fleet.ride))&&Math.abs(F-camera.fov)>.05){camera.fov+=(F-camera.fov)*Math.min(1,dt*(zm>1?22:camera.fov<50?16:3));camera.updateProjectionMatrix();}spd+=((hv?ss(20,44,s)*(fleet.camMode===3?.45:1):fleet.zip?ss(10,30,s):0)-spd)*Math.min(1,dt*3);
    if((tT-=dt)<0){tT=.12;const p=player.mode;target=!uiOpen&&!phone.on&&action.atGarage()?{x:player.pos.x,y:player.pos.y+2.4,z:player.pos.z,go:()=>{phone.toggle(true);phone.go('car');}}:uiOpen||play.race||p==='fly'||p==='air'||builder.on?null:p==='seat'?(skiing.board?ctx.near&&ctx.near(player)||play.near(player,true):null):(player.room?hall.near(player.pos):bedNear()||ctx.near&&ctx.near(player)||play.near(player)||fleet.near(player.pos));}
    builder.update(dt,camera,env);}
  {const v=fleet.cur,h=!started||swoop||player.room||survive.zoom>1?0:v?1.5:player.mode==='walk'?1:0;HERO.value.set(v?v.x:player.pos.x,(v?v.y:player.pos.y)+1.15,v?v.z:player.pos.z,h);}
  if(ctx.crew){player.show(dt);camera.updateMatrixWorld();ctx.crew.update(dt,camera);survive.late(camera);match.late(camera);}
}
function hud(dt){
  updateMinimap();dash(dt);let on=false;const dk=env.night>.55;if(dk!==hud.dk){hud.dk=dk;document.body.classList.toggle('dark',dk);}
  if(target&&!uiOpen){v3.set(target.x,target.y,target.z).project(camera);if(v3.z<1&&Math.abs(v3.x)<1.05&&Math.abs(v3.y)<1.05){on=true;const x=Math.max(34,Math.min(innerWidth-34,(v3.x*.5+.5)*innerWidth)),y=Math.max(74,(-v3.y*.5+.5)*innerHeight);chip.style.transform=`translate(${x}px,${y}px)`;}}
  const inn=touch&&!!(fleet.cur||fleet.ride)&&!on;chip.classList.toggle('on',on||inn);if(inn)chip.style.transform='';chip.classList.toggle('dock',inn);
}
// Whatever would be smaller than a few pixels is not drawn at all. Looked at three times a second, and at once when the view is zoomed
let thinT=-1,thinF=0;const TS=new THREE.Sphere();
function thin(){if(Math.abs(simT-thinT)<.35&&Math.abs(camera.fov/thinF-1)<.08)return;thinT=simT;thinF=camera.fov;const px=renderer.domElement.height*fx.scale*.5/Math.tan(camera.fov*Math.PI/360),lim=GFX.ultra?1:GFX.lite?2.4:1.7,p=camera.position;
  scene.traverseVisible(o=>{if(!o.isMesh||!o.frustumCulled||o.isSkinnedMesh||o.layers.mask>1)return;const s=o.boundingSphere||o.geometry.boundingSphere;if(!s||!(s.radius>0))return;TS.copy(s).applyMatrix4(o.matrixWorld);const d=TS.center.distanceTo(p);o.layers.mask=d>60&&TS.radius/d*px<lim?0:1;});}
function draw(){
  if(!brewing)thin();
  sky.position.copy(camera.position);
  const W=wx.W;rayMat.uniforms.uK.value=ss(-3,2,env.el)*(1-ss(6,16,env.el))*.3*(1-W.grey);rays.visible=rayMat.uniforms.uK.value>.005;
  if(rays.visible){rays.position.copy(camera.position).addScaledVector(sunDir,2600);rays.quaternion.copy(camera.quaternion);rays.scale.setScalar(3400);rayMat.uniforms.uCol.value.set('#ffc890');rayMat.uniforms.uT.value=simT;}
  sun.position.copy(player.pos).addScaledVector(sun.userData.dir,sun.userData.far||300);sun.target.position.copy(player.pos);
  if(map){const d=Math.min(.2,Math.max(0,simT-(blown.t??simT)));blown.t=simT;blown.x+=WIND.x*WIND.speed*d*1.4;blown.z+=WIND.z*WIND.speed*d*1.4;heap.draw({t:simT,cover:Math.min(1,(map.cloud??.42)+W.grey*.55),wx:blown.x,wz:blown.z});}
  skyMat.uniforms.uT.value=simT;{const q=CLOUDS,d=Math.min(.1,Math.max(0,simT-(q.t??simT)));q.t=simT;q[0]-=WIND.x*d*.03;q[1]-=WIND.z*d*.03;q[2]=GFX.lite||GFX.name==='auto'&&perf.q>0?0:.72*env.sun*(1-W.grey);}
 ctx.trees&&ctx.trees.follow(camera.position);
  fx.render(scene,camera,{water:map.waters,dof:photo.on?1:0,ao:player.room?.5:.72,focus:photo.on?photo.d:10,sun:sunDir,night:env.night,t:simT,speed:photo.on?0:spd*(player.mode==='fly'||fleet.cur&&fleet.cur.k.type==='heli'?.45:1),bloom:mix(.2,.72,env.night)+W.flash*.6,rays:ss(-2,3,env.el)*mix(1,.4,ss(14,40,env.el))*(1-W.grey)*.62});
}
// browsers hand out frames a little early or late; the world moves on evenly and catches up in small steps
let evT=1/60,owed=0;function even(raw){if(raw>.12){owed=0;return raw;}evT+=(raw-evT)*.14;owed+=raw-evT;const c=Math.max(-evT*.18,Math.min(evT*.18,owed*.12));owed-=c;return evT+c;}
// whatever goes wrong in one place must not stop the picture: note it, go on, and without the effects if they are the reason
let bad=0;const logged=new Set(),log=e=>{const k=String(e&&e.message);if(!logged.has(k)){logged.add(k);console.error(e);}};
function paint(){try{draw();bad=0;}catch(e){log(e);if(++bad>2){renderer.setRenderTarget(null);renderer.render(scene,camera);}}}
function frame(){
  requestAnimationFrame(frame);if(!scene||window.__hold||brewing||building)return;
  const raw=clock.getDelta(),dt=Math.min(.05,even(raw));adapt(raw);heavy(raw);
  try{if(photo.on){photo.move(dt);puffs.m.material.uniforms.uH.value=renderer.domElement.height*fx.scale*1.1;}else step(dt*action.slow);
  if(started){hud(dt);sfx.frame(dt);}
  if(caught)fine();}catch(e){log(e);}
  paint();
  if(photo.want){photo.want=0;const k=fx.scale;fx.scale=1;draw();const c=develop();fx.scale=k;blink();sfx.shutter();setTimeout(()=>card(c,'',true),250);}
}

/* ---------- boot ---------- */
const bot=mountBot();$('#ask-btn').onclick=()=>bot.open();
/* ---------- the phone and the friends ---------- */
let cloudT=0;function cloud(){clearTimeout(cloudT);cloudT=setTimeout(()=>{progress.n.at=Date.now();keep();net.send(['s',{n:{...progress.n,cue:undefined,look:undefined},r:progress.r,b:progress.b,v:progress.v}]);},2500);}
// put the six homes on their plots
function street(){if(!map||map.id!=='naya')return;const V=builder.vox;V.quiet=1;for(const k of [...V.E.keys()]){const [x,y,z]=V.xyz(k);if(plotAt(x+.5,z+.5))V.put(x,y,z,undefined);}for(const [,L] of net.street())for(const [x,y,z,v] of L)V.set(x,y,z,v<0?undefined:v,1);V.quiet=0;V.saveT=0;}
// the radio of a friend's car plays on both sides at the same place in the song
let rad=null,tuT=0;function onAir(){const q=sfx.on&&sfx.radio;if(!q||q.i<0||q.own(q.i)||!sfx.station)return [-1,0];const s=Math.round(performance.now()-q.time*1000);if(!rad||rad[0]!==q.i||Math.abs(rad[1]-s)>450)rad=[q.i,s];return rad;}
function tuneIn(dt){if((tuT-=dt)>0||!sfx.on||!fleet.ride||!fleet.ride.f)return;tuT=.6;const f=fleet.ride.f,q=sfx.radio;if(!q||f.rs===undefined)return;if(f.rs<0){if(q.i>=0&&tuneIn.own)sfx.radioOff();tuneIn.own=false;return;}const at=(performance.now()-(f.off||0)-f.r0)/1000;if(q.i!==f.rs){if(sfx.tune(f.rs,Math.max(0,at)))toast(sfx.station);tuneIn.own=true;tuT=2.5;syncDash();}else if(at>0&&Math.abs(q.time-at)>1.4){q.seek(at);tuT=3;}}
// into the car of a friend, or next to them when there is no seat left
function join(s){const f=net.F.get(s);if(!f||!f.map)return;const go=()=>{const sit=()=>f.v&&f.here&&fleet.along(f);player.teleport(f.x??map.spawn[0],(f.z??map.spawn[1])+2.5,Math.PI);if(sit())return;if(f.y!==undefined&&f.y>player.pos.y+6){player.pos.y=f.y+2;player.toggleFly();}camera.position.copy(player.pos).add(new THREE.Vector3(0,4,7));};leave();if(map.id!==f.map)travel(f.map,()=>setTimeout(go,700));else fade(go);}
// a round with friends: who brings down the most animals
const bodies=player.bodies=fleet.h.bodies=new Bodies({player,fleet,hosts:()=>net.hosts(),friends:()=>net.F.values()});
const hunt=new Hunt({get net(){return net;},where:()=>map.id,mark:()=>{const c=$('#cross');c.classList.remove('kill');void c.offsetWidth;c.classList.add('kill');},go(r){if(map.id!=='amazon')return;survive.fresh();loot.round(r);sfx.beep(true);toast(Math.round(r.all/6e4)+' minutes');},sfx,changed:()=>phone&&phone.redraw(),
  begin(m){const go=()=>{if(map.id!=='amazon')travel('amazon',()=>{hour=8.5;hourTarget=null;});};sfx.chime(5);if(map.id==='amazon'){hour=8.5;hourTarget=null;survive.fresh();if(m.left<=m.all)toast(Math.round(m.all/6e4)+' minutes');}else note(m.solo?'Hunt':net.me&&m.by===net.me.seat?'You':net.name(m.by),'Hunt in the Amazon',go);if(m.solo||net.me&&m.by===net.me.seat)go();},
  done(won,t){sfx.chime(won?7:3);toast(t);if(map.id==='amazon'){const p=player.pos;for(let i=0;i<(won?9:4);i++){const a=player.camYaw+(Math.random()-.5)*1.2,d=40+Math.random()*40;play.shots.push([.25+i*.3,p.x+Math.sin(a)*d,p.y+26+Math.random()*18,p.z+Math.cos(a)*d]);}}}});
// the last one standing in the rainforest
let slowT=0;const match=new Match({get net(){return net;},player,survive,fleet,sfx,camera,renderer,env,input,wx,puffs:()=>puffs,map:()=>map,ctx:()=>ctx,scene:()=>scene,where:()=>map.id,loot,travel,fade,note:(n,m,g)=>note(n,m,g),sync:()=>syncUi(),arm:()=>arm(),brew:()=>brew(),cue:k=>cue(k),touch,toast,look:()=>net.look||outfit(),hour:h=>{hour=h;hourTarget=null;},shake:v=>{fleet.shake=Math.max(fleet.shake||0,v);},money:n=>action.pay(n,'',false),mark:()=>{},slow:(k,ms)=>{action.slow=k;clearTimeout(slowT);slowT=setTimeout(()=>{action.slow=1;},ms);},
  away(){if(swoop){swoop=null;intro=0;document.body.classList.remove('landing');}toggleMenu(false);if(phone.on)phone.toggle(false);if(photo.on)photo.set(false);if(hunt.on)hunt.stop();closeAtlas();leave();if(player.mode==='fly')player.toggleFly();},changed(){if(phone)phone.redraw();if(!match.on)arm();},friends_(){phone.toggle(true);phone.go('friends');},
  look_(dx,dy){const z=survive.zoom;player.camYaw-=dx*.005;player.camPitch=Math.max(-.7,Math.min(1.3,player.camPitch+dy*.004));survive.mv=Math.min(1,(survive.mv||0)+(Math.abs(dx)+Math.abs(dy))*.03);player.looked=performance.now();void z;}});
fleet.h.nofly=()=>match.on;
const net=new Net({busy:()=>building,chute:c=>chute(c),game(m){if(m[1]==='go')match.got(m[2]);else if(m[1]==='in'||m[1]==='end')match.got(m[2],1);else if(m[1]==='stop')match.got({stop:1});else if(m[1]==='busy')toast('A match is still running');else if(m[1]==='s')match.hear(m[2],['s',m[3]]);else if(m[1]==='b')match.hear(m[2],['b',m[3]]);},tool:()=>survive.on&&survive.arm,gone:()=>survive.on&&survive.gone,zoo:(s,L)=>{if(ctx&&ctx.fauna)ctx.fauna.got(s,L);},saw:(f,e)=>survive.saw(f,e),fight:(s,w,e)=>{if(ctx&&ctx.fauna&&survive.on)ctx.fauna.told(s,w,e);},hunt:m=>hunt.got(m),player,camera,sfx,fleet,env:()=>env,surf:(x,z)=>ctx.surf?ctx.surf(x,z):0,radio:onAir,pop:(x,y,z,sp,yaw)=>confetti(x,y,z,sp,yaw),boarded(f){toast(f.name+' gets in');sfx.thud(2.5);},map:()=>map,scene:()=>scene,wing:canopy,toast,homes:()=>street(),change:k=>phone&&phone.redraw(k),
  edits(s,L){if(map.id!=='naya')return;const p=PLOTS[s],V=builder.vox;V.quiet=1;for(let i=0;i+3<L.length;i+=4)V.set(L[i]+p.x,L[i+1],L[i+2]+p.z,L[i+3]<0?undefined:L[i+3],1);V.quiet=0;},
  said:(n,m)=>note(n,m),reset:(n,p)=>{$('#panel-body').innerHTML='<h2></h2><p>New password. Tell it only to them; they can change it on their phone.</p><code></code>';$('#panel-body h2').textContent=n;$('#panel-body code').textContent=p;panel.classList.add('on');syncUi();},
  tagged(to){if(!net.me)return;const me=net.me.seat;toast(to<0?'Tag is over':to===me?'You are it!':net.name(to)+' is it');sfx.beep(to===me);},
  poke(s,k,m){const n=net.name(s);if(k==='wave'){note(n,'👋');const f=net.F.get(s);if(f)f.emote='wave';}else if(k==='race')note(n,'Race me: '+String(m[0]));else if(k==='cash'){const f=net.F.get(s);if(player.host&&f&&player.host===f.v)action.pay(Math.max(0,Math.min(3000,+m[0]||0)),String(m[1]||'').slice(0,24));}else if(k==='ride')note(n,'Hop in!',()=>join(s));else note(n,'Come over!',()=>join(s));},
  hello(d){const Q=d.save||{},mine=progress.n.link===d.name;if(Q.n&&(!mine||(Q.n.at||0)>(progress.n.at||0))){Object.assign(progress.n,Q.n,{cue:progress.n.cue,look:progress.n.look});for(const k of ['r','b','v'])progress[k]={...progress[k],...(Q[k]||{})};}progress.n.link=d.name;if(d.look&&d.look.shirt){progress.n.look=d.look;player.restyle(lookOf(outfit()));}else net.send(['l',outfit()]);keep();if(!(Q.n&&mine))cloud();toast('Hi '+d.name);}});
let noteT=0,noteGo=null;function note(n,m,go=null){noteGo=go;const e=$('#note');e.querySelector('b').textContent=n;e.querySelector('span').textContent=m;e.classList.add('on');sfx.ring();clearTimeout(noteT);noteT=setTimeout(()=>e.classList.remove('on'),5200);}
$('#note').onclick=()=>{$('#note').classList.remove('on');if(noteGo){noteGo();return;}phone.tab='chat';phone.toggle(true);phone.go('friends');};
function neon(v,c){v.M.neonOn=c;if(c&&!v.M.neonM)refit(v,{neon:c});if(v.M.neonM&&c)v.M.neonM.color.set(c);}
// built again with other parts; colours stay
function refit(v,o){const F=fleet,M=v.M,q={c:v.color,rim:M.rimM?'#'+M.rimM.userData.rim.value.getHexString():'#c9ced5',neon:o.neon??M.neonOn??'',eng:0},k=v.k,e=v.eng,x=F.spawn(v.name,v.x,v.z,v.yaw,v.color,{tune:1,spoiler:o.wing||M.spoiler?1:0,y:v.y});v.g.remove(v.b);v.b.traverse(n=>n.geometry&&n.geometry.dispose());v.b=x.b;v.M=x.M;v.g.add(v.b);F.scene.remove(x.g);F.list.splice(F.list.indexOf(x),1);action.dress(v,q);v.k=k;v.eng=e;}
function visit(i){const p=PLOTS[i],go=()=>{const s=i%2?-1:1;player.teleport(p.x+15+s*17.5,p.z+15,s>0?-Math.PI/2:Math.PI/2);camera.position.copy(player.pos).add(new THREE.Vector3(s*7,3,0));};leave();if(map.id!=='naya')travel('naya',go);else fade(go);}
let _=aimShow(),lookT=0;const phone=new Phone({monsoon:()=>match.scr.lobby(),sfx,net,hunt,survive,aim:aimShow,plan:k=>(icons=builder.thumbs(renderer))['plan:'+k],action,toast,map:()=>map,maps:()=>Object.values(MAPS),clock:()=>{const h=((hour%24)+24)%24;return String(h|0).padStart(2,'0')+':'+String((h%1)*60|0).padStart(2,'0');},money:()=>'$'+action.cash.toLocaleString('en'),garage:()=>action.atGarage()?fleet.cur:null,neon,wing:v=>refit(v,{wing:1}),
  atlas:openAtlas,photo:()=>photo.set(true),passport:()=>openPassport(),hour:h=>{if(h===undefined)return ((hour%24)+24)%24;hour=h;hourTarget=null;},weather:k=>{if(k===undefined)return wx.W.kind;wx.set(k);},look:outfit,
  dress(o){progress.n.look={...outfit(),...o};player.restyle(lookOf(outfit()));keep();clearTimeout(lookT);lookT=setTimeout(()=>net.send(['l',outfit()]),400);},
  move(k){player.emote=k;net.send(['e',k]);},guide(){const g=action.garage;if(g)play.aim(g[0],g[1]+12);},goto(i){const p=map.goto[i][1];leave();fade(()=>{player.teleport(p[0],p[1]);camera.position.copy(player.pos).add(new THREE.Vector3(0,14,-14));});},travel:id=>travel(id),visit,
  join,
  job(j){const go=()=>action.start(j);leave();if(map.id!==j.map)travel(j.map,go);else fade(go);},opened(v){if(v){if(player.mode==='walk')player.emote='phone';keys.clear();}else{if(player.emote==='phone')player.emote=null;if(shop.arm){const k=shop.arm;shop.arm=null;if(survive.on&&!survive.arm)survive.pick(k);arm();}}}});
action.h.patrol=v=>action.units.some(u=>Math.hypot(u.v.x-v.x,u.v.z-v.z)<90);
if(/[?&]debug/.test(location.search))window.__w={match,bodies,survive,loot,hunt,net,phone,action,MAPS,JOBS,travel,visit,refit,street,plotAt,PLOTS,graphics,GFX,quality,perf,STEPS,adapt,builder,PLANS,ID,BL,buildMode,openBlocks,goHome,get hall(){return hall;},player,camera,load,folk,fleet,play,wx,fx,env,sfx,photo,puffs:()=>puffs,heap,heap,sky:()=>{heap.draw({t:simT,cover:Math.min(1,(map.cloud??.42)+wx.W.grey*.55),wx:blown.x,wz:blown.z},true);reflect(true);},step,draw,hud,openPassport,openAtlas,openWork,stampIn,toast,input,keys,setHour:h=>{hour=h;hourTarget=null;},get hour(){return hour;},get target(){return target;},SEASON,get map(){return map;},get scene(){return scene;},get ctx(){return ctx;},renderer};
// The opening: whoever presses early waits in flight. As soon as the world stands the glider dives into the clouds, and behind the mist is the world
const O=window.BGOpen=window.BGOpen||{};O.app=1;let ready=false,diving=0,runs=false;const roll=()=>{if(!runs){runs=true;frame();}};const flying=()=>!!(O.gate&&O.gate.alive);
function press(s){if(started||diving)return;if(O.hold)O.hold(s);O.want=s;if(s!==sfx.on)try{sfx.toggle(s);}catch(e){console.warn(e);}if(ready)enter(s);}
function enter(s,quick){if(started||diving)return;roll();if(!flying()){begin(s,quick);return;}diving=1;
  const g=$('#gate');g.classList.add('gone');if(!quick){gate.burst();if(s)sfx.whoosh();}O.gate.dive(()=>{diving=2;O.gate&&O.gate.clear();g.classList.add('thin');begin(s,quick);});}
function begin(sound,quick){
  if(started||diving===1)return;started=true;watch();calm(5);if(quick)gate.stop();else{if(!flying())gate.burst();if(!still)dive(17.1);else{intro=0;hour=17.1;}}document.body.classList.add('started');$('#gate').classList.add(quick?'off':'gone');setTimeout(()=>{if(O.gate)O.gate.stop();$('#gate').remove();},flying()?2100:1700);
  if(sound){sfx.toggle(true);if(!quick){sfx.whoosh();sfx.chime(-5);}}if(touch)document.body.classList.add('touch');else if(!quick&&still)cue('walk');
  // sound may only start with a touch or a key: if the browser held it back, the next one lets it go
  {const wake=()=>{if(sfx.on)sfx.toggle(true);};for(const k of ['pointerdown','keydown'])addEventListener(k,wake,{once:true});}setTimeout(pics,2600);
  if(monsoon_){const o=()=>swoop?setTimeout(o,150):match.on||match.scr.lobby();setTimeout(o,still?300:900);}if(location.hash==='#passport')openPassport();if(location.hash==='#contact')openContact();
}
$('#enter-sound').onclick=()=>press(true);$('#enter-quiet').onclick=()=>press(false);
addEventListener('keydown',e=>{if(started||!$('#gate')||$('#gate.quick')||e.target.closest('button'))return;if(e.key==='Enter'||e.key===' '){e.preventDefault();press(true);}});
{const id=setInterval(()=>{if(started){clearInterval(id);return;}const g=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(g&&(g.buttons[0]?.pressed||g.buttons[9]?.pressed)&&!$('#gate.quick'))press(true);},150);}
if(O.gate)O.gate.ring=()=>{if(sfx.on)sfx.chime([0,4,7,9,12][Math.random()*5|0]);};
// a link such as #zurich opens that place first; #back returns to where one left the world
let back=null;if(location.hash==='#back'){try{back=JSON.parse(sessionStorage.getItem('bg-back'));}catch(e){}history.replaceState(null,'',location.pathname+location.search);if(back&&MAPS[back.m])$('#gate').classList.add('quick');else back=null;}
const monsoon_=location.hash==='#monsoon',first=back?back.m:monsoon_?'amazon':MAPS[location.hash.slice(1)]?location.hash.slice(1):'naya';
if(location.hash==='#work')openWork();
setTimeout(async()=>{
  try{let n_=0;const got=p=>p.catch(e=>console.warn(e)).then(()=>told(.04*++n_));told(.01);await Promise.race([Promise.all([got(loadPeople()),got(loadSurfaces(touch,Math.min(touch?4:8,renderer.capabilities.getMaxAnisotropy()))),got(loadLeaves(touch?2:6))]),new Promise(r=>setTimeout(r,7000))]);tuneGFX();watch();gfxMenu();hour=back?back.h:17.1;await load(first,k=>told(.12+.63*k));
    if(back){player.teleport(back.x,back.z,back.yaw);player.pos.y=Math.max(player.pos.y,back.y+.05);if(back.f){player.toggleFly();player.pos.y=back.y;}player.camYaw=back.cy;player.camPitch=back.cp;if(back.w&&back.w!=='clear')wx.set(back.w);const q=player.camDist,c=player.camYaw;camera.position.copy(player.pos).add(new THREE.Vector3(-Math.sin(c)*q,3,-Math.cos(c)*q));intro=0;
      told(1);enter(!!back.s,true);return;}
    hour=SHOTS[first].h;title(0);await brew(k=>told(.75+.25*k));told(1);ready=true;
    $('#gate').classList.add('ready');if(!flying())roll();if(O.want!==null)enter(O.want);}
  catch(err){console.error(err);$('#gate').classList.remove('quick');$('#gate').classList.add('ready','broken');if(O.gate)O.gate.stop();O.gate=null;ready=true;if(O.want!==null)begin(O.want);}
},back?30:60);
