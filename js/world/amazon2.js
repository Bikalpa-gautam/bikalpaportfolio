import {rest} from './slice.js?v=23';
import * as THREE from 'three';
import {std,ss,mix,fbm,hash,inst,add,mergeSoft,meshH,GFX,LAYER} from './common.js?v=23';
import {mist} from './nature.js?v=23';
import {ashlar,boards,iron,paint as coat,cascade,foam,rubble,pane,lime,brick,gold} from './landmarks.js?v=23';
import {crown,leafMaterial,leafTint} from './foliage.js?v=23';
import {plantGeo,curtainGeo,overgrown} from './jungle.js?v=23';
import {Kit} from './camps.js?v=23';
// The outer Amazon: what lies beyond the first map. In the west a black river joins the brown one, with a village afloat; a steamer rests on
// a hillside, a railway rusts away in the east, a red gorge cuts through the highland, a theatre stands forgotten in the south, giants grow
// in the south-west and a round pool lies in the north-east. First the shape of the land, then the places.

const R0=(i,k=1)=>hash(i*1.37+k*17.1,k*3.11+i*.73),V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// the old land keeps its squares; the river mouth in the west and the gorge and railway in the east have fine ones, the rest is wide
export const SPAN2={x:[[-2450,-2250,14],[-2250,-1600,8],[-1600,1600,3200/520],[1600,2200,6.3],[2200,2450,14]],z:[[-2450,-1600,13.7],[-1600,1600,3200/520],[1600,2450,13.7]]};
export const PADS2=[{id:'ship',x:-1395,z:-1130,r:36,y:21.5},{id:'opera',x:1250,z:1290,r:40,y:4.2},{id:'grove',x:-1290,z:1270,r:64,y:2.9},{id:'landing',x:-2045,z:606,r:13,y:2.5},{id:'halt',x:1700,z:655,r:19,y:9.5},{id:'turn',x:1560,z:420,r:15,y:9.5}];
export const WAYS2=[[[-840,-850],[-960,-960],[-1120,-1010],[-1260,-1060],[-1368,-1100]],[[-770,-660],[-1000,-560],[-1250,-300],[-1480,-60],[-1700,60]],[[-1500,430],[-1720,480],[-1900,560],[-2036,606]],[[-430,20],[-560,300],[-520,560],[-700,900],[-900,1080],[-1090,1180],[-1246,1250]],
  [[64,760],[180,960],[480,1080],[800,1130],[1050,1220],[1206,1268]],[[1290,1270],[1420,1200],[1530,1140],[1566,1115]],[[1500,470],[1530,440],[1552,428]],[[1080,250],[1260,330],[1420,420],[1500,470],[1600,600],[1672,650]],
  [[1180,-20],[1420,-190],[1620,-270],[1760,-330],[1862,-412]],[[1862,-412],[1850,-540],[1868,-690],[1925,-790],[1966,-880]],[[1862,-412],[1910,-300],[1936,-180],[1930,-110]],[[1966,-880],[1800,-1120],[1600,-1290],[1440,-1370],[1330,-1390]]];
export const PLACES2=[{id:'float',name:'Floating village',pos:[-2098,571]},{id:'waters',name:'Meeting of the waters',pos:[-1930,322]},{id:'steamer',name:'Steamship',pos:[-1395,-1130]},{id:'halt',name:'Jungle railway',pos:[1704,700]},{id:'gorge',name:'Red canyon',pos:[1930,-620]},{id:'opera',name:'Opera house',pos:[1250,1290]},{id:'grove',name:"Giants' grove",pos:[-1290,1270]},{id:'sink',name:'Cave pool',pos:[1290,-1400]}];

