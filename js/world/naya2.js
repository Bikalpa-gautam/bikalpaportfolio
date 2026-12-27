import {rest} from './slice.js?v=23';
import * as THREE from 'three';
import {std,rnd,pick,ss,mix,fbm,ridge,ellipse,lineDist,inst,setInst,add,bake,rbox,mergeSoft,meshH,Roads,tiles,paint,paint2,shade,WIND,GFX,COARSE,glow,C} from './common.js?v=23';
import {Kit,palms} from './city.js?v=23';
import {leafMaterial,leafTint,crown,trunk} from './foliage.js?v=23';
import {ashlar,lime,concrete,boards,rubble,iron,paint as gloss,pane,arches} from './landmarks.js?v=23';
// The islands round Naya Bay: a volcano with a road up to its rim, a motor circuit behind the airstrip, a fun fair off the beach,
// a village on stilts in a lagoon, a fishing town on a steep coast, and out at sea wind turbines, a platform, a wreck and an arch of rock.
const {sin,cos,abs,hypot,atan2,PI,min,max,floor,round,pow}=Math,TAU=PI*2;
// ground squares: inside ±1300 m they are the ones of the old map; the volcano and the fishing coast get 8–9 m, the open sea 25–30 m
export const SX=[[-2300,-1860,27.5],[-1860,-1300,8],[-1300,1300,2600/452],[1300,2300,27]],SZ=[[-2300,-1720,29],[-1720,-1300,9],[-1300,1300,2600/452],[1300,2300,27]];
const VO=[-1430,720],VR=395,RIM=64,LAVA=216,CI=[-1180,-150],FF=[430,-290],LG=[880,980],FI=[230,-1420],PF=[1290,-420],WR=[820,-1160],SA=[-620,-800],SB=[860,60];
/* ---------- the road up the volcano: the same climb all the way, so the turns get tighter towards the top ---------- */
const cone=r=>{const t=max(0,min(1,(VR-r)/(VR-RIM)));return 2.4+278*pow(t,1.7);},radius=y=>VR-(VR-RIM)*pow(max(0,(y-2.4)/278),1/1.7),A0=-.62,DA=.02;
const UP=[];{let y=4.4,a=0;while(y<264&&UP.length<2000){const r=radius(y);UP.push([r,y]);a+=DA;y+=.128*r*DA*(1+.0*a);}}
const TOPA=A0+UP.length*DA,TOP=[VO[0]+cos(TOPA+.1)*71,VO[1]+sin(TOPA+.1)*71,266];
const upAt=k=>{const r=UP[min(UP.length-1,k)][0],a=A0+k*DA;return [VO[0]+cos(a)*r,VO[1]+sin(a)*r];};
function volcano(x,z,h){const dx=x-VO[0],dz=z-VO[1],r=hypot(dx,dz);if(r>VR+95)return h;const a=atan2(dz,dx),n=fbm(x*.012+5,z*.012)-.5,rr=r+n*52*ss(130,300,r),t=max(0,min(1,(VR-rr)/(VR-RIM)));
  let y=cone(rr);const f=abs(sin(a*11+n*4+sin(a*5)*.8));y-=(17*pow(1-f,1.4)+(fbm(x*.05,z*.05)-.5)*7)*ss(.1,.42,t)*ss(1,.84,t);if(r<RIM+22)y+=(5*sin(a*3+1)+4*sin(a*7))*ss(RIM+22,RIM,r);
  if(r<RIM)y=min(y,mix(y,209,ss(RIM,31,r))+(fbm(x*.09,z*.09)-.5)*7*ss(RIM,50,r)*ss(30,42,r));
  if(rr>VR-8)y=mix(y,h,ss(VR-4,VR+58,rr));
  {let b=1e9,by=0,w=(a-A0)%TAU;if(w<0)w+=TAU;for(;w<UP.length*DA;w+=TAU){const u=UP[floor(w/DA)],d=abs(r-u[0]);if(d<b){b=d;by=u[1];}}const d0=hypot(x-upAt(0)[0],z-upAt(0)[1]);if(d0<b){b=d0;by=UP[0][1];}if(b<27)y=mix(by,y,ss(8,27,b));}
  const dt=hypot(x-TOP[0],z-TOP[1]);if(dt<30)y=mix(TOP[2],y,ss(14,30,dt));
  return y;}
