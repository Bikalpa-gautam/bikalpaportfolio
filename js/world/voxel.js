import * as THREE from 'three';
import {meshH,ss,mix} from './common.js?v=17';
// Land that can be dug and built on, in cells of one metre. The ground stays the smooth drawn terrain until somebody opens it:
// then that square is cut out of the terrain and the earth, rock and gems below are drawn as blocks. Only changes are stored.
const X0=2048,CK=(x,z)=>(x+X0)*4096+(z+X0),K=(x,y,z)=>CK(x,z)*512+(y+128),UN=k=>{const y=k%512-128,c=Math.floor(k/512);return [Math.floor(c/4096)-X0,y,c%4096-X0];};
const RND=s=>()=>(s=(s*16807)%2147483647)/2147483647,H3=(x,y,z)=>{const s=Math.sin(x*127.1+y*269.5+z*311.7)*43758.5453;return s-Math.floor(s);};

/* ---------- pictures for the faces: 8 × 4 tiles with a margin, so they stay clean at a distance ---------- */
const TS=64,GP=8,CELL=TS+2*GP,AW=CELL*8,AH=CELL*4;let atlasTex=null;
const T={white:0,grass:1,grassSide:2,dirt:3,stone:4,plank:5,dark:6,log:7,logEnd:8,brick:9,plaster:10,glass:11,tile:12,slate:13,cobble:14,concrete:15,gold:16,crystal:17,shelf:18,snow:19,rug:20,lamp:21,snowSide:22,sand:23,hearth:24,quilt:25};
function atlas(){if(atlasTex)return atlasTex;const c=document.createElement('canvas');c.width=AW;c.height=AH;const g=c.getContext('2d'),tile=(i,f)=>{const t=document.createElement('canvas');t.width=t.height=TS;const q=t.getContext('2d');f(q,RND(i*77+13));const x=(i%8)*CELL,y=(i>>3)*CELL;g.save();g.beginPath();g.rect(x,y,CELL,CELL);g.clip();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)g.drawImage(t,x+GP+a*TS,y+GP+b*TS);g.restore();};
  const fill=(q,c)=>{q.fillStyle=c;q.fillRect(0,0,TS,TS);},spk=(q,R,n,cs,a=3,b=3)=>{for(let i=0;i<n;i++){q.fillStyle=cs[R()*cs.length|0];q.fillRect(R()*TS|0,R()*TS|0,1+R()*a|0,1+R()*b|0);}};
  tile(T.white,q=>fill(q,'#fff'));tile(T.grass,(q,R)=>{fill(q,'#7fa850');spk(q,R,420,['#6f9a45','#8cb75a','#97c066','#668f3e'],2,3);});
  const earth=(q,R)=>{fill(q,'#8a6244');spk(q,R,300,['#7a5439','#99704f','#6e4a32','#a57c58'],4,3);for(let i=0;i<7;i++){q.fillStyle=R()<.5?'#a99a86':'#b7a993';q.beginPath();q.ellipse(R()*TS,R()*TS,2+R()*3,1.5+R()*2,R()*3,0,7);q.fill();}};
  tile(T.dirt,earth);tile(T.grassSide,(q,R)=>{earth(q,R);for(let x=0;x<TS;x+=2){const h=10+R()*9;q.fillStyle=['#6f9a45','#7fa850','#8cb75a'][R()*3|0];q.fillRect(x,0,2,h);}});tile(T.snowSide,(q,R)=>{earth(q,R);for(let x=0;x<TS;x+=2){q.fillStyle=R()<.5?'#e9eef5':'#dbe4f0';q.fillRect(x,0,2,12+R()*7);}});
  tile(T.snow,(q,R)=>{fill(q,'#e9eef5');spk(q,R,160,['#dfe7f1','#f6f9fc','#d5deea'],5,2);});tile(T.sand,(q,R)=>{fill(q,'#dccba0');spk(q,R,260,['#d1bd8c','#e6d8b2','#c9b382'],3,1);});
  const rock=(q,R)=>{const l=q.createLinearGradient(0,0,TS,TS);l.addColorStop(0,'#8d8f94');l.addColorStop(1,'#7c7e85');q.fillStyle=l;q.fillRect(0,0,TS,TS);spk(q,R,220,['#94969b','#73757c','#a0a2a6','#85878d'],7,2);q.strokeStyle='rgba(50,52,60,.4)';for(let i=0;i<4;i++){q.beginPath();let x=R()*TS,y=R()*TS;q.moveTo(x,y);for(let k=0;k<4;k++){x+=R()*18-6;y+=R()*16-5;q.lineTo(x,y);}q.stroke();}};
  tile(T.stone,rock);tile(T.gold,(q,R)=>{rock(q,R);for(let i=0;i<9;i++){const x=6+R()*50,y=6+R()*50;q.fillStyle='#8a6414';q.fillRect(x-1,y-1,9,7);q.fillStyle='#f2c230';q.fillRect(x,y,7,5);q.fillStyle='#fff0a0';q.fillRect(x+1,y+1,3,1);}});
  tile(T.crystal,(q,R)=>{rock(q,R);for(let i=0;i<8;i++){const x=8+R()*46,y=10+R()*44,h=6+R()*8;q.fillStyle='#2f8fb5';q.beginPath();q.moveTo(x,y-h);q.lineTo(x+5,y);q.lineTo(x,y+4);q.lineTo(x-5,y);q.fill();q.fillStyle='#9fe8ff';q.beginPath();q.moveTo(x,y-h);q.lineTo(x+1,y+3);q.lineTo(x-4,y);q.fill();}});
  const wood=(q,R,b,d,n=4)=>{const h=TS/n;for(let i=0;i<n;i++){q.fillStyle=b[i%b.length];q.fillRect(0,i*h,TS,h);for(let k=0;k<16;k++){q.fillStyle=`rgba(60,34,16,${.05+R()*.12})`;q.fillRect(R()*TS-10,i*h+R()*h,14+R()*34,1);}q.fillStyle=d;q.fillRect(0,i*h,TS,1.5);const s=(i*23+9)%TS;q.fillRect(s,i*h,1.5,h);q.fillStyle='rgba(30,16,8,.6)';q.fillRect((s+5)%TS,i*h+4,1.6,1.6);q.fillRect((s+5)%TS,i*h+h-5,1.6,1.6);}};
  tile(T.plank,(q,R)=>wood(q,R,['#c99a62','#c08f57','#d2a56e','#c49459'],'#8a6136'));tile(T.dark,(q,R)=>wood(q,R,['#7a5034','#6f472d','#83583a','#744b30'],'#452a18'));
  tile(T.log,(q,R)=>{fill(q,'#7a5a3c');for(let x=0;x<TS;x+=4){q.fillStyle=['#6b4d32','#8a6847','#5f432b','#7f5f40'][R()*4|0];q.fillRect(x,0,2+R()*3,TS);}});tile(T.logEnd,(q,R)=>{fill(q,'#6b4d32');for(let r=29;r>1;r-=3.4){q.fillStyle=r/3.4%2<1?'#c9a06c':'#b88d59';q.beginPath();q.ellipse(32,32,r,r*(.94+R()*.06),0,0,7);q.fill();}});
  tile(T.brick,(q,R)=>{fill(q,'#cbbfae');for(let j=0;j<8;j++)for(let i=-1;i<5;i++){q.fillStyle=['#a8523a','#b35c41','#9c4932','#b8664a'][R()*4|0];q.fillRect(i*16+(j%2)*8+1,j*8+1,14.4,6.4);q.fillStyle='rgba(255,220,190,.16)';q.fillRect(i*16+(j%2)*8+1,j*8+1,14.4,1.2);}});
  tile(T.plaster,(q,R)=>{fill(q,'#f2ece0');spk(q,R,200,['rgba(160,140,110,.09)','rgba(255,255,255,.5)'],8,2);});tile(T.concrete,(q,R)=>{fill(q,'#c3c4c4');spk(q,R,260,['#b9babb','#cdcece','#b0b1b3'],3,2);q.fillStyle='rgba(70,72,78,.5)';for(const [x,y] of [[12,12],[52,12],[12,52],[52,52]]){q.beginPath();q.arc(x,y,1.8,0,7);q.fill();}q.fillStyle='rgba(60,62,70,.22)';q.fillRect(0,0,TS,1);q.fillRect(0,0,1,TS);});
  tile(T.glass,q=>{q.clearRect(0,0,TS,TS);q.fillStyle='rgba(190,222,236,.24)';q.fillRect(0,0,TS,TS);q.fillStyle='rgba(255,255,255,.5)';q.beginPath();q.moveTo(10,30);q.lineTo(30,10);q.lineTo(36,10);q.lineTo(10,36);q.fill();q.beginPath();q.moveTo(30,54);q.lineTo(54,30);q.lineTo(54,34);q.lineTo(34,54);q.fill();q.fillStyle='rgba(246,243,235,1)';q.fillRect(0,0,TS,4);q.fillRect(0,TS-4,TS,4);q.fillRect(0,0,4,TS);q.fillRect(TS-4,0,4,TS);});
  const roof=(a)=>(q,R)=>{fill(q,'#2b1c18');for(let j=0;j<5;j++)for(let i=-1;i<6;i++){const x=i*12.8+(j%2)*6.4,y=j*12.8;q.fillStyle=a[R()*a.length|0];q.beginPath();q.moveTo(x+.6,y);q.lineTo(x+12.2,y);q.lineTo(x+12.2,y+8);q.quadraticCurveTo(x+6.4,y+15.5,x+.6,y+8);q.fill();q.fillStyle='rgba(255,230,210,.16)';q.fillRect(x+2,y,2,8);}};
  tile(T.tile,roof(['#b04a32','#a8432d','#bb563b','#9f3f2b']));tile(T.slate,roof(['#545b67','#4b525e','#5f6673','#474d58']));
  tile(T.cobble,(q,R)=>{fill(q,'#5d5b5a');for(let j=0;j<5;j++)for(let i=-1;i<5;i++){const x=i*14+(j%2)*7+7,y=j*13+6;const k=R();q.fillStyle=['#a19b92','#8f8a83','#b0a99f','#99938a'][k*4|0];q.beginPath();q.ellipse(x,y,6.2+R(),5.4+R()*.8,R()*.5,0,7);q.fill();q.fillStyle='rgba(255,250,240,.2)';q.beginPath();q.ellipse(x-1,y-2,3.6,1.8,0,0,7);q.fill();}});
  tile(T.shelf,(q,R)=>{wood(q,R,['#8a5f3d','#835838'],'#54351e',2);for(const y of [5,36]){q.fillStyle='#2f1d10';q.fillRect(5,y,54,23);let x=6;while(x<56){const w=3+R()*4,h=14+R()*8;q.fillStyle=['#b8352c','#2f5f94','#3f7a5a','#e2b13c','#7a4a86','#d9d0be','#c2663f'][R()*7|0];q.fillRect(x,y+23-h,w,h);q.fillStyle='rgba(255,240,200,.5)';q.fillRect(x,y+23-h+3,w,1);x+=w+.6;}}});
  tile(T.rug,(q,R)=>{fill(q,'#a8322c');q.fillStyle='#e8c25a';q.fillRect(3,3,58,2);q.fillRect(3,59,58,2);q.fillRect(3,3,2,58);q.fillRect(59,3,2,58);for(let i=0;i<4;i++)for(let j=0;j<4;j++){q.fillStyle=(i+j)%2?'#1f4a72':'#f0e2c0';q.save();q.translate(14+i*12,14+j*12);q.rotate(.785);q.fillRect(-3,-3,6,6);q.restore();}});
  tile(T.lamp,q=>{const l=q.createRadialGradient(32,32,4,32,32,44);l.addColorStop(0,'#fffbe8');l.addColorStop(.6,'#ffe3a0');l.addColorStop(1,'#e0a040');q.fillStyle=l;q.fillRect(0,0,TS,TS);q.strokeStyle='#7a5030';q.lineWidth=5;q.strokeRect(1,1,62,62);q.lineWidth=2;q.beginPath();q.moveTo(32,0);q.lineTo(32,64);q.moveTo(0,32);q.lineTo(64,32);q.stroke();});
  tile(T.hearth,(q,R)=>{fill(q,'#5d5b5a');for(let j=0;j<5;j++)for(let i=-1;i<5;i++){q.fillStyle=['#a19b92','#8f8a83','#b0a99f'][R()*3|0];q.fillRect(i*16+(j%2)*8+1,j*13+1,14,11);}q.fillStyle='#1a1210';q.beginPath();q.moveTo(12,64);q.lineTo(12,30);q.quadraticCurveTo(32,10,52,30);q.lineTo(52,64);q.fill();for(let i=0;i<7;i++){q.fillStyle=['#ff7a1e','#ffb52e','#ffe27a'][i%3];q.beginPath();const x=17+i*5;q.moveTo(x-4,63);q.quadraticCurveTo(x-4,50,x,38+R()*10);q.quadraticCurveTo(x+4,50,x+4,63);q.fill();}q.fillStyle='#5a3a22';q.fillRect(14,57,36,5);});
  tile(T.quilt,(q,R)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){q.fillStyle=['#2f5f94','#f0e8d8','#c2412f','#e2b13c'][(i*3+j*2)%4];q.fillRect(i*16,j*16,16,16);q.strokeStyle='rgba(255,255,255,.4)';q.setLineDash([2,2]);q.strokeRect(i*16+2,j*16+2,12,12);}});
  const t=atlasTex=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t;}
