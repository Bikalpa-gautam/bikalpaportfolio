import {rest} from './slice.js?v=23';
import * as THREE from 'three';
import {GFX,WIND,LAYER,std,ss,mix,fbm,ridge,hash,lineDist,inst,setInst,meshH,mergeSoft,merge,rbox,glow,sway,add,bunting} from './common.js?v=23';
import {ashlar,lime,boards,brick,rubble,gold,iron,paint as coat,flags} from './landmarks.js?v=23';
import {tiled,gableRoof} from './house.js?v=23';
import {leafMaterial,leafTint,tuftGeo} from './foliage.js?v=23';
import {paint,paint2,shade} from './common.js?v=23';
// The wider country round Pokhara: the old royal square and the great stupa in the south-east, a ridge town and tea gardens in the hills,
// the gorge of the Kali Gandaki with its long footbridge, dry Mustang behind the mountains and the grassland of the Terai in the south.
export const SIZE=4300,BOUND=2050,OLD=1222;
const F=2600/452;
export const SPAN2={x:[[-2150,-1600,15.7],[-1600,-1300,7.5],[-1300,1300,F],[1300,1560,9.3],[1560,2150,15.5]],z:[[-2150,-1300,13],[-1300,1300,F],[1300,1700,9.5],[1700,2150,15]]};
export const SQ=[960,985,40],ST=[1195,690,34],BAN=[105,1290,64],MU=[-1190,-895,100],VIL=[-30,1530],TEA=[1390,110];
const PADDLE=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
const out=r=>ss(1224,1292,r),setiX=z=>330+Math.sin(z*.006)*40;
/* ---------- the great river ---------- */
const KP=[[-1440,-2160],[-1425,-1800],[-1445,-1450],[-1430,-1150],[-1445,-850],[-1430,-600],[-1450,-430],[-1470,-200],[-1445,120],[-1460,420],[-1420,700],[-1300,980],[-1080,1230],[-780,1440],[-400,1570],[60,1625],[400,1690],[600,1850],[680,2160]];
const KR=(()=>{const c=new THREE.CatmullRomCurve3(KP.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal'),o=[];for(let i=0;i<=110;i++){const p=c.getPoint(i/110);o.push([p.x,p.z]);}return o;})();
export const river=(x,z)=>{if(z>-300&&x>-1150&&z<1000||x>-900&&z<1200||x>820)return 999;let b=1e9;for(let i=0;i<110;i++){const a=KR[i],c=KR[i+1];if(z<a[1]-260&&z<c[1]-260||z>a[1]+260&&z>c[1]+260)continue;const dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),u=x-a[0]-dx*t,v=z-a[1]-dz*t,d=u*u+v*v;if(d<b)b=d;}return Math.sqrt(b);};
const floorM=z=>84+Math.max(0,-z-560)*.01,bed=z=>z<-560?floorM(z):mix(84,-4,ss(-560,-300,z));
/* ---------- roads: outside the old valley the land is levelled under them. [x,z,height] ---------- */
export const WAYS=[
  [[100,260],[130,420],[105,600],[60,780],[20,950],[-40,1100],[-120,1195],[-178,1262,31],[-120,1302,40],[-50,1296,53],[14,1290,64]],
  [[198,1290,64],[258,1300,52],[312,1312,24],[372,1316,14],[440,1314,16],[560,1292,28],[700,1242,35],[850,1160,39],[940,1108,40],[960,1040,40]],
  [[1013,985,40],[1062,958,40],[1112,880,37],[1150,808,35],[1190,772,34],[1195,752,34]],
  [[1195,628,34],[1206,560,35],[1250,420,38],[1276,260,41],[1262,60,40],[1236,-120,34],[1120,-190],[1000,-206],[880,-200]],
  [[-178,1262,31],[-232,1330,18],[-214,1420,6],[-150,1484,4],[-62,1510,3.6]],
  [[-300,330],[-480,400],[-700,436],[-900,420],[-1100,396],[-1190,384,58],[-1270,400,68],[-1350,420,74]],
  [[-1270,400,68],[-1282,250,66],[-1290,60,67],[-1290,-150,72],[-1276,-350,82],[-1246,-500,93],[-1204,-610,100],[-1160,-700,100],[-1172,-770,100],[-1190,-793,100]]];
const GR=[];for(const w of WAYS)for(let i=0;i<w.length-1;i++){const a=w[i],b=w[i+1];if(a[2]!==undefined&&b[2]!==undefined)GR.push([a,b,Math.min(a[0],b[0])-46,Math.max(a[0],b[0])+46,Math.min(a[1],b[1])-46,Math.max(a[1],b[1])+46]);}
function graded(x,z,h){let bd=46,y=0;for(const [a,b,x0,x1,z0,z1] of GR){if(x<x0||x>x1||z<z0||z>z1)continue;const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<bd){bd=d;y=a[2]+(b[2]-a[2])*t;}}return bd<46?mix(h,y,ss(46,8,bd)):h;}
/* ---------- the lie of the land ---------- */
const smax=(a,b,k)=>{const t=Math.max(0,k-Math.abs(a-b))/k;return Math.max(a,b)+t*t*k*.25;};
const PK=[[-430,-1700,830,560,.5],[110,-1840,900,600,.2],[640,-1660,800,540,.8],[1150,-1500,690,470,.4],[1620,-1250,600,430,.7],[-860,-1560,720,470,.3],[-1830,-1500,640,430,.6],[-1880,-820,520,390,.2],[1750,-1800,640,480,.1]];
const peak=(x,z,[cx,cz,H,R,rot],foot)=>{const X=x-cx,Z=z-cz;if(X*X+Z*Z>R*R*1.7)return foot;const c=Math.cos(rot),s=Math.sin(rot),u=X*c+Z*s,v=Z*c-X*s,d=(.6*Math.max(Math.abs(u),Math.abs(v))*1.12+.4*Math.hypot(u,v))/R,t=1-d*(1+(fbm(x*.009+cx,z*.009,3)-.5)*.4*Math.min(1,d*3));if(t<=0)return foot;return foot+(H-foot)*Math.pow(t,1.22)+(ridge(x*.013+cx,z*.013,4)-.72)*92*Math.min(1,t*4)*Math.min(1,d*4.5);};
function land(x,z,r){const n=fbm(x*.0042+11,z*.0042-5),q=ridge(x*.0052+7,z*.0052+3);let h=12+n*62+q*q*30+ss(1650,2150,r)*34*(.4+n);
  if(x>1180&&z>-520&&z<560){const t=ss(1200,1300,x)*ss(-500,-300,z)*ss(540,380,z);h=mix(h,34+16*Math.sin(x*.021+1)*Math.cos(z*.024)+10*Math.sin(z*.013+x*.009)+n*16+ss(1500,1800,x)*40,t);}
  if(z<-150){const N=ss(-150,-1000,z);let y=175+Math.pow(ridge(x*.0055+3,z*.0055),1.5)*150+ss(-1000,-1500,z)*50;if(z<-400)for(const p of PK)y=smax(y,peak(x,z,p,y),36);h=mix(h,y,N);}
  return h;}
// h: the height of the old valley here (it goes on for a while beyond its edge)
export function beyond(x,z,h){const r=Math.hypot(x,z),k=ss(OLD,1400,r),m=out(r);if(k<1)h=k>0?mix(h,land(x,z,r),k):h;else h=land(x,z,r);if(m<=0)return h;const h0=h;
  // Mustang: a flat bed of gravel, a terrace on this side, fluted cliffs on the other
  if(z<-430&&x<-900){const w=ss(-440,-620,z),d=x-kx(z),f=floorM(z);if(d>0){let y=f+(100-f)*ss(84,112,d);if(z<-1000){const c=cliffZ(x);y+=74*ss(c-1,c-13,z)*ss(100,134,d);y+=ss(-1300,-1500,z)*30*ss(112,300,d);}h=mix(h,mix(y,h,ss(312,470,d)),w);}
    else{const e=-d+14*Math.sin(z*.055)*Math.sin(z*.021+1)+10*ridge(z*.045,x*.01);h=mix(h,mix(f+92*Math.pow(ss(92,128,e),.8)+22*ss(150,330,e),h,ss(260,520,-d)),w);}}
  // plain of the Terai
  if(z>1300&&x>-900&&x<720){const t=ss(1335,1450,z)*ss(-860,-690,x)*ss(700,520,x);if(t>0)h=mix(h,2.9+fbm(x*.018,z*.018)*1.7,t);}
  // the ridge town
  if(z>1200&&z<1390&&x>-60&&x<280){const d=Math.hypot(x-Math.max(20,Math.min(192,x)),z-BAN[1]);h=mix(h,BAN[2],ss(74,17,d));}
  {const a=Math.hypot(x-SQ[0],z-SQ[1]);if(a<150)h=mix(h,SQ[2],ss(146,84,a));const b=Math.hypot(x-ST[0],z-ST[1]);if(b<136)h=mix(h,ST[2],ss(134,78,b));}
  h=graded(x,z,h);
  if(x>-1300&&x<-1090&&z<-590&&z>-1010){const t=ss(-1296,-1276,x)*ss(-1090,-1104,x)*ss(-590,-610,z);h=mix(h,100,t*ss(-1010,-1000,z));}
  {const d=river(x,z);if(d<90){const b=bed(z);if(z>-600&&z<900)h=mix(h,Math.min(h,b),ss(64,15,d)*ss(-600,-540,z));else if(z>=900)h=mix(h,Math.min(h,-3.6),ss(50,24,d));}}
  // level ground at both ends of the footbridge
  if(z>330&&z<510&&x<-1300&&x>-1620){for(const e of [-1362,-1558]){const d=Math.hypot(x-e,z-420);h=mix(h,74,ss(40,18,d)*(Math.abs(x+1460)>72?1:ss(60,74,Math.abs(x+1460))));}}
  if(z>1100&&z<1640){const d=Math.abs(x-setiX(z));if(d<16)h=mix(h,Math.min(h,-4),ss(14,6,d));}
  return mix(h0,h,m);}
const kx=z=>{for(let i=0;i<KR.length-1;i++)if(z<=KR[i+1][1])return mix(KR[i][0],KR[i+1][0],Math.max(0,(z-KR[i][1])/(KR[i+1][1]-KR[i][1])));return KR[KR.length-1][0];};
const cliffZ=x=>-1046-12*Math.sin((x+1200)*.021)-5*Math.sin(x*.063);
export const dry=(x,z)=>z<-380&&x<-960?ss(-400,-640,z)*ss(-960,-1090,x):0;
/* ---------- colours of the ground ---------- */
export function tint(o,x,z,h,sl){const r=Math.hypot(x,z);if(r<OLD)return;const m=out(r),n=fbm(x*.06,z*.06),w=fbm(x*.016+4,z*.016);
  const mu=dry(x,z)*m;if(mu>0&&h<330){const k=mu*ss(330,240,h),b=.5+.5*Math.sin(h*.42+w*9+n*3),c=.5+.5*Math.sin(h*.17+w*5);o[3]*=1-k;o[4]*=1-k;paint2(o,'#b89b6e','#a68558',n,k);if(sl>.35){const s=k*ss(.35,.8,sl);paint2(o,'#c4915a','#a9573a',b,s);paint(o,'#dcc79b',s*ss(.62,.9,c)*.8);paint(o,'#8a4a35',s*ss(.75,.95,b)*.5);}
    const d=Math.abs(x-kx(z));if(d<96){paint2(o,'#a39e94','#8b8780',n,k*ss(96,78,d));paint(o,'#c0b9a8',k*ss(90,60,d)*ss(.55,.7,fbm(x*.03,z*.011+8)));}
    // green barley round the walled town
    const g=ss(150,110,Math.hypot((x+1190)*1.1,(z+880)*.9))*ss(-1312,-1296,x)*(sl<.3?1:0);if(g>0){const q=hash(Math.floor(x/17+z*.01),Math.floor(z/23));paint(o,q<.4?'#7f9a48':q<.62?'#a9a65a':'#a98b60',g*k*.85);}}
  if(z>1330&&x>-860&&x<700){const k=m*ss(1360,1440,z)*ss(-860,-700,x)*ss(700,540,x)*ss(1,2,h);if(k>0){o[3]=o[4]=0;paint2(o,'#a8a24c','#7f9440',n,k);paint(o,'#c2ad5a',k*ss(.5,.65,w)*.8);const f=mustard(x,z);if(f>0){paint(o,f<2?'#e3c22c':'#9fb84a',k);shade(o,.94+n*.12);}
      const v=ss(62,40,Math.hypot(x-VIL[0],(z-VIL[1])*1.3));paint2(o,'#b59468','#a07f55',n,v*k);}}
  if(x>1240&&Math.hypot(x-TEA[0],z-TEA[1])<230){paint2(o,'#5f8a3a','#4d7a33',n,m*ss(230,170,Math.hypot(x-TEA[0],z-TEA[1])));o[3]*=.2;}
  if(h>8&&h<120&&sl<.75&&!mu&&z>-520&&!(x>1240&&Math.abs(z-TEA[1])<230)){const t=ss(.45,.56,fbm(x*.006+2,z*.006+7))*ss(.1,.2,sl)*(1-ss(.5,.75,sl))*m;if(t>0){o[4]=Math.max(o[4],t);o[3]*=1-t;}}
  {const a=Math.hypot(x-SQ[0],z-SQ[1]),b=Math.hypot(x-ST[0],z-ST[1]),c=Math.min(a-14,b);if(c<96){const k=ss(94,72,c);o[3]*=1-k;o[4]*=1-k;paint2(o,'#a08767','#8c7657',n,k*.9);}}
  if(z>1255&&z<1330&&x>-10&&x<225){const k=ss(26,12,Math.abs(z-BAN[1]));o[3]*=1-k;o[4]*=1-k;paint2(o,'#94836a','#7f725c',n,k);}
  if(z>-560&&z<900&&x<-1250&&sl>.7)paint2(o,'#7c7468','#5e6348',n,ss(.8,1.4,sl)*m*(mu>.4?.3:.75));}
const mustard=(x,z)=>{if(z<1455||z>1580||x<-330||x>330||Math.hypot(x-VIL[0],(z-VIL[1])*1.3)<66)return 0;const u=(x+330)/62,v=(z-1455)/42,a=Math.floor(u),b=Math.floor(v),e=Math.min(u-a,1-u+a)*62,g=Math.min(v-b,1-v+b)*42;if(Math.min(e,g)<2.4)return 0;return hash(a+3,b+8)<.55?1:2;};

/* =====================================================================
   A box of bricks: everything that stands in the new places is put together from a few shapes, each drawn many times
   ===================================================================== */
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
let GEO=null;
const flat=g=>{const q=g.index?g.toNonIndexed():g;q.computeVertexNormals();return q;},lathe4=p=>flat(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),4,Math.PI/4)),lathe=(p,n)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),n);
const shapes=()=>{if(GEO)return GEO;const l=GFX.lite;return GEO={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,l?8:14),tap:new THREE.CylinderGeometry(.36,.5,1,l?7:12),sph:new THREE.SphereGeometry(.5,l?8:14,l?6:9),cone:new THREE.ConeGeometry(.5,1,l?7:12),
  roof:lathe4([[0,-.05],[.7,-.05],[.7071,0],[.47,.3],[.27,.62],[.15,1],[0,1]]).translate(0,-.5,0),gable:gableRoof().translate(0,-.5,0),shik:lathe4([[.7071,0],[.7071,.06],[.66,.08],[.64,.3],[.56,.52],[.42,.72],[.25,.88],[.12,.96],[0,1]]).translate(0,-.5,0),
  pot:lathe([[.18,0],[.36,.12],[.5,.42],[.44,.7],[.24,.84],[.3,1],[.22,.97]],l?7:12).translate(0,-.5,0),arch:new THREE.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2)};};
