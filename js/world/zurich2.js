import {rest} from './slice.js?v=24';
import * as THREE from 'three';
import {GFX,SEASON,ss,mix,hash,fbm,ridge,meshH,lin,paint,paint2,shade,polyDist,lineDist} from './common.js?v=24';
import {draped} from './nature.js?v=24';
import {bridges} from './bridges.js?v=24';
// The land around the first map of Zürich: everything further out than OLD metres. The campus on the Hönggerberg, the new quarter in the
// west, the airport, the lake of Lucerne with its peak, the viaduct in the mountains and the farmland between them.
// This file holds the land itself, its roads, woods and villages; what is built there stands in zurich3.js.
export const OLD=1240;
export const HG=[-1500,-560,50],ZW=[-1420,-60,14],AP=[1620,-150,26],VD=[-1200,800,80],PK=[-1893,668,205],PA=[-1722,470,9];
export const LK=[[-1560,340],[-1590,420],[-1640,560],[-1720,760],[-1760,940]],LKW=[26,72,108,112,50],RV=[[-1560,340],[-1660,300],[-1800,275],[-2260,255]],RW=20;
export const rz=x=>-860+Math.sin(x*.004)*45;const toess=z=>-3+(z-25)*.35+Math.sin(z*.03)*6;
export const box=(x,z,cx,cz,hx,hz)=>{const a=Math.abs(x-cx)-hx,b=Math.abs(z-cz)-hz;return Math.hypot(a>0?a:0,b>0?b:0);};
// metres from the water's edge of the Lucerne lake and its river; negative on the water
export const wet=(x,z)=>{if(x>-1360||z<120||z>1200)return 999;const L=polyDist(x,z,LK,LKW),d=(L.e-1)*mix(LKW[L.i],LKW[L.i+1],L.t);return Math.min(d,lineDist(x,z,RV)-RW);};
const LOBBY=[[-1601,290],[-1722,322]];
export function land(x,z,h){const R2=x*x+z*z;if(R2<OLD*OLD)return h;const R=Math.sqrt(R2),far=Math.max(Math.abs(x),Math.abs(z)),w=ss(OLD,OLD+80,R),rh=ss(44,130,Math.abs(z-rz(x)))*(z<-700?ss(18,110,Math.abs(x-toess(z))):1);
  // rolling farmland, and a rim of higher wooded hills at the edge of the world
  if(z<700){const k=ss(OLD,1500,R)*ss(700,480,z)*rh;h+=k*(fbm(x*.0046+11,z*.0046-3)*46-13+ss(1780,2150,far)*(34+fbm(x*.006+2,z*.006+8)*90));h=mix(h,Math.max(h,4.5),k);
    // the small river in the north runs in a shallow valley
    if(z<-920){const q=Math.abs(x-toess(z));if(q<270){const b=q<4?-3.6:q<17?-3.6+(q-4)*.5:2.9+(q-17)*.15;h=mix(h,q<17?b:Math.min(h,b),w*ss(-920,-990,z)*ss(270,80,q));}}}
  let d;
  if(z<-250&&x<-1150){d=box(x,z,HG[0],HG[1],168,125);if(d<150)h=mix(h,HG[2],ss(150,4,d)*w);}
  if(z>-380&&z<250&&x<-1200){d=box(x,z,ZW[0],ZW[1],128,182);if(d<85)h=mix(h,ZW[2],ss(85,4,d)*w);}
  if(x>1240&&z<520){d=box(x,z,AP[0],AP[1],215,520);if(d<120)h=mix(h,AP[2],ss(120,5,d)*w*ss(36,70,Math.abs(z-rz(x))));}
  if(x<-1330&&z>100&&z<1200){d=wet(x,z);
    // the peak above the lake, and the ramp of the rack railway cut into it
    const p=Math.hypot(x-PK[0],z-PK[1]);if(p<270){const q=Math.max(0,1-p/270);h=Math.max(h,8+PK[2]*Math.pow(q,1.12)*(.66+.62*ridge(x*.013,z*.013,4)));h=mix(h,PK[2]-.4,ss(34,15,p));}
    if(d<240){h=mix(Math.min(h,2.4+Math.max(0,d-9)*.34),h,ss(26,240,d));if(d<9)h=mix(h,-6,ss(1.5,-13,d));}
    const T=box(x,z,-1650,232,112,30);if(T<120&&d>1)h=mix(h,2.9,ss(120,3,T)*ss(1,7,d));
    for(const [a,b] of LOBBY){const q=Math.hypot(x-a,z-b);if(q<16&&d>-2)h=mix(h,2.5,ss(16,6,q));}
    const dx=PK[0]-PA[0],dz=PK[1]-PA[1],l2=dx*dx+dz*dz,t=((x-PA[0])*dx+(z-PA[1])*dz)/l2;if(t>-.05&&t<1){const q=Math.abs((x-PA[0])*dz-(z-PA[1])*dx)/Math.sqrt(l2);h=Math.max(h,mix(PA[2],PK[2],Math.max(0,t))-1.2-Math.max(0,q-6)*(.72+.5*fbm(x*.03,z*.03))-Math.max(0,q-90)*.8);if(q<30)h=mix(h,mix(PA[2],PK[2],Math.max(0,t))-.9,ss(30,7,q));}}
  if(x>-1440&&x<-960&&z>560&&z<1040){const u=x-VD[0],v=z-VD[1],r=Math.hypot(u,v*.85);if(r<205){const p=33+fbm(x*.03,z*.03)*5+48*ss(-58,-114,u)+40*ss(-118,-138,u)+96*ss(79,95,u)*(.82+.4*ridge(x*.02,z*.02,3));h=mix(h,p,ss(205,140,r)*w);}}
  return h;}