const UV=(t,u,v)=>[((t%8)*CELL+GP+.6+u*(TS-1.2))/AW,((t>>3)*CELL+GP+.6+(1-v)*(TS-1.2))/AH];

/* ---------- the blocks ---------- */
const C=(h)=>new THREE.Color(h),cube=(top,side=top,bot=top,o={})=>({t:[top,side,bot],solid:1,op:1,h:1,snd:'stone',...o});
export const BL=[null,
  cube(T.grass,T.grassSide,T.dirt,{id:'grass',snd:'dirt'}),cube(T.dirt,T.dirt,T.dirt,{id:'dirt',snd:'dirt'}),cube(T.stone,T.stone,T.stone,{id:'stone'}),
  cube(T.plank,T.plank,T.plank,{id:'plank',snd:'wood'}),cube(T.dark,T.dark,T.dark,{id:'dark',snd:'wood'}),cube(T.logEnd,T.log,T.logEnd,{id:'log',snd:'wood'}),
  cube(T.brick,T.brick,T.brick,{id:'brick'}),cube(T.plaster,T.plaster,T.plaster,{id:'plaster'}),{...cube(T.glass),id:'glass',op:0,glass:1,snd:'glass'},
  {id:'tile',t:[T.tile,T.tile,T.tile],solid:1,op:0,h:1,slope:1,snd:'stone'},{id:'slate',t:[T.slate,T.slate,T.slate],solid:1,op:0,h:1,slope:1,snd:'stone'},
  cube(T.lamp,T.lamp,T.lamp,{id:'lamp',light:[1,.74,.42],snd:'glass'}),cube(T.cobble,T.cobble,T.cobble,{id:'cobble'}),cube(T.concrete,T.concrete,T.concrete,{id:'concrete'}),
  cube(T.plaster,T.plaster,T.plaster,{id:'ochre',c:C('#e8a94e')}),cube(T.plaster,T.plaster,T.plaster,{id:'blue',c:C('#6fa3cf')}),cube(T.snow,T.snow,T.snow,{id:'snow',snd:'dirt'}),
  cube(T.gold,T.gold,T.gold,{id:'gold'}),cube(T.crystal,T.crystal,T.crystal,{id:'crystal',glow:.12}),
  {id:'slab',t:[T.plank,T.plank,T.plank],solid:1,op:0,h:.5,snd:'wood',m:(b)=>b(0,0,0,1,.5,1,0,T.plank)},
  {id:'door',solid:0,op:0,door:1,snd:'wood'},
  {id:'ladder',solid:0,op:0,ladder:1,snd:'wood',m:b=>{for(const x of [.16,.78])b(x,0,.9,x+.07,1,.98,'#b98c5a');for(let i=0;i<4;i++)b(.16,.1+i*.25,.9,.85,.16+i*.25,.97,'#c99a62');}},
  {id:'lantern',solid:0,op:0,light:[1,.7,.38],snd:'glass',m:b=>{b(.36,.0,.36,.64,.05,.64,'#2b2f38');b(.39,.05,.39,.61,.36,.61,'#ffd98a',0,1.6);for(const x of [.37,.6])for(const z of [.37,.6])b(x,.05,z,x+.03,.36,z+.03,'#2b2f38');b(.35,.36,.35,.65,.41,.65,'#2b2f38');b(.45,.41,.45,.55,.48,.55,'#2b2f38');}},
  {id:'bed',solid:1,op:0,h:.52,bed:1,snd:'wood',m:b=>{b(.04,.0,.04,.96,.28,1.96,'#8a5f3d',T.dark);b(.04,.28,.04,.96,.5,1.96,'#ffffff',T.plaster);b(.02,.36,.03,.98,.54,1.35,'#ffffff',T.quilt);b(.14,.5,1.5,.86,.64,1.9,'#fbfaf5');b(.02,.0,1.95,.98,1,2,'#7a5034',T.dark);b(.02,0,0,.98,.5,.05,'#7a5034',T.dark);}},
  {id:'table',solid:1,op:0,h:.8,snd:'wood',m:b=>{b(.02,.72,.02,.98,.8,.98,'#ffffff',T.plank);for(const x of [.08,.84])for(const z of [.08,.84])b(x,0,z,x+.08,.72,z+.08,'#8a5f3d');b(.36,.8,.36,.5,.9,.5,'#f4efe6');b(.6,.8,.55,.82,.83,.85,'#2f5f94');}},
  {id:'chair',solid:0,op:0,snd:'wood',m:b=>{b(.22,.42,.22,.78,.48,.78,'#c99a62',T.plank);for(const x of [.24,.7])for(const z of [.24,.7])b(x,0,z,x+.06,.42,z+.06,'#8a5f3d');b(.22,.48,.72,.78,1,.78,'#c99a62',T.plank);b(.26,.48,.26,.74,.53,.72,'#c2412f');}},
  cube(T.plank,T.shelf,T.plank,{id:'shelf',snd:'wood'}),{...cube(T.cobble,T.cobble,T.cobble),id:'hearth',light:[1,.55,.22],front:T.hearth,fire:1},
  {id:'plant',solid:0,op:0,snd:'dirt',m:b=>{b(.32,0,.32,.68,.32,.68,'#b0573b');b(.35,.3,.35,.65,.34,.65,'#5a3b28');for(let i=0;i<9;i++){const a=i*2.4,r=.05+i*.026,x=.5+Math.cos(a)*r,z=.5+Math.sin(a)*r,y=.36+(9-i)*.055;b(x-.08,y,z-.08,x+.08,y+.13,z+.08,['#4f8f45','#6fae3c','#3f7a3d'][i%3]);}b(.46,.9,.46,.56,1,.56,'#d9453a');}},
  {id:'rug',solid:0,op:0,snd:'dirt',m:b=>b(0,0,0,1,.035,1,'#ffffff',T.rug)},
  {id:'fence',solid:1,op:0,h:1.3,snd:'wood',m:b=>{for(const x of [.06,.84])b(x,0,.44,x+.1,1,.56,'#f4efe6');b(0,.38,.47,1,.48,.53,'#f4efe6');b(0,.74,.47,1,.84,.53,'#f4efe6');for(const x of [.27,.46,.65])b(x,.1,.475,x+.07,.92,.525,'#f4efe6');}},
  cube(T.sand,T.sand,T.sand,{id:'sand',snd:'dirt'})];