class Kit{constructor(scene,ctx,cx,cz,far=1500){Object.assign(this,{scene,ctx,L:new Map(),f:[0,0,0,0,1,0]});this.g=new THREE.Group();this.d=new THREE.Group();scene.add(this.g,this.d);const f2=GFX.lite?170:GFX.ultra?520:300;
    ctx.upd.push((t,dt,pl,env,cam)=>{if(!cam)return;const q=Math.min(Math.hypot(cam.position.x-cx,cam.position.z-cz),pl?Math.hypot(pl.pos.x-cx,pl.pos.z-cz):1e9);this.g.visible=q<far;this.d.visible=q<f2+90;});}
  at(x,y,z,ry=0){this.f=[x,y,z,ry,Math.cos(ry),Math.sin(ry)];return this;}
  // y is the underside of the part
  put(geo,mat,x,y,z,w,h,d,c,o={}){const [X,Y,Z,R,cs,sn]=this.f,q={x:X+cs*x+sn*z,y:Y+y+h/2,z:Z-sn*x+cs*z,sx:w,sy:h,sz:d,ry:R+(o.ry||0),rx:o.rx||0,rz:o.rz||0,order:'YXZ',c:c||'#ffffff'},k=geo+'|'+mat+(o.fine?'|f':'');let l=this.L.get(k);if(!l)this.L.set(k,l=[]);l.push(q);if(o.solid)(this.ctx.walls3??=[]).push([q.x,q.z,w/2,d/2,q.ry,q.y-h/2,q.y+h/2]);return q;}
  box(m,...a){return this.put('box',m,...a);}
  async build(){const G=shapes();for(const [k,l] of this.L){const [g,m,f]=k.split('|'),o=inst(G[g],mats(this.ctx)[m],l,!f&&!GFX.lite||!f);o.castShadow=!f;(f?this.d:this.g).add(o);await rest();}this.L.clear();}}
let MT=null;
function mats(ctx){if(MT&&MT.ctx===ctx)return MT;const w='#ffffff';MT={ctx,brick:brick(w),wood:boards(w,{span:.7}),tile:tiled(std(w),.24,.2),stone:ashlar(w,{span:2}),slate:tiled(std(w,{roughness:.7}),.3,.3),lime:lime(w,{span:3}),mud:lime(w,{span:2.2,grain:1.1}),rock:rubble(w),gold:gold(),brass:std(w,{metalness:.7,roughness:.35,surf:-1,flatShading:false}),soft:std(w,{surf:-1,flatShading:false}),cloth:std(w,{surf:-1}),thatch:std(w,{surf:LAYER.litter,span:1.1,grain:1.2,bump:1.6}),iron:iron(w),
    glass:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffa850,emissiveIntensity:0,roughness:.35})};MT.glass.userData.std=0;ctx.night.push(k=>{MT.glass.emissiveIntensity=k*.8;});return MT;}