/* ---------- the circuit and the causeway to it ---------- */
const LAP=[[-150,150],[-150,40],[-150,-70],[-142,-165],[-100,-215],[-40,-205],[-15,-150],[10,-95],[70,-80],[125,-110],[165,-90],[172,-20],[140,45],[70,60],[20,40],[-35,50],[-55,100],[-20,150],[45,160],[90,185],[85,232],[20,248],[-70,240],[-130,210]].map(([x,z])=>[CI[0]+x,CI[1]+z]);
const CW=[[-732,-14],[-756,-30],[-800,-40],[-860,-58],[-935,-84]],GAP=[-868,-60.6];
function circuit(x,z,h){if(x>-745||x<-1480||z>190||z<-520)return h;const e=ellipse(x,z,CI[0],CI[1],236,302,0)+(fbm(x*.011+3,z*.011+9)-.5)*.2;h=mix(h,max(h,3.3),ss(1.13,.97,e));if(x>-960&&x<-760&&abs(z+60)<60){const d=lineDist(x,z,CW),g=hypot(x-GAP[0],z-GAP[1]);h=max(h,mix(h,3.4,ss(20,10,d)*ss(15,24,g)));}return h;}
/* ---------- the lagoon ---------- */
const opening=a=>{const d=abs(((a+2.36+PI*3)%TAU)-PI);return d;};// 0 towards the city, π away from it
function lagoon(x,z,h){const dx=x-LG[0],dz=z-LG[1],r=hypot(dx,dz);if(r>262)return h;const a=atan2(dz,dx),n=fbm(x*.018+2,z*.018)-.5,d=r+n*46,k=ss(.75,1.5,opening(a)),sand=mix(-.75,2.5,k);
  const bed=-1.25-.9*fbm(x*.03,z*.03+5)+1.1*pow(max(0,fbm(x*.09+9,z*.09)-.55),1)*2;let y=mix(bed,sand,ss(128,160,d));y=mix(y,h,ss(mix(172,196,k),250,d));return y;}
/* ---------- the fishing town: terraces on a steep coast ---------- */
const G5=2600/452,Z0=-1300+G5*24,ROWS=8,RISE=4.6;// lowest row; every row is two squares deep, one more square climbs to the next
export const rowZ=k=>Z0-G5*3*k,rowY=k=>3.4+RISE*k;
function fishing(x,z,h){if(x<-230||x>690||z>-1090||z<-1760)return h;const n=fbm(x*.01+7,z*.01)-.5,e=ellipse(x,z,FI[0],FI[1],370,266,0)+n*.3;if(e>1.35)return h;const back=ss(-1160,-1400,z);
  let y=3+122*pow(max(0,1-e),.72)*(.72+.6*ridge(x*.008+2,z*.008))*mix(.75,1.1,back)+10*n;y=mix(y,h,ss(.97,1.12,e));
  if(z>Z0-G5*3*ROWS-30&&z<-1130&&abs(x-FI[0])<190){const u=(Z0-z)/(G5*3),q=max(0,min(ROWS-1,floor(u+1e-6))),f=u-q,t=u<0?3.4:rowY(q)+(q===ROWS-1?0:RISE*ss(.64,1.,f)),w=ss(178,132,abs(x-FI[0]))*ss(-1130,-1146,z)*ss(Z0-G5*3*ROWS-28,Z0-G5*3*ROWS-6,z);y=mix(y,t,w);if(u<0&&w>0)y=mix(y,mix(h,3.4,ss(-1140,-1152,z)),ss(.0,.6,w));}
  return y;}
