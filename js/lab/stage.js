import * as THREE from 'three';
import {ss,mix,fbm,reseed,rnd,GFX,LAYER,std,meshH} from '../world/common.js?v=21';
import {boulders} from '../world/nature.js?v=21';
import {sea,isleColor} from '../world/isles.js?v=21';
import {palms} from '../world/city.js?v=21';
import {loadPeople,staff} from '../world/human.js?v=21';
// The lab lies in a lagoon by day: four islands under the same sky as the rest of the world, one experiment on each. One picture fills the
// screen; scrolling carries the camera from island to island, and every experiment keeps its own view that can be turned by hand.
export const INK='#1d2230',ACC='#d9633b',CREAM='#f4efe6';
export const mat=(c,o={})=>std(c,{roughness:.85,...o}),smooth=(c,o={})=>std(c,{roughness:.45,flatShading:false,surf:-1,...o}),concrete=(c='#bdb5a6',o={})=>std(c,{surf:LAYER.concrete,span:2.6,grain:1,...o}),boards=(c,o={})=>std(c,{surf:LAYER.planks,span:.9,grain:.9,...o}),pane=()=>std('#1d262f',{roughness:.07,surf:-1,envMapIntensity:1.3});export {LAYER};
export function mesh(geo,m,x=0,y=0,z=0,parent){const o=new THREE.Mesh(geo,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o;}
export const bank=x=>{const a=Math.abs(x);return a>7?3.2:a<3.4?.35:.35+(3.2-.35)*(1-Math.cos(Math.PI*(a-3.4)/3.6))/2;};

// where the islands lie: centre, half axes, height of the ground, and where y=0 of the experiment sits
const ISL={frame:{x:-44,z:50,a:17,b:15,y:1.35},bridge:{x:42,z:4,a:21,b:12.5,y:-1.15,top:u=>bank(u)-1.15},terrain:{x:-44,z:-44,a:17,b:13,y:1.15,h:.55},balcony:{x:44,z:-92,a:15,b:14,y:1.35}};
const TOWERS=[[-128,-128,30,120],[96,-168,38,190],[140,20,24,80],[-140,54,32,130],[4,-160,20,70],[-86,-164,24,90],[150,-90,20,70]];
const map={size:380,res:GFX.lite?300:400,fieldPal:['#8fbf5a'],hedge:'#5f8a45',amp:.42,shallow:'#7fe6d3',deep:'#1b8fae',thermals:[{x:0,z:-60,y:10},{x:-60,z:40,y:10}],
  height(x,z){let h=-6.4+fbm(x*.02+3,z*.02)*2.6;for(const k in ISL){const I=ISL[k],dx=x-I.x,dz=z-I.z;if(Math.abs(dx)>34||Math.abs(dz)>34)continue;const q=Math.hypot(dx/I.a,dz/I.b)+(fbm(x*.09+I.a,z*.09)-.5)*.3;if(q<1.7)h=Math.max(h,mix(-6,I.top?I.top(dx):I.h||I.y,ss(1.42,.94,q)));}
    for(const [a,b,H,R] of TOWERS){const d2=(x-a)**2+(z-b)**2;if(d2>R*9)continue;const q=Math.sqrt(d2/R)*(1+(fbm(x*.09+a,z*.09)-.5)*.5);h=Math.max(h,H*ss(1.16,.78,q)*(.72+.5*fbm(x*.08+a,z*.08+b))-4*ss(.95,1.35,q));}return h;},
  color(x,z,h,sl,c){isleColor(x,z,h*1.25,sl,c);},
  ranges:[{r:2350,f:3,seed:21,haze:.3,hazeY:60,rock:'#69705c',dark:'#45543c',amp:a=>18+74*Math.max(0,Math.sin(a*1.5+2.4))},{r:2900,f:5,seed:8,haze:.46,hazeY:110,rock:'#6f726a',dark:'#4c5a48',amp:a=>14+190*Math.max(0,Math.sin(a*1.1+3.4))}]};

export const lab={S:null,crew:null,list:[]};
let ready=()=>{};
export function lagoon(canvas,o={}){
  reseed(12);const S=lab.S=sea(canvas,{map});if(!S)return null;const {scene,camera}=S;S.light(47,-2.3);
  const P=[];for(const [k,u,v,s] of [['frame',-12,-6,.95],['frame',12.5,-4,.8],['frame',-10.5,8,.7],['bridge',-15,-6,.9],['bridge',15.5,-5.5,1],['bridge',14.5,6.5,.7],['terrain',-14,-6,.9],['terrain',13.6,6,.75],['balcony',-11,-7,1],['balcony',11.5,-6,.85],['balcony',-11,6.4,.7]]){const I=ISL[k],x=I.x+u,z=I.z+v,y=meshH(map,x,z);if(y>.2)P.push({x,y,z,s});}
  palms(scene,P,S.upd);boulders(scene,map,[[ISL.frame.x-9,ISL.frame.z-9,4,7],[ISL.bridge.x+15,ISL.bridge.z-8,4,6],[ISL.terrain.x-10,ISL.terrain.z-10,4,8],[ISL.balcony.x-4,ISL.balcony.z-11,5,7]]);
  loadPeople().then(()=>{lab.crew=staff(scene);for(const f of lab.list)f();}).catch(()=>{});
  /* the camera: an overview first, then one view for each island, joined by an arc over the water */
  const pos=new THREE.Vector3(),tgt=new THREE.Vector3(),a={p:new THREE.Vector3(),t:new THREE.Vector3()},b={p:new THREE.Vector3(),t:new THREE.Vector3()},foc=new THREE.Vector3();let at=o.progress?o.progress():0,snap=true;
  const small=()=>S.W<760;
  function pose(i,q){const st=stages[i-1];if(!st){const n=small();q.p.set(n?6:30,n?66:46,n?190:148);q.t.set(n?0:-6,0,n?-20:-26);q.f=n?52:40;q.sx=n?0:.1;q.sy=n?.12:-.05;return q;}
    const v=st.view,n=small(),c=Math.cos(v.el),d=v.dist*(n?st.o.narrow||1.2:1);q.t.set(st.I.x+v.target.x,st.I.y+v.target.y,st.I.z+v.target.z);q.p.set(q.t.x+Math.sin(v.az)*c*d,q.t.y+Math.sin(v.el)*d,q.t.z+Math.cos(v.az)*c*d);q.p.y=Math.max(q.p.y,1.6);q.f=st.o.fov||34;q.sx=n?0:v.shiftX;q.sy=n?st.o.shiftN??.24:v.shiftY;return q;}
  function shoot(dt){const goal=Math.max(0,Math.min(stages.length,o.progress?o.progress():0));at+=(goal-at)*(snap?1:1-Math.exp(-dt*3.4));if(Math.abs(goal-at)<.0006)at=goal;const i=Math.min(stages.length,Math.floor(at)),j=Math.min(stages.length,i+1),k=ss(.06,.94,at-i);pose(i,a);pose(j,b);
    pos.lerpVectors(a.p,b.p,k);pos.y+=Math.sin(Math.PI*k)*9;tgt.lerpVectors(a.t,b.t,k);camera.position.copy(pos);camera.lookAt(tgt);camera.fov=mix(a.f,b.f,k);const W=S.W,H=S.H;camera.setViewOffset(W,H,-W*mix(a.sx,b.sx,k),H*mix(a.sy,b.sy,k),W,H);camera.updateMatrixWorld();
    foc.copy(tgt);S.focus(foc,at<.5?120:k>.02&&k<.98?60:24);snap=false;}
  let last=performance.now();
  function frame(dt){S.tick(dt);shoot(dt);stages.forEach((st,i)=>{if(Math.abs(at-i-1)<1.02&&st.fn)st.fn(dt,S.t);});if(lab.crew)lab.crew.update(dt,camera);S.draw();}
  S.onsize=()=>{};S.resize();
  const loop=()=>{requestAnimationFrame(loop);if(document.hidden||window.__hold)return;const now=performance.now(),raw=(now-last)/1000;last=now;S.adapt(raw);frame(Math.min(.05,raw));};
  S.frame=frame;S.jump=()=>{snap=true;};S.go=()=>{frame(.016);if(!o.still)loop();else{/* animations are off: draw only after something was touched, without gliding there */let left=0,on=false;const go=()=>{snap=true;frame(.033);if(--left>0)requestAnimationFrame(go);else on=false;},kick=()=>{left=24;if(!on){on=true;requestAnimationFrame(go);}};for(const k of ['scroll','resize','input','click','pointermove'])addEventListener(k,kick,{passive:true});kick();}};
  if(/[?&]debug/.test(location.search))window.__l={S,stages,frame,get at(){return at;},jump:()=>{snap=true;}};
  return S;
}
const stages=[];
// key: which island; el: the part of the page that takes the hand
export function stage(key,el,o={}){
  const S=lab.S;if(!S)return null;const I=ISL[key],g=new THREE.Group();g.position.set(I.x,I.y,I.z);S.scene.add(g);
  const view={az:o.az??.7,el:o.el??.2,dist:o.dist||30,target:new THREE.Vector3(...(o.target||[0,2,0])),shiftX:o.shiftX??.16,shiftY:o.shiftY??0},st={I,o,view,fn:null};stages.push(st);
  return {scene:g,camera:S.camera,view,isle:I,dom:el,THREE,get crew(){return lab.crew;},people(f){lab.crew?f():lab.list.push(f);},
    onFrame(f){st.fn=f;},wake(){},render(){},
    // pointer position → normalised device coordinates (the camera's own offset is part of its projection)
    ndc(e,v=new THREE.Vector2()){return v.set(e.clientX/S.W*2-1,-(e.clientY/S.H)*2+1);},
    // metres per screen pixel at a given depth from the camera (for dragging things by hand)
    perPixel(p){return 2*S.camera.position.distanceTo(p)*Math.tan(S.camera.fov*Math.PI/360)/S.H;}};
}
// a slider that is a thin line with a terracotta knob, labelled in large serif (the CSS does the look)
export function bindRange(el,out,fmt,on){const f=()=>{out.textContent=fmt(+el.value);el.style.setProperty('--p',(el.value-el.min)/(el.max-el.min)*100+'%');on&&on(+el.value);};el.addEventListener('input',f);f();return f;}
export {rnd};
