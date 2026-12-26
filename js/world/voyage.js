import * as THREE from 'three';
import {LAYER,std,add,inst,ss,mix,fbm,ridge,rnd,reseed,pick,C,GFX,COARSE,houses,tiled,plant,meshH,boulders,hullGeo,bunting,glow,WIND,paint2,paint} from './common.js?v=20';
import {sea,isleColor} from './isles.js?v=20';
import {Kit,palms,cityNight} from './city.js?v=20';
import {loadPeople,staff,stranger} from './human.js?v=20';
import {model} from './vehicles.js?v=20';
// The work as a voyage: scrolling sails a small boat from island to island, from the golden hour into the night of Naya Bay.
// On every island stands one project, moving the way the project does.
export const SEG=138,D0=118;
const Z0=862,px=s=>30*Math.sin(s/205)+12*Math.sin(s/91+1);
const soft=(c,o={})=>std(c,{flatShading:false,...o}),conc=(o={})=>std(CON,{surf:LAYER.concrete,span:3,grain:1,...o}),timber=(c,o={})=>std(c,{surf:LAYER.planks,span:.9,grain:.8,...o}),gloss=(c,o={})=>std(c,{flatShading:false,surf:-1,roughness:.36,...o}),V=(x,y,z)=>new THREE.Vector3(x,y,z),ACC='#d9633b',CREAM='#f4efe6',INK='#2a2f3d',TEAL='#2fa79b',CON='#c9c4ba';
// limestone towers in the sea on either side of the way
const KARST=[[165,630,46,260],[-178,540,60,380],[205,365,42,230],[-225,280,66,460],[238,80,54,320],[-200,-10,46,270],[190,-220,62,420],[-236,-310,52,320],[170,-440,34,180],[-150,-500,28,150]];
const g4=(u,v,cu,cv,r)=>Math.exp(-((u-cu)**2+(v-cv)**2)/(r*r));
// how each island lies: half axes and what rises on it (u to the right, v towards the eye)
const LAND=[
  {a:36,b:32,top:(u,v)=>30*ss(15,-15,v)*ss(33,9,Math.abs(u+2))*(.8+.34*fbm(u*.07+3,v*.07))},
  {a:32,b:25,top:()=>.6},
  {a:34,b:22,top:()=>.5},
  {a:30,b:23,top:(u,v)=>5*(g4(u,v,-13,0,5.5)+1.5*g4(u,v,0,-3,5.5)+g4(u,v,13,0,5.5))},
  {a:40,b:19,z:1.28,top:(u,v)=>12.5*(ss(17.5,21.5,Math.abs(u)))*ss(1.12,.7,Math.hypot((Math.abs(u)-28)/12,v/14))*(.92+.16*ridge(u*.09,v*.09)),cut:u=>ss(19,14,Math.abs(u))},
  {a:32,b:25,top:()=>.7},
  {a:28,b:25,top:(u,v)=>.6+.5*g4(u,v,0,0,16)},
  {a:35,b:19,z:.8,top:(u,v)=>6.2*ss(12.4,16,Math.abs(u))*ss(1.15,.75,Math.hypot((Math.abs(u)-22)/11,v/13)),cut:u=>ss(13,8.6,Math.abs(u))},
  {a:34,b:27,z:1.12,top:()=>.6}
];
export function startVoyage(canvas,o){
  const n=o.n,small=()=>innerWidth<760,sOf=i=>D0+i*SEG,D=o.D;reseed(41);
  const ISL=LAND.slice(0,n).map((L,i)=>{const s=sOf(i),side=-1,off=L.b+25*(L.z||1),x=px(s)+side*off,z=Z0-s-8,dx=-side*(off+20),dz=16,ry=Math.atan2(dx,dz);return {...L,i,s,side,x,z,ry,cs:Math.cos(ry),sn:Math.sin(ry)};});
  const loc=(I,x,z)=>{const dx=x-I.x,dz=z-I.z;return [dx*I.cs-dz*I.sn,dx*I.sn+dz*I.cs];};
  const map={size:1800,res:GFX.lite?360:470,glow:'#93407f',fieldPal:['#8fbf5a'],hedge:'#5f8a45',amp:.55,thermals:ISL.filter((_,i)=>i%2===0).map(I=>({x:I.x,z:I.z,y:14})),
    height(x,z){let h=-8.6+fbm(x*.006+3,z*.006)*3;for(const I of ISL){if(Math.abs(x-I.x)>62||Math.abs(z-I.z)>62)continue;const [u,v]=loc(I,x,z),q=Math.hypot(u/I.a,v/I.b)+(fbm(x*.05+I.i*7,z*.05)-.5)*.34;if(q>1.5)continue;
        let k=mix(-8,1.9,ss(1.26,.86,q));const cut=I.cut?I.cut(u):0;k=mix(k,-4.5,cut);k+=I.top(u,v)*ss(1.1,.8,q)*(1-cut);h=Math.max(h,k);}
      for(const [a,b,H,R] of KARST){const d2=(x-a)**2+(z-b)**2;if(d2>R*9)continue;const q=Math.sqrt(d2/R)*(1+(fbm(x*.05+a,z*.05)-.5)*.5);h=Math.max(h,H*ss(1.16,.78,q)*(.72+.5*fbm(x*.045+a,z*.045+b))-4*ss(.95,1.35,q));}
      return h;},
    color(x,z,h,sl,c){isleColor(x,z,h,sl,c);for(const i of [2,8]){const I=ISL[i];if(!I)continue;const [u,v]=loc(I,x,z);if(Math.abs(u)<40&&Math.abs(v)<30)paint2(c,'#cdbf9f','#b9a988',fbm(x*.1,z*.1),ss(1,.7,Math.hypot(u/26,v/18))*.85);}
      {const [u,v]=loc(ISL[0],x,z);if(Math.abs(u)<40&&Math.abs(v)<36&&h>3)paint(c,'#6f9a4e',.45);}},
    ranges:[{r:2350,f:3,seed:21,haze:.34,hazeY:60,rock:'#69705c',dark:'#45543c',amp:a=>18+74*Math.max(0,Math.sin(a*1.5+2.4))},{r:2900,f:5,seed:8,haze:.5,hazeY:110,rock:'#6f726a',dark:'#4c5a48',amp:a=>14+190*Math.max(0,Math.sin(a*1.1+3.4))}]};
  const S=sea(canvas,{map});if(!S)return false;const {scene,camera,env,upd,night}=S;
  /* ---------- helpers for the islands ---------- */
  const people=[],P0=V(0,0,0),UP=V(0,1,0),Q=new THREE.Quaternion(),M=new THREE.Matrix4(),dv=V(0,0,0),sv=V(1,1,1),box=new THREE.BoxGeometry(1,1,1);
  // straight members between two points; they may move and change colour
  const setBar=(m,i,a,b,w,d=w)=>{dv.subVectors(b,a);const l=dv.length()||1e-4;Q.setFromUnitVectors(UP,dv.divideScalar(l));P0.addVectors(a,b).multiplyScalar(.5);M.compose(P0,Q,sv.set(w,l,d));m.setMatrixAt(i,M);};
  const bars=(g,L,mat)=>{const m=new THREE.InstancedMesh(box,mat||gloss('#ffffff',{roughness:.5}),L.length);L.forEach(([a,b,w,c,d],i)=>{setBar(m,i,a,b,w,d);m.setColorAt(i,C(c));});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);return m;};
  const lit=(c,k=1)=>{const m=std(c,{emissive:c,emissiveIntensity:.25*k,flatShading:false});night.push(q=>{m.emissiveIntensity=(.22+.8*q)*k;});return m;};
  const shine=new THREE.SpriteMaterial({map:glow(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});night.push(k=>{shine.opacity=.12+.5*k;});
  const spark=(g,x,y,z,s)=>{const q=new THREE.Sprite(shine);q.position.set(x,y,z);q.scale.setScalar(s);g.add(q);return q;};
  const site=ISL.map(I=>{const g=new THREE.Group();g.position.set(I.x,0,I.z);g.rotation.y=I.ry;scene.add(g);const wo=(u,v)=>[I.x+u*I.cs+v*I.sn,I.z-u*I.sn+v*I.cs];
    return {...I,g,wo,gh:(u,v)=>meshH(map,...wo(u,v)),near:0,run:[],
      man(u,v,ry,a='idle',seed=1,o={}){const [x,z]=wo(u,v),q={x,y:o.y??meshH(map,x,z),z,ry:ry+I.ry,a,seed,rate:o.rate||1,look:o.look};people.push(q);return q;}};});
  const BUILD=[uvito,vault,viaduct,qubits,tragwerk,wings,pavilion,footbridge,siteWork];
  BUILD.slice(0,n).forEach((f,i)=>{reseed(100+i*13);f(site[i]);});

  /* 1. a hillside settlement: houses on steps, a cable car over the roofs, trees that hold the slope */
  function uvito(I){const L=[];const cols=['#c9724a','#d98b5f','#e0a070','#efe4cf','#7fb2e0','#f2cf63','#e98b8b','#9ccf88','#c9724a','#d2875c'];
    for(let k=0;k<1500&&L.length<(GFX.lite?120:165);k++){const v=11-rnd()*29,u=(rnd()-.5)*50,[x,z]=I.wo(u,v),h=map.height(x,z);if(h<3||h>31)continue;if(Math.abs(u+6-v*.35)<1.5)continue;if(L.some(q=>Math.hypot(q.x-x,q.z-z)<3.7))continue;const w=2.7+rnd()*1.1;L.push({x,z,w,d:w*(.9+rnd()*.4),h:2.5+rnd()*(rnd()<.3?4:1.6),ry:I.ry+(rnd()-.5)*.5,type:rnd()<.72?'flat':'gable',body:pick(cols),roof:pick(['#a8513b','#9aa0a6','#b98a5a','#7f8a92']),trim:pick(['#b9b2a6','#c9bfae','#a8513b']),tank:rnd()<.34?pick(['#2a2d33','#2f6fb3']):null});}
    houses(scene,map,L,night);const T=[];for(let k=0;k<500&&T.length<46;k++){const v=20-rnd()*42,u=(rnd()-.5)*66,[x,z]=I.wo(u,v),h=map.height(x,z);if(h<2.6||L.some(q=>Math.hypot(q.x-x,q.z-z)<3.4))continue;const s=.62+rnd()*.7;T.push({x,y:h+s*2.5,z,s,c:pick(['#3f8a3d','#56a044','#2f7a37','#6a9a40'])});}plant(scene,T);
    const st=[[-25,17],[-9,3],[7,-12],[15,-19]].map(([u,v])=>V(u,I.gh(u,v),v)),H=[7,8.5,8.5,6.5],top=st.map((p,i)=>V(p.x,p.y+H[i],p.z));
    st.forEach((p,i)=>{if(i===0||i===3){add(I.g,new THREE.BoxGeometry(6,4.4,5),soft('#f4f2ec'),p.x,p.y+2.2,p.z);add(I.g,new THREE.BoxGeometry(7,.5,6.4),soft(ACC),p.x,p.y+7.4,p.z);bars(I.g,[-1,1].flatMap(a=>[-1,1].map(b=>[V(p.x+a*2.6,p.y+4.4,p.z+b*2.2),V(p.x+a*2.6,p.y+7.4,p.z+b*2.2),.28,CREAM])));}else{add(I.g,new THREE.CylinderGeometry(.28,.5,H[i],8),soft('#d8dde0',{metalness:.3,roughness:.4}),p.x,p.y+H[i]/2,p.z);add(I.g,new THREE.BoxGeometry(3.6,.3,.5),soft('#d8dde0'),p.x,p.y+H[i],p.z);}});
    const at=(t,sd,out)=>{const q=t*(top.length-1),i=Math.min(top.length-2,q|0),f=q-i,a=top[i],b=top[i+1];out.lerpVectors(a,b,f);out.y-=Math.sin(Math.PI*f)*1.1;out.x+=sd*1.4;return out;},p=V(0,0,0);
    for(const sd of [-1,1]){const pts=[];for(let i=0;i<=48;i++)pts.push(at(i/48,sd,V(0,0,0)));add(I.g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.055,5),soft('#3a3f48'),0,0,0);}
    const cab=[];for(let i=0;i<7;i++){const c=new THREE.Group(),col=['#d9633b','#2fa79b','#f2c14e'][i%3];add(c,new THREE.BoxGeometry(1.7,1.5,1.7),gloss(col),0,-2.5,0);add(c,new THREE.BoxGeometry(1.76,.66,1.76),gloss('#26313c',{roughness:.08}),0,-2.3,0);add(c,new THREE.CylinderGeometry(.05,.05,1.8,5),soft('#3a3f48'),0,-.85,0);spark(c,0,-2.4,0,3);I.g.add(c);cab.push(c);}
    I.run.push(t=>cab.forEach((c,i)=>{const q=(t*.028+i/cab.length*2)%2,up=q<1;at(up?q:2-q,up?-1:1,p);c.position.copy(p);c.rotation.x=Math.sin(t*1.3+i)*.04;}));
    I.man(-20,20.5,.4,'wave',3);I.man(-17.6,20,-.5,'talk',8);palms(scene,[[-30,13],[27,14],[31,4]].map(([u,v])=>{const [x,z]=I.wo(u,v);return {x,y:map.height(x,z),z,s:1};}),upd);}

  /* 2. a mesh one can walk through: a vault that swings in its second mode, coloured element by element */
  function vault(I){const R=9.2,DP=15,nu=34,nv=12,y0=I.gh(0,0)+.05,g=new THREE.Group();g.position.y=y0;g.rotation.y=-.42;I.g.add(g);const pal=['#2b4a9b','#2f7fb8','#36a9a6','#6fc17a','#c3d35a','#f2cf4e','#f0a03c','#e2703a','#c93a34'].map(c=>new THREE.Color(c));
    const pos=new Float32Array(nu*nv*18),col=new Float32Array(nu*nv*18),geo=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(pos,3),ca=new THREE.BufferAttribute(col,3);pa.setUsage(THREE.DynamicDrawUsage);ca.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',pa);geo.setAttribute('color',ca);
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true,roughness:.55}),uE={value:.1};mat.onBeforeCompile=s=>{s.uniforms.uE=uE;s.fragmentShader='uniform float uE;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*uE;');};night.push(k=>{uE.value=.12+.55*k;});
    const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);
    const E=new Float32Array(((nu+1)*nv+nu*(nv+1))*6),eg=new THREE.BufferGeometry(),ea=new THREE.BufferAttribute(E,3);ea.setUsage(THREE.DynamicDrawUsage);eg.setAttribute('position',ea);const wire=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0x1d2230,transparent:true,opacity:.62}));wire.frustumCulled=false;g.add(wire);
    const N=new Float32Array((nu+1)*(nv+1)*3),X=(i,j)=>(j*(nu+1)+i)*3;
    for(const s of [-1,1])add(g,new THREE.BoxGeometry(1.7,.7,DP+1.6),conc(),s*R,.1,0);
    const load=[];for(let i=0;i<5;i++){const a=new THREE.Group(),c=lit(ACC,.7);add(a,new THREE.CylinderGeometry(.13,.13,2,6),c,0,1.9,0);add(a,new THREE.ConeGeometry(.42,1,10),c,0,.5,0).rotation.x=Math.PI;g.add(a);load.push(a);}
    I.run.push(t=>{const A=1.15*Math.sin(t*1.5),B=.5*Math.sin(t*2.3+1),lx=Math.sin(t*.45)*.55;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const th=Math.PI*i/nu,z=(j/nv-.5)*DP,w=A*Math.sin(2*th)+B*Math.sin(th)*Math.cos(z*.24),r=R+w,k=X(i,j);N[k]=-Math.cos(th)*r;N[k+1]=.4+Math.sin(th)*r;N[k+2]=z;}
      let p=0;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const th=Math.PI*(i+.5)/nu,z=((j+.5)/nv-.5)*DP,cx=-Math.cos(th),q=Math.abs(A*4*Math.sin(2*th)+B*Math.sin(th))*.15+.34*Math.exp(-((cx-lx)**2)*9-z*z*.012)*Math.sin(th)+.22*(1-Math.sin(th)),c=pal[Math.max(0,Math.min(8,q*9|0))];
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const k=X(i+a,j+b);pos[p]=N[k];pos[p+1]=N[k+1];pos[p+2]=N[k+2];col[p]=c.r;col[p+1]=c.g;col[p+2]=c.b;p+=3;}}
      let e=0;const L=(a,b)=>{for(const k of [a,b]){const f=1.004;E[e++]=N[k]*f;E[e++]=N[k+1]*f;E[e++]=N[k+2];}};for(let j=0;j<nv;j++)for(let i=0;i<=nu;i++)L(X(i,j),X(i,j+1));for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++)L(X(i,j),X(i+1,j));
      pa.needsUpdate=ca.needsUpdate=ea.needsUpdate=true;
      load.forEach((a,i)=>{const u=Math.max(-.86,Math.min(.86,lx+(i-2)*.13)),th=Math.acos(-u),r=R+A*Math.sin(2*th);a.position.set(-Math.cos(th)*r,.4+Math.sin(th)*r+.1,DP*.18);});});
    const w=I.man(0,0,-.42,'walk',12,{look:{skin:'#c08a62',hair:'#1d1713',shirt:ACC,pants:'#2b3346',shoe:CREAM,extra:'#3f6a8a',wear:['hair','pack']}});I.run.push(t=>{const q=((t*1.25)%46)-23,s=q,a=-.42,u=Math.sin(a)*s,v=Math.cos(a)*s;const [x,z]=I.wo(u,v);w.x=x;w.z=z;w.y=map.height(x,z)+(Math.abs(s)<7?.05:0);});
    I.man(-15,9,1.2,'point',20);I.man(-16.6,10,1,'talk',21);trimPalms(I,[[-25,-8],[25,8],[27,-4],[-22,12]]);}

  /* 3. a piece of an old viaduct, looked over by a drone: every frame it sets is a defect it believes in */
  function viaduct(I){const y0=I.gh(0,0),g=new THREE.Group();g.position.y=y0;g.rotation.y=.16;I.g.add(g);
    const wall=(w,h,seed,cr)=>{const c=document.createElement('canvas'),k=GFX.lite?22:36;c.width=w*k;c.height=h*k;const q=c.getContext('2d');let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;q.fillStyle='#c4beb2';q.fillRect(0,0,c.width,c.height);
      for(let i=0;i<260;i++){q.fillStyle=`rgba(${r()<.5?'92,84,74':'255,250,240'},${.02+r()*.05})`;const a=r()*c.width,b=r()*c.height,R=(6+r()*60)*k/36;q.beginPath();q.ellipse(a,b,R,R*(.3+r()),r()*3,0,7);q.fill();}
      for(let i=0;i<w/1.4;i++){const x=r()*c.width,l=(.2+r()*.7)*c.height,gr=q.createLinearGradient(0,0,0,l);gr.addColorStop(0,'rgba(70,58,48,.32)');gr.addColorStop(1,'rgba(70,58,48,0)');q.fillStyle=gr;q.fillRect(x,0,(3+r()*12)*k/36,l);}
      for(const [x,y,R] of cr.spall||[]){q.fillStyle='#8a7867';q.beginPath();for(let a=0;a<12;a++){const f=R*(.7+r()*.5);q.lineTo((x+Math.cos(a/12*6.28)*f)*k,(y+Math.sin(a/12*6.28)*f*.7)*k);}q.fill();q.strokeStyle='#9a4a2c';q.lineWidth=3*k/36;for(let a=-1;a<2;a++){q.beginPath();q.moveTo((x-R*.7)*k,(y+a*.28)*k);q.lineTo((x+R*.7)*k,(y+a*.28)*k);q.stroke();}}
      const crack=(x,y,a,d,W)=>{if(d>13)return;const l=(.3+r()*.55)*k,x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;q.lineWidth=Math.max(.8,W*(1-d/15))*k/36;q.strokeStyle='#2b2622';q.beginPath();q.moveTo(x,y);q.lineTo(x2,y2);q.stroke();crack(x2,y2,a+(r()-.5)*1.1,d+1,W);if(r()<.3)crack(x2,y2,a+(r()-.5)*2.2,d+4,W*.6);};for(const [x,y,a,W] of cr.crack||[])crack(x*k,y*k,a,0,W||6);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:.95});};
    const con=conc(),faces=(m)=>[con,con,con,con,m,con];
    const pier=(x,w,h,m)=>{const a=add(g,new THREE.BoxGeometry(w,h,5),faces(m),x,h/2-1,0);add(g,new THREE.BoxGeometry(w+3.4,1.8,6.6),con,x,h-.2,0);return a;};
    pier(-13,5,13,wall(5,13,7,{crack:[[1,1,1.3,7],[4.2,6,2.1,5]],spall:[[3.4,10.4,.9]]}));pier(11,5,13,wall(5,13,31,{crack:[[4.4,.6,1.9,7],[.8,8,.5,5]],spall:[[1.5,4.2,.8]]}));
    add(g,new THREE.BoxGeometry(38,2.8,8.4),faces(wall(38,2.8,99,{crack:[[9,.2,1.2,6],[20,2.6,-1.3,6],[29,.1,1.7,5]],spall:[[24.5,1.6,.8]]})),-3,14.2,0);add(g,new THREE.BoxGeometry(38,.5,10.6),con,-3,15.8,0);
    for(const z of [-5,5])bars(g,Array.from({length:19},(_,i)=>[V(-21.5+i*2.05,16,z),V(-21.5+i*2.05,17.1,z),.13,'#8f959b']).concat([[V(-22,17.1,z),V(15.6,17.1,z),.13,'#8f959b']]));
    const reb=[];for(let i=0;i<22;i++)reb.push([V(16,13.1+(i%4)*.75,-3.8+i*.36),V(17.2+rnd()*1.6,12.8+(i%4)*.75+(rnd()-.6)*.9,-3.8+i*.36+(rnd()-.5)*.6),.09,'#9a4a2c']);bars(g,reb);
    boulders(scene,map,[[...I.wo(20,4),7,14]],'#c4beb2');
    // frames with open corners, and the drone that visits them
    const SP=[[-13.4,9.4,2.65,2,2.6],[-11.8,3.0,2.65,1.5,1.4],[10.2,9.2,2.65,1.8,1.8],[12.2,5.2,2.65,1.4,2],[2.4,14.2,4.35,2.4,1.2],[-10.8,14.2,4.35,2,1.2]],fr=SP.map(([x,y,z,w,h],i)=>{const m=std('#ffffff',{emissive:0xffffff,emissiveIntensity:1,flatShading:false}),q=new THREE.Group(),l=.36;q.position.set(x,y,z+.12);for(const a of [-1,1])for(const b of [-1,1]){const X=a*w,Y=b*h;for(const [p,s] of [[[X-a*w*l/2,Y,0],[w*l,.13,.1]],[[X,Y-b*h*l/2,0],[.13,h*l,.1]]]){const e=add(q,new THREE.BoxGeometry(...s),m,...p);e.castShadow=false;}}g.add(q);return {q,m,k:0,good:i%3!==1};});
    const dr=new THREE.Group(),dk=soft('#2a2f3d',{roughness:.4});add(dr,new THREE.BoxGeometry(1.1,.34,.8),dk,0,0,0);add(dr,new THREE.SphereGeometry(.24,12,8),soft('#11151c',{roughness:.1}),0,-.2,-.42);const rot=[];for(const a of [-1,1])for(const b of [-1,1]){const arm=add(dr,new THREE.BoxGeometry(1.1,.09,.12),dk,a*.62,.06,b*.5);arm.rotation.y=-a*b*.65;const r=add(dr,new THREE.CylinderGeometry(.55,.55,.02,20),std('#d8dde0',{transparent:true,opacity:.35,flatShading:false}),a*1.05,.2,b*.82);r.castShadow=false;rot.push(r);}spark(dr,0,-.1,.5,1.6);g.add(dr);
    const beam=new THREE.Mesh(new THREE.ConeGeometry(1,1,4,1,true).translate(0,-.5,0).rotateX(Math.PI/2).rotateZ(Math.PI/4),new THREE.MeshBasicMaterial({color:'#ffd9a0',transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));g.add(beam);
    const cur=V(0,8,12),to=V(0,0,0),red=C(ACC),teal=C('#36c9b4');I.run.push((t,dt)=>{const q=t/3.4,i=(q|0)%fr.length,f=q-(q|0),F=fr[i];to.set(SP[i][0]+Math.sin(t*.9)*.5,SP[i][1]+.6+Math.sin(t*1.7)*.25,SP[i][2]+7.2);cur.lerp(to,1-Math.exp(-dt*2.2));dr.position.copy(cur);dr.rotation.set(Math.sin(t*2)*.04,0,(to.x-cur.x)*-.05);
      fr.forEach((e,j)=>{const on=j===i&&f>.28?1:0;e.k+=(on-e.k)*(1-Math.exp(-dt*7));e.m.color.copy(e.good?teal:red);e.m.emissive.copy(e.m.color);e.m.emissiveIntensity=.35+e.k*1.7;e.q.scale.setScalar(1.12-.12*e.k+(e.k>.02&&e.k<.95?Math.sin(t*30)*.01:0));});
      const L=Math.max(.1,cur.z-SP[i][2]);beam.position.set(cur.x,cur.y-.2,cur.z-.4);beam.scale.set(SP[i][3]*1.42*(.3+.7*F.k),SP[i][4]*1.42*(.3+.7*F.k),L);beam.lookAt(g.localToWorld(to.set(SP[i][0],SP[i][1],SP[i][2])));beam.rotateY(Math.PI);beam.material.opacity=.05+.15*F.k;});
    I.man(-3.4,11,3.1,'point',31,{look:{...stranger(31),shirt:'#f2b134',wear:['helmet']}});I.man(-1.6,12,3.4,'phone',32,{look:{...stranger(34),shirt:ACC,wear:['helmet']}});trimPalms(I,[[-28,-5],[28,-8]]);}

  /* 4. three qubits: glass spheres whose state swings round, tied by light */
  function qubits(I){const at=[[-13,0],[0,-3],[13,0]].map(([u,v],i)=>V(u,I.gh(u,v)+[7.2,7.6,7.2][i],v)),R=4.3,glass=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color('#bfe6ff')},uK:{value:.6}},vertexShader:'varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader:'uniform vec3 uC;uniform float uK;varying vec3 vN,vV;void main(){float f=pow(1.-abs(dot(vN,vV)),2.4),s=pow(max(0.,dot(normalize(vN),normalize(vec3(-.4,.7,.6)))),40.);gl_FragColor=vec4(uC*(.75+f)+s,clamp(.09+f*uK+s*.8,0.,1.));}'});
    const ring=soft('#e9eef4',{roughness:.3,emissive:'#9fc6e8',emissiveIntensity:.2}),arrow=lit(ACC,1.1);night.push(k=>{glass.uniforms.uK.value=.55+.35*k;ring.emissiveIntensity=.2+.7*k;});const S3=at.map((p,i)=>{const g=new THREE.Group();g.position.copy(p);I.g.add(g);const s=new THREE.Mesh(new THREE.SphereGeometry(R,40,28),glass);s.renderOrder=3;g.add(s);const T=(rx,ry,r=.045)=>{const m=add(g,new THREE.TorusGeometry(R,r,6,72),ring,0,0,0);m.rotation.set(rx,ry,0);m.castShadow=false;};T(Math.PI/2,0,.06);T(0,0);T(0,Math.PI/2);
      add(g,new THREE.CylinderGeometry(.03,.03,R*2,5),ring,0,0,0).castShadow=false;const a=new THREE.Group();add(a,new THREE.CylinderGeometry(.13,.13,R*.8,8),arrow,0,R*.4,0);add(a,new THREE.ConeGeometry(.42,R*.24,14),arrow,0,R*.88,0);g.add(a);const tip=spark(a,0,R,0,3.4);
      const n=70,tr=new Float32Array(n*3),tg=new THREE.BufferGeometry(),ta=new THREE.BufferAttribute(tr,3);tg.setAttribute('position',ta);const l=new THREE.Line(tg,new THREE.LineBasicMaterial({color:ACC,transparent:true,opacity:.9}));l.frustumCulled=false;g.add(l);
      add(I.g,new THREE.CylinderGeometry(1.1,1.8,2.4,7),std('#8f897f'),p.x,p.y-R-1.9,p.z);return {g,a,tr,ta,n,tip,i,base:p.y};});
    const link=[];for(let i=0;i<2;i++){const m=new THREE.Mesh(new THREE.BufferGeometry(),lit('#8fd8ff',1.2));I.g.add(m);link.push(m);}
    const d=V(0,0,0);I.run.push((t,dt)=>{for(const q of S3){q.g.position.y=q.base+Math.sin(t*.8+q.i*1.4)*.35;const th=1.05+.62*Math.sin(t*.37+q.i*2.1),ph=t*(1.1+q.i*.28)*(q.i===1?-1:1);d.set(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));q.a.quaternion.setFromUnitVectors(UP,d);
        if((q.w=(q.w||0)+dt)>.045||!q.on){q.w=0;const A=q.tr;if(!q.on){q.on=1;for(let k=0;k<q.n;k++)A.set([d.x*R,d.y*R,d.z*R],k*3);}A.copyWithin(3,0,(q.n-1)*3);}q.tr[0]=d.x*R;q.tr[1]=d.y*R;q.tr[2]=d.z*R;q.ta.needsUpdate=true;}
      if((I.lk=(I.lk||0)+1)%2)link.forEach((m,i)=>{const a=S3[i].g.position,b=S3[i+1].g.position,pts=[];for(let k=0;k<=18;k++){const f=k/18,e=Math.sin(Math.PI*f);pts.push(V(mix(a.x+R,b.x-R,f),mix(a.y,b.y,f)+Math.sin(f*12-t*5+i*2)*.5*e,mix(a.z,b.z,f)));}m.geometry.dispose();m.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.07,5);});});
    I.man(-5.4,13,3.3,'idle',40);I.man(-3.9,13.6,2.9,'point',43);trimPalms(I,[[-26,3],[26,5]]);}

  /* 5. a truss between two rocks; a load rolls over it and every member shows its force */
  function tragwerk(I){const n=12,Lx=43,x0=-Lx/2,dx=Lx/n,H=5.2,W=4.6,yb=Math.min(I.gh(-23,0),I.gh(23,0))+.2,g=new THREE.Group();g.position.y=yb;I.g.add(g);
    const MB=[];for(const z of [-W/2,W/2]){for(let i=0;i<n;i++)MB.push({a:[i,0],b:[i+1,0],z,t:'b',i});for(let i=1;i<n-1;i++)MB.push({a:[i,1],b:[i+1,1],z,t:'t',i});for(let i=0;i<n;i++)MB.push(i<n/2?{a:[i,0],b:[i+1,1],z,t:'d',i,s:i?1:-1,end:!i}:{a:[i+1,0],b:[i,1],z,t:'d',i,s:-1,end:i===n-1});for(let i=1;i<n;i++)MB.push({a:[i,0],b:[i,1],z,t:'v',i});}
    // diagonals run up towards the middle on the outside panels: turn them so that they hang in tension
    for(const m of MB)if(m.t==='d'&&!m.end){m.a=m.i<n/2?[m.i,1]:[m.i+1,1];m.b=m.i<n/2?[m.i+1,0]:[m.i,0];}
    const cr=[];for(let i=0;i<=n;i++)cr.push([i,0]);for(let i=1;i<n;i++)cr.push([i,1]);
    const mesh=bars(g,MB.map(()=>[V(0,0,0),V(0,1,0),.4,CREAM]),std('#ffffff',{flatShading:false,roughness:.45,metalness:.15})),mc=bars(g,cr.map(()=>[V(0,0,0),V(0,1,0),.26,'#e6dfd2'])),deck=inst(box,std('#8f8a80',{surf:LAYER.concrete,span:2}),Array.from({length:n},()=>({x:0,y:0,z:0})));deck.frustumCulled=false;g.add(deck);
    for(const s of [-1,1])add(g,new THREE.BoxGeometry(3,2.4,7),conc(),s*(Lx/2+.4),-1.3,0);
    const car=model('jeep',ACC).g;car.scale.setScalar(1.15);g.add(car);const a=V(0,0,0),b=V(0,0,0),cT=C(ACC),cC=C('#2f86a8'),c0=C('#efe9dc'),cc=new THREE.Color(),mv=V(0,0,0);
    I.run.push(t=>{const q=(t*.075)%2,xl=q<1?q:2-q,p=Math.max(0,Math.min(1,xl*1.16-.08)),on=ss(-.08,.02,xl*1.16-.08)*ss(1.08,.98,xl*1.16-.08);const u=f=>{f=Math.max(0,Math.min(1,f));const b0=Math.min(f,p),b1=Math.max(f,p);return -1.05*on*16*b0*(1-b1)*(1-(b0*b0+(1-b1)**2))/4*1.6-.12*Math.sin(Math.PI*f);};
      const N=(i,top,z,o)=>o.set(x0+i*dx,(top?H:0)+u(i/n),z),MM=f=>on*Math.min(f,p)*(1-Math.max(f,p))*4+.18*4*f*(1-f),SH=f=>on*(f<p?1-p:-p)+.3*(1-2*f);
      MB.forEach((m,k)=>{N(m.a[0],m.a[1],m.z,a);N(m.b[0],m.b[1],m.z,b);setBar(mesh,k,a,b,m.t==='v'?.3:.42,m.t==='d'?.3:.42);const f=(m.i+.5)/n;let F=m.t==='b'?MM(f):m.t==='t'?-MM(f):m.t==='v'?-Math.abs(SH(m.i/n))*.5:SH(f)*(f<.5?1:-1)*(m.end?-1:1);F=Math.max(-1,Math.min(1,F*1.6));mesh.setColorAt(k,cc.copy(c0).lerp(F>0?cT:cC,Math.pow(Math.abs(F),.7)));});
      cr.forEach(([i,top],k)=>{N(i,top,-W/2,a);N(i,top,W/2,b);setBar(mc,k,a,b,.26);});
      for(let i=0;i<n;i++){N(i,0,0,a);N(i+1,0,0,b);mv.addVectors(a,b).multiplyScalar(.5);M.compose(P0.set(mv.x,mv.y+.32,0),Q.setFromAxisAngle(V(0,0,1),Math.atan2(b.y-a.y,dx)),sv.set(dx,.22,W-.5));deck.setMatrixAt(i,M);}
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=mc.instanceMatrix.needsUpdate=deck.instanceMatrix.needsUpdate=true;
      const X=mix(-Lx/2-7,Lx/2+7,xl),f=(X-x0)/Lx,inn=f>0&&f<1;car.position.set(X,inn?u(f)+.45:mix(.45,I.gh(X,0)-yb,ss(0,3,Math.abs(X)-Lx/2)),0);car.rotation.y=q<1?Math.PI/2:-Math.PI/2;});
    I.man(-29,6,1.6,'wave',51);trimPalms(I,[[-31,-7],[33,6]]);}

  /* 6. a house of two wings: the roofs lift off and show what each attic is for */
  function wings(I){const y=I.gh(0,0),g=new THREE.Group();g.position.set(-1,y,0);g.rotation.y=-.38;I.g.add(g);const lime=std('#e2d3b4',{span:2.8,grain:.8}),tile=tiled(std('#a8573f',{side:THREE.DoubleSide,grain:.5,bump:.4})),wood=timber('#a9764a'),dark=gloss('#26313c',{roughness:.08}),frame=soft('#f6f1e6'),win=lit('#ffcf8a',.5);
    const wing=(w,h,d,x,z,ry,floors)=>{const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=ry;g.add(a);add(a,new THREE.BoxGeometry(w,h,d),lime,0,h/2,0);add(a,new THREE.BoxGeometry(w+.3,.6,d+.3),std('#a89f90',{surf:LAYER.stone,span:1.8,grain:1}),0,.3,0);for(let f=0;f<floors;f++)for(let i=0;i<Math.round(w/2.6);i++)for(const s of [-1,1]){const X=(i+.5)*w/Math.round(w/2.6)-w/2,Y=1.9+f*3.1;add(a,new THREE.BoxGeometry(1.25,1.7,.12),frame,X,Y,s*(d/2+.03));add(a,new THREE.BoxGeometry(1,1.45,.14),(i*7+f*3+(s>0?1:0))%3?dark:win,X,Y,s*(d/2+.05));}
      add(a,new THREE.BoxGeometry(w+.5,.3,d+.5),wood,0,h+.1,0);const rh=d*.42,r=new THREE.Group();a.add(r);const sl=Math.hypot(d/2+.6,rh);for(const s of [-1,1]){const p=add(r,new THREE.BoxGeometry(w+1.2,.22,sl),tile,0,rh/2+.1,s*(d/4+.15));p.rotation.x=s*Math.atan2(rh,d/2+.3);}
      const raf=[];for(let i=0;i<=8;i++){const X=-w/2+.2+i*(w-.4)/8;for(const s of [-1,1])raf.push([V(X,-.05,s*(d/2+.2)),V(X,rh-.15,0),.16,'#c08f5c']);}bars(r,raf);const gab=new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,rh-.1)]);
      return {a,r,h,w,d,rh};};
    const A=wing(17,6.6,8,2.5,-2,0,2),B=wing(13,6.6,7.4,-9.7,2.2,Math.PI/2,2);
    // offices under one roof, storage under the other
    const inA=new THREE.Group();inA.position.y=A.h+.25;A.a.add(inA);for(let i=0;i<5;i++){const x=-6.4+i*3.2;for(const z of [-1.5,1.5]){add(inA,new THREE.BoxGeometry(1.9,.1,1),soft('#e8d3ac'),x,.85,z);for(const a of [-.8,.8])add(inA,new THREE.BoxGeometry(.08,.8,.8),wood,x+a,.4,z);add(inA,new THREE.BoxGeometry(.8,.5,.06),dark,x,1.25,z-.2);}spark(inA,x,2.1,0,2.6);}
    const inB=new THREE.Group();inB.position.y=B.h+.25;B.a.add(inB);const bx=[];for(let i=0;i<34;i++){const s=.8+rnd()*.7,x=-5.4+(i%9)*1.35+rnd()*.3,z=[-2.2,-.2,1.9][i%3]+rnd()*.3,l=i>26?1:0;bx.push({x,y:s*.5+l*1.1,z,s,sy:s*.9,ry:rnd()*.3,c:pick(['#c79a63','#b98652','#d9b07a','#8fb0bd','#d9633b'])});}inB.add(inst(box,soft('#ffffff'),bx));
    I.run.push(t=>{const f=q=>ss(-.2,.75,Math.sin(q));A.r.position.y=A.h+.3+f(t*.55)*4.2;B.r.position.y=B.h+.3+f(t*.55-1.1)*4.2;A.r.rotation.z=f(t*.55)*Math.sin(t*.8)*.012;});
    const [ax,az]=[.38,0];void ax;void az;
    for(const [u,v,r,a,s] of [[6,12,-.5,'talk',61],[7.5,12.6,3.6,'idle',62],[-5,13,2.6,'point',63]])I.man(u,v,r,a,s);const T=[[17,8],[-22,9],[20,-6],[-8,17]].map(([u,v])=>{const [x,z]=I.wo(u,v),s=1+rnd()*.4;return {x,y:map.height(x,z)+s*2.5,z,s,c:pick(['#56a044','#6a9a40','#3f8a3d'])};});plant(scene,T);trimPalms(I,[[-28,-3],[27,3]]);}

  /* 7. the pavilion of leftovers: planks of every length and colour, twisted into a room */
  function pavilion(I){const y=I.gh(0,0),g=new THREE.Group();g.position.y=y;I.g.add(g);const WD=['#b98c5a','#a7764b','#c9a06c','#8e6a48','#d8b483','#9c5a3a','#7f9aa0','#c4553a'],L=[],n=30,R0=9.4,R1=6.6,H=8.6,tw=1.12;add(g,new THREE.CylinderGeometry(R0+1,R0+1.5,.5,48),std('#c9b894',{surf:LAYER.concrete,span:2.4}),0,.1,0);
    const pt=(a,k,r)=>V(Math.cos(a)*r,.35+k*H,Math.sin(a)*r);for(let i=0;i<n;i++){const a=i/n*6.2832;if(Math.abs(Math.atan2(Math.sin(a-1.35),Math.cos(a-1.35)))>.32)L.push([pt(a,0,R0),pt(a+tw,1+rnd()*.1,R1),.2,pick(WD),.62]);const b=a+.1;if(Math.abs(Math.atan2(Math.sin(b-1.75),Math.cos(b-1.75)))>.32)L.push([pt(b,0,R0),pt(b-tw,1+rnd()*.1,R1),.2,pick(WD),.5]);}
    for(let k=0;k<3;k++)for(let i=0;i<20;i++){const a=i/20*6.2832,b=(i+1.25)/20*6.2832,r=[R1+.2,5.1,3.3][k],q=[1,1.12,1.2][k];L.push([pt(a,q,r),pt(b,q+.012,r),.22,pick(WD),.3]);}
    for(let i=0;i<26;i++){const a=i/26*6.2832;L.push([pt(a,1.02,R1+.7),pt(a+.95,1.24,1.6),.16,pick(WD),.5]);}
    for(let i=0;i<14;i++){const a=i/14*6.2832+.2;if(Math.abs(Math.atan2(Math.sin(a-1.55),Math.cos(a-1.55)))<.5)continue;L.push([pt(a-.18,.055,6.9),pt(a+.18,.055,6.9),.16,pick(WD),1.1]);}
    bars(g,L,std('#ffffff',{surf:LAYER.planks,span:1.1,grain:.9,bump:1.1}));
    const ln=lit('#ffc774',1.3);for(let i=0;i<9;i++){const a=i/9*6.2832,r=i%3?3.6:1.2,h=5.4+(i%4)*.7;add(g,new THREE.SphereGeometry(.34,12,8),ln,Math.cos(a)*r,h,Math.sin(a)*r).castShadow=false;add(g,new THREE.CylinderGeometry(.015,.015,9.6-h,4),soft('#3a3f48'),Math.cos(a)*r,(9.6+h)/2,Math.sin(a)*r);spark(g,Math.cos(a)*r,h,Math.sin(a)*r,4.4);}
    I.lamp=[0,4.8,0,'#ffb45e',150,.1];
    [[0,2,3.1,'dance',70],[1.8,.4,-1.2,'dance2',71],[-1.7,.2,1,'clap',72],[-3.5,14.5,2.9,'talk',73],[-2,15,-1.9,'idle',74],[2.8,3.6,-2.4,'cheer',75]].forEach(([u,v,r,a,s])=>I.man(u,v,r,a,s,{y:Math.hypot(u,v)<9?y+.36:undefined}));
    const pole=(u,v,h)=>{const [x,z]=I.wo(u,v),q=map.height(x,z);bars(scene,[[V(x,q,z),V(x,q+h,z),.2,'#8a6a4a']]);return V(x,q+h,z);},F=['#d9633b','#f4efe6','#f2c14e','#2fa79b','#8a3f7c'];const a=pole(-19,11,6),b=pole(18,12,6);bunting(scene,upd,a,b,2.4,F);trimPalms(I,[[-24,-4],[24,2],[20,-9]]);}

  /* 8. the light footbridge under its walkers, with the shape it would like to swing in */
  function footbridge(I){const n=30,Lx=27,yb=Math.min(I.gh(-16.5,0),I.gh(16.5,0))+.15,g=new THREE.Group();g.position.y=yb;I.g.add(g);const seg=bars(g,Array.from({length:n},()=>[V(0,0,0),V(0,1,0),.3,INK])),post=bars(g,Array.from({length:(n/2+1)*2},()=>[V(0,0,0),V(0,1,0),.1,'#dfe4e6'])),rail=bars(g,Array.from({length:n*2},()=>[V(0,0,0),V(0,1,0),.12,CREAM]));
    for(const s of [-1,1])add(g,new THREE.BoxGeometry(3.2,2.6,5),conc(),s*(Lx/2+1.2),-1.35,0);
    const bulbs=[];for(let i=0;i<=n/2;i++)for(const z of [-1.45,1.45])bulbs.push(spark(g,0,0,z,1.15));const bm=inst(new THREE.SphereGeometry(.13,8,6),lit('#ffd08a',1.2),bulbs.map(()=>({x:0,y:0,z:0})),false);bm.frustumCulled=false;g.add(bm);
    const ghosts=[-1,1].map(k=>{const m=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:41},(_,i)=>V((i/40-.5)*Lx,k*1.75*Math.sin(Math.PI*i/40)+.1,1.5))),new THREE.LineDashedMaterial({color:ACC,dashSize:.6,gapSize:.45}));m.computeLineDistances();g.add(m);return m;});void ghosts;
    const w=[0,1,2].map(i=>I.man(0,0,0,'walk',80+i,{rate:1.05}));const a=V(0,0,0),b=V(0,0,0);
    I.run.push(t=>{const A=1.35*(.62+.38*Math.sin(t*.25)),u=f=>-A*Math.sin(t*4.4)*Math.sin(Math.PI*f)*.62-.16*Math.sin(Math.PI*f),X=f=>(f-.5)*Lx;for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n;setBar(seg,i,a.set(X(f0),u(f0),0),b.set(X(f1),u(f1),0),.28,2.9);seg.setColorAt(i,new THREE.Color(INK).lerp(C(ACC),Math.min(1,Math.abs(u((f0+f1)/2))/1.1)));for(const s of [0,1]){const z=s?1.45:-1.45;setBar(rail,i*2+s,a.set(X(f0),u(f0)+1.2,z),b.set(X(f1),u(f1)+1.2,z),.11);}}
      for(let i=0;i<=n/2;i++){const f=i/(n/2);for(const s of [0,1]){const z=s?1.45:-1.45;setBar(post,i*2+s,a.set(X(f),u(f),z),b.set(X(f),u(f)+1.2,z),.09);const q=bulbs[i*2+s];q.position.set(X(f),u(f)+1.4,z);M.makeTranslation(X(f),u(f)+1.38,z);bm.setMatrixAt(i*2+s,M);}}
      seg.instanceMatrix.needsUpdate=seg.instanceColor.needsUpdate=post.instanceMatrix.needsUpdate=rail.instanceMatrix.needsUpdate=bm.instanceMatrix.needsUpdate=true;
      w.forEach((p,i)=>{const q=((t*.052+i*.31)%2),fw=q<1,f=fw?q:2-q,x=(f-.5)*(Lx+9),ff=x/Lx+.5,z=(i-1)*.8;const [wx,wz]=I.wo(x,z);p.x=wx;p.z=wz;p.y=ff>0&&ff<1?yb+u(ff)+.15:Math.max(map.height(wx,wz),yb-.05);p.ry=I.ry+(fw?Math.PI/2:-Math.PI/2);});});
    I.lamp=[0,yb+9,11,'#ffc48a',80,0];I.man(-21,5.5,1.2,'wave',90);I.man(20,6,-1,'phone',91);trimPalms(I,[[-29,-3],[29,3],[-26,7]]);}

  /* 9. a site that listens: a shout spreads, four masts hear it and their lines meet where it came from */
  function siteWork(I){const y=I.gh(0,0),g=new THREE.Group();g.position.y=y;I.g.add(g);const con=conc(),L=[],yel=lit('#f2b134',.25);const fx0=-3;for(let f=0;f<3;f++){add(g,new THREE.BoxGeometry(15,.45,10),con,fx0,.2+f*3.6,0);if(f<2||1)for(const x of [-6.6,-2.2,2.2,6.6])for(const z of [-4.2,4.2])if(f<2||x<0)L.push([V(fx0+x,.4+f*3.6,z),V(fx0+x,3.7+f*3.6,z),.55,CON]);}
    for(let i=0;i<8;i++)for(let k=0;k<3;k++)L.push([V(fx0+2.2+(i%2)*4.4+(k-1)*.14,7.6,i<4?-4.2+(i>1?.2:-.2):4.2+(i>5?.2:-.2)),V(fx0+2.2+(i%2)*4.4+(k-1)*.16,8.9,i<4?-4.2+(i>1?.2:-.2):4.2+(i>5?.2:-.2)),.06,'#9a4a2c']);bars(g,L);
    const sc=[];for(let f=0;f<4;f++)for(let i=0;i<6;i++){const x=fx0-7+i*2.8;sc.push([V(x,f*2.2,6.2),V(x,f*2.2+2.2,6.2),.1,'#c9ced5']);if(i<5){sc.push([V(x,f*2.2+2.1,6.2),V(x+2.8,f*2.2+2.1,6.2),.1,'#c9ced5']);if((i+f)%2)sc.push([V(x,f*2.2,6.2),V(x+2.8,f*2.2+2.1,6.2),.07,'#c9ced5']);}}bars(g,sc);
    const mast=[],cx=12,cz=-5,Hc=25;for(const a of [-.7,.7])for(const b of [-.7,.7])mast.push([V(cx+a,0,cz+b),V(cx+a,Hc,cz+b),.17,'#f2b134']);for(let k=0;k<14;k++){const h=k*Hc/14,s=k%2?1:-1;mast.push([V(cx-.7*s,h,cz+.7),V(cx+.7*s,h+Hc/14,cz+.7),.1,'#f2b134'],[V(cx+.7,h,cz-.7*s),V(cx+.7,h+Hc/14,cz+.7*s),.1,'#f2b134']);}bars(g,mast);
    const jib=new THREE.Group();jib.position.set(cx,Hc,cz);g.add(jib);const J=[];for(const z of [-.55,.55])J.push([V(-8,0,z),V(24,0,z),.16,'#f2b134']);J.push([V(-1,1.5,0),V(24,1.1,0),.14,'#f2b134']);for(let k=0;k<17;k++){const x=k*1.5-1;J.push([V(x,0,-.55),V(x+.75,1.4,0),.08,'#f2b134'],[V(x+.75,1.4,0),V(x+1.5,0,.55),.08,'#f2b134']);}J.push([V(0,0,0),V(0,5,0),.3,'#f2b134'],[V(0,5,0),V(17,1.2,0),.06,INK],[V(0,5,0),V(-7,.2,0),.06,INK]);bars(jib,J);add(jib,new THREE.BoxGeometry(2.6,2,1.6),con,-7,-.9,0);add(jib,new THREE.BoxGeometry(1.5,1.6,1.5),soft('#f4f2ec'),1.1,-.9,1);
    const hook=new THREE.Group();jib.add(hook);const rope=add(hook,new THREE.BoxGeometry(.05,1,.05),soft(INK),0,-5,0),pal=add(hook,new THREE.BoxGeometry(2.4,.5,1.2),soft('#b98c5a'),0,-10,0);spark(jib,24,.8,0,2.6);
    // the four masts, the voice and the lines
    const V0=V(fx0+3.4,7.7,2.6),PO=[[-20,9],[17,10],[21,-9],[-19,-9]].map(([u,v])=>{const h=I.gh(u,v)-y;bars(g,[[V(u,h,v),V(u,h+6.6,v),.2,'#dfe4e6']]);const m=std('#2fa79b',{emissive:'#1fae9b',emissiveIntensity:.2,flatShading:false});add(g,new THREE.SphereGeometry(.42,14,10),m,u,h+7,v);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow(),color:'#5cf0d8',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));s.position.set(u,h+7,v);s.scale.setScalar(5);g.add(s);const p=V(u,h+7,v),ln=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1,5),new THREE.MeshBasicMaterial({color:'#5cf0d8',transparent:true,opacity:0,depthWrite:false}));dv.subVectors(V0,p);const l=dv.length();ln.quaternion.setFromUnitVectors(UP,dv.divideScalar(l));ln.position.addVectors(p,V0).multiplyScalar(.5);ln.scale.y=l;g.add(ln);return {p,m,s,ln,l,k:0};});
    const shell=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0}},vertexShader:'varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float uA;varying vec3 vN,vV;void main(){float f=1.-abs(dot(vN,vV)),a=(pow(f,7.)*.9+pow(f,2.)*.07)*uA;gl_FragColor=vec4(vec3(1.,.52,.3)*a,a);}'}));m.position.copy(V0);m.renderOrder=4;m.frustumCulled=false;g.add(m);return m;});
    const mark=new THREE.Mesh(new THREE.TorusGeometry(1.25,.1,8,40),lit(ACC,2));mark.position.copy(V0);g.add(mark);
    I.run.push((t,dt)=>{jib.rotation.y=.6+Math.sin(t*.13)*.9;const r=12+Math.sin(t*.21)*7,dr=11+Math.sin(t*.33)*4;hook.position.x=r;rope.scale.y=dr;rope.position.y=-dr/2;pal.position.y=-dr;
      const T=t%6.2,R=T*13;shell.forEach((m,i)=>{const q=Math.max(.01,R-i*3.2);m.scale.setScalar(q);m.visible=R>i*3.2;m.material.uniforms.uA.value=ss(38,10,q)*ss(0,1.5,q)*(1-i*.25);});for(const q of PO){const hit=R>q.l&&T<5.6?1:0;q.k+=(hit-q.k)*(1-Math.exp(-dt*6));q.m.emissiveIntensity=.2+q.k*.9;q.s.material.opacity=q.k*.6;q.ln.material.opacity=q.k*.75;}const all=PO.every(q=>q.k>.6);mark.scale.setScalar(all?1:2.4);mark.visible=all;mark.lookAt(camera.position);});
    const w=I.man(fx0+3.4,2.6,.4,'wave',95,{y:y+7.62,look:{...stranger(95),shirt:ACC,wear:['helmet']}});void w;for(const [u,v,r,a,s,h] of [[-6,1,1,'talk',96,4.03],[-4.6,1.5,-1.6,'idle',97,4.03],[-12,10.5,2.7,'walk',98,0],[8,9,2.2,'phone',99,0]])I.man(u,v,r,a==='walk'?'point':a,s,{y:h?y+h:undefined,look:{...stranger(s),shirt:pick(['#f2b134',ACC]),wear:['helmet']}});
    I.lamp=[-4,y+15,15,'#ffd6a4',150,0];add(g,new THREE.BoxGeometry(5.4,2.5,2.4),soft('#2f86a8'),-15.5,1.3,-2);trimPalms(I,[[-29,2],[29,-2]]);}
  function trimPalms(I,L){palms(scene,L.map(([u,v],i)=>{const [x,z]=I.wo(u,v);return {x,y:map.height(x,z),z,s:.95+(i%3)*.12};}).filter(p=>p.y>.4),upd);}

  /* ---------- the city at the end of the voyage ---------- */
  {reseed(77);const K=new Kit(),zc=Z0-D-300;const ground=add(scene,new THREE.BoxGeometry(1500,6,420),std('#b9b0a0',{surf:LAYER.concrete,span:5}),60,-.6,zc-200);ground.receiveShadow=false;add(scene,new THREE.BoxGeometry(1500,3,40),std('#e2cfa4',{surf:LAYER.sand,span:3,grain:1}),60,-.4,zc+18);const col=['#e88fb0','#f2c9a0','#9fd6cf','#f4efe6','#b7a4d8','#f0b48c','#dfe6ea'];
    for(let i=0;i<34;i++){const x=-620+i*40+rnd()*12,w=20+rnd()*12;K.wall(x,2.4,zc-14,w,10+rnd()*14,16,0,pick(col),1,3.5,3.2,rnd()<.4?'round':'box');}
    for(let i=0;i<(GFX.lite?46:84);i++){const x=60+(rnd()-.5)*(rnd()<.6?420:1200),c=Math.exp(-(((x-60)/260)**2)),w=20+rnd()*16,h=26+c*(40+rnd()*92)+rnd()*26;K.wall(x,2.4,zc-60-rnd()*260,w,h,w*(.8+rnd()*.5),0,pick(['#8fa3b5','#7f93a8','#a7b2bd','#5f7f8f','#c7bfb4','#b98a7a']),pick([2,2,3,5]),2.9,2.1);}
    K.build(scene,night);const P=[];for(let i=0;i<60;i++)P.push({x:-600+i*21+rnd()*8,y:1.1,z:zc+6+rnd()*18,s:1.3});palms(scene,P,upd);night.push(k=>cityNight(k*.8));}

  /* ---------- the boat ---------- */
  const boat=new THREE.Group();scene.add(boat);{const h=add(boat,hullGeo(7.4,2.5,1.15),gloss('#ebe6da'),0,-.42,0);h.receiveShadow=false;const s2=add(boat,hullGeo(7.5,2.56,.42),gloss('#a84f33'),0,.42,0);s2.receiveShadow=false;add(boat,new THREE.BoxGeometry(1.8,.12,4.7),timber('#ac8558',{span:.8}),0,.62,-.1);add(boat,new THREE.BoxGeometry(1.5,.5,1.7),gloss('#e6dac4'),0,.9,1.1);add(boat,new THREE.CylinderGeometry(.07,.1,10.4,8),timber('#b8925f'),0,5.6,.5);const bm=add(boat,new THREE.CylinderGeometry(.06,.06,4.2,6),timber('#b8925f'),0,1.95,-1.5);bm.rotation.x=Math.PI/2-.02;}
  // sails: strips of cloth, terracotta and cream like the wing, full of wind
  const sail=(A,B,Cc,cols,belly)=>{const n=9,m=6,p=[],c=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const f=i/n,q=j/m,a=A.clone().lerp(B,f),b=Cc.clone().lerp(B,f),P=a.lerp(b,q);P.x+=belly*Math.sin(Math.PI*Math.min(1,q*1.05))*(1-f)*Math.pow(Math.sin(Math.PI*Math.min(1,f*.8+.16)),.8);p.push(P.x,P.y,P.z);}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,a+1,b,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const h=g.toNonIndexed();for(let i=0;i<n;i++){const k=C(cols[(i/3|0)%cols.length]);for(let q=0;q<m*6;q++)c.push(k.r,k.g,k.b);}h.setAttribute('color',new THREE.Float32BufferAttribute(c,3));h.computeVertexNormals();const M=new THREE.Mesh(h,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85,emissive:0xffffff,emissiveIntensity:0}));M.castShadow=true;boat.add(M);return M;};
  const main=sail(V(0,2.1,.35),V(0,10.4,.45),V(0,2.05,-3.5),[ACC,CREAM,ACC],1.15),fore=sail(V(0,1.3,3.5),V(0,9.4,.65),V(0,1.75,.9),[CREAM,CREAM,ACC],.8);const lantern=spark(boat,0,2.2,-3.1,3.2);add(boat,new THREE.SphereGeometry(.16,10,8),lit('#ffc774',1.6),0,1.9,-3.1);void lantern;
  const bl=new THREE.PointLight('#ffb45e',0,26,1.7);bl.position.set(0,3,-2.4);boat.add(bl);night.push(k=>{bl.intensity=k*17;main.material.emissiveIntensity=fore.material.emissiveIntensity=0;});
  const wk=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:WIND.t,uA:{value:0},uL:{value:1}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uT,uA,uL;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}void main(){float y=vU.y,x=abs(vU.x-.5)*2.,w=.12+.88*(1.-y);float nn=n(vec2(vU.x*26.,(1.-y)*30.-uT*2.))*.65+n(vec2(vU.x*60.,(1.-y)*70.-uT*3.))*.35;float e=exp(-pow((x-w*.8)*11./(.35+w),2.))+.3*exp(-pow(x*3.2,2.))*y;float a=e*smoothstep(.3,.8,nn)*smoothstep(0.,.65,y)*smoothstep(1.,.93,y)*uA*.8;gl_FragColor=vec4(vec3(1.,.97,.92)*uL,a);}'});
  const wake=new THREE.Mesh(new THREE.PlaneGeometry(15,30).rotateX(-Math.PI/2).rotateY(Math.PI),wk);wake.position.set(0,.36,-12.5);wake.renderOrder=2;boat.add(wake);

  /* ---------- people ---------- */
  let crew=null,skipper=null;loadPeople().then(()=>{crew=staff(scene);for(const q of people){const p=crew.add(q.look||stranger(q.seed));p.play(q.a,.1,q.rate);q.p=p;}skipper=crew.add({skin:'#c08a62',hair:'#1d1713',shirt:ACC,pants:'#2b3346',shoe:CREAM,extra:'#3f6a8a',sleeve:true,wear:['hair']},{hero:true,M:new THREE.Matrix4()});skipper.play('bench',.1);}).catch(()=>{});
  const SM=new THREE.Matrix4();

  /* ---------- the day and the camera ---------- */
  const day=s=>{const u=Math.max(0,Math.min(1,s/D));return u<.5?mix(15,5,u*2):mix(5,-8.5,(u-.5)*2);};
  let sNow=Math.max(0,o.progress()),vel=0;const P=V(0,0,0),F=V(0,0,0),cam=V(0,0,0),look=V(0,0,0),lookS=V(0,0,0),aim=V(0,0,0),foc=V(0,0,0);
  const lamp=new THREE.PointLight('#ffc48a',0,64,1.5);scene.add(lamp);
  function place(s,dt,snap){const t=S.t,sm=small(),x=px(s),z=Z0-s,yaw=Math.atan2(px(s+2)-px(s-2),-4),end=ss(D-150,D-20,s);
    P.set(x,Math.sin(t*1.25)*.16+.12,z);boat.position.copy(P);const v=Math.min(1,Math.abs(vel)/34);boat.rotation.set(Math.sin(t*1.1)*.022-.02*v,yaw,Math.sin(t*.9)*.035+.1,'YXZ');wk.uniforms.uA.value=.25+.6*v;wk.uniforms.uL.value=mix(1,.42,env.night);
    F.set(Math.sin(yaw),0,Math.cos(yaw));let k=0,I=site[0];for(const q of site){const d=Math.abs(s-q.s),w=ss(SEG*.52,SEG*.17,d);q.near=w;if(w>k){k=w;I=q;}}const start=ss(70,0,s);{const q=I.lamp;lamp.intensity=q?q[4]*k*Math.max(env.night,q[5]):0;if(q){const [x,z]=I.wo(q[0],q[2]);lamp.position.set(x,q[1],z);lamp.color.set(q[3]);}}
    // on the way: behind the boat; at an island: across the boat, which then lies in front of it on the right
    const back=(sm?25:19)+start*8+end*9,up=(sm?mix(9,15,k):mix(7,8.2,k))+start*5-end*.5;cam.copy(P).addScaledVector(F,-back);
    dv.set(P.x-I.x,0,P.z-I.z).normalize();const w=sm?3.5:11.4;aim.copy(P).addScaledVector(dv,sm?27:24*(LAND[I.i].z||1));aim.x+=-dv.z*w;aim.z+=dv.x*w;cam.lerp(aim,k);cam.y=up;const g=Math.max(0,map.height(cam.x,cam.z))+2.4;if(cam.y<g)cam.y=g;
    aim.set(I.x,sm?7.5:8.4,I.z);look.copy(P).addScaledVector(F,46);look.y=5+end*4;look.lerp(aim,k*.96);
    if(snap){camera.position.copy(cam);lookS.copy(look);}else{const e=1-Math.exp(-dt*4.2);camera.position.lerp(cam,e);lookS.lerp(look,1-Math.exp(-dt*4.8));}camera.lookAt(lookS);
    foc.copy(P).lerp(aim.set(I.x,0,I.z),k*.72);S.focus(foc,sm?52:58);if(skipper){boat.updateWorldMatrix(true,false);skipper.M.copy(boat.matrixWorld).multiply(SM.makeTranslation(.35,.62,-2.35));}}
  S.onsize=(W,H)=>{const sm=small();camera.fov=sm?56:44;if(sm)camera.setViewOffset(W,H,0,H*.2,W,H);else camera.setViewOffset(W,H,-W*.15,H*.03,W,H);camera.updateProjectionMatrix();};S.resize();
  function frame(dt,snap){const target=Math.max(0,Math.min(D,o.progress())),p=sNow;sNow+=(target-sNow)*(snap?1:1-Math.exp(-dt*2.3));if(Math.abs(target-sNow)<.03)sNow=target;vel+=((dt?(sNow-p)/dt:0)-vel)*Math.min(1,dt*4);
    S.tick(dt);S.light(day(sNow),mix(.62,.28,sNow/D));place(sNow,dt,snap);for(const q of site)if(q.near>0||Math.abs(q.s-sNow)<SEG*1.7&&q.s>sNow-60)for(const f of q.run)f(S.t,dt||.016);
    if(crew){for(const q of people)if(q.p){q.p.x=q.x;q.p.y=q.y;q.p.z=q.z;q.p.ry=q.ry;}camera.updateMatrixWorld();crew.update(dt,camera);}
    o.onWaypoint&&o.onWaypoint(sNow);S.draw();}
  for(const q of site)for(const f of q.run)f(.5,.016);
  let last=performance.now();const loop=()=>{requestAnimationFrame(loop);if(document.hidden||window.__hold)return;const now=performance.now(),raw=(now-last)/1000;last=now;S.adapt(raw);frame(Math.min(.05,raw));};
  frame(.016,true);if(!o.still)loop();else S.ready.then(()=>frame(.016,true));
  if(/[?&]debug/.test(location.search))window.__v={S,site,frame,ISL,D,sOf,get s(){return sNow;}};
  return true;
}
