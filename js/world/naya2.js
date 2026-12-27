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
/* ---------- the motor circuit: kerbs, tyre walls, pits, a grandstand, lights ---------- */
async function race({scene,ctx,map,palm,R2,lap}){const {night,plat,solids:S,park,col}=ctx,lite=GFX.lite,K=new Kit(),L=lap.getLength(),g=new THREE.Group(),Y=3.3,P=new THREE.Vector3(),T=new THREE.Vector3(),T2=new THREE.Vector3(),wrap=u=>((u%1)+1)%1;
  // how sharply the track turns there: >0 one way, <0 the other, in 1/m
  const N=ceilTo(L/3),bend=new Float32Array(N);for(let i=0;i<N;i++){lap.getTangentAt(wrap(i/N-5/L),T);lap.getTangentAt(wrap(i/N+5/L),T2);bend[i]=(T.x*T2.z-T.z*T2.x)/10;}const kap=u=>bend[floor(wrap(u)*N)%N];
  for(const s of [-1,1])band(scene,map,lap,L,s*6.1,.16,.03,()=>'#ece8dd');await rest();
  for(const s of [-1,1])band(scene,map,lap,L,s*7.05,1.3,.05,u=>{const k=kap(u);return abs(k)>.024||k*s>.011?(floor(u*L/2)%2?'#c9382c':'#ece8dd'):null;},2);await rest();
  {const ty=[],n=floor(L/2.7);for(let i=0;i<n;i++){const u=i/n,k=kap(u);if(abs(k)<.0165)continue;lap.getPointAt(u,P);lap.getTangentAt(u,T);const s=k>0?-1:1,q=s*15,x=P.x-T.z*q,z=P.z+T.x*q;if(!R2.clear(x,z,4)||hypot(x+1008,z+172)<18)continue;for(const e of [-.66,.66])ty.push({x:x+T.x*e,y:Y,z:z+T.z*e,ry:i,c:i%8<2?'#d8d3c8':i%8<4?'#b23a2e':'#22242a'});S.add(x,z,.6,1.4,atan2(T.x,T.z),0,Y+1.25);}
   const t=mergeSoft([0,1,2].map(k=>new THREE.TorusGeometry(.42,.24,lite?4:6,lite?8:12).rotateX(PI/2).translate(0,.22+k*.42,0)));sorted(scene,t,std('#ffffff',{flatShading:false,surf:-1,roughness:.8}),ty,CI,true);}await rest();
  // start: a gantry with five lamps, a chequered line, boxes on the ground for eight cars
  const sx=-1330,sz=-60,PU=(x,z,w,d,c,h=.02)=>K.put('box',{x,y:Y+.115,z,sx:w,sy:h,sz:d,ry:0,c});for(let i=0;i<12;i++)for(let j=0;j<2;j++)PU(sx-5.5+i,sz+j,1,1,(i+j)%2?'#1e2024':'#ece8dd');for(let i=0;i<8;i++){const x=sx+(i%2?2.9:-2.9),z=sz+4+i*7;PU(x,z,3,.16,'#ece8dd');for(const e of [-1.5,1.5])PU(x+e,z+.8,.14,1.6,'#ece8dd');}
  for(const e of [-9,9]){K.box(sx+e,Y,sz-3,.7,8.4,.7,0,'#3a3f47','metal');}K.put('soft',{x:sx,y:Y+7.6,z:sz-3,sx:19,sy:1.7,sz:.9,ry:0,c:'#c9382c'});const L5=[];for(let i=0;i<5;i++){K.put('neon_ball',{x:sx-3+i*1.5,y:Y+7.6,z:sz-2.5,sx:.75,sy:.75,sz:.3,ry:0,c:'#ff3a24'});L5.push([sx-3+i*1.5,Y+7.6,sz-2.3,'#ff3a24']);}
  // pits: seven bays one can drive into, glass above, a flat roof with a rail, a round tower at the end
  const px=-1302,z0=-20,bay=12,nb=7,zc=z0-bay*nb/2;K.put('court',{x:-1313.5,y:Y+.04,z:zc,sx:13,sy:.12,sz:128,ry:0,c:'#8a8781'});K.put('court',{x:px,y:Y+.05,z:zc,sx:12,sy:.12,sz:bay*nb,ry:0,c:'#a5a29b'});
  K.box(px+5.8,Y,zc,.4,4.5,bay*nb,0,'#d9d6cf');for(let i=0;i<=nb;i++)K.box(px,Y,z0-i*bay,11.6,4.5,.4,0,'#d9d6cf');K.put('box',{x:px-.8,y:Y+4.75,z:zc,sx:14.4,sy:.5,sz:bay*nb+1,ry:0,c:'#ece8dd'});K.wall(px+.8,Y+5,zc,9.6,3.7,bay*nb-6,0,'#5f7f95',2,3.7,2.4);K.put('box',{x:px-.4,y:Y+8.95,z:zc,sx:15,sy:.45,sz:bay*nb+2,ry:0,c:'#c9382c'});S.add(px-.8,zc,7.2,bay*nb/2+.5,0,Y+4.45,Y+9.2);
  for(let i=0;i<nb;i++){const z=z0-(i+.5)*bay,c=['#d9433a','#2f6fb3','#e2b13c','#3a9a6a','#e8e2d6','#d97a2f','#6a4f9a'][i];K.put('box',{x:px-6,y:Y+4.1,z,sx:.24,sy:.8,sz:bay-.5,ry:0,c});K.box(px+4.8,Y,z,1.2,1,6,0,c);K.put('box',{x:px,y:Y+.13,z,sx:9,sy:.02,sz:.18,ry:0,c:'#ece8dd'});for(let k=0;k<3;k++)K.put('cyl',{x:px+4.6,y:Y+.35,z:z+4.4-k*.1,sx:.85-k*.02,sy:.32,sz:.85,ry:0,c:'#1d1f22'});}
  K.wall(px+1,Y,z0+8,8,17,8,0,'#e8e4da',0,3.4,3,'cyl');K.wall(px+1,Y+17,z0+8,10,3.6,10,0,'#4f7f95',2,3.6,2,'cyl');K.put('cyl',{x:px+1,y:Y+20.9,z:z0+8,sx:11.5,sy:.6,sz:11.5,ry:0,c:'#c9382c'});for(const r of [0,.785])S.add(px+1,z0+8,3.6,3.6,r,0,Y+21);
  K.box(-1320.4,Y,zc,.35,1.05,bay*nb+20,0,'#e4e0d6','stone');await rest();
  // grandstand on the other side of the straight, with people on it
  const gz=-75,gl=104,rows=12;K.box(-1341.2,Y,gz,.4,1,gl+40,0,'#e4e0d6','stone');for(let i=0;i<rows;i++)K.put('box',{x:-1345.5-i,y:Y+(i*.46+.46)/2,z:gz,sx:1,sy:i*.46+.46,sz:gl,ry:0,c:i%2?'#c9c4b8':'#b9b4a8'}),K.put('soft',{x:-1345.75-i,y:Y+i*.46+.62,z:gz,sx:.42,sy:.3,sz:gl-2,ry:0,c:['#c9382c','#e8e2d6','#2f6fb3'][(i/4|0)%3]});plat.push({seg:[-1345,gz,-1345-rows,gz],w:gl,stair:1,yf:x=>Y+.46*max(0,min(rows,floor(-1345-x)+1))});K.box(-1357.6,Y,gz,.4,8.4,gl,0,'#8d949c','rib');
  for(let i=0;i<9;i++){const z=gz-gl/2+1+i*(gl-2)/8;K.box(-1356.9,Y,z,.5,13,.5,0,'#4a5058','metal');const m=barG(v3(-1356.9,Y+12.6,z),v3(-1343,Y+14.2,z),.16,5);add(g,m,iron('#4a5058'),0,0,0);}{const r=add(g,new THREE.BoxGeometry(17,.22,gl+4),std('#ece8dd',{steel:1,roughness:.5}),-1350.5,Y+13.6,gz);r.rotation.z=-.115;}
  {const M=mergeSoft([rbox(.44,.62,.3,.1,1,0,.62,0),rbox(.4,.2,.55,.08,1,0,.32,.2),new THREE.SphereGeometry(.14,7,5).translate(0,1.1,0)]),A=[];for(let i=0;i<(lite?60:190);i++){const r=1+floor(rnd()*(rows-1)),z=gz-gl/2+2+rnd()*(gl-4);A.push({x:-1345.6-r,y:Y+r*.46+.42,z,ry:PI/2+(rnd()-.5)*.7,s:.9+rnd()*.15,c:pick(['#ff7a5c','#3f8fae','#f2c84b','#f4efe6','#c9384f','#4f6fb9','#ffffff','#5f9a5a','#3a3f4a'])});}scene.add(tilesOf(M,soft('#ffffff',{surf:-1}),A));}
  // masts with floodlights round the track, marshals' boxes, a bridge of tyres is left to others
  const FL=[...L5];for(let i=0;i<9;i++){lap.getPointAt(i/9+.03,P);lap.getTangentAt(i/9+.03,T);for(const s of [1,-1]){const x=P.x-T.z*s*20,z=P.z+T.x*s*20;if(!R2.clear(x,z,6)||S.inside(x,Y+1,z,2)||meshH(map,x,z)<2.4||x<-1340)continue;K.box(x,Y,z,.45,17,.45,0,'#8d949c','metal');K.put('box',{x,y:Y+17.2,z,sx:3.4,sy:1.1,sz:.4,ry:atan2(P.x-x,P.z-z),rx:.4,c:'#dfe3e6'});for(const e of [-1.1,0,1.1])FL.push([x+e*T.x,Y+17.2,z+e*T.z,'#fff2d8']);break;}}
  for(const u of [.14,.33,.52,.7,.88]){lap.getPointAt(u,P);lap.getTangentAt(u,T);const x=P.x-T.z*12.5,z=P.z+T.x*12.5;if(!R2.clear(x,z,3.5)||S.inside(x,Y+1,z,2))continue;const ry=atan2(T.x,T.z);K.box(x,Y,z,2,2.1,2,ry,'#e2763a');K.put('box',{x,y:Y+2.3,z,sx:2.6,sy:.16,sz:2.6,ry,c:'#ece8dd'});}
  scene.add(bake(g));bulbs(scene,night,FL,9);await rest();
  // the bridge in the causeway, so that boats need not sail round: steel arches, open rails
  {const a=[GAP[0]-29,GAP[1]-11.3],b=[GAP[0]+29,GAP[1]+9],A=new THREE.Vector3(a[0],3.5,a[1]),B=new THREE.Vector3(b[0],3.5,b[1]),D=B.clone().sub(A),l=D.length(),ry=atan2(D.x,D.z);D.normalize();const n=v3(-D.z,0,D.x);K.box(GAP[0],3.05,GAP[1]-1.15,10.4,.5,l,ry,'#8f8a82','court');plat.push({seg:[...a,...b],w:10.4,yf:()=>3.55});
   const h=new THREE.Group(),st=iron('#d8d4ca',{metalness:.2}),at=(u,s,y)=>A.clone().addScaledVector(D,u*l).addScaledVector(n,s*5.3).setY(y),ar=u=>3.6+9.5*4*u*(1-u);for(const s of [-1,1]){for(let i=0;i<12;i++){const u=i/12,w=(i+1)/12;add(h,barG(at(u,s,ar(u)),at(w,s,ar(w)),.28,6),st,0,0,0);if(i)add(h,barG(at(u,s,3.4),at(u,s,ar(u)),.07,5),st,0,0,0);add(h,barG(at(u,s,4.5),at(w,s,4.5),.05,4),st,0,0,0);}for(const u of [.03,.97])add(h,new THREE.CylinderGeometry(1,1.1,10,10),concrete(),...(p=>[p.x,-1.6,p.z])(at(u,s,0)));for(let i=0;i<14;i++){const p=at((i+.5)/14,s,0);S.add(p.x,p.z,.12,l/28+.1,ry,2.9,4.6);}}for(const u of [.33,.5,.67])add(h,barG(at(u,-1,ar(u)),at(u,1,ar(u)),.14,5),st,0,0,0);scene.add(bake(h));}
  for(let k=0,q=0;k<(lite?24:52)&&q<1500;q++){const a=rnd()*TAU,r=.25+rnd()*.68,x=CI[0]+cos(a)*r*236,z=CI[1]+sin(a)*r*302,h=meshH(map,x,z);if(h<2.4||!R2.clear(x,z,11)||S.inside(x,h+1,z,4)||x<-1322&&z>-150&&z<20||x<-1290&&x>-1322||palm.some(p=>abs(p.x-x)<5&&abs(p.z-z)<5))continue;palm.push({x,y:h,z,s:.85+rnd()*.4});k++;}
  K.build(scene,night);ctx.boxes.push(...K.B);
  park.push(['super',-1332.9,-50,PI,'#d9433a',{tune:1,spoiler:1}],['super',-1327.1,-43,PI,'#f2c43b',{tune:1,spoiler:1}],['muscle',-1332.9,-36,PI,'#2f6fb3',{tune:1}],['roadster',-1327.1,-29,PI,'#3a9a6a',{tune:1}],['super',-1302,-50,-PI/2,'#e8e2d6',{tune:1,spoiler:1}],['moto',-1312,-16,PI,'#d97a2f']);}