/* ---------- the shape of the land ---------- */
const poly=(P,step)=>{const c=new THREE.CatmullRomCurve3(P.map(([x,z])=>V(x,0,z)),false,'centripetal'),n=Math.ceil(c.getLength()/step);return Array.from({length:n+1},(_,i)=>{const q=c.getPointAt(i/n);return [q.x,q.z];});};
// distance to a line and how far along it one is: [d, s, which side]
const along=(L,x,z,o)=>{let b=1e9;for(let i=0,s=0;i<L.length-1;i++){const p=L[i],q=L[i+1],dx=q[0]-p[0],dz=q[1]-p[1],m=dx*dx+dz*dz,t=cl(((x-p[0])*dx+(z-p[1])*dz)/m),e=(x-p[0]-dx*t)**2+(z-p[1]-dz*t)**2,l=Math.sqrt(m);if(e<b){b=e;o[1]=s+t*l;o[2]=(x-p[0])*dz-(z-p[1])*dx>0?1:-1;}s+=l;}o[0]=Math.sqrt(b);return o;};
const at=(L,s)=>{for(let i=0;i<L.length-1;i++){const [ax,az]=L[i],[bx,bz]=L[i+1],l=Math.hypot(bx-ax,bz-az);if(s<=l||i===L.length-2)return {x:mix(ax,bx,s/l),z:mix(az,bz,s/l),tx:(bx-ax)/l,tz:(bz-az)/l};s-=l;}};
const ISL=[[-1795,258,74,18,-.29,2.1],[-1900,352,44,15,-.2,1.5],[-1640,236,36,11,-.3,1.0],[-2085,296,42,13,.35,1.3],[-2205,690,36,13,2.2,1.2]];
export const isle=(x,z)=>{if(x>-1540||x<-2300||z<140||z>800)return -9;let b=-9;for(const [a,c,l,w,q,h] of ISL){const dx=x-a,dz=z-c,C=Math.cos(q),S=Math.sin(q),u=(dx*C+dz*S)/l,v=(dz*C-dx*S)/w,d=u*u+v*v;if(d<6)b=Math.max(b,h-(h+.5)*d*(1+.7*(fbm(x*.03,z*.03)-.5)));}return b;};
const GOR=poly([[2085,-1010],[2010,-860],[1930,-700],[1960,-540],[1900,-400],[1950,-260],[1958,-120]],22),GO=[0,0,0],FALL=[300,470,640],LV=[27,18,9,-1.6];
export const gorge=(x,z)=>x<1580||x>2430||z<-1360||z>-60?null:along(GOR,x,z,GO);
const gorgeFloor=s=>LV[0]-9*ss(FALL[0],FALL[0]+4,s)-9*ss(FALL[1],FALL[1]+4,s)-10.6*ss(FALL[2],FALL[2]+4,s);
export const SINK=[1290,-1400];
const RAIL=poly([[1560,420],[1610,520],[1690,600],[1702,680],[1708,770],[1716,900],[1690,1010],[1620,1080],[1560,1120]],16),RO=[0,0,0],RY=9.5,RAV=[[1470,850],[1720,872],[2000,905]],VO=[0,0,0];
const rail=(x,z)=>x<1480||x>1800||z<380||z>1200?null:along(RAIL,x,z,RO);
export function shapeFar(x,z,h,far){
  // highland with the gorge: a stream comes down it in three steps between walls with a ledge half way up
  const g=gorge(x,z);if(g&&g[0]<350){const [d,s]=g,top=54+9*fbm(x*.011,z*.011),k=ss(345,110,d)*ss(-85,-270,z);h=mix(h,Math.max(h,top),k);const n=(fbm(x*.02+3,z*.02)-.5)*16,w=9+n*.35,f=gorgeFloor(s),q=.46*ss(w,w+9,d)+.54*ss(w+18+n*.5,w+27+n*.5,d);if(d<w+36){const c=ss(6,70,s)*ss(-60,-150,z);h=mix(h,Math.min(h,f+(h-f)*q-(d<5&&s<FALL[2]?.8:0)),c);}}
  // a hill with a round hole in it
  const dx=x-SINK[0],dz=z-SINK[1],e=Math.hypot(dx,dz);if(e<170){h=mix(h,22+3*fbm(x*.02,z*.02),ss(160,60,e));const w=(fbm(x*.05,z*.05)-.5)*5;h=mix(mix(-5.6,1.4,ss(9,17,e)),h,ss(21+w,29+w,e));}
  // the railway keeps its level; a ravine crosses it
  if(x>1400&&z>300&&z<1300){h+=5*ss(210,70,Math.hypot(Math.max(0,Math.abs(x-1670)-30),Math.max(0,Math.abs(z-770)-330)));const r=rail(x,z);if(r)h=mix(h,RY-.12,ss(30,6,r[0]));const v=along(RAV,x,z,VO)[0]+(fbm(x*.03,z*.03)-.5)*9;if(v<48)h=mix(h,Math.min(h,-1.3),ss(42,7,v)*ss(1500,1580,x)*ss(1960,1860,x));}
  void far;return h;}
// where nothing or only low plants may grow; null: the usual rule
export function farFree(x,z,low){if(x>1250){const g=gorge(x,z);if(g&&g[0]<44)return g[0]<33?0:low?.5:0;const r=rail(x,z);if(r&&r[0]<5)return low&&r[0]>.95?.35:0;}
  const e=Math.hypot(x-SINK[0],z-SINK[1]);if(e<36)return low&&e>31?.7:0;const q=Math.hypot(x+1290,z-1270);if(q<64&&x<0){for(const t of GIANT)if(Math.hypot(x-t[0],z-t[1])<(low?t[2]*1.9:15))return 0;return low?.62:.12;}return null;}