/* ---------- strings of prayer flags: one mesh for all of a place, the wind is in the shader ---------- */
function strings(scene,list,size=.62){const F=[],P=[],a=new THREE.Vector3(),b=new THREE.Vector3(),p=new THREE.Vector3(),q=new THREE.Vector3();for(const [A,B,sag] of list){a.set(...A);b.set(...B);const L=a.distanceTo(b),n=Math.max(4,Math.round(L/(size*1.35))),ry=Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2,at=(t,v)=>{v.copy(a).lerp(b,t);v.y-=Math.sin(Math.PI*t)*sag;return v;};
    for(let i=0;i<n;i++){at(i/n,p);at((i+1)/n,q);P.push(p.x,p.y,p.z,q.x,q.y,q.z);if(i)F.push({x:p.x,y:p.y,z:p.z,ry,rx:(i*7%5-2)*.11,order:'YXZ',s:1,c:PADDLE[i%5]});}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x4a4a4a})));
  const m=inst(new THREE.PlaneGeometry(size,size*1.05,1,2).translate(0,-size*.52,0),sway(std('#ffffff',{side:THREE.DoubleSide,surf:-1}),.06),F,false);scene.add(m);return m;}

/* ---------- a temple of the valley ---------- */
// tiers: [width of the wall, its height, half the width of the roof, height of the roof]; k: depth against width
function pagoda(K,x,y,z,tiers,k=1,o={}){const wd='#5a3823',wd2='#472a1a',gd='#c89a3e';tiers.forEach(([w,h,R,rh],i)=>{const D=w*k,Rz=R+(D-w)/2;K.box('brick',x,y,z,w,h,D,o.wall||'#b4785f',{solid:i<1});for(const e of [0,h-.3])K.box('wood',x,y+e,z,w+.24,.3,D+.24,wd);
    for(let s=0;s<4;s++){const a=s*Math.PI/2,S=Math.sin(a),C=Math.cos(a),W=s%2?D:w,off=(s%2?w:D)/2,ro=s%2?R:Rz,P=(u,v,yy,ww,hh,dd,c,m='wood',q={})=>K.box(m,x+S*v+C*u,yy,z+C*v-S*u,ww,hh,dd,c,{ry:a,fine:1,...q});
      const n=i?Math.max(1,Math.round(W/2.1)):3;for(let j=0;j<n;j++){const u=n>1?(j/(n-1)-.5)*W*.66:0,door=!i&&j===1,ww=door?W*.2:W*.62/n*.78,hh=door?h*.66:h*.42,yy=y+(door?.3:h*.33);P(u,off+.02,yy-.12,ww+.42,hh+.3,.2,wd,'wood',{fine:!door});P(u,off+.06,yy,ww,hh,.2,door?'#b98a35':'#33231a',door?'brass':'glass');P(u,off+.1,yy+hh+.16,ww+.95,.2,.3,wd2);}
      // slanted struts that carry the roof
      const m=Math.max(3,Math.round(W/1.25));for(let j=0;j<m;j++){const u=(j/(m-1)-.5)*(W-.3),l=Math.hypot(ro-off-.35,h*.42);P(u,(ro+off)/2-.12,y+h*.6-l*.32,.15,l*.96,.13,j%2?'#7a4a2a':'#8c3f2c','wood',{rx:Math.atan2(ro-off-.35,h*.42),fine:1});}}
    K.box('wood',x,y+h-.16,z,R*2-.2,.12,Rz*2-.2,wd2);K.put('roof','tile',x,y+h-.1,z,R*2,rh,Rz*2,i%2?'#8d5f4e':'#96685a');K.box('brass',x,y+h-.18,z,R*2+.04,.1,Rz*2+.04,gd,{fine:1});
    for(const a of [-1,1])for(const b of [-1,1])K.box('brass',x+a*R*.985,y+h-.06,z+b*Rz*.985,.16,.42,.16,gd,{ry:Math.PI/4,rz:-a*.5,fine:1});y+=h+rh*(i<tiers.length-1?.72:1);});
  K.put('cyl','gold',x,y-.1,z,.9,.35,.9);K.put('sph','gold',x,y+.15,z,.75,.8,.75);K.put('cone','gold',x,y+.8,z,.32,1.7,.32);return y;}
// a town house: brick, dark carved windows, a long window under the roof, tiles
function house(K,R,x,z,ry,w,d,nf,o={}){const [X,Y,Z,A]=K.f,cs=Math.cos(A),sn=Math.sin(A);const keep=K.f;K.at(X+cs*x+sn*z,Y,Z-sn*x+cs*z,A+ry);const fh=2.65,h=nf*fh+.3,col=o.wall||['#b07860','#b98670','#a56e58','#b58d76','#c2a48c'][R()*5|0],m=o.wall?'lime':'brick',wd=['#5a3823','#4b2e1d','#67432b'][R()*3|0];
  K.box(m,0,-1.2,0,w,h+1.2,d,col,{solid:1});K.box('stone',0,-1.2,0,w+.16,1.65,d+.16,'#a39a8a');for(let f=1;f<nf;f++)K.box('wood',0,f*fh+.12,d/2+.03,w+.06,.16,.14,wd,{fine:1});
  const n=Math.max(2,Math.round(w/2.1));for(const e of [1,-1])for(let f=0;f<nf;f++)for(let i=0;i<n;i++){const u=(i-(n-1)/2)*w/n,top=f===nf-1&&e>0&&!o.plain;if(top){if(i)continue;K.box('wood',0,f*fh+.6,d/2+.16,w*.82,1.7,.5,wd);K.box('glass',0,f*fh+.85,d/2+.3,w*.74,1.1,.3,'#3a281c',{fine:1});for(let j=0;j<7;j++)K.box('wood',(j/6-.5)*w*.74,f*fh+.8,d/2+.46,.1,1.2,.08,wd,{fine:1});continue;}
      if(!f&&e>0){const door=i===(n>>1);if(o.shop&&!door){K.box('glass',u,.4,d/2+.01,w/n*.8,1.9,.08,'#4a3524',{fine:1});for(let j=0;j<4;j++)K.box('cloth',u+(j-1.5)*w/n*.19,.9+.3*(j%2),d/2+.16,.26,.9,.08,PADDLE[(j+i+(R()*5|0))%5],{fine:1});continue;}K.box('wood',u,.15,d/2+.04,door?1.25:1.15,door?2.15:1.6,.16,wd,{fine:1});K.box('wood',u,.25,d/2+.1,door?.9:.8,door?1.85:1.2,.12,'#3b2417',{fine:1});}
      else{K.box('wood',u,f*fh+.62,e*(d/2+.05),1.15,1.5,.18,o.wall?'#8c3b2a':wd,{fine:1});K.box('glass',u,f*fh+.78,e*(d/2+.09),.72,1.1,.16,'#3a2a20',{fine:1});K.box('wood',u,f*fh+2.1,e*(d/2+.1),1.6,.14,.3,wd,{fine:1});}}
  if(o.shop){K.box('cloth',0,2.45,d/2+.85,w*.94,.08,1.6,['#b8433a','#c99a3e','#3f7a58','#35608a'][R()*4|0],{rx:.28});}
  if(o.flat){K.box('stone',0,h,0,w+.4,.2,d+.4,'#c9c0ae');for(const [a,b,c,e2] of [[0,d/2,w,.16],[0,-d/2,w,.16],[w/2,0,.16,d],[-w/2,0,.16,d]])K.box('lime',a,h+.1,b,c,.7,e2,col);}
  else K.put('gable','tile',0,h-.35,0,d+1.7,(d+1.7)*.36,w+(o.row?.1:.9),o.slate||['#94695a','#86594a','#9d7565'][R()*3|0],{ry:Math.PI/2});
  K.f=keep;return h;}
// stone keepers beside the stairs; kind 0 men, 1 elephants, 2 lions, 3 griffins, 4 goddesses
function keeper(K,x,y,z,kind,s=1){const c='#a69c8c',p=(g,a,b,d,w,h,e,o)=>K.put(g,'stone',x+a*s,y+b*s,z+d*s,w*s,h*s,e*s,c,{fine:kind>4,...o});K.box('stone',x,y,z,1.2*s,.35*s,1.5*s,'#968c7c');if(kind===0||kind===4){p('box',0,.35,0,.75,.7,.8);p('tap',0,1,0,.72,.95,.5);p('sph',0,1.85,0,.48,.52,.48);for(const e of [-1,1])p('box',e*.42,1.05,.1,.18,.75,.22);p('cone',0,2.28,0,.42,kind?.55:.2,.42);p('cyl',.5,.5,.3,.1,1.5,.1);}
  else{const el=kind===1;for(const a of [-.27,.27])for(const b of [-.42,.42])p('cyl',a,.35,b,.26,.7,.26);p('sph',0,.75,-.05,.85,.85,1.45);p('sph',0,1.2,.62,.7,.75,.7);if(el){p('cyl',0,.55,.98,.2,.9,.2);for(const e of [-1,1])p('sph',e*.42,1.2,.5,.12,.6,.5);}else{p('box',0,1.35,.95,.36,.3,.3);p('sph',0,1.2,.42,.95,.98,.5);if(kind===3){p('cone',0,1.3,1.1,.24,.4,.24,{rx:1.6});for(const e of [-1,1])p('box',e*.45,1.1,-.2,.1,.75,.7,{rx:-.4});}}}}