// the paint on it: lawns, paved ground, meadows round the runway
export function tint(o,x,z,h,sl){
  // bare rock on the steep banks of the Rhine and wherever new land is too steep for grass
  if(sl>.7&&(z<-700&&z>-1000&&Math.abs(z-rz(x))<64||x*x+z*z>OLD*OLD)){paint2(o,'#9a9181','#6f685c',fbm(x*.19,z*.19+h*.24,3),ss(.7,1.15,sl)*ss(130,60,h));}
  if(x*x+z*z<OLD*OLD)return;const n=fbm(x*.08,z*.08);let d;
  if(z<-250&&x<-1150&&(d=box(x,z,HG[0],HG[1],166,123))<30){const k=ss(30,0,d);o[3]*=1-k;paint2(o,'#86ab58','#76994c',n,k);if(box(x,z,-1448,-560,34,30)<2||box(x,z,-1500,-560,12,120)<1)paint(o,'#a8a196',.9);}
  else if(z>-380&&z<250&&x<-1200&&(d=box(x,z,ZW[0],ZW[1],128,182))<26){const k=ss(26,0,d);o[3]*=1-k;paint2(o,'#98948b','#858178',n,k*.95);}
  else if(x>1240&&z<520&&(d=box(x,z,AP[0],AP[1],215,520))<60){const k=ss(60,0,d);o[3]*=1-k;paint2(o,'#8fae5c','#a3b565',n,k);if(x<1650&&box(x,z,1530,-150,120,190)<4)paint(o,'#9b9890',.95);}
  else if(x<-1330&&z>100&&z<1200){d=wet(x,z);if(d<26){o[3]*=ss(8,26,d);if(d<7)paint(o,'#a59a82',ss(7,2,d)*.8);}if(box(x,z,-1650,240,108,22)<4&&d>0){o[3]=0;paint2(o,'#a39a8b','#8e8679',n,.92);}}
  if(x>-1440&&x<-960&&z>600&&z<1000&&Math.hypot(x-VD[0],z-VD[1])<150&&sl<.3){const s=Math.abs(x-VD[0]-14-Math.sin(z*.05)*9);o[3]*=.2;paint2(o,'#b7b1a2','#8f897c',n,ss(9,3,s)*.85);}
}
// numbers of its own, so that nothing on the old map moves
const own=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/* ---------- roads ---------- */
export const VILL=[[-950,-1340],[-250,-1500],[430,-1530],[1010,-1330],[1480,510],[-1860,-60],[-1130,400],[-1760,-1150]];
let R2=null;export const net=()=>R2;
export async function farRoads(scene,ctx,map,roads){const r=R2=draped(map),W=5,G='#8c8780',C=[],A=async(p,w=W,o)=>{C.push(r.add(p,w,G,o));await rest();};
  await A([[-640,-120],[-830,-95],[-1040,-70],[-1245,-42],[-1420,-40],[-1545,-42],[-1572,-160],[-1590,-300],[-1545,-400],[-1500,-455],[-1500,-560],[-1500,-660],[-1470,-745],[-1440,-820],[-1420,-920],[-1270,-1130],[-950,-1340]]);
  await A([[-950,-1340],[-720,-1440],[-500,-1470],[-250,-1500],[80,-1560],[430,-1530],[720,-1420],[1010,-1330]]);
  // over the upper Rhine on a bridge of its own: the river lies higher than the sea there
  const X=1110,D=46,zm=rz(X),ya=meshH(map,X,zm-D),yb=meshH(map,X,zm+D),deck=(x,z)=>{const q=(z-zm)/D;return Math.abs(x-X)<14&&q>-1&&q<1?mix(ya,yb,(q+1)/2):meshH(map,x,z);};r.deck={x:X,z:zm,ya,yb,D};
  await A([[1010,-1330],[1060,-1180],[1110,-1040],[1110,-985]]);await A([[1110,-985],[1110,-940],[1110,-870],[1110,-825]],W,{on:deck});await A([[1110,-825],[1112,-760],[1180,-620],[1330,-480],[1412,-330],[1412,-150]]);
  await A([[860,-120],[1040,-110],[1230,-150],[1412,-150]]);await A([[1412,-150],[1410,60],[1430,300],[1480,510]]);await A([[680,260],[900,350],[1200,430],[1480,510]]);
  await A([[-700,380],[-900,410],[-1130,400],[-1330,310],[-1480,232],[-1560,222],[-1700,222],[-1766,222],[-1772,340],[-1756,400],[-1738,452]]);
  await A([[-1766,222],[-1850,130],[-1860,-60],[-1740,-120],[-1572,-160]]);await A([[-1130,400],[-1190,520],[-1235,650],[-1215,760],[-1212,880]],4);
  await A([[-1500,-660],[-1620,-760],[-1700,-810],[-1740,-900],[-1760,-1150],[-1500,-1290],[-1200,-1370],[-950,-1340]],4);
  await A([[-1420,-40],[-1420,112]],4.4);await A([[-1441,-573],[-1500,-573]],4);await A([[-1293,-160],[-1268,-150],[-1248,-110],[-1245,-42]],4.6);await A([[-1562,-160],[-1574,-160]],4.6);
  const old=map.road;r.build(scene);await rest();bridges(scene,ctx,map,r);const add=map.road;map.road=(x,z)=>x*x+z*z<360000?old(x,z):Math.max(old(x,z),add(x,z));for(const c of r.curves)if(c.on)c.yf=c.on;
  roads.curves.push(...r.curves);return C;}