const P3=(o,a,b,t,k)=>{const c=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255],p=c(a),q=c(b);for(let i=0;i<3;i++)o[i]=mix(o[i],mix(p[i],q[i],t),k);};
export function paintFar(x,z,h,sl,o,n){if(x<-1520){const i=isle(x,z);if(i>-1.5&&h<2.6)P3(o,'#dccfa9','#c9b88c',n,ss(-1.4,-.2,h)*ss(2.1,1.1,h));}
  const g=gorge(x,z);if(g&&g[0]<46){const st=.5+.5*Math.sin(h*.62+fbm(x*.03,z*.03)*6);P3(o,'#a4502f','#c97a4b',cl(st*.7+.3*n),ss(46,34,g[0])*.95);P3(o,'#7a3522','#5e2a1f',n,ss(.55,.75,st)*ss(.6,1.4,sl)*.55);if(g[0]<13)P3(o,'#a98a66','#8a6a4c',n,ss(13,6,g[0])*.8);return true;}
  const e=Math.hypot(x-SINK[0],z-SINK[1]);if(e<33){P3(o,'#b7ae98','#8f8a78',n,.9);if(e<21)P3(o,'#d9cfae','#c6b88f',n,ss(21,17,e));P3(o,'#4f6a35','#5f7c3c',n,ss(.5,.7,fbm(x*.09,z*.09))*ss(3,9,h)*.8);return true;}
  const r=x>1480?rail(x,z):null;if(r&&r[0]<4&&h>7)P3(o,'#6f5a45','#584a3b',n,ss(4,1.5,r[0])*.85);return false;}
// two waters side by side below the mouth, and a clear pool. In the shader: wc is the colour of the water, dep its depth
export const TINT2=`if(vWP.x<-1150.&&vWP.y>-200.){float x=vWP.x,z0=x<-1960.?331.+(-1960.-x)*.30:331.-.297*(x+1960.),wo=(fb(vWP*.017+uT*.006)-.5)*46.+(fb(vWP*.07-uT*.02)-.5)*17.,k=smoothstep(-5.,5.,vWP.y-z0+wo*(1.-smoothstep(-1960.,-2060.,x)*.6))*(1.-smoothstep(-1700.,-1220.,x+wo));if(vWP.y>1400.)k=0.;wc=mix(wc,mix(vec3(.070,.034,.012),vec3(.010,.009,.008),1.-exp(-dep*.55)),k*.96);}
      if(vWP.x>1240.&&vWP.y<-1340.&&distance(vWP,vec2(1290.,-1400.))<60.)wc=mix(vec3(.30,.72,.66),vec3(.010,.22,.26),1.-exp(-dep*.42));`;

/* ---------- parts ---------- */
const lite=()=>GFX.lite,WHITE=()=>boards('#cfc7b2',{span:.9}),RUSTY=(c='#7c4a33',o={})=>iron(c,{surf:LAYER.concrete,span:2.2,grain:1.3,...o}),COL=['#4f9a3a','#3d8433','#68a845','#2f7431','#7fb04c'].map(c=>leafTint(c));
let wild=null;const leafy=()=>wild??=leafMaterial(.10,{wild:1});
// plants that have settled on something: list of [x,y,z,size]; hang: curtains over an edge [x,y,z,length,turn]
function green(scene,L,H=[]){const K=['fern','seed','ear','strap'];K.forEach((k,i)=>{const l=L.filter((_,j)=>j%4===i);if(l.length)scene.add(inst(plantGeo(k,true),leafy(),l.map(([x,y,z,s],j)=>({x,y,z,s,ry:j*2.4,c:COL[(i+j)%5]})),false));});if(H.length)scene.add(inst(curtainGeo(),leafy(),H.map(([x,y,z,l,ry],j)=>({x,y,z,sy:l,sx:1.6+R0(j)*1.2,sz:.7,ry,c:COL[j%5]})),false));}
// a hanging bridge with rope rails; ends at the heights ya and yb
function ropeway(scene,ctx,a,b,ya,yb,sag,w=1.5,net=0){const [ax,az]=a,[bx,bz]=b,l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,ry=Math.atan2(ux,uz),yy=s=>mix(ya,yb,s/l)-sag*4*(s/l)*(1-s/l),pl=[],rp=[],wd=boards('#ffffff',{span:.9}),st=lite()?.7:.44,n0=lite()?16:36;
  for(let s=.1,i=0;s<l;s+=st,i++)pl.push({x:ax+ux*s,y:yy(s)-.04,z:az+uz*s,ry:ry+(R0(i,5)-.5)*.05,rx:-Math.atan2(yy(s+.3)-yy(s-.3),.6),sx:w/1.5*(.94+.1*R0(i,3)),c:['#8a6b48','#7c5f40','#97774f','#6f563b'][i*7%4]});
  ctx.plat.push({seg:[ax,az,bx,bz],w:w+.1,yf:(x,z)=>yy(cl((x-ax)*ux+(z-az)*uz,0,l))});
  for(const e of [-1,1]){const X=s=>ax+ux*s-uz*e*w*.5,Z=s=>az+uz*s+ux*e*w*.5;for(const h of net?[.02,.35,.7,1.05]:[.02,.55,1.05])rp.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:17},(_,k)=>V(X(l*k/16),yy(l*k/16)+h,Z(l*k/16)))),n0,h<.1?.045:.028,4));for(let s=.6;s<l;s+=net?.9:1.6)rp.push(new THREE.CylinderGeometry(.013,.013,1.04,3).translate(X(s),yy(s)+.53,Z(s)));
    const n=Math.ceil(l/5);for(let k=0;k<n;k++){const s=(k+.5)*l/n;ctx.solids.add(ax+ux*s-uz*e*(w*.5+.24),az+uz*s+ux*e*(w*.5+.24),.10,l/n/2,ry,yy(s)-.7,yy(s)+1.1);}}
  const m=new THREE.Mesh(mergeSoft(rp),std('#a8956c',{flatShading:false}));m.castShadow=true;const q=inst(new THREE.BoxGeometry(1.5,.06,.36),wd,pl);q.computeBoundingSphere();scene.add(q,m);}
