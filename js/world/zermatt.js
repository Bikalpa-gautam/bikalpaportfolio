import {rest,bits} from './slice.js?v=23';
import * as THREE from 'three';
import {planting,std,rnd,reseed,pick,ss,mix,fbm,ridge,inst,setInst,add,merge,mergeSoft,rbox,ground,meshH,trees,clouds,stars,birds,lamps,walkers,paint,paint2,shade,WIND,GFX,LAYER,EYE,C,bunting,smoke,noise} from './common.js?v=23';
import {fuse as bake,ranges,crags,draped,alpine} from './nature.js?v=23';
import {houses,housing,hipRoof,tiled,gableRoof} from './house.js?v=23';
import {ashlar,lime,concrete,boards,iron,paint as coat,pane,gold,arches} from './landmarks.js?v=23';
import {church} from './maps.js?v=23';
import {bed,glacier,ice} from './zermatt2.js?v=23';
// A ski area below a peak like a tooth: village, two lifts, six runs and a park with jumps.

/* ---------- the runs: middle line, half width, colour ---------- */
const DEF=[
  {id:'glacier',c:'#d23b3b',w:15,p:[[-14,-566],[-84,-506],[-158,-424],[-84,-338],[34,-286],[92,-196],[22,-108],[2,-30]]},
  {id:'wall',c:'#23262c',w:12,p:[[14,-570],[158,-522],[262,-424],[306,-306],[268,-182],[336,-64],[404,56],[384,186],[304,300],[232,404],[150,500],[84,590],[64,668]]},
  {id:'park',c:'#e07a2a',w:19,p:[[-26,-560],[-196,-496],[-296,-400],[-316,-280],[-302,-160],[-216,-62],[-70,-6]]},
  {id:'sun',c:'#2f6fd0',w:17,p:[[26,26],[146,62],[248,132],[212,226],[92,276],[-14,332],[38,414],[148,474],[128,560],[56,626],[52,672]]},
  {id:'race',c:'#d23b3b',w:14,p:[[-26,30],[-116,92],[-168,184],[-150,284],[-188,384],[-134,482],[-58,566],[20,640],[40,676]]},
  {id:'fox',c:'#2f9a5a',w:6,p:[[-40,16],[-166,40],[-272,112],[-340,222],[-306,334],[-352,444],[-252,548],[-96,622],[16,676]]}
];
const PROF=[[-900,540],[-700,500],[-610,452],[-540,446],[-480,412],[-300,322],[-120,252],[-52,234],[52,230],[130,204],[300,130],[480,76],[600,48],[670,42],[1400,40]];
const lerp=z=>{if(z<=PROF[0][0])return PROF[0][1];for(let i=1;i<PROF.length;i++)if(z<PROF[i][0]){const [a,h]=PROF[i-1],[b,k]=PROF[i];return h+(k-h)*(z-a)/(b-a);}return 40;};
const fall=z=>(lerp(z-46)+lerp(z-23)+lerp(z)*2+lerp(z+23)+lerp(z+46))/6;
// the mountain without its runs
function wild(x,z){const X=Math.abs(x),up=ss(720,420,z);let h=fall(z+(fbm(x*.004+5,z*.003)-.5)*150*up);
  h+=170*ss(430,900,X)*ss(900,-300,z)+235*ss(250,760,X)*ss(500,720,z)+ss(770,1500,z)*(300+520*ridge(x*.0042+7,z*.0034+2,4))+ss(820,1500,z)*150*(ridge(x*.013,z*.013)-.4);
  h+=(fbm(x*.0065+2,z*.0065+8)-.5)*74*up*ss(40,260,X+Math.abs(z)*.25)+(ridge(x*.012+4,z*.012-3)-.45)*44*ss(300,520,X)*up+(fbm(x*.03,z*.03)-.5)*7*up;
  h+=95*Math.pow(ridge(x*.0055+1,z*.0055+3),2)*ss(-600,-860,z);return h;}