// stairs one can walk: from (x,z0,y0) up to (x,z1,y1) in the local frame
function stairs(K,plat,x,z0,y0,z1,y1,w,c='#a89e8e'){const n=Math.max(2,Math.round(Math.abs(y1-y0)/.25)),dz=(z1-z0)/n,dy=(y1-y0)/n;for(let i=0;i<n;i++)K.box('stone',x,y0+dy*(i+1)-Math.max(.3,Math.abs(dy)*2.2),z0+dz*(i+.5),w,Math.max(.3,Math.abs(dy)*2.2),Math.abs(dz)*1.02,c);
  const [X,Y,Z,,cs,sn]=K.f,P=(a,b)=>[X+cs*a+sn*b,Z-sn*a+cs*b],[ax,az]=P(x,z0),[bx,bz]=P(x,z1+Math.sign(z1-z0)*.6),L2=(bx-ax)**2+(bz-az)**2,run=Math.abs(z1-z0),all=Math.sqrt(L2);plat.push({seg:[ax,az,bx,bz],w,stair:1,yf:(a,b)=>{const t=Math.max(0,Math.min(1,((a-ax)*(bx-ax)+(b-az)*(bz-az))/L2))*all/run;return Y+y0+(y1-y0)*Math.min(1,t+.06);}});}
const slab=(plat,cx,cz,hw,hd,ry,y)=>{const c=Math.cos(ry),s=Math.sin(ry);plat.push({y,at:(x,z)=>{const dx=x-cx,dz=z-cz,u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<=hw&&Math.abs(v)<=hd?y:null;}});};

/* =====================================================================
   the old royal square
   ===================================================================== */
export async function royal(scene,ctx,map){const [X,Z,Y]=SQ,K=new Kit(scene,ctx,X,Z),R=rng(90017),{plat}=ctx;K.at(X,Y,Z);
  const pave=add(scene,new THREE.BoxGeometry(104,1,104),std('#c39c86',{surf:LAYER.brick,span:1.7,grain:1.1,bump:1.2,dry:true}),X,Y-.38,Z);pave.castShadow=false;slab(plat,X,Z,52,52,0,Y+.12);
  for(const [a,b,w,d] of [[0,50,104,2.4],[0,-50,104,2.4],[50,0,2.4,104],[-50,0,2.4,104],[0,0,2,100],[0,0,100,2]])K.box('stone',a,.1,b,w,.05,d,'#a49a8a');await rest();
  // the temple with five roofs on its five steps
  {const x=-14,z=-20;K.at(X+x,Y+.1,Z+z);for(let i=0;i<5;i++){const w=22-i*3;K.box('brick',0,i*1.5,0,w,1.5,w,'#b08470',{solid:1});K.box('stone',0,i*1.5+1.3,0,w+.2,.22,w+.2,'#b3a999');K.box('stone',0,i*1.5,0,w+.3,.25,w+.3,'#9a8f7f');const f=w/2-.55;for(const e of [-1,1])keeper(K,e*2.35,i*1.5+1.5,f,i,1.05-i*.06);}
    stairs(K,plat,0,12.7,0,5.2,7.5,3.1);for(const e of [-1,1])for(let i=0;i<5;i++)K.box('stone',e*1.68,i*1.5,11.7-i*1.5,.24,1.75,1.5,'#b3a999');
    const top=pagoda(K,0,7.5,0,[[6.4,3.6,5.6,2.9],[5.2,2.1,4.7,2.5],[4.1,1.9,3.8,2.2],[3.1,1.7,2.9,1.9],[2.1,1.5,2.05,1.9]]);void top;
    for(const a of [-1,1])for(const b of [-1,1])K.put('cyl','wood',a*3.9,7.5,b*3.9,.3,3.4,.3,'#5a3823');await rest();}
  // the long temple with two roofs
  {K.at(X+24,Y+.1,Z-22);K.box('brick',0,0,0,13,.7,17,'#b08470',{solid:1});K.box('stone',0,.62,0,13.2,.14,17.2,'#b3a999');K.box('brick',0,.7,0,10.6,.7,14.6,'#b08470',{solid:1});K.box('stone',0,1.32,0,10.8,.14,14.8,'#b3a999');stairs(K,plat,0,9.7,0,7.2,1.4,2.6);for(const e of [-1,1])keeper(K,e*2.1,.7,8,2,.95);pagoda(K,0,1.4,0,[[7,4,5.4,2.7],[4.9,2.6,3.9,3]],1.45);await rest();}
  // the stone tower temple: a ring of pillars, little pavilions and the curved spire
  {K.at(X+25,Y+.1,Z+16);const st='#a79f93',s2='#968e82';[[13,.6],[11.4,.6],[9.8,.6]].forEach(([w,h],i)=>{K.box('stone',0,i*.6,0,w,h,w,i%2?st:s2,{solid:1});});stairs(K,plat,0,8.1,0,5,1.8,2.6,'#b3aa9c');K.box('stone',0,1.8,0,5,4.4,5,st,{solid:1});
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i>0&&i<3&&j>0&&j<3)continue;K.put('cyl','stone',(i-1.5)*2.5,1.8,(j-1.5)*2.5,.42,3,.42,st);K.box('stone',(i-1.5)*2.5,4.6,(j-1.5)*2.5,.7,.3,.7,s2,{fine:1});}K.box('stone',0,4.8,0,8.8,.5,8.8,s2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?3.35:3.5,x=Math.sign(Math.round(Math.sin(a)*2))*q,z=Math.sign(Math.round(Math.cos(a)*2))*q;K.box('stone',x,5.3,z,1.5,1.3,1.5,st);K.put('shik','stone',x,6.6,z,1.7,2.3,1.7,s2);K.put('sph','gold',x,8.8,z,.3,.4,.3);}
    K.put('shik','stone',0,5.3,0,5.4,11.5,5.4,st);for(let s=0;s<4;s++){const a=s*Math.PI/2;K.put('shik','stone',Math.sin(a)*2,5.3,Math.cos(a)*2,2.5,7.4,2.5,s2);K.box('wood',Math.sin(a)*2.55,1.9,Math.cos(a)*2.55,1.3,2.4,.2,'#4b2e1d',{ry:a});}K.put('sph','stone',0,16.3,0,1.6,.7,1.6,s2);K.put('sph','gold',0,16.9,0,.8,.8,.8);K.put('cone','gold',0,17.5,0,.3,1.5,.3);for(const e of [-1,1])keeper(K,e*2.2,.6,5.9,3,.8);await rest();}
  // the front of the palace: three floors of brick with carved windows close together, the golden gate in the middle
  {K.at(X-45,Y+.1,Z+8,Math.PI/2);const L=58,wd='#54331f';for(const e of [-1,1]){const cx=e*(L/4+1.7),w=L/2-3.4;K.box('brick',cx,0,0,w,9.6,9,'#ae7660',{solid:1});K.box('stone',cx,0,0,w+.2,.8,9.2,'#a49a8a');for(const y of [3.4,6.5])K.box('wood',cx,y,4.55,w,.3,.3,wd);K.put('gable','tile',cx,9.4,0,11.4,3.5,w+.5,'#8d5f4e',{ry:Math.PI/2});
      for(let i=0;i<9;i++){const u=cx+(i-4)*w/9.3;for(const [y,h,wi] of [[1.1,1.7,1.2],[4,1.9,1.5],[7.1,1.8,2.2]]){K.box('wood',u,y-.15,4.55,wi+.4,h+.35,.24,wd,{fine:1});K.box('glass',u,y,4.62,wi,h,.2,'#33231a',{fine:1});for(let j=0;j<4;j++)K.box('wood',u+(j/3-.5)*wi,y,4.75,.09,h,.1,'#6b452b',{fine:1});K.box('wood',u,y+h+.1,4.7,wi+.9,.2,.45,wd,{fine:1});}
        K.box('wood',u,8.6,5.2,.14,1.5,.14,'#7a4a2a',{rx:.75,fine:1});}}
    K.box('lime',0,0,-.2,6.9,8.2,8.4,'#e4d9c3',{solid:1});K.box('stone',0,0,4.2,5.6,.3,1.6,'#b3a999');K.box('brass',0,.3,4.1,3.7,4.7,.5,'#c9983a');K.box('brass',0,.3,4.4,2.1,3.3,.2,'#e0b34d');K.box('wood',0,.3,4.52,.08,3.3,.05,'#6b4a20',{fine:1});K.put('arch','brass',0,3.4,4.42,3.3,3.3,.3,'#d6a743');K.put('sph','brass',0,4.6,4.6,.7,.9,.4,'#f0c766');for(const e of [-1,1]){K.put('cyl','brass',e*1.45,.3,4.55,.34,3.5,.34,'#e0b34d');K.put('sph','brass',e*.8,3.95,4.6,.5,.7,.3,'#f0c766',{fine:1});keeper(K,e*3.4,.1,6.3,2,1.1);}
    K.put('roof','brass',0,8.2,.2,8.6,2.4,9.4,'#c9983a');for(const e of [-1,0,1]){K.put('sph','gold',e*1.4,10.4,.2,.4,.5,.4);K.put('cone','gold',e*1.4,10.8,.2,.18,.8,.18);}await rest();}
  // the king on his column, kneeling with folded hands, a snake's hood over him
  {K.at(X-20,Y+.1,Z+10);K.box('stone',0,0,0,3,.5,3,'#a49a8a',{solid:1});K.box('stone',0,.5,0,2,.6,2,'#b3a999',{solid:1});K.put('cyl','stone',0,1.1,0,1.02,8.6,1.02,'#b0a798');ctx.col.push([X-20,Z+10,.65]);K.put('sph','stone',0,9.4,0,2,.8,2,'#a49a8a');K.box('brass',0,10,0,1.7,.35,1.7,'#c9983a');const g=(a,x,y,z,w,h,d,o)=>K.put(a,'brass',x,y,z,w,h,d,'#dcae48',o);g('box',0,10.35,.15,1,.4,1.1);g('tap',0,10.7,-.05,.72,1,.52);g('sph',0,11.65,-.02,.46,.52,.46);g('cone',0,12.05,-.02,.42,.5,.42);for(const e of [-1,1])g('box',e*.27,11,.34,.15,.16,.6,{ry:-e*.45});g('box',0,10.4,-.6,.16,2.4,.12);g('sph',0,12.3,-.42,1.1,.8,.2);for(const e of [-1,0,1])g('cone',e*.3,12.8,-.42,.18,.4,.18);}
  // the great bell between two posts, a well with steps, lamps
  {K.at(X-2,Y+.1,Z+20);K.box('stone',0,0,0,5,.8,4,'#a49a8a',{solid:1});for(const e of [-1,1])K.box('stone',e*1.5,.8,0,.45,3,.6,'#b3a999',{solid:1});K.box('wood',0,3.7,0,3.9,.35,.5,'#5a3823');K.put('gable','tile',0,4,0,3,1.1,4.6,'#9a523c',{ry:Math.PI/2});K.put('tap','brass',0,1.75,0,1.5,1.5,1.5,'#8f6f35');K.put('sph','brass',0,2.8,0,1.08,.8,1.08,'#8f6f35');K.put('cyl','iron',0,3.4,0,.12,.5,.12,'#444444');}
  // town houses wall to wall round the square; gaps in the middle of the south and east side for the road
  K.at(X,Y+.1,Z);const row=(a,b,fix,side,gap)=>{let u=a;while(u<b-4){const w=Math.min(5+R()*2.2,b-u);if(!(gap&&u+w>-5&&u<5)){const c=u+w/2,nf=3+(R()*2|0),d=7.5;if(side===0)house(K,R,c,fix,0,w,d,nf,{row:1,shop:R()<.4});else if(side===2)house(K,R,c,fix,Math.PI,w,d,nf,{row:1,shop:R()<.4});else house(K,R,fix,c,-Math.PI/2,w,d,nf,{row:1,shop:R()<.4});}u+=w+.04;}};
  row(-50,50,-48,0);await rest();row(-50,50,48,2,1);await rest();row(-42,42,48,1,1);await rest();
  // a second row of houses, looser, on the slope outside
  for(let i=0;i<26;i++){const a=i/26*6.283+.12,q=74+R()*9,x=Math.sin(a)*q,z=Math.cos(a)*q;if(Math.abs(x)<9&&z>0||Math.abs(z)<14&&x>0||Math.abs(x)<56&&Math.abs(z)<56)continue;K.at(X+x,meshH(map,X+x,Z+z),Z+z,a+(R()-.5)*.4);house(K,R,0,0,0,6+R()*2,6.4,2+(R()*2|0),{});}await rest();
  // pottery drying in the sun, mats with grain and chillies, the potters' wheels
  K.at(X+6,Y+.12,Z+34);for(let i=0;i<15;i++)for(let j=0;j<11;j++){if(R()<.14)continue;const s=.5+(i%4)*.09;K.put('pot','mud',(i-7)*.98,0,(j-5)*.92-1,s,s*1.05,s,['#b5603f','#a85536','#8f8a82','#c06a46'][(i>>2)%4],{fine:1});}
  for(let i=0;i<7;i++){K.box('cloth',14+(i%4)*3.4,0,(i>>2)*3-4,2.8,.03,2.4,'#c9b07a',{fine:1});K.box('mud',14+(i%4)*3.4,.03,(i>>2)*3-4,2.3,.07,1.9,['#d9a83c','#b5281f','#d8c48a','#b5281f'][i%4],{fine:1});}for(let i=0;i<3;i++){K.put('cyl','stone',-10-i*2.6,0,3,1.1,.25,1.1,'#8f8579');K.put('pot','mud',-10-i*2.6,.25,3,.6,.6,.6,'#8f7a66');}
  await rest();await K.build();
  const y=Y+18,c=[X-14,Z-20];strings(scene,[[[c[0]+4,Y+11,c[1]+4],[X-20,Y+9.6,Z+9],1.4],[[X+24,Y+13,Z-18],[X+25,Y+16,Z+12],3],[[X+25,Y+15,Z+18],[X-2,Y+5.4,Z+21],2]],.5);void y;await rest();
  await pigeons(scene,ctx,map,[[X-4,Z+2,9],[X+12,Z+2,6],[X-24,Z+22,6]],Y+.14);}