// a posted railing from a to b in the coordinates of a Kit, solid
function railing(K,a0,b0,a1,b1,y,m,o={}){const L=Math.hypot(a1-a0,b1-b0),r=Math.atan2(-(b1-b0),a1-a0),n=Math.max(1,Math.round(L/(lite()?2.4:1.5))),h=o.h||.98;for(let i=0;i<=n;i++)K.mesh(new THREE.BoxGeometry(.07,h,.07),m,mix(a0,a1,i/n),y+h/2,mix(b0,b1,i/n),r);for(const q of [h,h*.5])K.mesh(new THREE.BoxGeometry(L,.06,.08),m,(a0+a1)/2,y+q,(b0+b1)/2,r);K.solid((a0+a1)/2,(b0+b1)/2,L/2,.07,y-.1,y+h+.04,r);}
const glow=(ctx,c='#ffcf86',k0=.05,k1=2.2)=>{const m=new THREE.MeshStandardMaterial({color:c,emissive:'#ffa640',emissiveIntensity:k0,roughness:.5});ctx.night.push(k=>{m.emissiveIntensity=k0+(k1-k0)*k;});return m;};

/* ---------- the village afloat ---------- */
async function afloat(scene,ctx,map,T){const O=[-2098,571],tx=-.55,tz=.835,nx=.835,nz=.55,P=(u,v)=>[O[0]+tx*u+nx*v,O[1]+tz*u+nz*v],g=new THREE.Group(),pl=[],lg=[],Y=.58,wd=boards('#ffffff',{span:.9});scene.add(g);
  const way=(a,b,w)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,ry=Math.atan2(ux,uz);for(let s=.18,i=pl.length;s<l;s+=lite()?.7:.4,i++)pl.push({x:a[0]+ux*s,y:Y,z:a[1]+uz*s,ry:ry+(R0(i)-.5)*.06,sx:w*(.95+.09*R0(i,2)),c:['#a08158','#8f7350','#b0915f','#7f6547'][i*5%4]});for(const e of [-1,1])for(let s=2.6;s<l+2;s+=5.4)lg.push({x:a[0]+ux*Math.min(s,l-2)-uz*e*w*.33,y:.24,z:a[1]+uz*Math.min(s,l-2)+ux*e*w*.33,ry,s:1,sz:.98+R0(s|0)*.1,c:'#8a7050'});ctx.plat.push({seg:[...a,...b],w:w+.15,yf:()=>Y+.04});};
  way(P(-52,0),P(52,0),2.4);way(P(0,0),P(0,42),1.9);way(P(-30,0),P(-30,-21),1.7);way(P(26,0),P(26,-22),1.7);way(P(-30,-20.6),P(26,-20.6),1.8);
  const H=[[-44,8],[-28,8.4],[-14,8],[15,8.2],[30,8],[46,8.4],[-46,-8],[-14,-8],[8,-8.2],[44,-8],[-22,-28.6],[-6,-28.4],[10,-28.8],[22,-28.4]],W=['#5f8f9a','#c0764a','#d9c27a','#6f9a7a','#b5563f','#8fae9f','#d8cdb4'];
  for(let i=0;i<H.length;i++){const [u,v]=H[i],w0=v>0?0:v<-20?-20.6:0,s=v>w0?-1:1,[x,z]=P(u,v),ry=Math.atan2(nx*s,nz*s),w=5.6+i%3*.7;T.hut(scene,ctx,map,x,z,ry,w,5,{y:0,fl:.5,deep:.1,st:0,wall:W[i%7],c:'#8a6b48'});for(let k=0;k<5;k++)lg.push({x:x+Math.cos(ry)*(k-2)*w/4.6,y:.16,z:z-Math.sin(ry)*(k-2)*w/4.6,ry,s:1.25,sz:1.3,c:'#7a6244'});way(P(u,v+s*2.2),P(u,w0-s*-.2),1.3);if(i%4===3)await rest();}
  scene.add(inst(new THREE.BoxGeometry(1,.07,.34),wd,pl),inst(new THREE.CylinderGeometry(.24,.24,5,lite()?6:9).rotateX(Math.PI/2),std('#ffffff',{surf:LAYER.bark,span:.8,grain:1,bump:1.4,flatShading:false}),lg));
  // the market roof in the middle, lamps on posts, nets, water butts
  const K=new Kit(scene,ctx,map,{x:P(0,-10)[0],z:P(0,-10)[1],y:0},Math.atan2(nx,nz)),dk=boards('#5d4530'),lamp=glow(ctx),blue=coat('#2f6fb3');K.box(9,.12,8,boards('#9a7b52'),0,Y-.06,0,0,0);K.floor(0,0,9,8,Y+.05);for(const a of [-4.1,4.1])for(const b of [-3.6,3.6])K.box(.2,3.1,.2,dk,a,Y,b);for(const e of [-1,1])K.sheet(9.6,4.9,iron('#a9563c',{side:THREE.DoubleSide,surf:LAYER.concrete,span:3,grain:1.1}),0,Y+3.75,e*2.2,e>0?0:Math.PI,.32);
  for(const [a,b] of [[-2.6,-1.5],[2.4,-1.6],[0,2]]){K.box(2.2,.75,.9,boards('#8d6b48'),a,Y,b);for(let i=0;i<7;i++)K.mesh(new THREE.SphereGeometry(.13,7,5),coat(['#e2a23c','#c9462f','#7fae4a'][i%3]),a-.85+i*.28,Y+.86,b+(i%2-.5)*.3);}for(const [a,b] of [[-3.6,1.6],[3.4,1.8]])K.barrel(a,b,'#2f6fb3',Y);
  for(let i=0;i<13;i++){const [x,z]=i<9?P(-50+i*12.5,1.35):P([-.95,.95,-30,26][i-9],[14,30,-21.6,-21.8][i-9]);add(g,new THREE.CylinderGeometry(.05,.06,2.6,6),dk,x,Y+1.2,z);add(g,new THREE.SphereGeometry(.16,10,8),lamp,x,Y+2.55,z);}void blue;K.done();
  // gardens in old canoes, and canoes that are still in use
  const GD=[],mv=[];for(let i=0;i<11;i++){const [u,v]=[[-38,-2.6],[-22,-2.7],[-6,2.7],[8,2.6],[22,2.8],[37,-2.6],[-8,-17.6],[16,-17.8],[-54.5,3],[55,-3],[38,-13]][i],[x,z]=P(u,v),o=T.canoe(['#7a5a3c','#5f8f9a','#94604a','#a4743e'][i%4]),ry=Math.atan2(tx,tz)+(R0(i,8)-.5)*.3;o.position.set(x,.12,z);o.rotation.y=ry;scene.add(o);if(i<8)for(let k=0;k<6;k++)GD.push([x+Math.sin(ry)*(k-2.5)*.62,.42,z+Math.cos(ry)*(k-2.5)*.62,.3+.25*R0(i*9+k)]);else mv.push([o,i]);}
  green(scene,GD);ctx.upd.push((t,dt,pl,env,cam)=>{if(cam&&Math.hypot(cam.position.x-O[0],cam.position.z-O[1])<400)for(const [o,i] of mv){o.position.y=.10+Math.sin(t*1.1+i*2)*.04;o.rotation.z=Math.sin(t*.9+i)*.03;}});
  T.folk(ctx,1301,...pt(P(3,-9),Y+.05),1,'talk');T.folk(ctx,1312,...pt(P(1.2,-7.4),Y+.05),-1.5,'idle');T.folk(ctx,1323,...pt(P(-20,.3),Y+.05),.4,'walk');T.folk(ctx,1331,...pt(P(33,.4),Y+.05),2.4,'wave');T.folk(ctx,1344,...pt(P(-51,.4),Y+.05),2.2,'idle');
  const bake=(await import('./nature.js?v=23')).fuse;bake(g);const b1=P(-20,-38),b2=P(56,4),b3=P(4,30);ctx.park.push(['boat',b1[0],b1[1],2.5,'#d9633b'],['boat',b2[0],b2[1],2.6,'#3f6a8a'],['jetski',b3[0],b3[1],1,'#3fb6a8']);}