/* ---------- woods, orchards, parks ---------- */
export const FARMS=[];
const shut=(x,z)=>box(x,z,HG[0],HG[1],160,118)<6||box(x,z,ZW[0],ZW[1],130,182)<6||box(x,z,AP[0],AP[1],216,522)<14||wet(x,z)<8||box(x,z,-1650,238,112,36)<4||box(x,z,-1420,-160,150,9)<2||Math.hypot(x-PK[0],z-PK[1])<34||Math.hypot(x-VD[0],z-VD[1])<118;
const track=(x,z)=>x<-1690&&lineDist(x,z,[[PA[0],PA[1]],[PK[0],PK[1]]])<9;
export async function woods(map){const D=own(60271),out=[],lite=GFX.lite,N=lite?1300:3400,S=map.size*.985,P=['#2f5a3e','#3c6a47','#4c7a55','#2b4f38'],B=['#7da557','#6a9850','#8cb262','#9fb85a','#5f8f45'],put=(x,z,o)=>out.push({x,z,y:meshH(map,x,z)-.1,fixed:1,...o});
  // farms: the house, its orchard in rows, a lime tree by the door
  for(let k=0;k<900&&FARMS.length<(lite?12:22);k++){const x=(D()-.5)*S*.93,z=(D()-.5)*S*.93;if(Math.hypot(x,z)<OLD+40||z>640||shut(x,z))continue;const h=meshH(map,x,z),sl=Math.hypot(meshH(map,x+14,z)-meshH(map,x-14,z),meshH(map,x,z+14)-meshH(map,x,z-14))/28;if(h<5||h>75||sl>.2||FARMS.some(f=>Math.hypot(f.x-x,f.z-z)<170)||VILL.some(v=>Math.hypot(v[0]-x,v[1]-z)<120)||!R2.clear(x,z,20))continue;
    const ry=D()*6.28,f={x,z,ry,k:D()};FARMS.push(f);const c=Math.cos(ry),s=Math.sin(ry);for(let i=0;i<4;i++)for(let j=0;j<5;j++){const u=24+i*8.5,v=-17+j*8.5,a=x+c*u+s*v,b=z-s*u+c*v;if(R2.clear(a,b,3)&&D()<.92&&meshH(map,a,b)>2)put(a,b,{s:.62+D()*.16,c:B[(i+j)%5]});}put(x-c*15+s*9,z+s*15+c*9,{s:1.5,c:'#6f9c4c'});}
  await rest();
  for(let k=0;k<N*9&&out.length<N;k++){if(k%400===0)await rest();const x=(D()-.5)*S,z=(D()-.5)*S,e=D(),q=D(),t=D();if(x*x+z*z<OLD*OLD)continue;const f=fbm(x*.012+7,z*.012);if(f<.545&&e>.045||shut(x,z)||track(x,z))continue;const h=map.height(x,z);if(h<2||h>158)continue;const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;if(sl>1.1||!R2.clear(x,z,2.6)||FARMS.some(a=>Math.abs(a.x-x)<30&&Math.abs(a.z-z)<30)||VILL.some(v=>Math.hypot(v[0]-x,v[1]-z)<58))continue;
    put(x,z,f>.55||h>60?{pine:t<.72,c:P[q*4|0],s:(.8+q)*1.15}:{tall:t<.12,c:B[q*5|0],s:(.8+q)*1.05});}
  // the square and the lawns of the campus, the streets of the new quarter
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)put(-1470+i*14,-578+j*17,{s:.85+D()*.2,c:B[(i+j)%5],up:.5});for(let i=0;i<9;i++)put(-1489,-655+i*21,{s:.85+D()*.15,c:B[i%5],up:.6});
  for(let i=0;i<22;i++)put(-1540+i*11.5,-48.5,{s:.72,c:B[i%5],up:1.1});for(let i=0;i<9;i++)put(-1428,-15+i*13,{s:.7,c:B[i%5],up:1.1});for(let i=0;i<17;i++)put(-1748+i*12,262.5,{s:.62,c:B[i%3],up:.9});
  return out;}