const bump=(x,z,p,r,hi,h)=>{const d=hypot(x-p[0],z-p[1]);if(d>r*1.6)return h;return max(h,mix(-8,hi,ss(1.5,.3,d/r+(fbm(x*.05,z*.05)-.5)*.6)));};
export function isles(x,z,h){
  if(x<-745){h=z>200?volcano(x,z,h):circuit(x,z,h);return h;}
  if(z<-1080)h=fishing(x,z,h);
  if(x>300&&x<560&&z<-150&&z>-430){const d=hypot(x-FF[0],z-FF[1])+(fbm(x*.02,z*.02)-.5)*14;if(d<120)h=mix(3.2,h,ss(86,112,d));}
  if(x>600&&z>700)h=lagoon(x,z,h);
  if(x>740&&x<900&&z<-1080&&z>-1240)h=bump(x,z,WR,48,-.2,h);
  if(x<-540&&x>-700&&z<-720&&z>-880)h=bump(x,z,SA,46,-.6,h);
  if(x>800&&x<920&&abs(z-60)<50){const d=ellipse(x,z,SB[0],SB[1],30,15,.4)+(fbm(x*.06,z*.06)-.5)*.3;h=max(h,mix(-6,1.15,pow(ss(1.9,.1,d),.7)));}
  return h;}
/* ---------- what the new ground is painted with ---------- */
export function isleHue(x,z,h,sl,o){const n=fbm(x*.08,z*.08),m=fbm(x*.02+1,z*.02+4);
  if(x<-745&&z>200){const r=hypot(x-VO[0],z-VO[1]);if(r>VR+95)return false;if(h<-.6&&r>100)return false;const a=atan2(z-VO[1],x-VO[0]),f=abs(sin(a*11+(fbm(x*.012+5,z*.012)-.5)*4+sin(a*5)*.8)),up=ss(120,215,h+n*50);
    paint(o,'#6f9a4c');paint(o,'#4f8444',m);shade(o,.84+n*.3);paint(o,'#3a6a3a',ss(.55,.1,f)*.6*ss(12,40,h));paint(o,'#8fae5c',ss(.8,1,f)*.45*ss(20,60,h));
    paint2(o,'#5a4a40','#75594a',n,up*.92);paint2(o,'#3c3430','#4a3e38',n,ss(.95,1.7,sl)*.55*ss(14,40,h));paint(o,'#8c5640',ss(.5,.72,fbm(x*.03+8,z*.03))*up*.5);
    if(r<RIM+6){paint2(o,'#2f2927','#54433b',n,ss(RIM+6,RIM-8,r));paint(o,'#c2a24a',ss(.55,.72,fbm(x*.1,h*.12+z*.1))*ss(30,44,r)*.55);paint(o,'#a8401c',ss(LAVA+7,LAVA,h)*.7);}
    paint2(o,'#2d2c2e','#454245',n,ss(7.5,3.2,h+n*3));if(h<.5)paint(o,'#1d1d20',ss(.5,-.4,h)*.7);return true;}
  if(x<-745&&z>-520){const e=ellipse(x,z,CI[0],CI[1],236,302,0);if(e>1.3&&!(x>-970&&abs(z+60)<60))return false;if(h<-.6)return false;paint(o,'#86ad5c');paint(o,'#9fbe68',m*.8);shade(o,.88+n*.24);{const s=floor(((x+z*.35)/9)%2+2)%2;paint(o,'#769f50',s*.35);}
    paint2(o,'#d9c49a','#cbb486',n,ss(2.9,1.7,h));if(x>-945)paint2(o,'#8f877b','#726b62',n,.9);if(h<.35)paint(o,'#8d8068',.6);return true;}
  if(z<-1090&&x<690){const e=ellipse(x,z,FI[0],FI[1],370,266,0);if(e>1.35||h<-.6)return false;const rock=ss(.9,1.35,sl);paint(o,'#6f9550');paint(o,'#8aa75a',m*.8);shade(o,.84+n*.3);paint(o,'#3d6e3e',ss(.42,.6,fbm(x*.02+3,z*.02))*ss(10,24,h)*.8);paint2(o,'#a89c88','#82786a',n,rock*ss(2,6,h));
    if(abs(x-FI[0])<176&&z>Z0-G5*3*ROWS-10)paint2(o,'#b9ab94','#9d9180',n,ss(176,150,abs(x-FI[0]))*.8);paint2(o,'#b8a98c','#97896f',n,ss(2.6,1.6,h));return true;}
  if(x>600&&z>700){const r=hypot(x-LG[0],z-LG[1]);if(r>262)return false;paint2(o,'#f7ead0','#ecdcb8',n);if(h>2.2)paint(o,'#9dbb6a',ss(2.2,2.7,h+n*.8)*.7);if(h<-.4&&r>120){const q=fbm(x*.13,z*.13),w=ss(.5,.64,q)*ss(120,140,r);paint(o,['#e88a86','#e0a35a','#b77ac0','#5fae9a'][floor(fbm(x*.05,z*.05+9)*9)%4],w*.75);}else if(h<-.4)paint(o,'#c98f86',ss(.62,.7,fbm(x*.11+4,z*.11))*.6);return true;}
  if(x>300&&x<560&&z<-150&&z>-430&&h>-.6){const d=hypot(x-FF[0],z-FF[1]);if(d>115)return false;paint2(o,'#cdbfa6','#bcae95',n);paint(o,'#8fb465',ss(.5,.6,m)*ss(82,60,d)*.8);paint2(o,'#f0d8a4','#e4c78c',n,ss(3,2,h));return true;}
  if(x>800&&x<920&&abs(z-60)<50){paint2(o,'#fbeecb','#f1dfb4',n);return true;}
  if(h>-2.5&&(x>740&&z<-1080||x<-540&&z<-720&&z>-880)){paint2(o,'#8b8068','#6d6654',n);return true;}
  return false;}