const pt=([x,z],y)=>[x,y,z];

/* ---------- a river steamer far from any river ---------- */
async function steamer(scene,ctx,map,p){const K=new Kit(scene,ctx,map,p,.62),wh=WHITE(),hu=RUSTY('#6d3f2d'),h2=RUSTY('#b9ad95'),dk=boards('#7d6448'),rl=boards('#d8d0bb'),dr=boards('#6a3b2c'),lt=lite(),L=27,W=5.3,D=[1.7,4.8,7.9];
  // hull: the outline of the deck, pointed at the bow (+b), round at the stern
  const half=b=>b>12?W*Math.sqrt(Math.max(0,1-((b-12)/16)**2)):b<-22?W*(1-.25*((-22-b)/5)**2):W,line=(b0,b1,k)=>{const s=new THREE.Shape(),n=26,A=[];for(let i=0;i<=n;i++){const b=mix(b0,b1,i/n);A.push([half(b)*k,b]);}s.moveTo(A[0][0],-A[0][1]);for(const [a,b] of A.slice(1))s.lineTo(a,-b);for(const [a,b] of A.reverse())s.lineTo(-a,-b);return s;},slab=(b0,b1,k,y,h,m)=>K.mesh(new THREE.ExtrudeGeometry(line(b0,b1,k),{depth:h,bevelEnabled:false,curveSegments:1}).rotateX(-Math.PI/2),m,0,y,0);
  slab(-L,L+1,.93,-1.4,1.5,hu);slab(-L,L+1,1,.1,1.45,h2);slab(-L,L+1,1.03,1.5,.2,dr);
  for(const [b0,b1] of [[-27,-10],[-10,8],[8,16],[16,21],[21,25],[25,27.5]]){const w=half((b0+b1)/2+1)*.99;K.solid(0,(b0+b1)/2,w,(b1-b0)/2,-1.5,D[0]);}
  // upper decks on posts
  const D2=[[-24,13],[-22,7.5]];for(let k=0;k<2;k++){const [b0,b1]=D2[k],y=D[k+1];K.mesh(new THREE.BoxGeometry(W*2+.3,.18,b1-b0),dk,0,y-.09,(b0+b1)/2);K.mesh(new THREE.BoxGeometry(W*2+.5,.34,b1-b0+.2),wh,0,y-.3,(b0+b1)/2);K.floor(0,(b0+b1)/2,W*2+.2,b1-b0,y);const n=Math.round((b1-b0)/3.4);for(let i=0;i<=n;i++)for(const e of [-1,1]){const b=mix(b0+.2,b1-.2,i/n);K.mesh(new THREE.CylinderGeometry(.07,.08,2.95,7),rl,e*(W-.12),D[k]+1.45,b);if(!lt)for(const f of [-1,1]){const q=K.mesh(new THREE.BoxGeometry(.05,.07,.8),rl,e*(W-.12),D[k]+2.5,b+f*.3);q.rotation.x=f*.8;}}}
  await rest();
  // rails, with gaps for the stairs and the gangway
  for(const e of [-1,1]){if(e>0){railing(K,W-.1,-26,W-.1,3.2,D[0],rl);railing(K,W-.1,5.4,W-.1,12,D[0],rl);}else railing(K,-W+.1,-26,-W+.1,12,D[0],rl);for(let i=0;i<5;i++)railing(K,e*half(12+i*3)*.97,12+i*3,e*half(15+i*3)*.97,Math.min(27.2,15+i*3),D[0],rl);for(let k=0;k<2;k++){railing(K,e*W,D2[k][0],e*W,D2[k][1],D[k+1],rl);railing(K,e*.95,D2[k][1],e*W,D2[k][1],D[k+1],rl);}}railing(K,-4,-26.4,4,-26.4,D[0],rl);for(let k=0;k<2;k++)railing(K,-W,D2[k][0],W,D2[k][0],D[k+1],rl);
  K.stairs(0,18,D[0],0,13.05,D[1],1.6,dk,rl);K.stairs(0,12.3,D[1],0,7.55,D[2],1.6,dk,rl);K.stairs(W+5.4,4.3,-.05,W-.2,4.3,D[0],1.7,dk,rl);
  // the long cabins in the middle of both decks: saloon below, rooms above
  const win=(f,t,n,lo=.95,hi=2.05)=>Array.from({length:n},(_,i)=>{const c=mix(f,t,(i+.5)/n);return [c-.5,c+.5,lo,hi];});for(let k=0;k<2;k++){const y=D[k],b0=-19,b1=k?4:8,l=b1-b0,w=3.1,o=[...win(3,l-3,k?6:7),[.7,1.9,0,2.15],[l-1.9,l-.7,0,2.15]];for(const e of [-1,1])K.wall(e*w,b0,e*w,b1,y,2.7,wh,o,dr);K.wall(-w,b1,w,b1,y,2.7,wh,[[w-.75,w+.75,0,2.2]],dr);K.wall(-w,b0,w,b0,y,2.7,wh,[],dr);
    if(k)for(const b of [-11.5,-4])K.wall(-w,b,w,b,y,2.7,wh,[[w-.6,w+.6,0,2.1]],dr);else{for(let i=0;i<4;i++){K.box(1.5,.08,.9,dk,(i%2?1:-1)*1.75,y+.72,-14+i*5.2,0,0);K.box(.2,.72,.2,dk,(i%2?1:-1)*1.75,y,-14+i*5.2);for(const f of [-1,1])K.box(.45,.45,.45,dr,(i%2?1:-1)*1.75,y,-14+i*5.2+f*.95);}K.box(1,1.1,3.4,dr,-2.4,y,4.6);K.box(1.5,1.15,.6,boards('#2f211a'),1.6,y,7);}await rest();}
  // wheelhouse on the top deck, open at the back; the wheel; a bell
  const y=D[2];K.wall(-1.9,5.6,1.9,5.6,y,2.5,wh,[[.3,3.5,.95,2.1]],dr);for(const e of [-1,1])K.wall(e*1.9,1.8,e*1.9,5.6,y,2.5,wh,[[.5,1.7,0,2.1],[2.1,3.4,.95,2.1]],dr);K.mesh(new THREE.BoxGeometry(4.7,.16,4.8),dr,0,y+2.58,3.7);K.solid(0,3.7,2.35,2.4,y+2.5,y+2.68);K.mesh(new THREE.TorusGeometry(.62,.045,6,24),dr,0,y+1.1,4.7);for(let i=0;i<4;i++){const q=K.mesh(new THREE.BoxGeometry(.05,1.6,.05),dr,0,y+1.1,4.7);q.rotation.z=i*Math.PI/4;}K.box(.24,1,.3,dr,0,y,4.95);
  // two funnels with crowns, one leaning; masts; the paddle wheel
  for(const e of [-1,1]){const f=K.mesh(new THREE.CylinderGeometry(.62,.68,8.4,lt?10:20),RUSTY('#3a3230'),e*2.5,y+4,-3);f.rotation.z=e>0?-.13:.02;f.rotation.x=e>0?.06:0;for(let i=0;i<10;i++){const a=i*.628,q=K.mesh(new THREE.ConeGeometry(.17,.8,4),RUSTY(),e*2.5+(e>0?1.08:-.16)*.5+Math.cos(a)*.66,y+8.4,-3+(e>0?.5:0)+Math.sin(a)*.66);q.rotation.x=.25*Math.sin(a);}K.mesh(new THREE.TorusGeometry(.7,.09,6,lt?10:20).rotateX(Math.PI/2),RUSTY('#9a4a2f'),e*2.5+(e>0?.42:-.06),y+7,-3+(e>0?.2:0));K.solid(e*2.5,-3,.6,.6,y,y+8);}
  const wy=2.9,wb=-L-3.5;for(const a of [-3.6,0,3.6]){K.mesh(new THREE.TorusGeometry(3.4,.1,5,lt?16:28).rotateY(Math.PI/2),RUSTY(),a,wy,wb);K.mesh(new THREE.TorusGeometry(2.2,.07,5,lt?16:28).rotateY(Math.PI/2),RUSTY(),a,wy,wb);for(let i=0;i<6;i++){const q=K.mesh(new THREE.BoxGeometry(.1,6.7,.12),RUSTY(),a,wy,wb);q.rotation.x=i*Math.PI/6;}}for(let i=0;i<12;i++){if(i===3||i===8)continue;const q=i*Math.PI/6,m=K.mesh(new THREE.BoxGeometry(8,.9,.07),dr,0,wy+Math.cos(q)*3.1,wb+Math.sin(q)*3.1);m.rotation.x=q;}K.solid(0,wb,4,3,-1,5.6);for(const e of [-1,1])K.box(.35,.5,7,h2,e*4.5,wy-.4,-L-2,0,0);
  K.mesh(new THREE.CylinderGeometry(.06,.1,9,7),dk,0,D[0]+4.4,21);K.box(.5,.6,.5,RUSTY(),0,D[0],24,0,0);for(let i=0;i<5;i++)K.crate((i%2?1:-1)*(2.2+i*.2),17+i*1.3,.8+.1*(i%3),i,D[0]);K.barrel(-3.9,-22,'#7a4a33',D[0]);K.barrel(3.6,-23,'#7a4a33',D[0]);const lamp=glow(ctx,'#ffd9a0',.03,1.6);for(let i=0;i<6;i++)K.mesh(new THREE.SphereGeometry(.13,8,6),lamp,(i%2?1:-1)*(W-.5),D[i<4?0:1]+2.5,-20+i*6);K.done();
  // the forest on board: a tree through the after decks, ferns, curtains over every edge
  const G=[],H=[];for(let i=0;i<(lt?60:170);i++){const k=R0(i)*4|0,b=mix(-24,k===0?20:k===1?12:6,R0(i,2)),e=R0(i,3)<.5?-1:1,a=e*(k>2?R0(i,4)*W:mix(3.6,W-.3,R0(i,4))),[x,z]=K.L(a*(k?1:half(b)/W),b);G.push([x,p.y+(k>2?D[2]:D[k])-.02,z,.25+.5*R0(i,5)]);}for(let i=0;i<(lt?40:120);i++){const k=i%3,e=i%2?1:-1,b=mix(-24,k===2?7:k===1?12.6:12,R0(i,6)),[x,z]=K.L(e*(W+.16),b);H.push([x,p.y+(k===0?1.6:D[k]-.05),z,1+R0(i,7)*1.8,K.ry+Math.PI/2]);}for(let i=0;i<(lt?20:60);i++){const a=R0(i,9)*6.28,[x,z]=K.L(Math.cos(a)*(W+2+R0(i)*6),Math.sin(a)*(L+3));G.push([x,meshH(map,x,z)-.05,z,.6+.8*R0(i,8)]);}green(scene,G,H);
  const [tx,tz]=K.L(1.2,-16.6);grown(scene,[[tx,p.y,tz,.55,19,5.6]]);ctx.solids.add(tx,tz,.5,.5,0,p.y,p.y+19);}