// pigeons: they walk and pick; whoever comes near sends the whole flock up for a round over the roofs
async function pigeons(scene,ctx,map,spots,Y){const n=GFX.lite?40:96,R=rng(5511),B=[];for(let i=0;i<n;i++){const s=spots[i%3?0:1+(i%2)],a=R()*6.28,q=Math.sqrt(R())*s[2];B.push({hx:s[0]+Math.cos(a)*q,hz:s[1]+Math.sin(a)*q,x:0,z:0,ry:R()*6.28,s,p:R()*6.28,f:0,t:0,k:.75+R()*.5});}for(const b of B){b.x=b.hx;b.z=b.hz;b.y=Y;}
  const body=mergeSoft([new THREE.SphereGeometry(.5,8,6).scale(.17,.17,.34).translate(0,.13,0),new THREE.SphereGeometry(.5,7,5).scale(.1,.11,.12).translate(0,.25,.14),new THREE.BoxGeometry(.09,.02,.18).translate(0,.13,-.22)]),wing=mergeSoft([new THREE.BoxGeometry(.26,.015,.16).translate(.13,0,0)]),C=['#7d8790','#6b757f','#9aa2a8','#5a636d','#c9cbcc'];
  const bm=inst(body,std('#ffffff',{surf:-1,flatShading:false}),B.map((b,i)=>({x:b.x,y:Y,z:b.z,c:C[i%5]})),false),wm=inst(wing,std('#ffffff',{surf:-1,side:THREE.DoubleSide}),B.flatMap((b,i)=>[0,1].map(()=>({x:b.x,y:Y,z:b.z,c:C[i%5]}))),false);bm.frustumCulled=wm.frustumCulled=false;scene.add(bm,wm);await rest();
  const T={x:0,y:0,z:0,ry:0,rx:0,rz:0,s:1,order:'YXZ'};let up=0;
  ctx.upd.push((t,dt,pl,env,cam)=>{const [cx,cz]=spots[0],far=!cam||Math.hypot(cam.position.x-cx,cam.position.z-cz)>260;bm.visible=wm.visible=!far;if(far)return;if(pl&&up<=0)for(const s of spots)if(Math.hypot(pl.pos.x-s[0],pl.pos.z-s[1])<s[2]*.7+1.5&&Math.abs(pl.pos.y-Y)<4){up=11;break;}up-=dt;
    for(let i=0;i<n;i++){const b=B[i],air=up>1.6+b.p*.25;b.f+=((air?1:0)-b.f)*Math.min(1,dt*(air?1.6+b.k:.9));if(b.f<.02){b.t-=dt;if(b.t<0){b.t=.5+Math.random()*2.5;b.v=Math.random()<.5?.35:0;b.ry+=(Math.random()-.5)*2;}b.x+=Math.sin(b.ry)*(b.v||0)*dt;b.z+=Math.cos(b.ry)*(b.v||0)*dt;if(Math.hypot(b.x-b.s[0],b.z-b.s[1])>b.s[2])b.ry=Math.atan2(b.s[0]-b.x,b.s[1]-b.z);b.hx=b.x;b.hz=b.z;T.x=b.x;T.y=Y;T.z=b.z;T.ry=b.ry;T.rx=b.v?0:Math.max(0,Math.sin(t*6+b.p))*.5;}
      else{const a=t*.62*b.k+b.p*.35,r=20+b.k*12,e=b.f*b.f*(3-2*b.f),x=mix(b.hx,cx+Math.cos(a)*r,e),z=mix(b.hz,cz+Math.sin(a)*r,e);T.ry=Math.atan2(x-b.x,z-b.z);T.x=b.x=x;T.z=b.z=z;T.y=Y+e*(13+b.k*8+Math.sin(t*1.3+b.p)*2);T.rx=-.15;}
      T.rz=0;T.s=1.15;setInst(bm,i,T);const fl=b.f>.02?Math.sin(t*22*b.k+b.p)*1:1.35;T.y+=.17;for(const e of [0,1]){const rx=T.rx,ry=T.ry;T.rx=0;T.ry=ry+(e?Math.PI:0);T.rz=b.f>.02?fl:-1.35;T.s=b.f>.02?1.25:.75;setInst(wm,i*2+e,T);T.rx=rx;T.ry=ry;}}
    bm.instanceMatrix.needsUpdate=wm.instanceMatrix.needsUpdate=true;});}