const ID=Object.fromEntries(BL.map((b,i)=>b?[b.id,i]:['',0])),PART=63;BL[PART]={id:'part',solid:1,op:0,h:.52,part:1,snd:'wood'};
export {ID};
export const PALETTE=['grass','dirt','stone','cobble','plank','dark','log','brick','plaster','ochre','blue','concrete','glass','tile','slate','slab','door','ladder','fence','lamp','lantern','hearth','bed','table','chair','shelf','rug','plant','snow','sand','gold','crystal'];

/* ---------- faces ---------- */
const F=[{n:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]},{n:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},{n:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},{n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]}],Q=[[0,0],[1,0],[1,1],[0,1]],COS=[1,0,-1,0],SIN=[0,1,0,-1],AOK=[.5,.68,.85,1];
class Buf{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.g=[];}
  tri(P,n,U,C2,G,o){for(const i of o){this.p.push(...P[i]);this.n.push(...n);this.u.push(...U[i]);this.c.push(...C2[i]);this.g.push(...G);}}
  geo(){if(!this.p.length)return null;const g=new THREE.BufferGeometry();for(const [k,a,s] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['glow',this.g,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));return g;}}
let mats=null;
export const UG={value:.6};
function materials(){if(mats)return mats;const mk=(o,k)=>{const m=new THREE.MeshStandardMaterial({map:atlas(),vertexColors:true,roughness:.92,...o});m.onBeforeCompile=sh=>{sh.uniforms.uG=UG;sh.vertexShader='attribute vec3 glow;varying vec3 vGlow;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=glow;');sh.fragmentShader='varying vec3 vGlow;uniform float uG;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec3 gl=vGlow*uG;gl/=1.+.75*max(gl.r,gl.g);totalEmissiveRadiance+=gl*mix(texture2D(map,vMapUv).rgb,diffuseColor.rgb,.35);');};m.customProgramCacheKey=()=>'vox'+k;return m;};
  return mats=[mk({},0),mk({transparent:true,roughness:.06,metalness:.1,envMapIntensity:1.6,side:THREE.DoubleSide,depthWrite:false},1)];}