const ceilTo=v=>Math.ceil(v);
/* ---------- the fun fair on its islet: a roller coaster that keeps the laws of motion, chairs on chains, a drop tower ---------- */
async function fair({scene,ctx,map,palm}){const {upd,night,plat,solids:S,rides,col}=ctx,lite=GFX.lite,K=new Kit(),[fx,fz]=FF,Y=3.2;
  // the pier that leads there from the promenade
  const pz=fz;K.box(272,3.7,pz,144,.3,7,0,'#bfa588','deck');K.put('deck',{x:194,y:3.56,z:pz,sx:12.1,sy:.3,sz:7,ry:0,rz:.048,c:'#bfa588'});K.put('deck',{x:350.6,y:3.47,z:pz,sx:13.4,sy:.3,sz:7,ry:0,rz:-.058,c:'#bfa588'});plat.push({seg:[188,pz,358,pz],w:7,yf:x=>x<200?mix(3.42,4,max(0,(x-188)/12)):x>344?mix(4,3.2,min(1,(x-344)/13)):4});
  const LB=[];for(let x=206;x<346;x+=8.6)for(const s of [-1,1]){K.put('tube',{x,y:-1.2,z:pz+s*3,sx:.42,sy:10,sz:.42,ry:0,c:'#8a6a48'});K.put('metal_tube',{x,y:4.5,z:pz+s*3.4,sx:.08,sy:1,sz:.08,ry:0,c:PAPER});LB.push([x,5.15,pz+s*3.4,['#ffd9a0','#ff8ab0','#8ae0ff'][((x|0)%3)]]);}for(const s of [-1,1]){K.put('box',{x:276,y:4.98,z:pz+s*3.4,sx:146,sy:.07,sz:.07,ry:0,c:PAPER});S.add(276,pz+s*3.45,73,.08,0,3.6,5);}(ctx.piers??=[]).push(...[...Array(16)].map((_,i)=>[206+i*8.6,pz,3.2]));
  /* the coaster */
  const R0=[[-34,3,50],[-14,3,51],[8,3,51],[28,3.2,50],[46,3.6,44],[56,5,30],[59,9,16],[60,17,-2],[60,26,-22],[59,33,-39],[53,36,-52],[42,35,-59],[28,28,-62],[14,16,-62],[0,6,-61],[-12,3.4,-59.5],[-22,4,-58.5],[-32,9.5,-57],[-35,17,-55.5],[-29,24,-54],[-20,26,-52.8],[-11,24,-51.6],[-5,17,-50],[-9,9.5,-48.5],[-19,4,-47],[-32,3.6,-45.5],[-46,6,-39],[-57,12,-26],[-62,16.5,-10],[-62.5,16.5,6],[-60,11,20],[-54,6,32],[-46,3.6,42]].map(([x,y,z])=>v3(fx+x,Y+y,fz+z));
  const cv=new THREE.CatmullRomCurve3(R0,true,'centripetal');cv.arcLengthDivisions=1600;const Lc=cv.getLength(),n=lite?460:900,Pp=[],Tt=[],Uu=[],Rr=[],V2=[],tm=[0],ds=Lc/n;for(let i=0;i<n;i++)Pp.push(cv.getPointAt(i/n));let topI=0;Pp.forEach((p,i)=>{if(p.y>Pp[topI].y)topI=i;});
  const statI=round(n*.035),liftI=round(n*.17);for(let i=0;i<n;i++){const a=Pp[(i+n-1)%n],b=Pp[(i+1)%n];Tt.push(b.clone().sub(a).normalize());const e=2*9.8*max(0,Pp[topI].y+1-Pp[i].y)*.86;V2.push(i>topI+2?max(20,e):i<liftI?mix(16,42,ss(statI,liftI,i)):30);}
  for(let i=n-1,k=0;k<n*.10;k++,i--)V2[i]=min(V2[i],9+k*k*.12+k*2);// brakes before the station
  for(let i=0;i<n;i++){const a=Tt[(i+n-3)%n],b=Tt[(i+3)%n],k=b.clone().sub(a).multiplyScalar(1/(6*ds));Uu.push(v3(0,9.8,0).addScaledVector(k,V2[i]));}
  for(let s=0;s<3;s++){const o=Uu.map(u=>u.clone());for(let i=0;i<n;i++)for(let d=1;d<=5;d++)Uu[i].add(o[(i+d)%n]).add(o[(i+n-d)%n]);for(const u of Uu)u.multiplyScalar(1/11);}
  for(let i=0;i<n;i++){const u=Uu[i];u.addScaledVector(Tt[i],-u.dot(Tt[i])).normalize();Rr.push(u.clone().cross(Tt[i]).normalize());}for(let i=0;i<n;i++)tm.push(tm[i]+ds/Math.sqrt(V2[i]));const dwell=9,TT=tm[n]+dwell;await rest();
  const sweep=(ou,or,r,m)=>{const p=new Float32Array((n+1)*m*3),q=new Float32Array((n+1)*m*3),ix=[];for(let i=0;i<=n;i++){const k=i%n;for(let j=0;j<m;j++){const a=j/m*TAU,c=cos(a),s=sin(a),o=(i*m+j)*3;for(const [e,w] of [[0,'x'],[1,'y'],[2,'z']]){q[o+e]=Rr[k][w]*c+Uu[k][w]*s;p[o+e]=Pp[k][w]+Uu[k][w]*ou+Rr[k][w]*or+q[o+e]*r;}if(i<n){const b=i*m+j,d=i*m+(j+1)%m;ix.push(b,d,b+m,d,d+m,b+m);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setIndex(ix);return g;};
  const red=gloss('#d8432f'),wh=gloss('#ece8dd');for(const s of [-1,1])add(scene,sweep(0,s*.55,.085,lite?4:6),red,0,0,0);add(scene,sweep(-.62,0,.24,lite?5:8),red,0,0,0);await rest();
  {const B=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Matrix4(),st=lite?3:2,c=ceilTo(n/st),tie=new THREE.InstancedMesh(mergeSoft([boxG(1.16,.07,.12,0,-.04,0),boxG(.09,.6,.09,-.27,-.32,0).rotateZ(.0),boxG(.09,.6,.09,.27,-.32,0)]),red,c);for(let i=0;i<c;i++){const k=i*st;B.makeBasis(Rr[k],Uu[k],Tt[k]).setPosition(Pp[k]);tie.setMatrixAt(i,B);}tie.castShadow=!lite;tie.computeBoundingSphere();scene.add(tie);void Q;void E;}
  {const g=new THREE.Group();let last=-99;for(let i=0;i<n;i++){if(i*ds-last<8.5)continue;const p=Pp[i];if(Uu[i].y<.62||p.y-Y<1.6)continue;if(Pp.some((q,j)=>j%3===0&&q.y<p.y-3&&hypot(q.x-p.x,q.z-p.z)<2.2))continue;last=i*ds;const h=p.y-.7,r=Rr[i],gy=x=>max(-2,meshH(map,x.x,x.z)-.5),w=min(3.4,(h-Y)*.12);if(h-Y>9){for(const s of [-1,1]){const f=v3(p.x+r.x*s*w,0,p.z+r.z*s*w);f.y=gy(f);add(g,barG(f,v3(p.x,h,p.z),.17,lite?5:7),wh,0,0,0);col.push([f.x,f.z,.3]);}const a=.45;add(g,barG(v3(p.x-r.x*w*a,mix(h,Y,a),p.z-r.z*w*a),v3(p.x+r.x*w*a,mix(h,Y,a),p.z+r.z*w*a),.09,5),wh,0,0,0);}else{const f=v3(p.x,0,p.z);f.y=gy(f);add(g,barG(f,v3(p.x,h,p.z),.17,lite?5:7),wh,0,0,0);col.push([p.x,p.z,.28]);}}
   for(const x of [-37,-31])for(const s of [-1,1])add(g,barG(v3(fx-20+(x+34)*1.6,Y-1,fz-55+s*6.5),v3(fx-20+(x+34)*.5,Y+26.2,fz-54.5+s*3.6),.26,7),wh,0,0,0);for(const s of [-1,1])add(g,barG(v3(fx-20,Y+26.4,fz-54.5+s*3.6),v3(fx-20,Y+26.6,fz-52.8),.2,6),wh,0,0,0);scene.add(bake(g));}await rest();
  // station: platform beside the track, a light roof
  K.box(fx-12,Y,fz+47.2,34,2.6,4.6,0,'#d9c9a8','deck');S.add(fx-12,fz+47.2,17,2.3,0,0,Y+2.6);plat.push({seg:[fx+5,fz+43.6,fx+15,fz+43.6],w:2.6,stair:1,yf:x=>Y+2.6*(1-max(0,min(1,(x-fx-5)/10)))},{seg:[fx-2,fz+43.9,fx+6,fz+43.9],w:3.2,yf:()=>Y+2.6});K.put('deck',{x:fx+2,y:Y+2.45,z:fz+43.9,sx:8,sy:.3,sz:3.2,ry:0,c:'#d9c9a8'});for(let i=0;i<9;i++)K.put('box',{x:fx+5.6+i*1.1,y:Y+1.15-i*.145,z:fz+43.6,sx:1.12,sy:2.3-i*.29,sz:2.6,ry:0,c:'#cbbb9a'});
  for(let i=0;i<5;i++)for(const s of [0,1])K.put('metal_tube',{x:fx-27+i*7.5,y:Y+(s?3:4),z:fz+(s?54.5:45.4),sx:.2,sy:s?6:8,sz:.2,ry:0,c:PAPER});K.put('soft',{x:fx-12,y:Y+6.6,z:fz+50,sx:36,sy:.4,sz:12,ry:0,rx:.17,c:'#f2b84b'});
  // the train
  const train=[],B=new THREE.Matrix4(),cols=['#f2b84b','#e85d5a','#3fb6a8','#f2b84b','#5b7fe0'],seatM=soft('#26282e');for(let i=0;i<5;i++){const g=new THREE.Group(),c=gloss(cols[i]);add(g,rbox(1.5,.55,2.5,.2,3),c,0,.42,0);add(g,rbox(1.5,.75,.4,.16,2),c,0,.85,1.05);for(const z of [-.75,.15]){add(g,rbox(1.3,.85,.22,.08,2),seatM,0,1.05,z-.3);add(g,rbox(1.3,.16,.55,.06,2),seatM,0,.72,z);}for(const z of [-.85,.85])for(const s of [-1,1])add(g,new THREE.CylinderGeometry(.16,.16,.12,10).rotateZ(PI/2),seatM,s*.62,.1,z);if(!i)add(g,new THREE.SphereGeometry(.75,14,8,0,TAU,0,PI/2).rotateX(PI/2).scale(1,.62,1.1),c,0,.6,1.2);bake(g);g.matrixAutoUpdate=false;scene.add(g);train.push(g);if(i<3)rides.push({k:'wheel',o:g,seat:[0,.62,.15],r:7,out:4});}
  const at=(o,s)=>{const f=(((s/ds)%n)+n)%n,i=floor(f),j=(i+1)%n,u=f-i;B.makeBasis(Rr[i],Uu[i],Tt[i]);o.matrix.copy(B).setPosition(Pp[i].x+(Pp[j].x-Pp[i].x)*u,Pp[i].y+(Pp[j].y-Pp[i].y)*u,Pp[i].z+(Pp[j].z-Pp[i].z)*u);o.matrixWorldNeedsUpdate=true;};
  const where=t=>{let q=t%TT;if(q<dwell)return statI*ds;q-=dwell;q+=tm[statI];if(q>tm[n])q-=tm[n];let a=0,b=n;while(b-a>1){const m=(a+b)>>1;tm[m]<=q?a=m:b=m;}return (a+(q-tm[a])/(tm[a+1]-tm[a]))*ds;};upd.push((t,dt,pl,env,cam)=>{if(cam&&hypot(cam.position.x-fx,cam.position.z-fz)>1100)return;const s=where(t);train.forEach((o,i)=>at(o,s-i*2.85));});
  for(let i=0;i<n;i+=lite?9:4)LB.push([Pp[i].x-Uu[i].x*.7,Pp[i].y-Uu[i].y*.7,Pp[i].z-Uu[i].z*.7,['#ff5a7a','#ffd25a','#5ae0ff','#9a7aff'][(i/36|0)%4]]);await rest();
  /* chairs on chains */
  {const X=fx-8,Z=fz+4,g=new THREE.Group(),h=new THREE.Group();h.position.set(X,Y,Z);add(h,new THREE.CylinderGeometry(4.6,5,.7,28),soft('#e8e2d6'),0,.35,0);add(h,new THREE.CylinderGeometry(1.1,1.4,11,18),soft('#3fb6a8'),0,6,0);for(let i=0;i<8;i++){const a=i/8*TAU;add(h,rbox(.5,2.6,.16,.06,1),soft(i%2?'#f2b84b':'#e8604c'),cos(a)*1.35,3.4,sin(a)*1.35,-a+PI/2);}scene.add(bake(h));S.add(X,Z,3.4,3.4,0,0,Y+.7);S.add(X,Z,3.4,3.4,.785,0,Y+.7);S.add(X,Z,1.2,1.2,0,0,Y+11);
   g.position.set(X,Y,Z);for(let i=0;i<16;i++){const a=i/16*TAU,s=new THREE.CylinderGeometry(8.2,.9,2.6,1,1,true,0,TAU/16).rotateY(a);add(g,s,std(i%2?'#ece8dd':'#d8432f',{side:THREE.DoubleSide,flatShading:false}),0,10.2,0);}add(g,new THREE.CylinderGeometry(8.2,8.3,.9,32,1,true),std('#f2b84b',{side:THREE.DoubleSide,flatShading:false}),0,11.9,0);add(g,new THREE.ConeGeometry(8.3,2.6,32),soft('#d8432f'),0,13.6,0);add(g,new THREE.SphereGeometry(.7,12,8),soft('#f2b84b'),0,15,0);
   const ch=gloss('#4a4f57');for(let i=0;i<(lite?10:18);i++){const a=i/(lite?10:18)*TAU,r0=7.6,r1=11.4,A=v3(cos(a)*r0,11.4,sin(a)*r0),C=v3(cos(a)*r1,4.1,sin(a)*r1);for(const s of [-.3,.3]){const o=v3(-sin(a)*s,0,cos(a)*s);add(g,barG(A.clone().add(o),C.clone().add(o),.025,4),ch,0,0,0).castShadow=false;}const q=add(g,mergeSoft([rbox(.62,.09,.5,.03,1),rbox(.62,.6,.09,.03,1,0,.3,-.25)]),soft(['#e85d5a','#3fb6a8','#f2b84b','#5b7fe0'][i%4]),C.x,C.y,C.z,-a);q.rotation.z=0;}
   bake(g);const seat=new THREE.Object3D();seat.position.set(11.4,3.9,0);seat.rotation.y=PI;g.add(seat);const rim=[];for(let i=0;i<40;i++){const a=i/40*TAU;rim.push([cos(a)*8.35,12.1,sin(a)*8.35,['#ffd25a','#ff5a7a','#5ae0ff'][i%3]]);}bulbs(g,night,rim,1.6,.2);scene.add(g);rides.push({k:'wheel',o:seat,seat:[0,-.1,0],r:13,out:5});upd.push((t,dt,pl,env,cam)=>{if(cam&&hypot(cam.position.x-X,cam.position.z-Z)>900)return;g.rotation.y=t*.62;});}await rest();
  /* the drop tower */
  {const X=fx+30,Z=fz-14,H=44,g=new THREE.Group(),w=wh;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])add(g,new THREE.BoxGeometry(.3,H,.3),w,X+a*.95,Y+H/2,Z+b*.95);for(let k=0;k<14;k++)for(let i=0;i<4;i++){const c=[[-1,-1],[1,-1],[1,1],[-1,1]],[a,b]=c[i],[d,e]=c[(i+1)%4],y=Y+k*H/14;add(g,barG(v3(X+a*.95,y,Z+b*.95),v3(X+d*.95,y+H/14,Z+e*.95),.07,4),w,0,0,0).castShadow=false;}add(g,new THREE.CylinderGeometry(2.4,1.6,1.6,12),red,X,Y+H+.6,Z);add(g,new THREE.CylinderGeometry(4.4,4.6,.5,24),soft('#e8e2d6'),X,Y+.2,Z);scene.add(bake(g));S.add(X,Z,1.2,1.2,0,0,Y+H);
   const c=new THREE.Group();add(c,new THREE.TorusGeometry(2.5,.42,8,28).rotateX(PI/2),soft('#5b7fe0'),0,.4,0);add(c,new THREE.CylinderGeometry(2.3,2.3,1.5,20,1,true),std('#f2b84b',{side:THREE.DoubleSide,flatShading:false}),0,1.2,0);for(let i=0;i<12;i++){const a=i/12*TAU;add(c,rbox(.6,1,.16,.06,1),seatM,cos(a)*2.55,1.1,sin(a)*2.55,-a+PI/2);}bake(c);c.position.set(X,Y+1,Z);scene.add(c);const s2=new THREE.Object3D();s2.position.set(0,.9,2.9);c.add(s2);rides.push({k:'wheel',o:s2,seat:[0,-.2,0],r:6,out:4});
   upd.push(t=>{const u=t%26,y=u<9?0:u<19?ss(9,19,u):u<21?1:u<23.2?1-pow((u-21)/2.2,2)*.86:.14*(1-ss(23.2,26,u));c.position.y=Y+1+y*(H-5);});for(let k=0;k<14;k++)LB.push([X+(k%2?1.1:-1.1),Y+2+k*3.1,Z+1.1,k%2?'#ff5a7a':'#5ae0ff']);}
  /* stalls with striped roofs, an arch of lamps at the way in, balloons */
  {const top=(()=>{const g=new THREE.ConeGeometry(2.7,1.5,12,1).toNonIndexed(),m=g.attributes.position.count,c=new Float32Array(m*3);for(let i=0;i<m;i++){const v=(i/3|0)%2?1:.42;c.set([1,v,v],i*3);}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;})(),L=[],cs=['#e8604c','#3fb6a8','#f2b84b','#5b7fe0','#e88fb0'];for(const [a,b,r] of [[-42,-14,1.2],[-44,16,1.9],[-26,26,2.6],[14,30,3.3],[34,18,4.2],[4,-30,.2],[-24,-28,.6],[40,2,4.7]]){const x=fx+a,z=fz+b,c=cs[L.length%5];K.box(x,Y,z,3,1,3,r,'#e8e2d6','soft');K.put('soft',{x,y:Y+1.08,z,sx:3.3,sy:.14,sz:3.3,ry:r,c});for(const [e,f] of [[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]])K.put('metal_tube',{x:x+e*cos(r)+f*sin(r),y:Y+1.5,z:z-e*sin(r)+f*cos(r),sx:.1,sy:3,sz:.1,ry:0,c:PAPER});L.push({x,y:Y+3.6,z,ry:r,c:'#ffffff'});LB.push([x,Y+2.6,z,'#ffe2b0']);for(let k=0;k<5;k++)K.put('ball',{x:x+(k-2)*.5,y:Y+1.45,z:z+.3*(k%2),sx:.42,sy:.5,sz:.42,ry:0,c:cs[(k+L.length)%5]});}
   scene.add(tilesOf(top,std('#ffffff',{vertexColors:true}),L));for(let i=0;i<=16;i++){const a=i/16*PI,z=fz+cos(a)*5.2,y=Y+1.2+sin(a)*6.4;K.put('soft',{x:fx-72,y,z,sx:.8,sy:1.4,sz:1.4,ry:0,rx:-a,c:i%2?'#e8604c':'#f2b84b'});LB.push([fx-72.7,y,z,'#ffe2b0']);}for(const s of [-1,1])S.add(fx-72,fz+s*5.2,.5,.7,0,0,Y+3);
   for(let k=0;k<(lite?8:16);k++){const a=k*2.4,r=.3+.13*k;K.put('ball',{x:fx-50+cos(a)*r*.4,y:Y+2.6+(k%5)*.42+rnd()*.3,z:fz-8+sin(a)*r*.4,sx:.62,sy:.78,sz:.62,ry:0,c:cs[k%5]});}}
  bulbs(scene,night,LB,3.6,.08);K.build(scene,night);ctx.boxes.push(...K.B);
  for(let k=0;k<(lite?9:18);k++){const a=k/18*TAU+.1,r=79+rnd()*4,x=fx+cos(a)*r,z=fz+sin(a)*r,h=meshH(map,x,z);if(h>1.4&&!(cos(a)<-.93))palm.push({x,y:h,z,s:.8+rnd()*.3});}
  ctx.park.push(['jetski',336,fz+9,1.2,'#3dffa2'],['jetski',338,fz-10,1.9,'#ff8a2a']);}
var village=null,offshore=null,town=null;
