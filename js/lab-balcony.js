// Load test: a 2 m concrete balcony with a made-up capacity. The moment at the wall is Σ m·g·z, so where things land matters.
import * as THREE from 'three';
import {stage,mesh,mat,smooth,concrete,boards,pane,LAYER,INK,lab} from './lab/stage.js?v=14';
import {Player} from './world/player.js?v=14';
import {plant,tiled,std,hipRoof} from './world/common.js?v=14';
const G=9.81,MU=30000,DEPTH=2,HALF=2.6,FLOOR=3;
const box=(w,h,d,c,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y,z,p);
const cyl=(rt,rb,h,c,x,y,z,p,seg=20)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg),smooth(c),x,y,z,p);
const ball=(r,c,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,14,10),smooth(c),x,y,z,p);
// every thing: name, what the verdict calls it, mass, footprint radius, height, and a low-poly model standing on y=0
const ITEMS=[
 {n:'Espresso',one:'espresso',kg:.2,r:.1,h:.1,make:g=>{cyl(.05,.04,.08,'#f4f2ec',0,.04,0,g);cyl(.042,.042,.01,'#4a2c1d',0,.082,0,g);cyl(.09,.09,.01,'#f4f2ec',0,.005,0,g);}},
 {n:'Plate of momos',one:'plate of momos',kg:.6,r:.2,h:.09,make:g=>{cyl(.19,.17,.025,'#f4f2ec',0,.012,0,g,20);for(let i=0;i<7;i++){const a=i/7*6.28,d=i?.11:0,m=ball(.05,'#f1e6cf',Math.cos(a)*d,.05,Math.sin(a)*d,g);m.scale.y=.8;}}},
 {n:'Geranium',one:'geranium',kg:8,r:.22,h:.62,make:g=>{cyl(.17,.12,.26,'#c2663f',0,.13,0,g);ball(.24,'#5f8f45',0,.42,0,g);for(let i=0;i<6;i++){const a=i*1.1;ball(.06,'#d9453a',Math.cos(a)*.18,.5+(i%2)*.08,Math.sin(a)*.18,g);}}},
 {n:'Structural engineer',one:'structural engineer',kg:75,r:.3,h:2,make:g=>{if(lab.crew){g.userData.man=lab.crew.add({skin:['#c08a62','#e2b592','#8a5a3c'][Math.random()*3|0],hair:'#1d1713',shirt:['#d9633b','#2f6fb3','#f2b134','#3a9a6a'][Math.random()*4|0],pants:'#2b3346',shoe:'#f4efe6',extra:'#3f6a8a',wear:['helmet']},{hero:true,M:new THREE.Matrix4()});return;}const p=new Player();p.group.remove(p.light);p.group.scale.setScalar(.95);g.add(p.group);}},
 {n:'Wheel of Emmental',one:'wheel of Emmental',kg:95,r:.42,h:.24,make:g=>{cyl(.4,.4,.22,'#f0cf72',0,.11,0,g,24);for(const [x,z,r] of [[.1,.12,.06],[-.18,.05,.05],[.05,-.2,.07],[-.05,.27,.04]])cyl(r,r,.01,'#d6ad4f',x,.225,z,g,10);}},
 {n:'Royal Enfield',one:'Royal Enfield',kg:195,r:.4,L:.95,h:1.1,make:g=>{for(const z of [-.62,.62]){const w=mesh(new THREE.TorusGeometry(.3,.07,6,16),mat(INK),0,.34,z,g);w.rotation.y=Math.PI/2;}
   box(.22,.3,1.0,'#2b3340',0,.5,0,g);box(.26,.2,.4,'#7a2a2a',0,.78,.18,g);box(.24,.08,.42,'#3b3330',0,.86,-.22,g);box(.7,.05,.05,'#8b8f98',0,1.02,.48,g);cyl(.06,.06,.4,'#c7cbd1',.16,.42,-.2,g,8).rotation.x=Math.PI/2;}},
 {n:'Grand piano',one:'grand piano',kg:480,r:.78,sq:1,h:1.4,make:g=>{const top=box(1.45,.32,1.5,INK,0,.8,0,g);for(const [x,z] of [[-.6,-.6],[.6,-.6],[0,.6]])cyl(.06,.06,.66,INK,x,.33,z,g,6);
   const lid=box(1.4,.04,1.4,INK,-.1,1.25,0,g);lid.rotation.z=.55;box(1.3,.08,.2,'#f4f2ec',0,.98,.78,g);}},
 {n:'Yak',one:'yak',kg:450,r:.5,L:1.05,h:1.5,make:g=>{box(.72,.66,1.35,'#3b2a22',0,.86,0,g);box(.86,.36,1.45,'#2e211b',0,.62,0,g);box(.36,.42,.42,'#2e211b',0,1.0,.84,g);
   for(const s of [-1,1]){const h=mesh(new THREE.ConeGeometry(.05,.34,5),mat('#efe7d8'),s*.26,1.26,.84,g);h.rotation.z=-s*.9;}for(const [x,z] of [[-.25,-.5],[.25,-.5],[-.25,.5],[.25,.5]])box(.14,.5,.14,'#2e211b',x,.25,z,g);}},
 {n:'Swiss cow',one:'Swiss cow',kg:700,r:.45,L:1.35,h:1.6,make:g=>{box(.7,.72,1.5,'#f4f2ec',0,1.0,0,g);box(.72,.4,.5,'#8a5a3c',0,1.12,-.25,g);box(.4,.44,.5,'#f4f2ec',0,1.22,.95,g);box(.42,.2,.2,'#e8a0a0',0,1.06,1.22,g);
   for(const s of [-1,1])mesh(new THREE.ConeGeometry(.04,.2,5),mat('#efe7d8'),s*.18,1.5,.92,g).rotation.z=-s*.6;for(const [x,z] of [[-.25,-.55],[.25,-.55],[-.25,.55],[.25,.55]])box(.14,.64,.14,'#f4f2ec',x,.32,z,g);
   cyl(.09,.12,.18,'#d8b04f',0,.86,.98,g,8);}},
 {n:'Water tank, full',one:'water tank',kg:1000,r:.62,h:1.3,make:g=>{cyl(.56,.56,1.18,'#2a2d33',0,.59,0,g,18);cyl(.24,.24,.1,'#2a2d33',0,1.23,0,g,12);for(const y of [.3,.6,.9])cyl(.575,.575,.04,'#3a3f48',0,y,0,g,18);}},
 {n:'Hot tub, full',one:'hot tub',kg:1600,r:.9,sq:1,h:.8,make:g=>{box(1.6,.74,1.6,'#8a5a3c',0,.37,0,g);const w=box(1.36,.04,1.36,'#6fb6c4',0,.7,0,g);w.material.roughness=.2;box(1.66,.06,1.66,'#6e4a33',0,.76,0,g);}}
];
const VERDICT=[[.0001,'Empty. Nothing to report.'],[.2,'Barely noticed.'],[.45,'Comfortably within the design load.'],[.65,'The neighbours below have questions.'],[.82,'The safety factor is doing a lot of work.']];