/* ---------- villages ---------- */
export function homes(map,wide){const D=own(7177),out=[],pick=a=>a[D()*a.length|0],body=['#e9e1d0','#e2d6be','#ece7da','#dfcaa6','#d2c0a2','#cccdc2','#dcc09c','#e6d5b8'],roof=['#9d5a42','#8b4d3d','#746f6b','#6e5040','#a4624a'];
  for(const [cx,cz] of VILL)for(let k=0,n=0;k<260&&n<(GFX.lite?10:15);k++){const a=D()*6.28,d=10+D()*56,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,h=map.height(x,z);if(h<2||shut(x,z)||!R2.clear(x,z,5.6)||out.some(b=>Math.hypot(b.x-x,b.z-z)<12.5))continue;if(Math.hypot(map.height(x+4,z)-map.height(x-4,z),map.height(x,z+4)-map.height(x,z-4))/8>.3)continue;n++;const w=6+D()*2.6,ch=D()<.25;
    out.push(ch?{x,z,w:w*1.1,d:w*1.35,h:4.4+D()*1.2,ry:D()*6.28,type:'chalet',body:pick(['#80573b','#6d4833','#8f6848']),roof:pick(['#6a6460','#6e584a'])}:{x,z,w,d:w*1.25,h:5+D()*2.6,ry:D()*6.28,type:D()<.6?'gable':'hip',body:pick(body),roof:pick(roof)});}
  // Lucerne: painted fronts along the quay, one row behind them, houses across the river
  const col=['#d8a24e','#c96f55','#e7dcc3','#8fae9a','#d9b48a','#b9604a','#e9c98a','#9fb3bd','#ecd9b5','#c98a5c'];let x=-1752;for(let i=0;x<-1562;i++){const w=8.6+D()*4;out.push({x:x+w/2,z:250+D()*.7,w:12.4,d:w,h:11.5+D()*4.6,ry:Math.PI/2,type:i%3===1?'hip':'gable',body:col[i%10],roof:pick(roof)});x+=w+(i%4===3?3.4:.15);}
  x=-1744;for(let i=0;x<-1580;i++){const w=8+D()*4;out.push({x:x+w/2,z:204+D()*2,w:11,d:w,h:9+D()*3.6,ry:Math.PI/2,type:i%2?'hip':'gable',body:col[(i*3+2)%10],roof:pick(roof)});x+=w+(i%3===2?6:.3);}
  return out;}