export const THERMALS2=[VO,[FI[0],-1330],[-1180,-150]];
export const PLACES2=[{id:'volcano',name:'Fire Mountain',pos:VO},{id:'circuit',name:'Circuit',pos:CI},{id:'fair',name:'Fun fair',pos:FF},{id:'lagoon',name:'Lagoon village',pos:LG},{id:'fishing',name:'Fishing town',pos:[230,-1190]},{id:'platform',name:'Sea platform',pos:PF},{id:'wreck',name:'Shipwreck',pos:WR},{id:'arch',name:'Sea arch',pos:SA}];
/* ---------- the sea goes on to the horizon and turns into haze there ---------- */
export function seaTo(w){const m=w.material,p=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{p.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n{float q=smoothstep(2600.,6300.,distance(vWP,cameraPosition.xz));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,q);}');};m.customProgramCacheKey=()=>k+'|far';w.frustumCulled=false;return w;}
seaTo.net=()=>{const L=[],n=COARSE?110:170,out=[1360,1440,1540,1660,1800,1960,2140,2360,2700,3200,3900,4900,6400,8800];for(const v of [...out].reverse())L.push(-v);for(let i=0;i<=n;i++)L.push(-1300+2600*i/n);L.push(...out);const N=L.length,p=new Float32Array(N*N*3),q=new Float32Array(N*N*3),ix=new Uint32Array((N-1)*(N-1)*6);let k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(j*N+i)*3;p[a]=L[i];p[a+2]=L[j];q[a+1]=1;if(i&&j){const c=j*N+i;ix[k++]=c-N-1;ix[k++]=c-1;ix[k++]=c-N;ix[k++]=c-N;ix[k++]=c-1;ix[k++]=c;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setIndex(new THREE.BufferAttribute(ix,1));return g;};
/* ---------- small helpers ---------- */
const soft=(c,o={})=>std(c,{flatShading:false,...o}),PAPER='#e4dfd3';
let puffTex=null;const puff=()=>{if(puffTex)return puffTex;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(255,255,255,.8)');q.addColorStop(.5,'rgba(255,255,255,.3)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return puffTex=new THREE.CanvasTexture(c);};
// lamps as points: [x,y,z,colour]; base: how bright they are by day
function bulbs(g,night,L,size,base=0){const p=new Float32Array(L.length*3),c=new Float32Array(L.length*3);L.forEach((a,i)=>{p.set(a.slice(0,3),i*3);const q=C(a[3]||'#ffd9a0');c.set([q.r,q.g,q.b],i*3);});const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(p,3));b.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.PointsMaterial({map:glow(),size,vertexColors:true,transparent:true,opacity:base,depthWrite:false,blending:THREE.AdditiveBlending}),o=new THREE.Points(b,m);g.add(o);night.push(k=>{m.opacity=base+k*(.95-base);o.visible=m.opacity>.02;});return o;}
// a flat band along a curve, col(s) says its colour there or null for a gap
function band(scene,map,cv,L,off,w,lift,col,step=3){const n=Math.ceil(L/step),p=[],c=[],ix=[],P=new THREE.Vector3(),T=new THREE.Vector3();for(let i=0;i<n;i++){const k=col(i/n);if(!k)continue;const q=C(k),b=p.length/3;for(const e of [0,1]){const u=min(1,(i+e)/n);cv.getPointAt(u,P);cv.getTangentAt(u,T);for(const s of [off-w/2,off+w/2]){const x=P.x-T.z*s,z=P.z+T.x*s;p.push(x,max(meshH(map,x,z),map.road?map.road(x,z):-9)+lift,z);c.push(q.r,q.g,q.b);}}ix.push(b,b+1,b+2,b+1,b+3,b+2);}
  if(!p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide,surf:-1,roughness:.75,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10}));m.receiveShadow=true;scene.add(m);return m;}