export class Voxels{
  constructor(h={}){this.h=h;this.E=new Map();this.cols=new Map();this.chunks=new Map();this.G=new Map();this.dirty=new Set();this.lamps=new Map();this.doors=new Map();this.queue=[];this.any=false;this.map=null;this.bare=!h.player;}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.E.clear();this.cols.clear();this.chunks.clear();this.G.clear();this.dirty.clear();this.lamps.clear();this.doors.clear();this.queue.length=0;this.any=false;this.holes=null;this.root=new THREE.Group();scene.add(this.root);this.load();}
  /* ---------- what is where ---------- */
  ground(x,z){if(this.bare)return -99;const k=CK(x,z);let g=this.G.get(k);if(g===undefined)this.G.set(k,g=meshH(this.map,x+.5,z+.5));return g;}
  jt(x,z){return Math.ceil(this.ground(x,z)-.5)-1;}
  nat(x,y,z){return y+.5<this.ground(x,z);}
  at(x,y,z){return this.E.get(K(x,y,z));}
  id(v){return v&63;}
  xyz(k){return UN(k);}
  solid(x,y,z){const e=this.at(x,y,z);return e===undefined?this.nat(x,y,z):e>0&&!!BL[e&63].solid;}
  opaque(x,y,z){const e=this.at(x,y,z);return e===undefined?this.nat(x,y,z):e>0&&!!BL[e&63].op;}
  edited(x,z){const c=this.cols.get(CK(x,z));return c&&c.n>0?c:null;}
  isOpen(x,z){const c=this.cols.get(CK(x,z));return !!c&&c.open;}
  top(x,z){const c=this.cols.get(CK(x,z));return c&&c.n?c.top:this.jt(x,z);}
  natId(x,y,z){const d=this.jt(x,z)-y,g=this.ground(x,z),snow=this.h.snow?this.h.snow(g,x,z)>.5:false,hi=g>150;if(d<=0)return snow?ID.snow:g<1.7?ID.sand:hi?ID.stone:ID.grass;if(d<(hi?1:4))return g<1.7?ID.sand:ID.dirt;const r=H3(x,y,z);return d>4&&r<.016?ID.gold:d>5&&r<.03?ID.crystal:ID.stone;}
  /* ---------- changing it ---------- */
  chunk(x,z){const k=(x>>4)*1024+(z>>4);let c=this.chunks.get(k);if(!c)this.chunks.set(k,c={k,x:x>>4,z:z>>4,cells:new Set(),m:[]});return c;}
  touch(x,z,r=1){for(let i=x-r>>4;i<=x+r>>4;i++)for(let j=z-r>>4;j<=z+r>>4;j++)if(r<2||this.chunks.has(i*1024+j))this.dirty.add(this.chunk(i<<4,j<<4));}
  put(x,y,z,v){ // v undefined: back to nature, 0: air, else block + turn*64
    const k=K(x,y,z),ck=CK(x,z),old=this.E.get(k);if(old===v)return;if(this.h.edit&&!this.quiet&&!(v>0&&BL[v&63].part))this.h.edit(x,y,z,v);let c=this.cols.get(ck);if(!c)this.cols.set(ck,c={n:0,ys:new Set(),open:false,top:0});
    if(old>0){const b=BL[old&63];if(b.light)this.lamps.delete(k);if(b.door)this.door(k,null);}
    if(v===undefined){this.E.delete(k);c.ys.delete(y);this.chunk(x,z).cells.delete(k);}else{this.E.set(k,v);c.ys.add(y);this.chunk(x,z).cells.add(k);if(v>0){const b=BL[v&63];if(b.light)this.lamps.set(k,{x:x+.5,y:y+.5,z:z+.5,c:b.light,fire:b.fire,b});if(b.door)this.door(k,v>>6);}}
    c.n=c.ys.size;const j=this.jt(x,z),was=c.open;c.open=c.ys.has(j);let t=-999;for(const q of c.ys)if(this.opaque(x,q,z))t=Math.max(t,q);let q=j;while(this.at(x,q,z)===0)q--;if(this.at(x,q,z)===undefined)t=Math.max(t,q);c.top=t;this.any=true;
    if(was!==c.open)this.hole(x,z,c.open);this.touch(x,z);const li=(v>0&&BL[v&63].light)||(old>0&&BL[old&63].light);if(li||this.lamps.size)this.touch(x,z,li?10:1);if(this.ctx&&this.ctx.mow)this.ctx.mow(x,z);this.saveT=1.2;}
  // the drawn terrain leaves open squares out: a small wrapped picture of which ones, renewed round the player
  hole(x,z,on){if(this.bare)return;if(!this.holes){const d=new Uint8Array(256*256*4),t=new THREE.DataTexture(d,256,256);t.magFilter=t.minFilter=THREE.NearestFilter;t.wrapS=t.wrapT=THREE.RepeatWrapping;this.holes=t;const m=this.map.groundMat;m.userData.U.uHole.value=t;m.defines={...(m.defines||{}),HOLES:1};m.needsUpdate=true;this.hc=[1e9,0];}
    const i=((z&255)*256+(x&255))*4;if(!on||Math.max(Math.abs(x-this.hc[0]),Math.abs(z-this.hc[1]))<120)this.holes.image.data[i]=on?255:0;this.holes.needsUpdate=true;}
  recentre(px,pz){if(!this.holes||Math.max(Math.abs(px-this.hc[0]),Math.abs(pz-this.hc[1]))<28)return;this.hc=[Math.round(px),Math.round(pz)];this.map.groundMat.userData.U.uHC.value.set(this.hc[0],this.hc[1]);const d=this.holes.image.data;d.fill(0);for(const [k,c] of this.cols)if(c.open){const x=Math.floor(k/4096)-X0,z=k%4096-X0;if(Math.max(Math.abs(x-this.hc[0]),Math.abs(z-this.hc[1]))<120)d[((z&255)*256+(x&255))*4]=255;}this.holes.needsUpdate=true;}

  /* ---------- light: open sky, light that comes in sideways, lamps ---------- */
  sky(x,y,z){const k=K(x,y,z);let v=this.LC.get(k);if(v!==undefined)return v;if(this.bare||y>this.top(x,z))v=1;else{v=.2;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])for(let s=1;s<8;s++){const X=x+a*s,Z=z+b*s;if(this.opaque(X,y,Z))break;if(y>this.top(X,Z)){v=Math.max(v,.98-s*.1);break;}}if(!this.opaque(x,y+1,z)&&y+1>this.top(x,z))v=1;}this.LC.set(k,v);return v;}
  glowAt(x,y,z,n){const G=[0,0,0];for(const l of this.near){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>10)continue;const nl=d<.8?.6:(dx*n[0]+dy*n[1]+dz*n[2])/d;if(nl<-.05)continue;const i=(1-d/10)**2*(.3+.7*Math.max(0,nl))*1.25;G[0]+=l.c[0]*i;G[1]+=l.c[1]*i;G[2]+=l.c[2]*i;}return G;}
  face(B,x,y,z,f,b,tile,topAt=null,botAt=null){const {n,c}=F[f],ax=n[0]?[1,2]:n[1]?[0,2]:[0,1],o=[x+n[0],y+n[1],z+n[2]],L=this.sky(...o),col=b.c||{r:1,g:1,b:1},P=[],U=[],V=[],ao=[];
    for(let i=0;i<4;i++){const q=c[i],s1=[...o],s2=[...o],s3=[...o],d1=q[ax[0]]?1:-1,d2=q[ax[1]]?1:-1;s1[ax[0]]+=d1;s2[ax[1]]+=d2;s3[ax[0]]+=d1;s3[ax[1]]+=d2;const a=this.opaque(...s1)?1:0,e=this.opaque(...s2)?1:0,g=this.opaque(...s3)?1:0,k=a&&e?0:3-a-e-g;ao.push(k);let Y=y+q[1],w=q[1];if(q[1]&&topAt)Y=Math.max(y+.02,topAt[q[0]+q[2]*2]);if(!q[1]&&botAt)Y=Math.min(Y,botAt[q[0]+q[2]*2]);if(topAt||botAt)w=Math.max(0,Math.min(1,Y-y));P.push([x+q[0],Y,z+q[2]]);U.push(UV(tile,Q[i][0],n[1]?Q[i][1]:w));const l=AOK[k]*L;V.push([col.r*l,col.g*l,col.b*l]);}
    const G=this.glowAt(x+.5+n[0]*.5,y+.5+n[1]*.5,z+.5+n[2]*.5,n);if(b.light||b.glow){const q=b.fire?(tile===T.hearth?.9:0):b.glow||1.5;for(let i=0;i<3;i++)G[i]+=q*(b.light&&!b.fire?1:1);}
    B.tri(P,n,U,V,G,ao[0]+ao[2]>=ao[1]+ao[3]?[0,1,2,0,2,3]:[1,2,3,1,3,0]);}
  // boxes of a model, turned about the middle of the cell
  model(B,x,y,z,b,r){const cs=COS[r],sn=SIN[r],L=this.sky(x,y,z);b.m((x0,y0,z0,x1,y1,z1,color=0,tile=0,em=0)=>{const c=color?C(color):{r:1,g:1,b:1},D=[x1-x0,y1-y0,z1-z0];for(let f=0;f<6;f++){const {n,c:cc}=F[f],N=[n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs],P=[],U=[],V=[];for(let i=0;i<4;i++){const q=cc[i],lx=(q[0]?x1:x0)-.5,ly=q[1]?y1:y0,lz=(q[2]?z1:z0)-.5;P.push([x+.5+lx*cs+lz*sn,y+ly,z+.5-lx*sn+lz*cs]);const su=n[0]?D[2]:D[0],sv=n[1]?D[2]:D[1];U.push(UV(tile,Q[i][0]*Math.min(1,su),Q[i][1]*Math.min(1,sv)));const l=L*(n[1]<0?.6:n[1]>0?1:.88);V.push([c.r*l,c.g*l,c.b*l]);}
        const G=em?[c.r*em,c.g*em,c.b*em]:this.glowAt(x+.5,y+(y0+y1)/2,z+.5,N);B.tri(P,N,U,V,G,[0,1,2,0,2,3]);}});}
  slope(B,x,y,z,b,r){const cs=COS[r],sn=SIN[r],w=(a,h,d)=>[x+.5+(a-.5)*cs+(d-.5)*sn,y+h,z+.5-(a-.5)*sn+(d-.5)*cs],nn=(a,h,d)=>[a*cs+d*sn,h,-a*sn+d*cs],L=this.sky(x,y+1,z),t=b.t[0],l=k=>[k,k,k],G=n=>this.glowAt(x+.5,y+.5,z+.5,n),q=Math.SQRT1_2;
    let n=nn(0,q,-q);B.tri([w(1,0,0),w(0,0,0),w(0,1,1),w(1,1,1)],n,[UV(t,0,0),UV(t,1,0),UV(t,1,1),UV(t,0,1)],[l(L),l(L),l(L),l(L)],G(n),[0,1,2,0,2,3]);
    const Lb=this.sky(x,y-1,z)*.7;n=[0,-1,0];B.tri([w(0,0,0),w(1,0,0),w(1,0,1),w(0,0,1)],n,Q.map(a=>UV(T.dark,...a)),[l(Lb),l(Lb),l(Lb),l(Lb)],G(n),[0,1,2,0,2,3]);
    n=nn(0,0,1);const bk=n.map(Math.round);if(!this.opaque(x+bk[0],y,z+bk[2])){const s=this.sky(x+bk[0],y,z+bk[2])*.85;B.tri([w(0,0,1),w(1,0,1),w(1,1,1),w(0,1,1)],n,Q.map(a=>UV(T.dark,...a)),[l(s),l(s),l(s),l(s)],G(n),[0,1,2,0,2,3]);}
    for(const s of [0,1]){n=nn(s?1:-1,0,0);const k=n.map(Math.round),e=this.at(x+k[0],y,z+k[2]);if(this.opaque(x+k[0],y,z+k[2])||e>0&&BL[e&63].slope&&(e>>6)===r)continue;const v=this.sky(x+k[0],y,z+k[2])*.9;B.tri(s?[w(1,0,1),w(1,0,0),w(1,1,1)]:[w(0,0,0),w(0,0,1),w(0,1,1)],n,[UV(T.dark,0,0),UV(T.dark,1,0),UV(T.dark,1,1)],[l(v),l(v),l(v)],G(n),[0,1,2]);}}
  build(ch){for(const m of ch.m){this.root.remove(m);m.geometry.dispose();}ch.m=[];if(!ch.cells.size)return;const O=new Buf(),Gl=new Buf();this.LC=new Map();this.near=[...this.lamps.values()].filter(l=>Math.abs(l.x-(ch.x*16+8))<20&&Math.abs(l.z-(ch.z*16+8))<20);
    const cor=(x,z)=>[meshH(this.map,x,z),meshH(this.map,x+1,z),meshH(this.map,x,z+1),meshH(this.map,x+1,z+1)],dug=new Set(),air=(x,y,z)=>{const k=K(x,y,z);if(dug.has(k))return;dug.add(k);for(let f=0;f<6;f++){const n=F[f].n,X=x+n[0],Y=y+n[1],Z=z+n[2];if(this.at(X,Y,Z)!==undefined||!this.nat(X,Y,Z))continue;const id=this.natId(X,Y,Z),b=BL[id],g=f^1,tile=F[g].n[1]>0?b.t[0]:F[g].n[1]<0?b.t[2]:b.t[1];let top=null;if(!n[1]&&!this.isOpen(X,Z)&&Y>=this.jt(X,Z))top=cor(X,Z);this.face(O,X,Y,Z,g,b,tile,top);}};
    for(const k of ch.cells){const [x,y,z]=UN(k),v=this.E.get(k);if(!(v>0)){air(x,y,z);continue;}
      const b=BL[v&63],r=v>>6;if(!b.op&&!b.glass&&this.nat(x,y,z))air(x,y,z);else if(b.glass&&this.nat(x,y,z))air(x,y,z);if(b.part||b.door)continue;if(b.slope){this.slope(O,x,y,z,b,r);continue;}if(b.m){this.model(O,x,y,z,b,r);continue;}
      const onG=!this.bare&&!this.isOpen(x,z)&&y===this.jt(x,z)+1,bot=onG?cor(x,z).map(q=>q-.08):null;
      for(let f=0;f<6;f++){const n=F[f].n,X=x+n[0],Y=y+n[1],Z=z+n[2],e=this.at(X,Y,Z);if(b.glass?(e>0&&(BL[e&63].glass||BL[e&63].op))||(e===undefined&&this.nat(X,Y,Z)):this.opaque(X,Y,Z)&&!(onG&&!n[1]&&e===undefined))continue;
        const fr=b.front!==undefined&&n[0]===-SIN[r]&&n[2]===-COS[r]&&!n[1];this.face(b.glass?Gl:O,x,y,z,f,b,fr?b.front:n[1]>0?b.t[0]:n[1]<0?b.t[2]:b.t[1],null,n[1]?null:bot);}}
    // open squares: earth walls up to the smooth ground next door, and the rim where the neighbour lies lower
    if(!this.bare)for(const [ck,c] of this.colsIn(ch))if(c.open){const x=Math.floor(ck/4096)-X0,z=ck%4096-X0,j=this.jt(x,z);let hi=j;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])hi=Math.max(hi,this.jt(x+a,z+b));for(let y=j+1;y<=hi;y++)if(this.at(x,y,z)===undefined)air(x,y,z);
        let f=j;while(this.at(x,f,z)===0)f--;if(this.at(x,f,z)===undefined){const h=cor(x,z),b=BL[this.natId(x,f,z)];[[1,0,0,[1,3]],[-1,0,1,[0,2]],[0,1,4,[2,3]],[0,-1,5,[0,1]]].forEach(([a,q,fc,e])=>{if(this.isOpen(x+a,z+q)){return;}if(Math.min(h[e[0]],h[e[1]])<f+1){for(let y=f;y>f-3&&Math.min(h[e[0]],h[e[1]])<y+1;y--)this.face(O,x,y,z,fc,BL[this.natId(x,y,z)],BL[this.natId(x,y,z)].t[1]);}});void b;}}
    const [mo,mg]=materials();for(const [B,m] of [[O,mo],[Gl,mg]]){const g=B.geo();if(!g)continue;const q=new THREE.Mesh(g,m);q.castShadow=m===mo;q.receiveShadow=true;if(m===mg)q.renderOrder=2;this.root.add(q);ch.m.push(q);}}
  *colsIn(ch){for(let x=ch.x*16;x<ch.x*16+16;x++)for(let z=ch.z*16;z<ch.z*16+16;z++){const c=this.cols.get(CK(x,z));if(c&&c.n)yield [CK(x,z),c];}}
  // doors swing by themselves when somebody comes near
  door(k,r){const o=this.doors.get(k);if(o){this.root.remove(o.g);this.doors.delete(k);}if(r===null||this.bare)return;const [x,y,z]=UN(k),g=new THREE.Group(),p=new THREE.Group(),m=(w,h,d,c,a,b,e,ro=.8)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:ro}));q.position.set(a,b,e);q.castShadow=q.receiveShadow=true;p.add(q);};
    m(.92,1.92,.07,'#8a3b2c',.46,.98,0);for(const Y of [.5,1.35])for(const X of [.24,.68])m(.32,.62,.02,'#a04a38',X,Y,-.045);m(.05,.05,.05,'#e2b13c',.84,.95,-.07,.3);m(.05,.05,.05,'#e2b13c',.84,.95,.07,.3);g.position.set(x+.5,y,z+.5);g.rotation.y=r*Math.PI/2;p.position.set(-.46,0,-.36);g.add(p);this.root.add(g);this.doors.set(k,{g,p,x:x+.5,y,z:z+.5,a:0});}

  /* ---------- walking on and in it ---------- */
  floor1(x,z,y,step=.62){const X=Math.floor(x),Z=Math.floor(z),c=this.edited(X,Z);if(!c)return null;const j0=this.jt(X,Z);for(let j=Math.floor(y+step);j>-20;j--){const e=this.at(X,j,Z);if(e===undefined){if(!this.nat(X,j,Z))continue;if(!c.open&&j>=j0){const g=meshH(this.map,x,z);return g<=y+step+.6?g:null;}return j+1;}if(!e)continue;const b=BL[e&63];if(!b.solid)continue;let t=j+(b.h||1);if(b.slope){const r=e>>6,lx=x-X-.5,lz=z-Z-.5,d=lx*SIN[r]+lz*COS[r]+.5;t=j+Math.max(0,Math.min(1,d));}if(t<=y+step)return t;if(b.h>=1&&!b.slope)continue;}return meshH(this.map,x,z);}
  floor(x,z,y,r=.26){if(!this.any)return null;let b=this.floor1(x,z,y),any=b!==null;for(const [a,c] of [[r,r],[-r,r],[r,-r],[-r,-r]]){const q=this.floor1(x+a,z+c,y);if(q!==null){any=true;b=b===null?Math.max(q,meshH(this.map,x,z)):Math.max(b,q);}}return any?b:null;}
  // push a standing body out of walls; returns true when something was in the way
  walls(p,vel,r=.3,h=1.75,step=.62){if(!this.any)return false;const X=Math.floor(p.x),Z=Math.floor(p.z);let any=0;for(let a=-1;a<2&&!any;a++)for(let b=-1;b<2;b++)if(this.edited(X+a,Z+b)){any=1;break;}if(!any)return false;const mine=this.edited(X,Z),under=mine&&p.y<meshH(this.map,p.x,p.z)-.55;let hit=false;
    for(let it=0;it<2;it++)for(let x=Math.floor(p.x-r);x<=Math.floor(p.x+r);x++)for(let z=Math.floor(p.z-r);z<=Math.floor(p.z+r);z++)for(let y=Math.floor(p.y+.05);y<=Math.floor(p.y+h);y++){const e=this.at(x,y,z);let t;if(e===undefined){if(!under&&!this.isOpen(x,z)||!this.nat(x,y,z))continue;t=y>=this.jt(x,z)&&!this.isOpen(x,z)?meshH(this.map,p.x,p.z):y+1;}else{if(!e)continue;const b=BL[e&63];if(!b.solid||b.slope)continue;t=y+(b.h||1);}
          if(t<=p.y+step)continue;const dx=p.x-Math.max(x,Math.min(x+1,p.x)),dz=p.z-Math.max(z,Math.min(z+1,p.z));let d=Math.hypot(dx,dz);if(d>=r)continue;hit=true;if(d>1e-4){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d);}else{const l=p.x-x,w=x+1-p.x,q=p.z-z,s=z+1-p.z,m=Math.min(l,w,q,s);if(m===l)p.x=x-r;else if(m===w)p.x=x+1+r;else if(m===q)p.z=z-r;else p.z=z+1+r;}}
    // slip through a doorway even when not aimed quite straight
    if(hit&&vel&&Math.hypot(vel.x,vel.z)>.6){const ax=Math.abs(vel.x)>Math.abs(vel.z),u=ax?'z':'x',f=Math.floor((ax?p.x+Math.sign(vel.x)*.62:p.z+Math.sign(vel.z)*.62));let best=null;for(const o of [0,-.45,.45]){const c=Math.floor(p[u]+o),X=ax?f:c,Z=ax?c:f;let open=true;for(const q of [.75,1.6]){const y=Math.floor(p.y+q),e=this.at(X,y,Z);if(e===undefined?(under||this.isOpen(X,Z))&&this.nat(X,y,Z)||!under&&!this.isOpen(X,Z)&&y<this.jt(X,Z):e>0&&BL[e&63].solid&&!BL[e&63].slope)open=false;}const d=c+.5-p[u];if(open&&(best===null||Math.abs(d)<Math.abs(best)))best=d;}if(best!==null&&Math.abs(best)<.8)p[u]+=Math.max(-.06,Math.min(.06,best));}
    return hit;}
  ceiling(x,y,z,h=1.78){if(!this.any||!this.edited(Math.floor(x),Math.floor(z)))return null;const Y=Math.floor(y+h),X=Math.floor(x),Z=Math.floor(z),e=this.at(X,Y,Z);return this.solid(X,Y,Z)&&(e===undefined?y<this.ground(X,Z)-1:!BL[e&63].slope)?Y-h-.01:null;}
  ladderAt(x,y,z){for(const q of [.2,1.1]){const e=this.at(Math.floor(x),Math.floor(y+q),Math.floor(z));if(e>0&&BL[e&63].ladder)return true;}return false;}
  covered(x,y,z){const c=this.edited(Math.floor(x),Math.floor(z));return !!c&&c.top>=y+1.7;}
  // is this point inside something built or underground?
  blocks(x,y,z){if(!this.any)return false;const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),e=this.at(X,Y,Z);if(e!==undefined)return e>0&&!!BL[e&63].solid&&(BL[e&63].h>=1||y-Y<BL[e&63].h);return this.isOpen(X,Z)?this.nat(X,Y,Z):y<meshH(this.map,x,z);}

  /* ---------- looking at it ---------- */
  ray(o,d,max=7){const s=.045;let px=0,py=0,pz=0,h=0;for(let t=.1;t<max;t+=s){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);if(h&&X===px&&Y===py&&Z===pz&&this.at(X,Y,Z)!==undefined)continue;const e=this.at(X,Y,Z);let hit=0,cy=Y;if(e>0)hit=1;else if(e===undefined){if(this.isOpen(X,Z)){if(this.nat(X,Y,Z))hit=1;}else if(y<meshH(this.map,x,z)){hit=2;cy=Math.min(Y,this.jt(X,Z));if(y>meshH(this.map,x,z)-.12)cy=this.jt(X,Z);}}
      if(hit){let v=e;if(e>0&&BL[e&63].part){for(let r=0;r<4;r++){const q=this.at(X-SIN[r],Y,Z-COS[r]);if(q>0&&BL[q&63].bed&&(q>>6)===r)return {x:X-SIN[r],y:Y,z:Z-COS[r],n:[0,1,0],v:q,t};}}const n=hit===2&&cy===this.jt(X,Z)&&d.y<.3?[0,1,0]:h?[px-X,py-Y,pz-Z]:[0,1,0];if(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])!==1){const a=[Math.abs(d.x),Math.abs(d.y),Math.abs(d.z)],m=a.indexOf(Math.max(...a));n[0]=n[1]=n[2]=0;n[m]=-Math.sign([d.x,d.y,d.z][m]);}return {x:X,y:cy,z:Z,n,v,nat:e===undefined,t,smooth:hit===2&&cy===this.jt(X,Z)};}
      px=X;py=Y;pz=Z;h=1;}return null;}
  // may this square be changed? roads, buildings, bridges and the shore are off limits
  free(x,z,y=null){if(this.h.may&&!this.h.may(x,z))return false;const X=x+.5,Z=z+.5,c=this.ctx,g=this.ground(x,z);if(c.solids&&c.solids.inside(X,(y===null?g:y)+.6,Z,.4))return false;if(g<.75||Math.hypot(X,Z)>this.map.bound-10)return false;if(c.roads&&!c.roads.clear(X,Z,.45,1))return false;if(c.col.some(([a,b,r])=>Math.abs(X-a)<r+.7&&Math.abs(Z-b)<r+.7&&Math.hypot(X-a,Z-b)<r+.55))return false;for(const p of c.plat)if(this.h.player.platY(p,X,Z)!==null&&(y===null||Math.abs(y-(p.y||0))<6))return false;return true;}

  /* ---------- keeping it ---------- */
  save(){try{const o=[];for(const [k,v] of this.E){const [x,y,z]=UN(k);if((BL[v&63]||{}).part||this.h.shared&&this.h.shared(x,z))continue;o.push(x,y,z,v);}localStorage.setItem('bg-land-'+this.map.id,JSON.stringify(o));}catch(e){}}
  load(){let o=[];try{o=JSON.parse(localStorage.getItem('bg-land-'+this.map.id)||'[]');}catch(e){}for(let i=0;i+3<o.length;i+=4)this.set(o[i],o[i+1],o[i+2],o[i+3],1);this.saveT=0;for(const c of this.dirty)this.build(c);this.dirty.clear();}
  set(x,y,z,v,quiet){const b=v>0?BL[v&63]:null;if(v>0&&!b)return;if(b&&b.bed){const r=v>>6;this.put(x+SIN[r],y,z+COS[r],PART);}this.put(x,y,z,v);if(b&&b.solid&&this.ctx.trees){this.ctx.trees.near(x+.5,z+.5,1.6,t=>this.ctx.trees.remove(t));this.ctx.cut.forEach(f=>f(x+.5,z+.5));}void quiet;}
  take(h){const v=this.at(h.x,h.y,h.z);if(v>0){const b=BL[v&63],r=v>>6,back=()=>this.nat(h.x,h.y,h.z)?0:undefined;if(b.bed)this.put(h.x+SIN[r],h.y,h.z+COS[r],this.nat(h.x+SIN[r],h.y,h.z+COS[r])?0:undefined);this.put(h.x,h.y,h.z,back());return v&63;}const id=this.natId(h.x,h.y,h.z);this.put(h.x,h.y,h.z,0);return id;}
  update(dt,p,cam){if(p)this.recentre(p.x,p.z);if(this.dirty.size){let n=0;for(const c of [...this.dirty].sort((a,b)=>Math.hypot(a.x*16+8-p.x,a.z*16+8-p.z)-Math.hypot(b.x*16+8-p.x,b.z*16+8-p.z))){this.build(c);this.dirty.delete(c);if(++n>=4)break;}}
    if(this.saveT>0&&(this.saveT-=dt)<=0)this.save();
    for(const d of this.doors.values()){const near=Math.hypot(d.x-p.x,d.z-p.z)<1.9&&Math.abs(d.y-p.y)<2.2,a=near?1:0;if(a!==d.want){d.want=a;this.h.sfx&&this.h.sfx.block&&this.h.sfx.block('door');}d.a+=(a-d.a)*Math.min(1,dt*7);d.p.rotation.y=-d.a*1.75;}
    if(this.h.puffs)for(const l of this.lamps.values())if(l.fire&&Math.random()<dt*7&&Math.hypot(l.x-p.x,l.z-p.z)<34){let y=Math.floor(l.y);while(this.opaque(Math.floor(l.x),y,Math.floor(l.z))&&y<l.y+20)y++;this.h.puffs().add(l.x,y+.2,l.z,(Math.random()-.5)*.3,1.1,(Math.random()-.5)*.3,3,.35,.8,.8,.83,.32,.5,.3,-.15);}}
}
export {PART,T,materials,K,UN};