// single trees that stand in or on something: x, y, z, radius, height, width of the crown
function grown(scene,L,o={}){const g=new THREE.CylinderGeometry(.55,1,1,lite()?8:14,4).translate(0,.5,0),bk=std('#ffffff',{surf:LAYER.bark,span:1.4,grain:1,bump:1.8,flatShading:false}),T=[],C=[];L.forEach(([x,y,z,r,h,w],i)=>{T.push({x,y:y-.4,z,sx:r,sz:r,sy:h,ry:i,c:['#8f8271','#7d7060','#a19585'][i%3]});for(let k=0;k<(o.n||4);k++){const a=k*2.1+i,e=k?w*.75:0;C.push({x:x+Math.cos(a)*e,y:y+h-(k?w*.35+R0(i*7+k)*2:0),z:z+Math.sin(a)*e,sx:w*(k?.72:1),sz:w*(k?.72:1),sy:w*(k?.46:.6),ry:a,c:COL[(i*3+k)%5]});}});const a=inst(g,bk,T),b=inst(crown('round',lite()?30:90,13,.8),leafMaterial(.06),C);a.computeBoundingSphere();b.computeBoundingSphere();b.boundingSphere.radius+=16;a.boundingSphere.radius+=10;scene.add(a,b);}
const GIANT=[[0,0,3.1,60,1],[27,-9,2.7,55],[45,14,2.9,58],[20,30,2.5,52],[-12,29,2.8,57],[-31,8,2.6,54],[-24,-24,3,61],[3,-34,2.5,50],[36,-36,2.8,56],[-50,-10,2.7,53],[-44,38,3,59],[8,55,2.6,54]].map(([a,b,...q])=>[-1290+a,1270+b,...q]);
/* ---------- everything, one after the other ---------- */
export async function farlands(scene,ctx,map,T){const by=id=>PADS2.find(p=>p.id===id),n0=ctx.finds.length,go=async(n,f)=>{try{await f();}catch(e){console.error('farlands',n,e);}await rest();};
  await go('village',()=>afloat(scene,ctx,map,T));await go('ship',()=>steamer(scene,ctx,map,by('ship')));
  const M=[];for(const l of T.RIV.L.slice(9))for(let i=4;i<l.P.length;i+=lite()?18:10){const [x,z]=l.P[i];if(Math.max(Math.abs(x),Math.abs(z))<2450)M.push([x+(R0(i)-.5)*50,2,z+(R0(i,2)-.5)*50,70+R0(i,3)*80]);}for(let i=0;i<(lite()?8:22);i++){const a=i*2.4,r=1650+R0(i,4)*650;M.push([Math.cos(a)*r,meshH(map,Math.cos(a)*r,Math.sin(a)*r)+16,Math.sin(a)*r,100+R0(i,5)*60]);}mist(scene,ctx.upd,M);ctx.finds.length=n0;}