const boxG=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),cylG=(a,b,h,n,x=0,y=0,z=0)=>new THREE.CylinderGeometry(a,b,h,n).translate(x,y,z);
const YU=new THREE.Vector3(0,1,0),QU=new THREE.Quaternion();
// a round bar between two points
const barG=(a,b,r,n=6)=>{const d=b.clone().sub(a),l=d.length();return new THREE.CylinderGeometry(r,r,l,n).applyQuaternion(QU.setFromUnitVectors(YU,d.normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);};
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
/* ---------- all of it ---------- */
export async function around(scene,ctx,map,fn){const R2=new Roads(map),keep=map.road,s1=ctx.surf,T={scene,ctx,map,R2,fn,palm:[]};
  roadsOf(T);await rest();{R2.build(scene);const r2=map.road;map.road=(x,z)=>x<-725?max(keep(x,z),r2(x,z)):keep(x,z);const g2=R2.grid();ctx.surf=(x,z)=>x<-725?max(s1(x,z),g2(x,z)):s1(x,z);}await rest();
  for(const f of [fireMountain,race,fair,village,offshore,town])if(f){await f(T);await rest();}
  palms(scene,T.palm,ctx.upd);for(const p of T.palm)ctx.col.push([p.x,p.z,.22]);await rest();
  map.streets.curves.push(...R2.curves);}
function roadsOf(T){const {R2}=T,R='#827e7a',o={lift:.09},p=[];for(let k=0;k<UP.length;k+=4)p.push(upAt(k));p.push([TOP[0],TOP[1]]);T.climb=R2.add([[VO[0]+cos(A0)*366,VO[1]+sin(A0)*366],...p],8,R,o);
  R2.add([...CW,[-985,-112],[-1006,-150],[-1008.5,-172]],10,R,{lift:.07});T.lap=R2.add(LAP,13,R,{...o,closed:true});}
/* ---------- the volcano: a lake of lava, smoke, a landing stage on the black beach ---------- */
async function fireMountain({scene,ctx,map,palm,R2}){const {upd,night,plat,col}=ctx,lite=GFX.lite,[cx,cz]=VO;
  const lm=new THREE.ShaderMaterial({uniforms:{uT:WIND.t,uK:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float uT,uK;varying vec2 v;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    // plates of dark crust that drift and break; the cracks between them glow
    void main(){vec2 p=v*.085+vec2(uT*.018,uT*.011);p+=.5*vec2(n(v*.05+uT*.03),n(v*.05-uT*.024+7.));vec2 g=floor(p),f=fract(p);float a=9.,b=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(float(i),float(j)),q=o+.5+.42*sin(vec2(h(g+o),h(g+o+3.7))*6.28+uT*.12)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}
      float e=sqrt(b)-sqrt(a),k=exp(-e*13.),r=length(v)/38.,hot=smoothstep(.62,.8,n(v*.06+vec2(uT*.02,-uT*.05)));k=max(k,hot*.9);k=max(k,smoothstep(.84,1.,r)*.8);float fl=.85+.15*sin(uT*2.3+v.x*.3);
      vec3 c=mix(vec3(.055,.035,.03)*(1.+n(v*.9)),mix(vec3(1.5,.16,.01),vec3(2.6,1.15,.22),k),smoothstep(.04,.75,k)*fl);c*=mix(1.,1.5,uK);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const lake=new THREE.Mesh(new THREE.CircleGeometry(42,lite?28:56).rotateX(-PI/2),lm);lake.position.set(cx,LAVA,cz);scene.add(lake);night.push(k=>{lm.uniforms.uK.value=k;});
  // light on the crater walls and in the smoke
  const gp=new THREE.BufferGeometry();gp.setAttribute('position',new THREE.Float32BufferAttribute([0,1,2,3,4,5].flatMap(i=>[cx+cos(i*1.05)*20*(i?1:0),LAVA+(i?10:34),cz+sin(i*1.05)*20*(i?1:0)]),3));const gm=new THREE.PointsMaterial({map:glow(),size:110,color:0xff5a1c,transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending});scene.add(new THREE.Points(gp,gm));night.push(k=>{gm.opacity=.10+.42*k;});
  const N=lite?16:34,pos=new Float32Array(N*3),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));const sm=new THREE.PointsMaterial({map:puff(),size:64,color:0xd6d0ca,transparent:true,opacity:.15,depthWrite:false}),so=new THREE.Points(sg,sm);so.frustumCulled=false;scene.add(so);night.push(k=>{sm.color.setRGB(mix(.72,.30,k),mix(.69,.13,k),mix(.67,.10,k));});
  upd.push(t=>{for(let i=0;i<N;i++){const u=(t*.018+i/N)%1,q=u*u;pos[i*3]=cx+sin(i*7.3)*17*(1+u*2.2)+WIND.x*WIND.speed*u*46;pos[i*3+1]=LAVA+22+u*230;pos[i*3+2]=cz+cos(i*5.1)*17*(1+u*2.2)+WIND.z*WIND.speed*u*46;void q;}sg.attributes.position.needsUpdate=true;});
  await rest();
  // the look-out on the rim: a low wall of lava stones towards the crater, a bench, a cairn
  const g=new THREE.Group(),st=rubble('#5b514b'),wd=boards('#7a5a40'),[tx,tz,ty]=TOP,ia=atan2(cz-tz,cx-tx);for(let i=-4;i<=4;i++){const a=ia+i*.24,x=tx+cos(a)*12.4,z=tz+sin(a)*12.4,y=meshH(map,x,z);add(g,new THREE.BoxGeometry(3.1,1.5,.6),st,x,y+.1,z,-a+PI/2).rotation.z=(i%2)*.02;ctx.solids.add(x,z,1.55,.3,-a+PI/2,y-1,y+.85);}
  for(const s of [-1,1]){const a=ia+s*.5,x=tx+cos(a)*8.6,z=tz+sin(a)*8.6,y=meshH(map,x,z);add(g,new THREE.BoxGeometry(2,.09,.5),wd,x,y+.46,z,-a+PI/2);for(const e of [-.7,.7])add(g,new THREE.BoxGeometry(.16,.46,.42),st,x-sin(a)*e,y+.23,z+cos(a)*e,-a+PI/2);}
  for(let k=0;k<5;k++)add(g,new THREE.DodecahedronGeometry(.75-k*.12,0),st,tx-cos(ia+1.2)*11,ty+.4+k*.62,tz-sin(ia+1.2)*11,k);
  // landing stage at the foot of the road, with a little shelter
  const ca=cos(A0),sa=sin(A0),L=(u,v)=>[cx+ca*u-sa*v,cz+sa*u+ca*v],ry=-A0,[ax,az]=L(366,0),[bx,bz]=L(462,0);add(g,new THREE.BoxGeometry(92,.24,4),wd,...(([x,z])=>[x,1.68,z])(L(416,0)),ry);plat.push({seg:[ax,az,bx,bz],w:4,yf:(x,z)=>{const u=(x-cx)*ca+(z-cz)*sa;return u<374?mix(meshH(map,x,z),1.8,ss(366,374,u)):1.8;}});for(let k=0;k<11;k++)for(const s of [-1,1]){const [x,z]=L(384+k*7.6,s*2.05);add(g,new THREE.CylinderGeometry(.17,.19,7,7),wd,x,-.6,z);}
  {const [x,z]=L(452,5);add(g,new THREE.BoxGeometry(9,.24,7),wd,x,1.68,z,ry);plat.push({seg:[...L(447.5,5),...L(456.5,5)],w:7,yf:()=>1.8});for(const a of [-3.6,3.6])for(const b of [2.6,8]){const [e,f]=L(452+a,b);add(g,new THREE.CylinderGeometry(.09,.1,2.6,6),wd,e,3,f);}const r=add(g,new THREE.ConeGeometry(6.4,1.9,4,1).rotateY(PI/4),std('#b59a62',{span:.8,grain:1,bump:1.4}),x,5.2,z,ry);r.scale.z=.8;}
  scene.add(bake(g));await rest();
  // posts along the outer edge of the road
  const P=new THREE.Vector3(),Q=new THREE.Vector3(),post=[],Lr=T_(R2,0).L;for(let s=30;s<Lr-14;s+=9){const c=R2.curves[0].curve;c.getPointAt(s/Lr,P);c.getTangentAt(s/Lr,Q);const x=P.x+Q.z*5,z=P.z-Q.x*5,o=hypot(x-cx,z-cz)>hypot(P.x-cx,P.z-cz)?1:-1,X=P.x+Q.z*5*o,Z=P.z-Q.x*5*o;post.push({x:X,y:meshH(map,X,Z)-.1,z:Z,ry:atan2(Q.x,Q.z)});}
  scene.add(tilesOf(mergeSoft([rbox(.3,1.05,.3,.05,1,0,.5,0)]),std('#e6e2d6',{surf:-1}),post));await rest();
  // green on the slopes: tree ferns and round crowns in the gullies, palms by the beach
  const cr=[],tr=[];for(let k=0,q=0;k<(lite?170:420)&&q<6000;q++){const a=rnd()*TAU,r=150+rnd()*225,x=cx+cos(a)*r,z=cz+sin(a)*r,h=meshH(map,x,z);if(h<7||h>135||fbm(x*.02+3,z*.02)<.44+h*.0012||!R2.clear(x,z,3))continue;const s=.8+rnd()*.9;cr.push({x,y:h+2.6*s,z,s,sy:s*.85,ry:a*7,c:leafTint(pick(['#3f7a3e','#4f8f45','#5b9a48','#336b3a']),.9)});tr.push({x,y:h+.6*s,z,s});k++;}
  const T1=crown('round',lite?26:44,7);sorted(scene,T1,leafMaterial(.16),cr,VO,true);sorted(scene,trunk(5),std('#7a6552',{flatShading:false}),tr,VO,false);
  for(let k=0,q=0;k<(lite?26:56)&&q<900;q++){const a=rnd()*TAU,r=VR-60+rnd()*62,x=cx+cos(a)*r,z=cz+sin(a)*r,h=meshH(map,x,z);if(h<2||h>9||!R2.clear(x,z,3)||palm.some(p=>hypot(p.x-x,p.z-z)<6))continue;palm.push({x,y:h,z,s:.85+rnd()*.4});k++;}
  const [px,pz]=L(352,8);ctx.park.push(['jeep',px,pz,-A0+PI/2,'#d9433a'],['moto',...L(350,-7),-A0+PI/2,'#f2b84b'],['jeep',tx-cos(ia)*5,tz-sin(ia)*5,ia,'#3fb6a8'],['jetski',...L(446,-5.5),-A0,'#ff8a2a'],['boat',...L(424,-6),-A0,'#f4f2ec']);}
const T_=(R,i)=>R.curves[i];
const tilesOf=(geo,mat,list)=>{const m=inst(geo,mat,list,false);m.computeBoundingSphere();return m;};
// copies on one island, cut into eight sectors so that the far side is not drawn
function sorted(scene,geo,mat,list,[cx,cz],shadow){const S=[...Array(8)].map(()=>[]);for(const o of list)S[floor((atan2(o.z-cz,o.x-cx)/TAU+1)*8)%8].push(o);for(const l of S)if(l.length){const m=inst(geo,mat,l,shadow);m.computeBoundingSphere();scene.add(m);}}
var race=null,fair=null,village=null,offshore=null,town=null;