export function mount(reduced){
  const $=s=>document.querySelector(s);
  const st=stage('balcony',$('#balcony-lab .scene'),{target:[0,3.9,.2],dist:25,az:.6,el:.1,shiftX:.2,narrow:1.36,shiftN:.21});if(!st)return false;
  /* ---------- the house, the lawn, the balcony ---------- */
  mesh(new THREE.BoxGeometry(1.1,.06,6.4),mat('#b9ae98',{surf:LAYER.stone,span:1.5,grain:1}),2.6,.03,2.7,st.scene);
  const house=new THREE.Group();st.scene.add(house);
  mesh(new THREE.BoxGeometry(7,7,4.6),mat('#e3d7bd',{span:2.8,grain:.85}),0,3.5,-2.7,house);mesh(new THREE.BoxGeometry(7.16,.75,4.76),mat('#a89d89',{surf:LAYER.stone,span:1.8,grain:1}),0,.37,-2.7,house);mesh(new THREE.BoxGeometry(7.2,.2,4.8),mat('#b9ae98',{surf:LAYER.stone,span:1.6}),0,6.9,-2.7,house);
  mesh(hipRoof(8.2,2.5,5.8),tiled(std('#9a5640',{grain:.5,bump:.4,span:3.1})),0,8.2,-2.7,house);{const g=mesh(new THREE.CylinderGeometry(.08,.08,8.2,8),smooth('#6f5a4c'),0,6.98,.24,house);g.rotation.z=Math.PI/2;for(const s of [-1,1])mesh(new THREE.CylinderGeometry(.05,.05,6.9,8),smooth('#6f5a4c'),s*3.36,3.5,-.33,house);}
  const stone=mat('#b7ac97',{surf:LAYER.stone,span:1.4,grain:.9}),glass=pane(),fr=smooth('#e9e3d4'),sh=boards('#3f5f4c',{span:.34}),part=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,house),win=(x,y,w,h)=>{part(w,h,.04,glass,x,y,-.39);for(const s of [-1,1]){part(.12,h+.24,.12,stone,x+s*(w/2+.06),y,-.36);part(.05,h,.06,fr,x+s*(w/2-.025),y,-.37);}part(w,.12,.12,stone,x,y+h/2+.06,-.36);part(w+.34,.1,.22,stone,x,y-h/2-.05,-.32);part(.05,h,.06,fr,x,y,-.37);for(const q of [-.17,.17])part(w,.03,.05,fr,x,y+q*h,-.37);for(const q of [-.49,.49])part(w,.05,.06,fr,x,y+q*h,-.37);for(const s of [-1,1])part(w*.5,h,.05,sh,x+s*(w*.75+.13),y,-.35);};
  win(-2,1.7,.9,1.2);win(2,1.7,.9,1.2);win(-2.3,4.5,.8,1.1);win(2.3,4.5,.8,1.1);part(1.1,2.2,.04,glass,0,FLOOR+1.1,-.39);for(const s of [-1,1]){part(.12,2.3,.12,stone,s*.61,FLOOR+1.15,-.36);part(.06,2.2,.06,fr,s*.52,FLOOR+1.1,-.37);}part(1.34,.12,.12,stone,0,FLOOR+2.26,-.36);part(.06,2.2,.06,fr,0,FLOOR+1.1,-.37);for(const y of [.05,.75,1.45,2.17])part(1.1,.05,.05,fr,0,FLOOR+y,-.37);
  part(1,2.1,.06,boards('#6e4f38',{span:.6}),2.6,1.05,-.37);for(const s of [-1,1])part(.14,2.2,.14,stone,2.6+s*.57,1.1,-.35);part(1.28,.14,.14,stone,2.6,2.2,-.35);
  plant(st.scene,[[-6.2,1.2,.95,'#56a044'],[8.6,-1.5,1.05,'#6a9a40'],[6.6,-7,1.2,'#3f8a3d']].map(([x,z,q,c])=>({x,y:q*2.5,z,s:q,c})));
  const pivot=new THREE.Group();pivot.position.set(0,FLOOR,-.4);st.scene.add(pivot);
  const slab=mesh(new THREE.BoxGeometry(HALF*2,.22,DEPTH),concrete('#c3bbab'),0,-.11,DEPTH/2,pivot);void slab;
  const crack=box(HALF*2,.03,.05,'#2a2d33',0,.005,.04,pivot);crack.visible=false;
  for(let i=0;i<=12;i++)box(.05,.95,.05,INK,-HALF+.05+i*(HALF*2-.1)/12,.475,DEPTH-.05,pivot);
  for(const s of [-1,1])for(let i=1;i<=4;i++)box(.05,.95,.05,INK,s*(HALF-.05),.475,DEPTH-.05-i*.47,pivot);
  box(HALF*2,.05,.07,INK,0,.97,DEPTH-.05,pivot);for(const s of [-1,1])box(.07,.05,DEPTH,INK,s*(HALF-.05),.97,DEPTH/2,pivot);
  /* ---------- loading ---------- */
  const placed=[],counts=ITEMS.map(()=>0);let theta=0,omega=0,failed=false;
  const util=()=>placed.reduce((s,p)=>s+p.it.kg*G*p.z,0)/MU;
  // things land at random, but prefer a free spot over the top of a pile
  function spot(r,L){const lx=L||r,x=(Math.random()*2-1)*Math.max(0,HALF-.1-lx),z=r+.08+Math.random()*Math.max(0,DEPTH-2*r-.16);let y=0;
    for(const p of placed){if(Math.abs(p.x-x)<(p.lx+lx)*.8&&Math.abs(p.z-z)<(p.r+r)*.8)y=Math.max(y,p.y+p.it.h);}return {x,z,y};}
  function add(k){if(failed)return;const it=ITEMS[k],g=new THREE.Group(),r=Math.min(it.r,.88),lx=it.L||r;
    let best=null;for(let i=0;i<24;i++){const c=spot(r,it.L);if(!best||c.y<best.y)best=c;if(c.y===0)break;}
    const {x,z,y}=best;
    it.make(g);g.position.set(x,y+(reduced?0:.9),z);g.rotation.y=it.L?(Math.random()<.5?1:-1)*Math.PI/2+(Math.random()-.5)*.25:it.sq?Math.floor(Math.random()*4)*Math.PI/2+(Math.random()-.5)*.16:Math.random()*6.28;pivot.add(g);
    placed.push({it,g,x,z,y,r,lx,drop:reduced?0:.9,k});counts[k]++;refresh();st.wake();}
  function empty(){for(const p of placed){p.g.removeFromParent();p.g.userData.man&&lab.crew.remove(p.g.userData.man);}placed.length=0;counts.fill(0);failed=false;theta=0;omega=0;pivot.rotation.x=0;crack.visible=false;$('#bal-reset').textContent='Empty it';refresh();st.wake();}
  const chips=$('#bal-list');chips.innerHTML=ITEMS.map((it,k)=>`<li><button type="button" data-k="${k}"><span>${it.n}</span><em>${it.kg<1?(it.kg*1000)+' g':it.kg.toLocaleString('en').replace(',',' ')+' kg'}</em><b></b></button></li>`).join('');
  chips.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)add(+b.dataset.k);});
  $('#bal-reset').addEventListener('click',empty);
  function refresh(){const u=util(),kg=placed.reduce((s,p)=>s+p.it.kg,0);
    chips.querySelectorAll('button').forEach((b,k)=>{b.querySelector('b').textContent=counts[k]?'×'+counts[k]:'';b.disabled=failed;});
    $('#bal-u').textContent=failed?'Failed':Math.min(u*100,99.9).toFixed(u<.1&&u>0?1:0)+'%';$('#bal-u').classList.toggle('hot',u>.8||failed);
    $('#bal-kg').textContent=placed.length?(kg<10?kg.toFixed(1):Math.round(kg).toLocaleString('en').replace(',',' '))+' kg on it':'of what it can take';
    let v=VERDICT.find(([t])=>u<t);v=v?v[1]:null;
    if(!v&&!failed){const last=ITEMS.find(it=>u+it.kg*G*.9/MU>=1)||ITEMS[ITEMS.length-1];v=`One more ${last.one} and it’s over.`;}
    if(failed)v='It’s over. Everyone is fine, except the balcony.';
    $('#bal-v').textContent=v;crack.visible=u>.82||failed;
    if(u>=1&&!failed)fail();}
  function fail(){failed=true;$('#bal-reset').textContent='Rebuild';
    for(const p of placed){st.scene.attach(p.g);p.v=new THREE.Vector3((Math.random()-.5)*1.2,0,1.2+Math.random()*1.4);p.w=new THREE.Vector3((Math.random()-.5)*3,(Math.random()-.5)*2,(Math.random()-.5)*3);p.rest=false;}
    refresh();st.wake();}
  st.onFrame(dt=>{let busy=false;for(const p of placed){const m=p.g.userData.man;if(m){p.g.updateWorldMatrix(true,false);m.M.copy(p.g.matrixWorld);m.play(failed?(p.rest?'ground':'fall'):theta>.03?'cheer':'idle',.25);}}
    for(const p of placed)if(p.drop>0){p.drop=Math.max(0,p.drop-dt*3.5);p.g.position.y=p.y+p.drop*p.drop;busy=true;}
    if(!failed){const tgt=.05*util();theta+=(tgt-theta)*Math.min(1,dt*6);if(Math.abs(tgt-theta)>1e-4)busy=true;pivot.rotation.x=theta;}
    else{if(theta<1.32){omega+=dt*4.5;theta=Math.min(1.32,theta+omega*dt);pivot.rotation.x=theta;busy=true;}
      for(const p of placed){if(p.rest)continue;busy=true;p.v.y-=G*dt;p.g.position.addScaledVector(p.v,dt);p.g.rotation.x+=p.w.x*dt;p.g.rotation.z+=p.w.z*dt;p.g.rotation.y+=p.w.y*dt;
        if(p.g.position.y<=0){p.g.position.y=0;if(Math.abs(p.v.y)<1.2){p.rest=true;p.g.rotation.x=Math.round(p.g.rotation.x/(Math.PI/2))*Math.PI/2;p.g.rotation.z=Math.round(p.g.rotation.z/(Math.PI/2))*Math.PI/2;}else{p.v.y*=-.3;p.v.x*=.5;p.v.z*=.5;p.w.multiplyScalar(.5);}}}}
    return busy||!!orbit;});
  // turn the view by hand
  let orbit=null;const cv=st.dom;
  cv.addEventListener('pointerdown',e=>{orbit={x:e.clientX,az:st.view.az};cv.setPointerCapture(e.pointerId);st.wake();});
  cv.addEventListener('pointermove',e=>{if(!orbit)return;st.view.az=Math.max(-.6,Math.min(1.3,orbit.az-(e.clientX-orbit.x)*.006));st.wake();});
  const up=()=>{orbit=null;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  if(/[?&]debug/.test(location.search))window.__balcony={add,empty,util,get failed(){return failed;}};
  refresh();st.render();
  return true;
}