bed(wild);
const flat=(h,x,z,cx,cz,r,y)=>mix(h,y,ss(r+34,r,Math.hypot(x-cx,z-cz)));
// every run as a row of points four metres apart, always going down
export const RUNS=DEF.map(d=>{const cv=new THREE.CatmullRomCurve3(d.p.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal'),L=cv.getLength(),n=Math.ceil(L/4),P=[];for(let i=0;i<=n;i++){const q=cv.getPointAt(i/n);P.push([q.x,q.z,flat(flat(flat(wild(q.x,q.z),q.x,q.z,0,0,52,231),q.x,q.z,-6,-572,34,446),q.x,q.z,60,712,96,42)]);}
  for(let k=0;k<26;k++){const h=P.map(p=>p[2]);for(let i=1;i<n;i++)P[i][2]=(h[i-1]+h[i]*2+h[i+1])/4;}
  const s=L/n;for(let i=1;i<=n;i++)P[i][2]=Math.max(Math.min(P[i][2],P[i-1][2]-s*.045),P[i-1][2]-s*(d.id==='wall'?.62:.46));return {...d,cv,L,P,s,curve:cv};});
const CELL=24,GRID=new Map();RUNS.forEach((r,k)=>r.P.forEach((p,i)=>{if(i%2)return;const R=r.w+30;for(let a=Math.floor((p[0]-R)/CELL);a<=Math.floor((p[0]+R)/CELL);a++)for(let b=Math.floor((p[1]-R)/CELL);b<=Math.floor((p[1]+R)/CELL);b++){const q=a*4096+b;let l=GRID.get(q);if(!l)GRID.set(q,l=[]);l.push(k*4096+i);}}));
const AT={e:0,h:0,k:-1,i:0,d:0};
// the nearest run: e metres outside its edge (negative on it), its height there
export function run(x,z){const l=GRID.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL));if(!l)return null;let be=1e9,sw=0,sh=0;for(const c of l){const k=c>>12,i=c&4095,r=RUNS[k],p=r.P[i],q=r.P[Math.min(r.P.length-1,i+2)],dx=q[0]-p[0],dz=q[1]-p[1],m=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/m)),d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t),e=d-r.w;if(e>30)continue;const w=1/(Math.max(0,e+r.w*.6)**2+3)**2,h=p[2]+(q[2]-p[2])*t;sw+=w;sh+=w*h;if(e<be){be=e;AT.k=k;AT.i=i;AT.d=d;}}if(be>30)return null;AT.e=be;AT.h=sh/sw;return AT;}
export const runLine=(id,step,side=0,from=0,to=1)=>{const r=RUNS.find(q=>q.id===id),o=[],n=Math.max(2,Math.round(r.L*(to-from)/step));for(let i=0;i<=n;i++){const u=from+(to-from)*i/n,p=r.cv.getPointAt(u),t=r.cv.getTangentAt(u),s=side*(i===0||i===n?0:i%2?1:-1);o.push([p.x-t.z*s,p.z+t.x*s]);}return o;};
// jumps in the park: place along the run, sideways, length, height, width
const JUMPS=[[.3,-6,8,1.5,7],[.3,7,11,2.5,7],[.42,0,13,3.2,9],[.54,-7,10,2.1,7],[.54,7,15,4,8],[.67,0,17,4.8,10],[.8,-6,9,1.8,7],[.8,6,12,2.8,7]];
const LIFTS=[{id:'gondola',a:[96,690],b:[36,-26],h:15,gap:54,v:12.5,c:'#c8352c'},{id:'chair',a:[-66,-36],b:[-44,-586],h:10,gap:24,v:9.5,c:'#2f6fd0'}];
const ALP=[60,712];
export const ZERMATT={
  id:'alps',name:'Zermatt',size:2500,res:470,bound:1090,own:true,town:true,snowy:true,cold:true,hedge:'#8d8a80',
  runs:RUNS.map(r=>({c:r.c==='#23262c'?'#3a3f4a':r.c,w:r.w,P:r.P})),lifts:LIFTS.map(l=>[l.a,l.b]),spawn:[10,14],yaw:.4,lat:46,windDir:2.4,windBase:2.6,cloud:.3,
  goto:[['Village',[60,700]],['Middle station',[10,14]],['Top',[-8,-566]],['Snow park',[-205,-500]],['Race run',[-34,34]],['Ice cave',[204,-608]]],
  water(){return false;},
  height(x,z){let h=wild(x,z);h=flat(h,x,z,0,0,52,231);h=flat(h,x,z,-6,-572,34,446);h=mix(h,42,ss(150,96,Math.hypot((x-ALP[0])*.8,z-ALP[1]))*1);const r=run(x,z);if(r)h=mix(h,r.h,ss(24,1,r.e));return glacier(x,z,h);},
  color(x,z,h,sl,o,gx,gz){const n=fbm(x*.08,z*.08);paint(o,'#8a8f7c');paint(o,'#6f7a66',ss(.45,.6,fbm(x*.015,z*.015))*ss(300,220,h));shade(o,.9+n*.18);
    const r=run(x,z);alpine(o,x,z,h,sl,gx,gz,{steep0:.75,steep1:1.3,rock0:380,rock1:460,snow0:60,snow1:120,snowSteep:1.1,minH:40,granite:'#8f8d89',rockA:'#77726a',rockB:'#97907f',rockC:'#524d47'});
    o[3]=r?ss(5,.5,r.e):0;if(r&&r.e<4)paint2(o,'#f7f8f9','#dfe7f2',n*.6,ss(4,-1,r.e));},
  places:[{id:'valley',name:'Village',pos:[60,700]},{id:'mid',name:'Middle station',pos:[6,0]},{id:'summit',name:'Top station',pos:[-8,-572]},{id:'ice',name:'Ice cave',pos:[236,-634]},{id:'jumps',name:'Snow park',pos:[-310,-250]},{id:'gates',name:'Race run',pos:[-160,250]},{id:'fox',name:'Fox trail',pos:[-330,330]},{id:'horn',name:'Matterhorn',pos:[620,-3560],far:true}],
  thermals:[[200,-100],[-420,-200],[380,300],[-300,420],[0,-480],[60,560]],
  async build(scene,ctx){
    await rest();reseed(911);const {upd,night,col,plat}=ctx,map=this,lite=GFX.lite;ctx.cars=[];
    await rest();scene.add(await bits(ground(this)));crags(this,470,{high:560,size:34});await rest();groomed(scene,map);
    /* ---------- village street, chalets, church ---------- */
    await rest();const roads=draped(this);roads.add([[-60,742],[0,722],[60,716],[130,726],[190,752]],5,'#8c8780');roads.add([[60,716],[70,692],[84,680]],4,'#8c8780');await bits(roads.lay(scene));ctx.roads=roads;ctx.surf=()=>0;
    await rest();const list=[],keep=(x,z,r)=>{const q=run(x,z);return !(q&&q.e<r+4)&&!LIFTS.some(l=>seg(x,z,l.a,l.b)<r+7);};
    await rest();for(let k=0;k<900&&list.length<34;k++){const a=rnd()*6.28,d=22+rnd()*92,x=ALP[0]+Math.cos(a)*d*1.25,z=ALP[1]+14+Math.sin(a)*d*.8;if(this.height(x,z)>62||!keep(x,z,7)||!roads.clear(x,z,6)||list.some(b=>Math.hypot(b.x-x,b.z-z)<13)||Math.hypot(x-34,z-748)<17)continue;const w=6+rnd()*3.4;list.push({x,z,w,d:w*1.15,h:4.4+rnd()*3.6,ry:Math.atan2(60-x,690-z)+(rnd()-.5)*.5,type:'chalet',body:pick(['#80573b','#6d4833','#8f6848','#5f4230']),roof:pick(['#6a6460','#5c5753','#6e584a'])});}
    await rest();list.push({x:-34,z:-34,w:11,d:13,h:6.2,ry:.5,type:'chalet',body:'#7a5236',roof:'#5c5753'},{x:15,z:-597,w:9,d:10,h:5,ry:-.3,type:'chalet',body:'#6d4833',roof:'#6a6460'});
    await rest();await bits(housing(scene,this,list,night,col));smoke(scene,upd,list.filter((_,i)=>i%4===0).map(o=>[o.x,this.height(o.x,o.z)+o.h+4,o.z]));church(scene,this,34,748,2.9,'#5f6670');
    /* ---------- the peak ---------- */
    await rest();horn(scene);
    await rest();ranges(scene,upd,[{r:2300,f:3,seed:41,haze:.5,hazeY:200,snowY:200,rock:'#6d7684',dark:'#59626f',snow:'#f1f4f8',amp:a=>260+330*Math.max(0,Math.sin(a*2.3+.6))},{r:3000,f:5,seed:12,haze:.68,hazeY:260,snowY:260,rock:'#8792a1',dark:'#76818f',snow:'#eef2f7',amp:a=>420+360*Math.max(0,Math.sin(a*1.7+2.2))}]);
    /* ---------- forest below the tree line, never on a run ---------- */
    await rest();ctx.trees=await bits(planting(scene,this,lite?2700:5600,(x,z,h,sl)=>{if(h>330+40*fbm(x*.02,z*.02)||sl>1.1)return null;if(Math.hypot(x,z)<66||Math.hypot((x-60)*.8,z-712)<92||!keep(x,z,1.5))return null;const f=fbm(x*.009+3,z*.009);if(f<.4||f<.52&&rnd()<.6)return null;return {pine:true,c:pick(['#2f5a3e','#345f45','#2b4f38','#3f6a4a']),s:1.5+rnd()*.75};},[]));
    /* ---------- lifts ---------- */
    await rest();ctx.lifts=LIFTS.map(l=>lift(scene,ctx,map,l));
    /* ---------- marks along the runs, jumps, gates of the race ---------- */
    await rest();marks(scene,map);jumps(scene,ctx,map);
    await rest();lamps(scene,night,[{...RUNS[4],curve:RUNS[4].cv,w:RUNS[4].w*2},roads.curves[0]],this,30);
    /* ---------- people ---------- */
    await rest();ctx.people=walkers(scene,upd,this,roads.curves.slice(0,1),14,['#d9633b','#2f6fb3','#f4efe6','#3a9a6a','#e2b13c','#b8352c']);
    await rest();terrace(scene,ctx,map);skiers(scene,ctx,map);
    await rest();ctx.park=[['balloon',150,690,0,'#d9633b'],['heli',-6,-600,2.6,'#d7332a']];
    await rest();ctx.zips=[];ctx.radars=[];ctx.buskers=[];ctx.taken=[];ctx.dogs=[];ctx.bells=[];
    await rest();birds(scene,upd,ctx.thermals,{per:3,flocks:2});clouds(scene,upd,this.size,ctx.thermals);stars(scene,night);
    await rest();reseed(4478);await ice(scene,ctx,map);
  }
};
const seg=(x,z,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-dx*t,z-az-dz*t);};
/* ---------- a peak like a leaning tooth, four faces and four ridges ---------- */
// groomed snow: fine grooves along the run, a soft edge
function groomed(scene,map){const pos=[],uv=[],ix=[];for(const r of RUNS){const M=Math.max(4,Math.round(r.w*2/(GFX.lite?4:2.2)));const n=r.P.length;for(let i=0;i<n;i++){const a=r.P[Math.max(0,i-1)],b=r.P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,w=r.w+.6;for(let k=0;k<=M;k++){const q=(k/M*2-1)*w,x=r.P[i][0]+nx*q,z=r.P[i][1]+nz*q;pos.push(x,Math.max(meshH(map,x,z),(meshH(map,x+nx*1.2,z+nz*1.2)+meshH(map,x-nx*1.2,z-nz*1.2))/2)+.06,z);uv.push(q,i*r.s,w,r.w<8?.5:1);}if(i<n-1)for(let k=0;k<M;k++){const c=pos.length/3-M-1+k,d=c+M+1;ix.push(c,c+1,d,c+1,d+1,d);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(uv,4));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-24});m.onBeforeCompile=q=>{q.uniforms.uNz={value:noise()};q.vertexShader='attribute vec4 aR;varying vec4 vR;varying vec3 vWp;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vWp=position;');
    q.fragmentShader='uniform sampler2D uNz;varying vec4 vR;varying vec3 vWp;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float d=distance(cameraPosition,vWp),nr=1.-smoothstep(18.,80.,d),n=texture2D(uNz,vWp.xz*.013).r,n2=texture2D(uNz,vWp.xz*.11).r,e=vR.z-abs(vR.x);
      float g=.5+.5*sin(vR.x*26.),sw=.5+.5*sin(vR.x*1.18+n*2.);// grooves, and the passes of the machine
      diffuseColor.rgb=mix(vec3(.70,.78,.90),vec3(.86,.90,.96),.45+.4*n)*(1.-.10*g*nr*(1.-smoothstep(.45,.75,n2)*.7))*(1.-.045*sw);
      // the curves of those who have already been down
      {float ns=1.-smoothstep(30.,120.,d),tk=0.;for(int i=0;i<${GFX.lite?3:6};i++){float f=float(i),h=fract(sin(f*12.98+4.1)*4375.8),u=vR.x-vR.z*(.62*(h-.5)*1.4)-sin(vR.y*(.055+.05*h)+f*2.4+sin(vR.y*.011+f)*1.4)*vR.z*(.22+.22*fract(h*7.3));for(int k=-1;k<2;k+=2){float w=abs(u+float(k)*.11);tk=max(tk,1.-smoothstep(.035,.07+fwidth(u)*1.1,w));}}diffuseColor.rgb*=1.-.17*tk*ns*smoothstep(.2,.45,n2+.15);}
      diffuseColor.a=smoothstep(0.,1.6,e+n2*1.2-.6)*(.86-.25*smoothstep(.55,.8,n2));}`);};
  const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.renderOrder=1;scene.add(o);}
function horn(scene){const N=GFX.lite?90:GFX.ultra?300:200,S=2300,R=1050,g=new THREE.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2),p=g.attributes.position,H=1270,A=.36,ca=Math.cos(A),sa=Math.sin(A);
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);const q=Math.hypot(x,z)/(S/2),k=Math.max(0,1-Math.hypot(x,z)/R);x-=120*k*k*k*k+24*k;const wx=(fbm(x*.006+3,z*.006,3)-.5)*130*(1-k),wz=(fbm(x*.006,z*.006+9,3)-.5)*130*(1-k),u=(x+wx)*ca+(z+wz)*sa,v=(z+wz)*ca-(x+wx)*sa,d=(Math.abs(u)+Math.abs(v))*.60+Math.max(Math.abs(u),Math.abs(v))*.40,e=Math.max(0,1-d/R),t=(Math.sign(u)*v-Math.sign(v)*u)*.707;
    // four hollow faces that steepen towards the head; ribs run down them, and the rock breaks in slanting steps
    const rib=ridge(t*.0085+2,e*2.2+Math.sign(u)*3+Math.sign(v)*7,4)-.45,mid=ss(0,.16,e)*ss(1.02,.86,e);let h=H*(.64*e+.36*Math.pow(e,3.4))*(1-.045*ss(.93,1,e))+rib*105*mid*(.45+.55*e)+(fbm(x*.02,z*.02,4)-.5)*46*mid;const sh=ss(.70,.76,e)-ss(.76,.90,e);h+=sh*34*ss(.35,.95,(v-Math.abs(u))/Math.max(60,d));h+=Math.sin(h*.052+t*.012)*7*ss(.12,.4,e);p.setY(i,h-60-260*ss(.86,1,q));}
  g.computeVertexNormals();const m=GFX.lite?new THREE.MeshLambertMaterial({color:0xffffff}):new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92});m.onBeforeCompile=s=>{s.uniforms.uNz={value:noise()};s.vertexShader='varying vec3 vP,vNo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader=`uniform sampler2D uNz;varying vec3 vP,vNo;vec3 gH=vec3(0.);float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}float rd(vec2 p){float s=0.,a=.5;for(int i=0;i<${GFX.lite?2:6};i++){float n=1.-abs(vn(p)*2.-1.);s+=a*n*n;p=p*2.03+vec2(3.1,17.);a*=.5;}return s;}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 n=normalize(vNo);float u=vP.x*${ca.toFixed(4)}+vP.z*${sa.toFixed(4)},v=vP.z*${ca.toFixed(4)}-vP.x*${sa.toFixed(4)},su=u<0.?-1.:1.,sv=v<0.?-1.:1.,t=(su*v-sv*u)*.7071,y=vP.y;vec2 q=vec2(t*.013+vn(vec2(t*.004,y*.004)+su*5.+sv*9.)*1.2,y*.0052-t*.0016+su*3.+sv*11.);
        const float e=.03;float a=rd(q),gx=(rd(q+vec2(e,0.))-a)/e,gy=${GFX.lite?'0.':'(rd(q+vec2(0.,e))-a)/e'};vec2 T2=vec2(-sv*${ca.toFixed(4)}-su*${sa.toFixed(4)},-sv*${sa.toFixed(4)}+su*${ca.toFixed(4)})*.7071;gH=-vec3(T2.x,0.,T2.y)*gx*.42-vec3(0.,1.,0.)*gy*.20;
        float st=vn(vec2(t*.006+3.,y*.085-t*.022)),st2=vn(vec2(t*.02,y*.23-t*.06)),f=vn(vec2(t,y)*.11),f2=${GFX.lite?'f':'vn(vec2(t,y)*.31)'};
        // snow keeps to ledges, gullies and the foot; the ribs and the head are bare
        float up=normalize(n+gH*.8).y,sn=smoothstep(-.06,.10,up-.52+(.52-a)*.66+(st-.5)*.34+(st2-.5)*.16+(f-.5)*.16+smoothstep(620.,160.,y)*.34-smoothstep(860.,1160.,y)*.10);
        vec3 rk=mix(vec3(.078,.074,.074),vec3(.235,.215,.195),clamp(st*.55+st2*.25+f2*.25,0.,1.))*(.45+.95*a)*mix(1.,.8,smoothstep(.4,.7,f));diffuseColor.rgb=mix(rk,vec3(.74,.79,.87)*(.90+.12*f),sn);gH*=mix(1.,.45,sn);}`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gH,0.)).xyz);');};
  const o=new THREE.Mesh(g,m);o.position.set(620,300,-3560);o.scale.setScalar(2.62);o.receiveShadow=false;o.castShadow=false;scene.add(o);}
/* ---------- a lift that never stops ---------- */
function lift(scene,ctx,map,o){const [ax,az]=o.a,[bx,bz]=o.b,L=Math.hypot(bx-ax,bz-az),ry=Math.atan2(bx-ax,bz-az),fx=Math.sin(ry),fz=Math.cos(ry),nx=fz,nz=-fx,gon=o.id==='gondola',side=gon?3.1:2.7,H=(x,z)=>meshH(map,x,z),lite=GFX.lite;
  const st=iron('#59616b'),dk=iron('#2c3138'),red=coat(o.c),gl=pane(),con=concrete('#a9a59c'),top=[],n=Math.max(4,Math.round(L/(gon?88:62)));
  for(let i=0;i<=n;i++){const u=i/n,x=ax+(bx-ax)*u,z=az+(bz-az)*u;top.push([u*L,H(x,z)+(i===0||i===n?5.4:o.h)]);}
  const yAt=s=>{const f=Math.max(0,Math.min(n-.0001,s/L*n)),i=f|0,t=f-i;return top[i][1]+(top[i+1][1]-top[i][1])*t-4*(gon?2.2:1.2)*t*(1-t);};
  // pylons with a crossbar and rows of small wheels
  const g=new THREE.Group();for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,y0=H(x,z),h=top[i][1]-y0,q=new THREE.Group();q.position.set(x,y0,z);q.rotation.y=ry;add(q,new THREE.CylinderGeometry(gon?.34:.24,gon?.62:.42,h+1.2,lite?8:14),st,0,h/2-.4,0);add(q,rbox(side*2+1.6,.3,.42,.06,1),st,0,h+.25,0);add(q,new THREE.CylinderGeometry(1.1,1.3,.8,lite?8:14),con,0,.1,0);
    for(const e of [-1,1]){add(q,rbox(.16,.34,3,.04,1),dk,e*side,h+.02,0);for(let k=0;k<(lite?3:6);k++){const w=add(q,new THREE.CylinderGeometry(.17,.17,.1,10),dk,e*side,h-.16,-1.25+k*(lite?1.25:.5));w.rotation.z=Math.PI/2;}add(q,rbox(.9,.05,2.6,.02,1),st,e*(side+.65),h-.05,0);}
    g.add(q);ctx.col.push([x,z,.62]);}
  // two stations: a roof on legs, the big wheel, a hut
  const wheels=[];for(const [x,z,s,y1] of [[ax,az,1,top[0][1]],[bx,bz,-1,top[n][1]]]){const y=H(x,z),q=new THREE.Group();q.position.set(x-fx*s*2.5,y,z-fz*s*2.5);q.rotation.y=ry;
    for(const e of [-1,1])for(const f of [-4.2,4.2])add(q,rbox(.42,6.2,.42,.05,1),st,e*(side+2),3,f);add(q,rbox(side*2+6.4,.5,12.4,.16,2),red,0,6.4,0);add(q,rbox(side*2+5.6,.7,11.4,.2,2),dk,0,5.9,0);add(q,new THREE.CylinderGeometry(.4,.5,5.6,10),st,0,2.8,-s*1.2);
    add(q,rbox(3.4,2.9,2.8,.08,1),boards('#8a5f3f'),(side+4.6),1.45,-s*3.4);add(q,rbox(2.6,1.1,.08,.02,1),gl,(side+4.6),1.9,-s*3.4+s*1.42);add(q,rbox(3.9,.24,3.3,.06,1),red,(side+4.6),3,-s*3.4);
    if(gon)for(const e of [-1,1])for(let k=0;k<3;k++)add(q,rbox(.08,3.6,3.4,.02,1),gl,e*(side+2),3.4,-3.9+k*3.9);
    g.add(q);const w=new THREE.Group();w.position.set(x,y1+.08,z);w.add(new THREE.Mesh(new THREE.TorusGeometry(side,.13,8,lite?24:44).rotateX(Math.PI/2),dk));for(let k=0;k<6;k++){const b=add(w,new THREE.BoxGeometry(side*2,.12,.16),st,0,0,0,k*Math.PI/6);b.castShadow=false;}scene.add(w);wheels.push(w);
    for(const e of [-1,1])for(const f of [-4.2,4.2])ctx.col.push([q.position.x+nx*e*(side+2)+fx*f,q.position.z+nz*e*(side+2)+fz*f,.4]);ctx.col.push([q.position.x+nx*(side+4.6)-fx*s*3.4,q.position.z+nz*(side+4.6)-fz*s*3.4,2]);}
  scene.add(bake(g));
  for(const e of [-1,1]){const P=[];for(let s=0;s<=L;s+=6)P.push(new THREE.Vector3(ax+fx*s+nx*side*e,yAt(s)+.02,az+fz*s+nz*side*e));const c=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),Math.min(400,P.length*2),.035,4),dk);c.castShadow=false;scene.add(c);}
  // what hangs on it
  const arm=[new THREE.CylinderGeometry(.045,.045,gon?1.5:2.3,6).translate(0,gon?-.75:-1.15,0),rbox(.12,.16,.6,.03,1,0,.02,0)],K=gon?
    [[mergeSoft([rbox(2.3,.95,2.6,.22,3,0,-3.2,0),rbox(2.3,.28,2.6,.12,2,0,-1.6,0)]),red],[rbox(2.22,1.2,2.5,.14,2,0,-2.3,0),gl],[mergeSoft(arm),dk]]:
    [[mergeSoft([rbox(2.9,.1,.62,.04,1,0,-2.75,.05),rbox(2.9,.72,.1,.04,1,0,-2.35,-.28)]),red],[mergeSoft([...arm,new THREE.CylinderGeometry(.04,.04,3,6).rotateZ(Math.PI/2).translate(0,-2,-.33),...[-1.45,1.45].map(e=>new THREE.CylinderGeometry(.035,.035,.95,6).translate(e,-2.45,-.32)),new THREE.CylinderGeometry(.03,.03,2.9,6).rotateZ(Math.PI/2).translate(0,-2.3,.55)]),dk]];
  const N=Math.floor(2*L/o.gap),gap=2*L/N,M=K.map(([geo,m])=>{const q=inst(geo,m,Array.from({length:N},()=>({x:0,y:-50,z:0})),true);q.frustumCulled=false;scene.add(q);return q;}),seat=new THREE.Object3D(),T={x:0,y:0,z:0,ry:0,rx:0};scene.add(seat);
  const pos=(s,t,i,O)=>{s=((s%(2*L))+2*L)%(2*L);let x,z,y,r=ry;if(s<L){x=ax+fx*s+nx*side;z=az+fz*s+nz*side;y=yAt(s);}else{const q=2*L-s;x=ax+fx*q-nx*side;z=az+fz*q-nz*side;y=yAt(q);r=ry+Math.PI;}
    // round the wheel at both ends
    const e=s<3?3-s:s>2*L-3?s-2*L+3:0,f=Math.abs(s-L)<3?3-Math.abs(s-L):0;if(e){const k=(s<3?1:-1)*(3-e)/3;x=ax+nx*side*Math.sin(k*1.571)-fx*side*Math.cos(k*1.571)*.55;z=az+nz*side*Math.sin(k*1.571)-fz*side*Math.cos(k*1.571)*.55;r=ry+(1-k)*1.571;}else if(f){const k=(L-s)/3;x=bx+nx*side*Math.sin(k*1.571)+fx*side*Math.cos(k*1.571)*.55;z=bz+nz*side*Math.sin(k*1.571)+fz*side*Math.cos(k*1.571)*.55;r=ry+(1-k)*1.571;}
    O.x=x;O.y=y;O.z=z;O.ry=r;O.rx=Math.sin(t*1.3+i*2)*.025*(1+WIND.speed*.12);return O;};
  const self={o,L,N,gap,ry,run:0,on:-1,seat,low:[ax+nx*side+fx*2,az+nz*side+fz*2],high:[bx-nx*side-fx*2,bz-nz*side-fz*2],end:{up:[bx+fx*18,bz+fz*18],down:[ax-fx*18,az-fz*18]},who:[],pos};
  // the carrier that comes next to the place where one gets on
  self.next=up=>{const want=up?4:L+4;let b=0,bd=1e9;for(let i=0;i<N;i++){const s=(self.run+i*gap)%(2*L),d=Math.abs(s-want);if(d<bd){bd=d;b=i;}}return b;};
  self.at=i=>(self.run+i*gap)%(2*L);
  ctx.upd.push((t,dt)=>{self.run=(self.run+o.v*dt)%(2*L);for(let i=0;i<N;i++){pos(self.run+i*gap,t,i,T);for(const m of M)setInst(m,i,T);if(i===self.on){seat.position.set(T.x,T.y,T.z);seat.rotation.set(T.rx,T.ry,0,'YXZ');}}for(const m of M)m.instanceMatrix.needsUpdate=true;for(const w of wheels)w.rotation.y+=o.v*dt/side;
    for(const w of self.who){pos(self.run+w.i*gap,t,w.i,T);const a=T.ry,c=Math.cos(a),s=Math.sin(a);w.p.on=Math.hypot(T.x-EYE.x,T.z-EYE.z)<260;w.p.x=T.x+c*w.dx+s*.12;w.p.z=T.z-s*w.dx+c*.12;w.p.y=T.y-2.72-.46;w.p.ry=a;}});
  return self;}
/* ---------- poles in the colour of the run on both sides, nets on the outside of the race ---------- */
function marks(scene,map){const by=new Map();for(const r of RUNS){const st=Math.round(44/r.s);for(let i=st;i<r.P.length-3;i+=st){const [x,z]=r.P[i],[a,b]=r.P[i+2],l=Math.hypot(a-x,b-z)||1,nx=-(b-z)/l,nz=(a-x)/l;for(const s of [-1,1]){const X=x+nx*(r.w+.8)*s,Z=z+nz*(r.w+.8)*s,q=run(X,Z);if(q&&q.e<.2)continue;let L=by.get(r.c);if(!L)by.set(r.c,L=[]);L.push({x:X,y:meshH(map,X,Z),z:Z,ry:Math.atan2(a-x,b-z)});}}}
  for(const [c,L] of by){scene.add(inst(mergeSoft([new THREE.CylinderGeometry(.035,.045,1.9,6).translate(0,.95,0)]),coat('#20242a'),L,false),inst(new THREE.CylinderGeometry(.27,.27,.05,18).rotateX(Math.PI/2).translate(0,1.8,0),coat(c),L,false),inst(new THREE.CylinderGeometry(.05,.05,.5,6).translate(0,1.2,0),coat('#e8741f'),L,false));}}
/* ---------- the snow park ---------- */
function jumps(scene,ctx,map){const r=RUNS.find(q=>q.id==='park'),snow=std('#f3f6fa',{flatShading:false,dry:true,surf:LAYER.snow,span:3,grain:.6,roughness:.8}),pos=[],nor=[],FL=[],PT=[];
  for(const [u,off,L,H,W] of JUMPS){const p=r.cv.getPointAt(u),t=r.cv.getTangentAt(u),x=p.x-t.z*off,z=p.z+t.x*off,ry=Math.atan2(t.x,t.z),y0=meshH(map,x,z),n=12,at=(k,s,up)=>{const d=k/n*L,X=x+t.x*d-t.z*s,Z=z+t.z*d+t.x*s,g=meshH(map,x+t.x*d,z+t.z*d);return [X,up?g+H*Math.pow(k/n,1.7)+.05:meshH(map,X,Z)-.3,Z];};
    const tri=(a,b,c)=>{const e=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),f=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),m=e.cross(f).normalize();pos.push(...a,...b,...c);for(let i=0;i<3;i++)nor.push(m.x,m.y,m.z);},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
    for(let k=0;k<n;k++){quad(at(k,W/2,1),at(k,-W/2,1),at(k+1,-W/2,1),at(k+1,W/2,1));quad(at(k,-W/2,1),at(k,-W/2-.8,0),at(k+1,-W/2-.8,0),at(k+1,-W/2,1));quad(at(k,W/2+.8,0),at(k,W/2,1),at(k+1,W/2,1),at(k+1,W/2+.8,0));}quad(at(n,W/2+.8,0),at(n,W/2,1),at(n,-W/2,1),at(n,-W/2-.8,0));
    ctx.plat.push({seg:[x,z,x+t.x*L,z+t.z*L],w:W,cut:1,jump:1,y:y0,yf:(X,Z)=>{const d=(X-x)*t.x+(Z-z)*t.z;return meshH(map,X,Z)+H*Math.pow(Math.max(0,Math.min(1,d/L)),1.7);}});
    for(const s of [-1,1]){const q=at(n,s*(W/2+.3),1);FL.push({x:q[0],y:q[1],z:q[2],ry});}for(let k=2;k<n;k+=3)for(const s of [-1,1]){const q=at(k,s*W/2,1);PT.push({x:q[0],y:q[1]+.03,z:q[2],ry});}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));const m=new THREE.Mesh(g,snow);snow.side=THREE.DoubleSide;m.castShadow=m.receiveShadow=true;scene.add(m);
  scene.add(inst(new THREE.CylinderGeometry(.03,.03,2.6,6).translate(0,1.3,0),coat('#20242a'),FL),inst(new THREE.PlaneGeometry(.5,1.6).translate(.27,1.7,0),std('#e0442e',{side:THREE.DoubleSide,dry:true}),FL),inst(rbox(.12,.03,1.4,.01,1),coat('#2f8fe0'),PT,false));
  const a=r.cv.getPointAt(.2),ta=r.cv.getTangentAt(.2),arch=new THREE.Group();arch.position.set(a.x,meshH(map,a.x,a.z),a.z);arch.rotation.y=Math.atan2(ta.x,ta.z);const tube=new THREE.Mesh(new THREE.TorusGeometry(7,.75,12,40,Math.PI),std('#e0702a',{flatShading:false,dry:true,roughness:.5}));tube.castShadow=true;arch.add(tube);scene.add(arch);ctx.arch=arch;}
/* ---------- the hut in the middle: deck, tables, sunshades, deck chairs, skis in the snow ---------- */
function terrace(scene,ctx,map){const g=new THREE.Group(),x0=-30,z0=-10,y=231,w=boards('#8a6446'),red=std('#b8352c',{side:THREE.DoubleSide,span:1.6,grain:.3}),cr=std('#efe6d2',{side:THREE.DoubleSide,span:1.6,grain:.3});g.position.set(x0,y,z0);g.rotation.y=.5;
  add(g,rbox(17,.34,11,.05,1),boards('#a58058',{span:1.3}),0,.17,0);ctx.plat.push({seg:[x0-Math.cos(.5)*3,z0+Math.sin(.5)*3,x0+Math.cos(.5)*3,z0-Math.sin(.5)*3],w:11,y:y+.35});
  const spots=[];for(const [a,b] of [[-6,-3],[-6,2.6],[-1,-3],[-1,2.6],[4,-3],[4,2.6]]){add(g,rbox(1.9,.08,.9,.03,1),w,a,1.08,b);for(const e of [-.7,.7])add(g,rbox(.1,.72,.7,.02,1),w,a+e,.7,b);for(const e of [-1,1])add(g,rbox(1.9,.07,.34,.02,1),w,a,.8,b+e*.86);
    if((a+b)%2){add(g,new THREE.CylinderGeometry(.03,.03,2.7,6),iron('#d8d4ca'),a,1.7,b);add(g,new THREE.ConeGeometry(1.55,.55,8,1,true),(a+b)%4>1?red:cr,a,3,b);}spots.push([a-.45,b-.86,0],[a+.45,b+.86,Math.PI]);}
  for(let i=0;i<5;i++){const q=new THREE.Group();q.position.set(9.6+i*1.25,.05,-3+i*.25);q.rotation.y=.5;add(q,rbox(.62,.05,1.5,.02,1),i%2?red:cr,0,.45,0).rotation.x=-.42;for(const e of [-.32,.32])add(q,rbox(.05,.05,1.5,.01,1),w,e,.3,0).rotation.x=.3;g.add(q);}
  scene.add(bake(g));
  // skis and boards stand in a rack
  const rk=(x,z,ry)=>{const q=new THREE.Group();q.position.set(x,meshH(map,x,z),z);q.rotation.y=ry;for(const e of [-1.7,1.7])add(q,rbox(.1,1.2,.1,.02,1),w,e,.6,0);add(q,rbox(3.6,.1,.1,.02,1),w,0,1.15,0);['#d9633b','#2f6fb3','#e2b13c','#3a9a6a','#1d2230','#b8352c','#f4efe6'].forEach((c,i)=>{if(i%3===2){const b=add(q,rbox(.28,1.55,.05,.02,2),coat(c),-1.4+i*.46,.86,.16);b.rotation.x=-.16;}else for(const e of [-.06,.06]){const b=add(q,rbox(.08,1.75,.03,.01,1),coat(c),-1.4+i*.46+e,.92,.18);b.rotation.x=-.18;}});scene.add(bake(q));ctx.col.push([x,z,.9]);};
  rk(-12,18,.4);rk(80,664,-.2);rk(10,-560,0);
  const c=ctx.crew;if(!c)return;const cs=Math.cos(.5),sn=Math.sin(.5),J=['#d9633b','#2f6fb3','#e2b13c','#3a9a6a','#b8352c','#6b4a8a','#1f8f9a'];spots.forEach(([a,b,r],i)=>{if(i%3===1)return;c.add(suit(i,J),{x:x0+a*cs+b*sn,y:y+.35,z:z0-a*sn+b*cs,ry:r+.5}).play('bench');});
  for(const [x,z,r,a] of [[4,26,2.2,'talk'],[5.6,27.4,-1,'talk'],[-14,22,.4,'phone'],[16,-10,1,'idle'],[86,672,2,'talk'],[87.6,673,-1.4,'wave'],[4,-556,.6,'point']])c.add(suit(x|0,J),{x,y:meshH(map,x,z),z,ry:r}).play(a);}
const suit=(i,J)=>{i=Math.abs(i);return {v:i*7+3,skin:pick(['#e0b48f','#c99a74','#e8c3a2','#8a5a3c']),hair:'#2a1f1b',shirt:J[i%J.length],pants:pick(['#23272f','#2f3b52','#5a4a3a','#e4e2dc','#7a2f35']),shoe:'#d8d4cc',extra:J[(i+3)%J.length],fem:i%2===0,wear:[i%2?'hair':'long',i%3?'helmet':'beanie','scarf'],long:true,sleeve:true};};
/* ---------- others on the runs and on the chairs ---------- */
function skiers(scene,ctx,map){const c=ctx.crew;if(!c)return;const J=['#d9633b','#2f6fb3','#e2b13c','#3a9a6a','#b8352c','#6b4a8a','#1f8f9a','#f4efe6'],n=GFX.lite?9:20,L=[],U=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(1,1,1),P=new THREE.Vector3(),FX=new THREE.Matrix4();
  const geo=mergeSoft([-1,1].flatMap(s=>[rbox(.085,.03,1.7,.012,1,s*.13,.045,.05),new THREE.BoxGeometry(.085,.03,.26).rotateX(-.55).translate(s*.13,.1,.97)])),sk=inst(geo,coat('#ffffff'),Array.from({length:n},(_,i)=>({x:0,y:-50,z:0,c:J[(i*3)%8]})),false);sk.frustumCulled=false;scene.add(sk);
  for(let i=0;i<n;i++){const r=RUNS[[3,0,4,3,1,2,5][i%7]],p=c.add(suit(i*3+1,J),{M:new THREE.Matrix4()});p.play('ski');L.push({r,p,s:rnd()*r.L,v:(8+rnd()*6)*(r.w<8?.6:1),a:r.w*(.25+rnd()*.45),f:.045+rnd()*.03,ph:rnd()*6,hold:0});}
  ctx.skiers=L;ctx.upd.push((t,dt,pl)=>{L.forEach((k,i)=>{k.s+=k.v*dt;if(k.s>k.r.L-14)k.s=4;const u=k.s/k.r.L;k.r.cv.getPointAt(u,P);k.r.cv.getTangentAt(u,U);const w=Math.sin(k.s*k.f+k.ph),sl=Math.cos(k.s*k.f+k.ph)*k.a*k.f,l=w*k.a,x=P.x-U.z*l,z=P.z+U.x*l,y=meshH(map,x,z),yaw=Math.atan2(U.x-U.z*sl,U.z+U.x*sl),y2=meshH(map,x+Math.sin(yaw)*1.4,z+Math.cos(yaw)*1.4),lean=-w*.34*Math.min(1,k.a*k.f);
      k.x=x;k.y=y;k.z=z;E.set(-Math.atan2(y2-y,1.4),yaw,lean,'YXZ');Q.setFromEuler(E);FX.compose(P.set(x,y+.05,z),Q,S);sk.setMatrixAt(i,FX);k.p.M.copy(FX);k.p.on=Math.hypot(x-EYE.x,z-EYE.z)<230;
      if(pl&&Math.hypot(x-pl.pos.x,z-pl.pos.z)<1.2&&pl.speed>4&&ctx.bumpSki)ctx.bumpSki(k);});sk.instanceMatrix.needsUpdate=true;});
  const ch=ctx.lifts[1];for(let i=0;i<(GFX.lite?6:16);i++){const p=c.add(suit(i*5+2,J));p.play('bench');ch.who.push({p,i:(i*3+(i%2))%ch.N,dx:i%2?-.7:.7});}}