/* ---------- beyond the edge ---------- */
// a coarse frame of land around the ground, so that from the rim and from the air the country goes on until the painted hills begin
export async function frame(scene,map,to=3900){const h=map.size/2,E=[];for(let v=-to;v<-h-1;v+=92)E.push(v);const M=[];for(let v=-h;v<h-1;v+=h/60)M.push(v);const A=[...E,...M,h,...E.map(v=>-v).reverse()],n=A.length,P=[],N=[],C=[],K=[],I=[],o=[0,0,0,0,0];
  const H=(x,z)=>{const m=Math.max(Math.abs(x),Math.abs(z));let y=map.height(Math.max(-h,Math.min(h,x)),Math.max(-h,Math.min(h,z)));if(m>h+1){const f=ss(h,h+700,m);y=mix(Math.max(y,3),z>900?60+ridge(x*.0021,z*.0021)*330:28+fbm(x*.0028+4,z*.0028)*110,f);}return m<h-1?y:y-.8;};
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const x=A[i],z=A[j];if(Math.max(Math.abs(x),Math.abs(z))<h-1){P.push(x,-60,z);N.push(0,1,0);C.push(0,0,0);K.push(0,0);continue;}const y=H(x,z),gx=(H(x+40,z)-H(x-40,z))/80,gz=(H(x,z+40)-H(x,z-40))/80,l=1/Math.hypot(gx,1,gz);P.push(x,y,z);N.push(-gx*l,l,-gz*l);o[3]=o[4]=0;map.color(x,z,y,Math.hypot(gx,gz),o,gx,gz);C.push(lin(o[0]),lin(o[1]),lin(o[2]));K.push(o[3],o[4]);if(i<n-1&&j<n-1){const a=Math.abs(A[i]+A[i+1])/2,b=Math.abs(A[j]+A[j+1])/2;if(Math.max(a,b)>h){const k=j*n+i;I.push(k,k+n,k+1,k+n,k+n+1,k+1);}}}await rest();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aMask',new THREE.Float32BufferAttribute(K,2));g.setIndex(I);const m=new THREE.Mesh(g,map.groundMat);m.receiveShadow=false;scene.add(m);}