/* ---------- woods of the outer land ---------- */
export function woods(map,roads){const R=rng(77123),L=[],n=GFX.lite?1300:2700,pick=a=>a[R()*a.length|0],free=(x,z)=>roads.clear(x,z,3,1);
  for(let k=0;k<n*7&&L.length<n;k++){const x=(R()-.5)*4140,z=(R()-.5)*4140,r=Math.hypot(x,z);if(r<1245||r>2090)continue;const f=fbm(x*.012+3,z*.012),d=dry(x,z);if(f<.47&&R()<.86||d>.2)continue;const h=meshH(map,x,z);if(h<1.7||h>205)continue;if(Math.hypot(meshH(map,x+4,z)-h,meshH(map,x,z+4)-h)/4>1)continue;
    if(Math.hypot(x-SQ[0],z-SQ[1])<92||Math.hypot(x-ST[0],z-ST[1])<82||Math.hypot(x-TEA[0],z-TEA[1])<175||z>1250&&z<1325&&x>-30&&x<235||river(x,z)<34||!free(x,z)||x<-1330&&x>-1590&&Math.abs(z-420)<34)continue;
    if(z>1400&&x>-800&&x<640&&h<8)continue;L.push(h>95?{x,z,y:h,pine:1,c:pick(['#2f5a3e','#3c6a47','#4c7a55']),s:.9+R()*.8,fixed:1}:{x,z,y:h,c:pick(['#3f8a3d','#2f7a37','#56a044','#4a9440','#6aa84a']),s:.85+R()*.8,fixed:1});}
  // the sal forest of the plain, and single trees in the grass
  for(let k=0,m=0;k<6000&&m<(GFX.lite?260:620);k++){const x=-760+R()*1380,z=1440+R()*520,w=ss(-340,-430,x)+ss(380,440,x)*ss(1560,1500,z)+ss(1740,1800,z);if(R()>w*.8+.012||river(x,z)<40||!free(x,z)||Math.hypot(x-VIL[0],z-VIL[1])<70||Math.hypot(x,z)>2080)continue;const h=meshH(map,x,z);if(h<1.6||h>14)continue;m++;L.push({x,z,y:h,tall:R()<.75,c:pick(['#4a8a3c','#5a9a44','#3f7d38','#6aa04a']),s:.9+R()*.55,fixed:1});}
  return L;}

/* ---------- the land goes on beyond the last square of the map, coarse and hazy, as far as the mountains on the horizon ---------- */
function apron(scene,map){const H=SIZE/2-14,A=[-5400,-4300,-3500,-2950,-2560,-2300];for(let i=0;i<=44;i++)A.push(-H+i*H/22);A.push(2300,2560,2950,3500,4300,5400);const n=A.length,P=[],C=[],I=[],t=[0,0,0,0,0],lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),hy=(x,z)=>map.height(x,z);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=A[i],z=A[j],e=Math.max(Math.abs(x),Math.abs(z)),h=e<H-1?0:e<H+1?hy(x,z)-2.5:Math.max(2,hy(x,z)*mix(1,.75,ss(2300,4500,e)));P.push(x,h,z);if(e<H-1){C.push(0,0,0);continue;}t[3]=t[4]=0;map.color(x,z,h,.3,t,.2,.1);const s=ss(95,150,h)*.8;for(let k=0;k<3;k++)C.push(lin(mix(t[k]*.92,.88,s)));}
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){if(A[i]>=-H-1&&A[i+1]<=H+1&&A[j]>=-H-1&&A[j+1]<=H+1)continue;const a=j*n+i;I.push(a,a+n,a+1,a+n,a+n+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=false;scene.add(m);}

/* =====================================================================
   the great stupa
   ===================================================================== */
// the painted eyes over the dome: they look to all four sides
function eyesTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#d8a640';g.fillRect(0,0,256,256);g.fillStyle='#c18f2e';for(let i=0;i<9;i++)g.fillRect(0,i*30,256,2);g.fillStyle='#8f2f22';g.fillRect(0,0,256,14);g.fillRect(0,242,256,14);
  for(const s of [-1,1]){g.save();g.translate(128+s*58,128);g.scale(s,1);g.fillStyle='#f6f1e2';g.beginPath();g.moveTo(-42,8);g.bezierCurveTo(-22,-20,18,-24,46,-10);g.bezierCurveTo(26,20,-14,24,-42,8);g.fill();g.fillStyle='#2c5a94';g.beginPath();g.arc(2,-1,14,0,7);g.fill();g.fillStyle='#0d1420';g.beginPath();g.arc(2,-1,7,0,7);g.fill();
    g.strokeStyle='#14181f';g.lineWidth=7;g.beginPath();g.moveTo(-44,8);g.bezierCurveTo(-22,-24,18,-28,50,-12);g.stroke();g.strokeStyle='#a8321f';g.lineWidth=4;g.beginPath();g.moveTo(-40,-6);g.bezierCurveTo(-18,-36,20,-38,50,-24);g.stroke();g.strokeStyle='#2c4f86';g.lineWidth=11;g.beginPath();g.moveTo(-42,-32);g.bezierCurveTo(-14,-62,28,-58,56,-38);g.stroke();g.restore();}
  g.strokeStyle='#8f2f22';g.lineWidth=8;g.beginPath();g.arc(128,176,12,2.6,7.4);g.bezierCurveTo(136,200,124,214,128,226);g.stroke();g.fillStyle='#a8321f';g.beginPath();g.arc(128,76,8,0,7);g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
export async function greatStupa(scene,ctx,map){const [X,Z,Y]=ST,K=new Kit(scene,ctx,X,Z,2200),R=rng(4401),{plat}=ctx,wh='#efeadd',l=GFX.lite;K.at(X,Y,Z);
  const pv=add(scene,new THREE.CylinderGeometry(70,70,1,64),flags('#a99f8f',1.1),X,Y-.4,Z);pv.castShadow=false;plat.push({y:Y+.1,at:(x,z)=>Math.hypot(x-X,z-Z)<70?Y+.1:null});
  // three terraces with stepped corners, a flight of stairs on each side
  for(const [w,y,h] of [[58,0,2.4],[48,2.4,2.4],[38,4.8,2.2]]){for(const [a,b] of [[w,w*.7],[w*.7,w],[w*.86,w*.86]]){K.box('lime',0,y,0,a,h,b,wh,{solid:1});K.box('lime',0,y+h-.02,0,a+.5,.28,b+.5,'#dcd3c0');K.box('lime',0,y+h*.36,0,a+.12,.22,b+.12,'#d9a94a',{fine:1});}}
  for(let k=0;k<4;k++){K.at(X,Y,Z,k*Math.PI/2);for(const [z,y,h] of [[29,.1,2.55],[24,2.65,2.4],[19,5.05,2.2]]){stairs(K,plat,0,z+2.7,y,z+.1,y+h,4.4,'#d8d0c0');for(const e of [-1,1])K.box('lime',e*2.5,y-.1,z+1.3,.5,h+.35,2.8,wh);}for(const e of [-1,1]){keeper(K,e*3.6,0,32.4,1,1.25);}}
  await rest();const dome=new THREE.Mesh(lathe([[16.6,0],[16.6,1.1],[16,1.4],[16.15,3.2],[15.7,6],[14.4,8.8],[12.2,11.2],[9,13],[5,14.1],[0,14.4]],l?28:56),lime('#f1ede2',{flatShading:false,span:5,grain:.6,bump:.35}));dome.position.set(X,Y+7,Z);dome.castShadow=dome.receiveShadow=true;scene.add(dome);ctx.col.push([X,Z,16.7]);
  const band=new THREE.Mesh(new THREE.TorusGeometry(16.12,.22,6,l?28:56).rotateX(Math.PI/2),lime('#dba53c',{flatShading:false}));band.position.set(X,Y+10.6,Z);scene.add(band);
  K.at(X,Y,Z);for(let i=0;i<24;i++){const a=i/24*6.283;K.put('sph','lime',Math.sin(a)*15.85,Y*0+8.9+7*.18,Math.cos(a)*15.85,3.1,2.4,.6,'#dda93f',{ry:a});}
  K.box('lime',0,21,0,8,.7,8,wh);K.box('brass',0,21.7,0,6.8,5.4,6.8,'#cf9d3c');K.box('brass',0,27,0,7.6,.45,7.6,'#a8382a');
  {const q=[],pl=new THREE.PlaneGeometry(6.8,5.4),m=new THREE.MeshStandardMaterial({map:eyesTex(),roughness:.7});for(let k=0;k<4;k++){const a=k*Math.PI/2,e=new THREE.Mesh(pl,m);e.position.set(X+Math.sin(a)*3.43,Y+24.4,Z+Math.cos(a)*3.43);e.rotation.y=a;q.push(e);}scene.add(...q);}
  for(let i=0;i<13;i++){const w=6.6*(1-i/13*.8);K.box('brass',0,27.45+i*.72,0,w,.55,w,'#d9ab45');K.box('brass',0,27.98+i*.72,0,w*.9,.22,w*.9,'#b17f2a');}
  K.put('cyl','gold',0,36.9,0,3.4,.35,3.4);K.put('cyl','cloth',0,36.3,0,3.2,.7,3.2,'#d08a2e');K.put('cone','gold',0,37.2,0,1.8,1.6,1.8);K.put('sph','gold',0,38.6,0,.9,.9,.9);K.put('cone','gold',0,39.2,0,.4,2,.4);await rest();
  // the ring of prayer wheels; walking past sets them turning
  const W=[],N=l?32:48,q0=38.6;for(let i=0;i<N;i++){const a=(i+.5)/N*6.283,b=((a+Math.PI/4)%(Math.PI/2))-Math.PI/4;if(Math.abs(b)<.1)continue;const len=6.283*q0/N;K.at(X+Math.sin(a)*q0,Y+.08,Z+Math.cos(a)*q0,a);K.box('lime',0,0,0,len+.05,.85,.9,wh,{solid:1});K.box('stone',0,.85,0,len+.1,.1,1.05,'#a49a8a');K.box('slate',0,2.05,0,len+.15,.16,1.5,'#8f8a84');K.box('lime',0,.95,-.36,len,1.1,.14,'#c98f3a',{});K.box('wood',len/2,.95,.36,.16,1.1,.16,'#8c3b2a');
    for(let j=0;j<4;j++){const u=(j-1.5)*len/4;W.push({x:X+Math.sin(a)*(q0+.12)+Math.cos(a)*u,z:Z+Math.cos(a)*(q0+.12)-Math.sin(a)*u,y:Y+1.5,ry:R()*6,v:0,s:1,c:(i+j)%3?'#d19a38':'#b4532e'});}ctx.walls3.push([K.f[0],K.f[2],len/2,.45,a,Y+.9,Y+2.2]);}
  {const p=[[new THREE.CylinderGeometry(.27,.27,.72,10),0,0,0,0,0,0],[new THREE.CylinderGeometry(.31,.31,.07,10),0,.34,0,0,0,0],[new THREE.CylinderGeometry(.31,.31,.07,10),0,-.34,0,0,0,0]];for(let i=0;i<5;i++){const a=i/5*6.283;p.push([new THREE.BoxGeometry(.1,.4,.05),Math.sin(a)*.275,0,Math.cos(a)*.275,0,a,0]);}
    const wm=inst(merge(p),std('#ffffff',{metalness:.55,roughness:.38,surf:-1}),W,false);scene.add(wm);ctx.upd.push((t,dt,pl)=>{if(!pl||Math.abs(Math.hypot(pl.pos.x-X,pl.pos.z-Z)-q0)>30&&!W.on)return;W.on=0;for(let i=0;i<W.length;i++){const w=W[i];if(Math.abs(pl.pos.x-w.x)+Math.abs(pl.pos.z-w.z)<2.3)w.v=Math.min(7,w.v+dt*(3+(pl.speed||0)*3));if(w.v>.02){W.on=1;w.v*=Math.exp(-dt*.3);w.ry-=w.v*dt;setInst(wm,i,w);wm.instanceMatrix.needsUpdate=true;}}});}
  await rest();
  // houses all round, shops on the ground floor
  const roofs=[],HN=32;for(let i=0;i<HN;i++){const a=(i+.5)/HN*6.283;if(Math.abs(Math.sin(a))<.17)continue;K.at(X+Math.sin(a)*61,Y+.08,Z+Math.cos(a)*61,a+Math.PI);const w=10.6,nf=3+(R()*2|0),h=house(K,R,0,0,0,w,8.4,nf,{flat:1,shop:1,plain:1,wall:['#e6d9bd','#d8a98a','#e9e2d2','#c9b48a','#d9c39a','#b9c3b4','#e2c98f'][i%7]});if(i%2===0)roofs.push([X+Math.sin(a)*57.5,Y+h+1,Z+Math.cos(a)*57.5]);K.box('wood',-w*.3,h,-2,.1,3.2,.1,'#6b5440',{fine:1});if(i%5===0)await rest();}
  // butter lamps along the first terrace and in front of the wheels; they glow after dark
  const fl=[];K.at(X,Y,Z);for(let s=0;s<4;s++)for(let i=0;i<22;i++){const a=s*Math.PI/2,u=(i-10.5)*.86;if(Math.abs(u)<3)continue;const x=Math.sin(a)*28.4+Math.cos(a)*u,z=Math.cos(a)*28.4-Math.sin(a)*u;K.put('tap','brass',x,2.62,z,.24,.2,.24,'#c9983a',{rx:Math.PI,fine:1});fl.push(X+x,Y+2.95,Z+z);}
  glow();const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fl,3));const fm=new THREE.PointsMaterial({map:glow(),size:.9,color:0xffc070,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),fp=new THREE.Points(fg,fm);fp.visible=false;scene.add(fp);let nk=0;ctx.night.push(k=>{nk=k;fp.visible=k>.03;});ctx.upd.push(t=>{if(nk>.03)fm.opacity=nk*(.75+.2*Math.sin(t*9)*Math.sin(t*5.3));});
  await rest();await K.build();const top=[X,Y+36.6,Z];strings(scene,[...roofs.map(p=>[top,p,6]),...[[29,20],[29,-20],[-29,20],[-29,-20],[20,29],[20,-29],[-20,29],[-20,-29]].map(([a,b])=>[[X,Y+27,Z],[X+a,Y+3.6,Z+b],2.5])]);}

/* =====================================================================
   Mustang: the walled white town, the red monastery, caves in the fluted cliff, chortens, the airstrip
   ===================================================================== */
function chorten(K,x,y,z,s,c='#b5573c'){const w='#ece5d6';K.box('mud',x,y,z,3.6*s,1.1*s,3.6*s,w,{solid:1});for(let i=0;i<5;i++)K.box('mud',x+(i-2)*.72*s,y+.12*s,z,.36*s,.9*s,3.64*s,[c,'#5d6a74','#c79a4c'][i%3],{fine:1});K.box('mud',x,y+1.1*s,z,2.9*s,.7*s,2.9*s,c);K.box('mud',x,y+1.8*s,z,2.2*s,.5*s,2.2*s,w);K.put('sph','mud',x,y+2*s,z,2.1*s,2.3*s,2.1*s,w);K.box('mud',x,y+4.1*s,z,.7*s,.6*s,.7*s,'#c79a4c');K.put('cone','mud',x,y+4.7*s,z,.7*s,1.9*s,.7*s,c);K.put('sph','gold',x,y+6.5*s,z,.35*s,.35*s,.35*s);}
function white(K,R,x,y,z,w,d,h,c='#ebe4d4',o={}){K.box('mud',x,y-1.5,z,w,h+1.5,d,c,{solid:1});K.box('thatch',x,y+h,z,w+.3,.45,d+.3,o.red?'#5a2a22':'#6b5038');K.box('mud',x,y+h+.44,z,w-.7,.06,d-.7,'#b59a72');const nf=Math.max(1,Math.round(h/2.7));for(let f=0;f<nf;f++)for(const e of [0,1,2,3]){const W=e%2?d:w,D=e%2?w:d,a=e*Math.PI/2,n=Math.max(1,Math.round(W/3.1)),S=Math.sin(a),C=Math.cos(a);for(let i=0;i<n;i++){if(!f&&R()<.45)continue;const u=(i-(n-1)/2)*W/n,v=D/2+.03,X=x+S*v+C*u,Zz=z+C*v-S*u,yy=y+f*h/nf+.85;K.box('mud',X,yy-.12,Zz,1.15,1.35,.12,'#2b2320',{ry:a,fine:1});K.box('glass',X+S*.05,yy,Zz+C*.05,.66,.95,.1,'#3a2c22',{ry:a,fine:1});K.box('wood',X+S*.1,yy+1.2,Zz+C*.1,1.35,.16,.32,'#a1452f',{ry:a,fine:1});}}}
export async function mustang(scene,ctx,map){const [X,Z,Y]=MU,K=new Kit(scene,ctx,X,Z,2000),R=rng(31337),{plat}=ctx,l=GFX.lite,w='#ece5d6';K.at(0,0,0);const x0=-1250,x1=-1130,z0=-948,z1=-806;
  // the wall with its towers and the gate
  const wall=(a,b,c,d)=>{const lx=Math.abs(c-a),lz=Math.abs(d-b);K.box('mud',(a+c)/2,Y-1,(b+d)/2,lx+1.6,6.6,lz+1.6,w,{solid:1});K.box('mud',(a+c)/2,Y+5.6,(b+d)/2,lx+1.8,.5,lz+1.8,'#a5523c');};
  wall(x0,z0,x1,z0);wall(x0,z0,x0,z1);wall(x1,z0,x1,z1);wall(x0,z1,-1194,z1);wall(-1186,z1,x1,z1);for(const [a,b] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1],[x0,-877],[x1,-877],[-1190,z0]]){K.box('mud',a,Y-1,b,6.4,9,6.4,w,{solid:1});K.box('mud',a,Y+8,b,6.8,.6,6.8,'#a5523c');}
  for(const e of [-1,1])K.box('mud',-1190+e*4.4,Y-1,z1,3.4,8.4,4.6,w,{solid:1});K.box('mud',-1190,Y+5,z1,12.4,3,4.8,'#a5523c');K.box('mud',-1190,Y+8,z1,9,2.2,4.2,w);K.box('brass',-1190,Y+10.2,z1,3,.5,3,'#c9983a');K.put('cone','gold',-1190,Y+10.7,z1,.8,1.8,.8);for(let i=0;i<4;i++)K.box('wood',-1190+(i-1.5)*1.3,Y+5.3,z1+2.45,.9,1.5,.12,PADDLE[i],{fine:1});await rest();
  // houses close together, flat roofs with firewood stacked along the edge
  for(let i=0;i<8;i++)for(let j=0;j<9;j++){const x=x0+12+i*13.8,z=z0+12+j*14.8;if(Math.abs(x+1190)<6.5&&j>3||i>2&&i<6&&j>1&&j<5||R()<.07)continue;const h=[3.2,5.6,5.6,8][R()*4|0];white(K,R,x+(R()-.5)*1.6,Y,z+(R()-.5)*1.6,8.6+R()*2.4,8.8+R()*2.8,h,['#ebe4d4','#e4dac6','#efe9dc','#d9c4a0'][R()*4|0]);if(R()<.5)K.box('wood',x+3,Y+h,z+3,.09,3.4,.09,'#6b5440',{fine:1});if(j%4===3&&!i)await rest();}
  white(K,R,-1206,Y,-908,20,15,13,'#efe9dc');white(K,R,-1176,Y,-906,16,20,10.5,'#8f3b2d',{red:1});K.box('mud',-1176,Y+8.6,-906,16.2,.9,20.2,'#e8dcc4');K.box('brass',-1176,Y+10.9,-906,5,1.6,5,'#c9983a');K.put('roof','gold',-1176,Y+12.4,-906,6.6,2,6.6);K.put('cone','gold',-1176,Y+14.2,-906,.5,1.6,.5);await rest();
  // the monastery below the cliff
  {const x=-1158,z=-1016;white(K,R,x,Y,z,26,15,8.5,'#933d2e',{red:1});white(K,R,x-3,Y+8.5,z-2,14,10,5.5,'#933d2e',{red:1});K.box('mud',x,Y+7,z,26.2,.8,15.2,'#e8dcc4');K.put('roof','gold',x-3,Y+14.4,z-2,7,2.4,7);K.put('cone','gold',x-3,Y+16.6,z-2,.5,1.8,.5);for(const e of [-1,1])K.put('cyl','brass',x+e*8,Y+8.9,z+6,1,1.7,1,'#c9983a');K.box('stone',x,Y,z+9.4,7,.5,4,'#a49a8a');for(let i=0;i<4;i++)K.put('cyl','wood',x+(i-1.5)*2.1,Y+.4,z+8.6,.34,3.4,.34,'#a1452f');K.box('wood',x,Y+3.8,z+8.4,8.4,.5,2.4,'#7a3626');}
  for(let i=0;i<8;i++)chorten(K,-1216-i*7.4,Y-.1,-792+Math.sin(i*2.1)*2,i===3?1.7:1+(i%3)*.12,['#b5573c','#5d6a74','#c79a4c'][i%3]);for(const [x,z] of [[-1140,-988],[-1196,-1000],[-1132,-782]])chorten(K,x,meshH(map,x,z)-.1,z,1.25);
  K.box('rock',-1166,Y-.4,-781,26,1.7,1.6,'#a59478',{solid:1});for(let i=0;i<20;i++)K.box('rock',-1178+i*1.25,Y+1.3,-781,.9,.6,.3,['#8d8172','#b5573c','#a59478','#d8cdb6'][i%4],{rx:-.2,fine:1});await rest();
  /* the cliff: columns of clay in bands of ochre and red, with rooms dug into it */
  const face=(x,v)=>{const f=1-Math.abs(Math.sin(x*.29+Math.sin(x*.11)*1.7)),g=1-Math.abs(Math.sin(x*.83+2));return cliffZ(x)+1.6+f*f*4.2*(.45+.55*v)+g*1.1*(1-v)+(1-v)*(1-v)*4.5-v*1.4;},hi=x=>75+7*fbm(x*.09,3)+3.5*Math.sin(x*.29+Math.sin(x*.11)*1.7);
  {const nu=l?110:250,nv=l?14:26,P=[],C=[],I=[],a=-1338,b=-1088,pal=['#c98d52','#b2603c','#d9bd8a','#a8543a','#cfa268','#e0cba2','#9c4c36'].map(c=>new THREE.Color(c));for(let j=0;j<=nv+1;j++)for(let i=0;i<=nu;i++){const x=mix(a,b,i/nu),v=Math.min(1,j/nv),h=hi(x),y=j===0?-3:v*h,z=j>nv?cliffZ(x)-15:face(x,v);P.push(x,Y+(j>nv?h-2.5:y),z);const s=y*.13+fbm(x*.02,y*.03)*3,k=Math.floor(s),c=pal[((k%7)+7)%7].clone().lerp(pal[(((k+1)%7)+7)%7],ss(.55,1,s-k)),d=.72+.34*(1-Math.abs(Math.sin(x*.29+Math.sin(x*.11)*1.7)));C.push(c.r*d,c.g*d,c.b*d);}
    for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i;I.push(q,q+1,q+nu+1,q+1,q+nu+2,q+nu+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,std('#ffffff',{vertexColors:true,surf:LAYER.rock,span:5,grain:.8,bump:1.4,flatShading:false,side:THREE.DoubleSide,dry:true}));m.castShadow=m.receiveShadow=true;scene.add(m);
    for(let x=a+4;x<b;x+=6)ctx.walls3.push([x,cliffZ(x)-5,3.1,7.4,0,Y-8,Y+70]);}
  await rest();
  const hole=(x,y,s,door)=>{const v=y/hi(x),z=face(x,v);K.box('mud',x,Y+y-.2,z-.5,1.5*s,(door?2.3:1.5)*s,1.5,'#d8c096',{fine:1});K.box('glass',x,Y+y,z-.35,.95*s,(door?1.85:1)*s,1.35,'#1d1410');return z;};
  for(let i=0;i<(l?26:54);i++){const x=-1318+R()*205,y=[9,15,15.5,22,22.5,29,36][R()*7|0]+R()*1.5;hole(x,y,.8+R()*.6,R()<.5);}
  map.ladders=[];for(const [x,y] of [[-1262,7.2],[-1226,8.4],[-1196,6.8]]){const v=y/hi(x),z=face(x,v)+.4;for(const e of [-1.6,0,1.6])hole(x+e*1.9,y+.1,1.1,1);K.box('wood',x,Y+y-.25,z+1.2,9,.22,2.6,'#8a6a4a');slab(plat,x,z+1.1,4.5,1.35,0,Y+y-.03);for(const e of [-4.3,-1.5,4.3])K.put('cyl','wood',x+e,Y-.5,z+2.3,.22,y+.4,.22,'#6b5038');for(const e of [-4.3,4.3])K.box('wood',x+e*.99,Y+y,z+2.3,.1,1,.1,'#6b5038');K.box('wood',x+1.6,Y+y+.95,z+2.42,5.6,.08,.08,'#6b5038');
    const lx=x-3,lz=z+2.75;for(const e of [-.3,.3])K.box('wood',lx+e,Y-.2,lz,.09,y+1.3,.1,'#7a5c3e');for(let k=0;k<y/.38+2;k++)K.box('wood',lx,Y+.2+k*.38,lz,.62,.06,.09,'#8a6a4a',{fine:1});map.ladders.push({x:lx,z:lz-.1,y0:Y-1,y1:Y+y+.3,dx:0,dz:-1});}
  await rest();
  // the landing strip on the terrace, a stone hut, a wind sock, a plane that can be flown
  const st=add(scene,new THREE.BoxGeometry(12,.3,150),std('#6d6a66',{surf:LAYER.asphalt,span:2.3,grain:1,dry:true}),-1262,Y-.05,-696);st.castShadow=false;for(let i=0;i<9;i++)K.box('soft',-1262,Y+.1,-762+i*16.5,.5,.02,7,'#d8d3c6',{fine:1});for(const e of [-1,1])for(let i=0;i<5;i++)K.box('soft',-1262+(i-2)*2,Y+.1,-696+e*70,.9,.02,6,'#d8d3c6',{fine:1});
  white(K,R,-1240,Y,-690,8,14,3.4,'#a59478');K.put('cyl','iron',-1246,Y,-640,.14,6,.14,'#d8d3c6');K.put('tap','cloth',-1245,Y+5.4,-640,.8,2.4,.8,'#e0672f',{rz:1.35});
  (ctx.park??=[]).push(['plane',-1262,-752,0,'#2d5a8c'],['jeep',-1183,-776,1.2,'#7a5b3a'],['moto',-1200,-640,.4,'#a8402f'],['jeep',-1366,430,0,'#3f6a4c'],['moto',938,1050,2.4,'#2f3b52'],['jeep',1010,1046,0,'#b8352c'],['moto',1206,762,1,'#a8402f'],['jeep',6,1302,1.5,'#d9a83c'],['jeep',-20,1500,1.3,'#4a6a4c']);
  // braids of water in the gravel, white where the river falls into the gorge
  {const P=[],C=[],I=[],ribbon=(f,wd,za,zb)=>{let b=-1;for(let z=za;z<=zb;z+=9){const c=kx(z)+f(z),n=P.length/3,ww=wd*(.7+.5*Math.sin(z*.05+wd)),fall=ss(-590,-520,z)*ss(-250,-320,z);for(const e of [-1,0,1]){const x=c+e*ww/2;P.push(x,Math.max(meshH(map,x,z),meshH(map,c,z)-.3)+.22,z);const k=fall*(.6+.4*Math.sin(z*1.7+e*2));C.push(mix(.22,.8,k),mix(.3,.85,k),mix(.33,.88,k));}if(b>=0)I.push(b,b+3,b+1,b+1,b+3,b+4,b+1,b+4,b+2,b+2,b+4,b+5);b=n;}};
    ribbon(z=>26*Math.sin(z*.019),9,-2100,-560);ribbon(z=>-34*Math.sin(z*.013+1),7,-2100,-580);ribbon(z=>44*Math.sin(z*.016+3.4),5,-1700,-640);ribbon(z=>2*Math.sin(z*.05),13,-575,-262);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,std('#ffffff',{vertexColors:true,roughness:.14,surf:-1,flatShading:false,side:THREE.DoubleSide,dry:true}));m.receiveShadow=true;scene.add(m);}
  await rest();await K.build();strings(scene,[[[-1190,Y+12,z1],[-1216,Y+6,-792],2],[[-1190,Y+12,z1],[-1160,Y+3,-784],2],[[-1161,Y+16.5,-1018],[-1196,Y+7,-1000],2.5],[[-1161,Y+16.5,-1018],[-1140,Y+7,-988],2],[[-1206,Y+14.6,-908],[-1176,Y+15,-906],1.5],[[-1206,Y+14.6,-908],[-1236,Y+7,-930],2]],.55);}
export async function wide(scene,ctx,map){const t0=performance.now();apron(scene,map);for(const f of [royal,greatStupa,mustang]){await rest();await f(scene,ctx,map);}}
