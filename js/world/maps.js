import {rest,bits} from './slice.js?v=24';
import * as THREE from 'three';
import {trafficParts,TRAFFIC,COLOURS} from './cars.js?v=24';
import {COARSE,mergeSoft,rbox,hipRoof,tiled,std,rnd,reseed,pick,ss,mix,hash,fbm,ridge,ellipse,polyDist,lineDist,nearAny,inst,setInst,add,merge,plant,ground,meshH,gnd,waterMesh,Roads,planting,traffic,trees,clouds,stars,houses,housing,bunting,smoke,birds,sway,hullGeo,SEASON,weathered,ranges,mist,lamps,walkers,paint,paint2,shade,field,WIND} from './common.js?v=24';
import {lanes,laneList,oldTown} from './town.js?v=24';
import {quayLevel,quayWalls} from './quay.js?v=24';
import {LANES,middle,pokhara,pavements} from './lakeside.js?v=24';
import {bridges} from './bridges.js?v=24';
import {OLD,land as farLand,tint as farTint,farRoads,woods,homes,frame,HG,AP} from './zurich2.js?v=24';
import {farBuild} from './zurich3.js?v=24';
import {SIZE,BOUND,OLD as P_OLD,SPAN2,WAYS,SQ,ST,beyond,tint,dry,wide,woods as P_woods} from './pokhara2.js?v=24';
import {fuse as bake,herd,boulders,bananas,cards,bushGeo,rockGeo,crags,draped,alpine} from './nature.js?v=24';
import {ashlar,lime,concrete,boards,brick,rubble,copper,gold,iron,paint as coat,pane,flags,arches,stoneBridge,coach,steamer,dinghy,cascade,foam,sprayMat} from './landmarks.js?v=24';
import {leafMaterial,leafTint} from './foliage.js?v=24';
import {LAYER,GFX} from './common.js?v=24';
// the big buildings of the town that is being built; walls.js makes them solid
let MASS=[];const mass=(g,step)=>{if(step)g.userData.step=step;MASS.push(g);return g;};

const FLAGS=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
const T=new THREE.Vector3(),T2=new THREE.Vector3();
export function church(scene,map,x,z,ry,spire,body='#f2eee6'){const g=new THREE.Group();g.position.set(x,map.height(x,z)-.4,z);g.rotation.y=ry;
  const w=lime(body),st=ashlar('#b9b09c'),gl=pane(),tile=spire==='#8f5a45';add(g,new THREE.BoxGeometry(6,6,12),w,0,3,0);add(g,new THREE.BoxGeometry(6.2,1.1,12.2),st,0,.4,0);add(g,hipRoof(6.8,3.4,12.8),tiled(std('#8f5a45')),0,7.7,0);
  add(g,new THREE.BoxGeometry(3,13,3),w,0,6.5,-6.5);for(const y of [7.4,12.8])add(g,new THREE.BoxGeometry(3.25,.24,3.25),st,0,y,-6.5);add(g,new THREE.ConeGeometry(2.25,6,4),tile?tiled(std('#8f5a45')):copper(spire||'#4e7d6e',{flatShading:true}),0,16,-6.5,Math.PI/4);
  const arch=(x,y,z,ry,ww,hh)=>{const q=new THREE.Group();q.position.set(x,y,z);q.rotation.y=ry;add(q,new THREE.BoxGeometry(ww+.3,hh,.16),st,0,hh/2,0);add(q,new THREE.CylinderGeometry(ww/2+.15,ww/2+.15,.16,12).rotateX(Math.PI/2),st,0,hh,0);add(q,new THREE.BoxGeometry(ww,hh,.2),gl,0,hh/2,0);add(q,new THREE.CylinderGeometry(ww/2,ww/2,.2,12).rotateX(Math.PI/2),gl,0,hh,0);g.add(q);};
  for(const q of [-1,1]){for(let i=0;i<3;i++)arch(q*3,1.9,-2.2+i*3.2,q*Math.PI/2,.8,2.1);arch(q*1.5,9.4,-6.5,q*Math.PI/2,.8,1.7);}for(const q of [0,Math.PI])arch(0,9.4,-6.5+(q?-1.5:1.5),q,.8,1.7);arch(0,.4,6,0,1.3,2);
  scene.add(mass(bake(g)));return g;}
// nothing may stand on a road
const offRoad=(list,roads)=>{for(let i=list.length-1;i>=0;i--){const o=list[i];if(!roads.clear(o.x,o.z,Math.max(o.w,o.d)*.62+.7))list.splice(i,1);}};
const beside=(roads,x,z,r)=>{for(let k=0;k<200;k++){const a=k*2.4,q=Math.sqrt(k)*1.8,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(roads.clear(X,Z,r+1))return [X,Z];}return [x,z];};
function village(map,list,cx,cz,n,R,style,avoid=[]){
  for(let k=0;k<n*14&&n>0;k++){const a=rnd()*6.28,d=6+rnd()*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,h=map.height(x,z);
    if(h<1.5||map.water(x,z))continue;const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;if(sl>.6)continue;
    if(nearAny(x,z,avoid))continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<7.5))continue;n--;list.push(style(x,z,3.4+rnd()*1.8,h));}
}
// roads between settlements: a minimum spanning tree that refuses to cross water, plus a few loops
function roadNet(map,roads,nodes,w,c,extra=.25){
  const dry=(a,b)=>{for(let i=1;i<20;i++){const t=i/20;if(map.height(mix(a[0],b[0],t),mix(a[1],b[1],t))<.8)return false;}return true;};
  const inT=[0],edges=[];
  while(inT.length<nodes.length){let best=null;
    for(const i of inT)for(let j=0;j<nodes.length;j++){if(inT.includes(j))continue;const d=Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]);if((!best||d<best.d)&&dry(nodes[i],nodes[j]))best={i,j,d};}
    if(!best)break;inT.push(best.j);edges.push([best.i,best.j]);}
  for(let i=0;i<nodes.length;i++)if(rnd()<extra){let bj=-1,bd=1e9;for(let j=0;j<nodes.length;j++){if(j===i||edges.some(([a,b])=>(a===i&&b===j)||(a===j&&b===i)))continue;const d=Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]);if(d<bd&&dry(nodes[i],nodes[j])){bd=d;bj=j;}}if(bj>=0&&bd<700)edges.push([i,bj]);}
  return edges.map(([i,j])=>{const a=nodes[i],b=nodes[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,pts=[a];
    for(const t of [.33,.66]){let o=(rnd()-.5)*L*.16,x=mix(a[0],b[0],t)+nx*o,z=mix(a[1],b[1],t)+nz*o;if(map.height(x,z)<1)x=mix(a[0],b[0],t),z=mix(a[1],b[1],t);pts.push([x,z]);}
    pts.push(b);return roads.add(pts,w,c);});
}
// a funicular, cable car or similar: something that shuttles along a straight line
export const wheels=(tr,zs,r,y)=>merge(zs.flatMap(z=>[-1,1].flatMap(s=>[[new THREE.CylinderGeometry(r,r,.24,11),s*tr,r-y,z,0,0,Math.PI/2],[new THREE.CylinderGeometry(r*.5,r*.5,.27,6),s*tr,r-y,z,0,0,Math.PI/2]])));
// cars in traffic use the same bodies as the ones to drive
export const carParts=C=>trafficParts(TRAFFIC,C);

// clock hands that tell the time of this little world
function hands(g,upd,list){const m=gold({dry:true}),H=[];for(const [x,y,z,ry,r] of list){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=ry;g.add(p);const mk=(l,w)=>{const q=new THREE.Group();add(q,new THREE.BoxGeometry(w,l,.05),m,0,l*.4,0);p.add(q);return q;};H.push([mk(r*.58,r*.13),mk(r*.86,r*.08)]);}
  upd.push((t,dt,pl,env)=>{if(!env)return;for(const [a,b] of H){a.rotation.z=-(env.hour%12)/12*6.2832;b.rotation.z=-(env.hour%1)*6.2832;}});}
// the same row of windows on all four faces of a square tower
const faces=(x,z,hw,rows)=>rows.flatMap(([y,w,h,off])=>[0,1,2,3].flatMap(i=>{const a=i*Math.PI/2;return off.map(o=>[x+Math.sin(a)*hw+Math.cos(a)*o,y,z+Math.cos(a)*hw-Math.sin(a)*o,a,w,h]);}));

/* =====================================================================
   ZÜRICH and around: city, lake to Rapperswil, Uetliberg, Rhine Falls, Alps
   ===================================================================== */
const zRiver=z=>-3+(z-25)*.35+Math.sin(z*.03)*6,tx=z=>zRiver(z)-24;
const LAKE=[[-3,25],[110,190],[250,420],[400,625],[430,665],[560,840],[700,1010],[820,1180]],LW=[8,55,62,48,12,42,38,36];
const rhineZ=x=>-860+Math.sin(x*.004)*45,FALLS=-120;
const ALPS=[[-150,715,70,100],[10,760,60,120],[330,700,60,92],[-320,700,60,80],[150,800,46,150]],LIND=[-45.5,-46],HB=[-76,-124],POLY=[[-29,-80],[37,-80]];
const rail=(ctx,x,z,L,W)=>{const a=Math.atan(.35);for(const e of [-1,1])(ctx.walls3??=[]).push([x+Math.sin(a)*e*(W/2-.13),z+Math.cos(a)*e*(W/2-.13),L/2,.15,a,2.5,3.95]);};
// a point on the lake shore: segment i at t, side s (1 = west, -1 = east), extra distance off the water line
function shore(i,t,s,off){const [ax,az]=LAKE[i],[bx,bz]=LAKE[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l,w=mix(LW[i],LW[i+1],t)+off;return [mix(ax,bx,t)+nx*w*s,mix(az,bz,t)+nz*w*s];}
// the groomed run down the Glärnisch: x, z, height
export const PISTE=[[238,908,350],[282,884,322],[296,844,298],[256,818,270],[210,806,244],[196,768,220],[236,744,194],[278,722,168],[272,682,144],[224,664,116],[184,640,90],[196,600,64],[236,574,40]];
const PO=[0,0];
export function piste(x,z){if(x<150||x>340||z<535||z>945)return null;let b=1e9,h=0;for(let i=0;i<PISTE.length-1;i++){const [ax,az,ah]=PISTE[i],[bx,bz,bh]=PISTE[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-ax-dx*t,z-az-dz*t);if(d<b){b=d;h=mix(ah,bh,t);}}PO[0]=b;PO[1]=h;return b<34?PO:null;}
const CHINA=shore(0,.5,-1,16);
const ZFIELD=['#d9bf63','#c99a4e','#b3cc6e','#6f9a48','#9a7a55','#ead14a','#9db57a','#c4cf7a','#82a957','#d2b276'];
const swiss=(x,z,w,h)=>h>58?{x,z,w,d:w*1.2,h:3.6+rnd()*1.6,ry:rnd()*6.28,type:'chalet',body:pick(['#80573b','#6d4833','#8f6848','#614332']),roof:pick(['#6a6460','#6e584a','#5c5753'])}
  :{x,z,w,d:w*1.25,h:4+rnd()*2.6,ry:rnd()*6.28,type:rnd()<.6?'gable':'hip',body:pick(['#e9e1d0','#e2d6be','#ece7da','#dfcaa6','#d2c0a2','#cccdc2','#dcc09c','#e6d5b8']),roof:pick(['#9d5a42','#8b4d3d','#746f6b','#6e5040','#a4624a'])};

export const ZURICH={
  id:'zurich',snowy:true,name:'Zürich',size:4300,res:452,bound:2060,wood:2600,
  // the first map (2600 m) keeps its squares; further out they are wider, finer again along the shore of the Lucerne lake
  span:{x:[[-2150,-1780,12.4],[-1780,-1300,9],[-1300,1300,2600/452],[1300,2150,12.4]],z:[[-2150,-1300,12.4],[-1300,1300,2600/452],[1300,2150,12.4]]},fieldPal:ZFIELD,hedge:'#55793b',
  spawn:[52,-40],yaw:-.62,lat:47.4,windDir:.15,windBase:4.5,
  pool:(x,z)=>x>FALLS-2&&x<2150&&Math.abs(z-rhineZ(x))<16?17.4:0,
  goto:[['ETH',[52,-40]],['Hauptbahnhof',[-60,-104]],['Uetliberg',[-198,-34]],['Rapperswil',[425,592]],['Rhine Falls',[-172,-832]],['Glärnisch',[176,872]],['Hönggerberg',[HG[0]+34,HG[1]+38]],['Airport',[AP[0]-206,AP[1]+18]]],
  // the Limmat carries swimmers out of the lake, towards the station
  current(x,z,o){const d=Math.abs(x-zRiver(z));if(z<34&&d<9){o[0]=-Math.sin(Math.atan(.35))*2.6;o[1]=-2.6;}else o[0]=o[1]=0;},
  water(x,z){return this.height(x,z)<-.5;},
  height(x,z){const h=this.land(x,z);return x*x+z*z<OLD*OLD?h:farLand(x,z,h);},
  // the land of the first map
  land(x,z){
    const R=Math.hypot(x,z);
    let h=4+fbm(x*.008,z*.008)*9;
    h+=ss(250,800,R)*38*fbm(x*.003+5,z*.003+1);
    h+=ss(10,230,x)*34*(.7+fbm(x*.02+3,z*.02)*.6)*ss(650,250,Math.hypot(x-150,z+80));
    h+=62*Math.exp(-((x+215+Math.sin(z*.01)*12)**2)/1600)*(.75+fbm(x*.03,z*.03)*.5)*ss(-650,-380,z)*ss(560,320,z);
    if(z<-520)h=mix(h,26+fbm(x*.01,z*.01)*8,ss(-520,-640,z));
    h=mix(h,3+fbm(x*.05,z*.05),ss(80,40,Math.hypot(x+5,z+40)));
    h=mix(h,12.5,ss(40,27,Math.hypot(x-62,(z+44)*.55)));
    h=mix(h,8.6,ss(8.4,5.4,Math.hypot(x-LIND[0],(z-LIND[1])*.7)));
    h+=14*Math.exp(-((x-458)**2+(z-618)**2)/500);
    const L=polyDist(x,z,LAKE,LW);
    // near the town the shore is laid out: a level strip for the promenade, then gently up
    const lake=ss(40,62,z)*ss(430,390,z),wide=(L.e-1)*mix(LW[L.i],LW[L.i+1],L.t);
    if(L.e<2.8){const nat=mix(Math.min(h,1.4+(L.e-1)*20),h,ss(1.15,2.8,L.e));h=lake>0?mix(nat,mix(Math.min(h,wide<9?2.3:2.3+(wide-9)*.42),nat,ss(16,34,wide)),lake):nat;}
    if(z>600){const up=ss(600,920,z)*(70+Math.pow(ridge(x*.005,z*.005),1.3)*250+fbm(x*.03,z*.03)*30),d=Math.hypot(x-250,z-960);h+=(up+130*Math.exp(-d*d/5000))*ss(1.1,4.2,L.e);}
    for(const [ax,az,r,ah] of ALPS){const d=Math.hypot(x-ax,z-az);if(d<r)h=mix(h,ah+fbm(x*.04,z*.04)*7,ss(r,r*.4,d));}
    const pi=piste(x,z);if(pi)h=mix(h,pi[1],ss(29,11,pi[0]));
    if(L.e<1.3)h=mix(h,-5,mix(ss(1.12,.8,L.e),ss(.6,-7,wide),lake));
    if(z>17&&z<42){const dx=x-zRiver(z);if(dx>5)h=mix(h,Math.max(h,5),ss(6,9,dx-6*ss(24,31,z))*ss(17,22,z)*ss(35.5,30.5,z));}
    // between the embankments the bed is dug right up to their walls, see quay.js
    if(z<40){const dx=x-zRiver(z),dr=Math.abs(dx),q=this.dug?dx>0?ss(-103,-98,z)*ss(37,33,z):.75*ss(-31,-26,z)*ss(22,17,z):0;h=mix(h,Math.min(h,-3.5),ss(10+q,5+3.6*q,dr)*(dx>0&&this.dug?ss(40,36,z):ss(32,22,z)));}
    if(z<-680&&z>-1040){const zr=rhineZ(x),d=Math.abs(z-zr);
      if(x>FALLS)h=mix(h,Math.min(h,15),ss(34,10,d));else h=mix(h,Math.min(h,-4),ss(26,12,d));
      h=mix(h,Math.min(h,-4),ss(34,18,Math.hypot(x-FALLS+22,z-zr)));}
    return h;
  },
  color(x,z,h,sl,o,gx,gz){
    const n=fbm(x*.08,z*.08),m=fbm(x*.021+3,z*.021-2);
    paint(o,'#7fa750');paint(o,'#a3bd5f',m*.9);shade(o,.9+n*.18);
    const city=ss(100,72,Math.hypot(x+5,z+40)),forest=ss(.5,.6,fbm(x*.012+7,z*.012))*ss(8,16,h);
    if(h>1.6&&city<1)o[3]=ss(.3,.16,sl)*ss(75,45,h)*(1-forest)*(1-city)*(1-ss(560,640,z))*ss(1.6,2.4,h);
    paint(o,'#3f6a3d',forest*.9);if(forest>.5)shade(o,.92+n*.15);
    // alpine pasture with flowers
    const alp=ss(55,85,h)*(1-ss(.7,1.1,sl));if(alp>0){paint(o,'#a6b866',alp*.8);const fl=hash(Math.floor(x/4),Math.floor(z/4));if(fl>.9)paint(o,['#f2efe6','#e6a6b8','#ecd25a','#b9a3d9'][(fl*40|0)%4],alp*.7);}
    alpine(o,x,z,h,sl,gx,gz,{steep0:.8,steep1:1.35,rock0:110,rock1:150,snow0:165,snow1:200,snowSteep:1.05,minH:30,granite:'#9c9a95',rockA:'#807a70',rockB:'#a69d8c',rockC:'#58524b'});
    const pi=piste(x,z);if(pi){o[3]*=ss(10,24,pi[0]);paint2(o,'#f6f7f8','#c6d6ee',n*.7,ss(13.5,10,pi[0]));}
    if(city>0)paint2(o,'#a39a8b','#8e8679',n,city*ss(1.2,2.4,h)*.95);
    if(h<1.5)paint(o,'#a59a82',ss(1.5,.4,h));
    if(z<-680&&z>-1040&&Math.abs(z-rhineZ(x))<30&&h>-1&&h<17&&x>FALLS-60)paint(o,'#8a8378',ss(30,16,Math.abs(z-rhineZ(x)))*.6);
    // bare limestone on the steep banks below the falls
    if(z<-760&&z>-1000){const d=Math.hypot(x-FALLS+22,(z-rhineZ(x)));if(d<82)paint2(o,'#8d8474','#665f54',fbm(x*.21,z*.21+h*.3,3),ss(.42,.85,sl+(n-.5)*.5)*ss(-1,.6,h)*ss(82,58,d)*.95);}
    farTint(o,x,z,h,sl);
  },
  places:[
    {id:'eth',name:'ETH Zürich',pos:[72,-44]},
    {id:'hb',name:'Hauptbahnhof',pos:HB},
    {id:'lind',name:'Lindenhof',pos:LIND},
    {id:'gross',name:'Grossmünster',pos:[22,-22]},
    {id:'china',name:'Chinagarten',pos:CHINA},
    {id:'utli',name:'Uetliberg',pos:[-213,-40]},
    {id:'rap',name:'Rapperswil',pos:[458,618]},
    {id:'rhine',name:'Rhine Falls',pos:[FALLS,-860]},
    {id:'glar',name:'Glärnisch',pos:[250,960],far:true},
    {id:'hongg',name:'ETH Hönggerberg',pos:[-1466,-540]},
    {id:'west',name:'Zürich West',pos:[-1404,-52]},
    {id:'air',name:'Airport',pos:[1440,-140]},
    {id:'luz',name:'Lucerne',pos:[-1612,268]},
    {id:'pil',name:'Pilatus',pos:[-1893,668],far:true},
    {id:'lwv',name:'Landwasser Viaduct',pos:[-1212,846]}
  ],
  thermals:[[-180,-60],[-230,200],[140,-120],[320,40],[-420,-300],[200,700],[500,760],[-500,500],[700,-300],[0,-600],[-60,380],[380,-560]],
  async build(scene,ctx){
    await rest();reseed(21);const {upd,night,col,plat}=ctx;MASS=ctx.mass=[];
    await rest();this.dug=true;scene.add(await bits(ground(this)));this.dug=false;await rest();crags(this,60,{zones:[[FALLS-22,rhineZ(FALLS-22),78]]});waterMesh(scene,this,upd,{shallow:'#86c7c4',deep:'#2c6a8e'});
    await rest();const roads=draped(this),bank=quayLevel(this,zRiver);
    /* ---------- streets ---------- */
    await rest();const bhf=[];for(let z=22;z>=-104;z-=8)bhf.push([tx(z),z]);roads.add(bhf,6,'#b5ab9c');const BURK=[[tx(22),22],[-28.5,34],[-32.5,46]];roads.add(BURK,5,'#8c8780');
    await rest();const lq=[];for(let z=24;z>=-104;z-=8)lq.push([zRiver(z)+12.5,z]);roads.add(lq,4.6,'#8c8780',{on:bank.on});
    await rest();const wq=[];for(let z=18;z>=-30;z-=8)wq.push([zRiver(z)-11.5,z]);roads.add(wq,4,'#8c8780',{on:bank.on});
    await rest();const RINGP=[[tx(-104),-104],[-20,-110],[20,-100],[60,-86],[92,-81],[105,-57],[106,-20],[91,10],[67,28],[55.6,45.5]],ring=roads.add(RINGP,5,'#8c8780');
    // promenades along both shores near the city
    await rest();const promW=[],promE=[];for(let t=0;t<=1.001;t+=.1){promW.push(shore(0,t,1,5));if(t>.22)promE.push(shore(0,t,-1,5));}for(let t=.1;t<=.5;t+=.1)promE.push(shore(1,t,-1,5));
    await rest();roads.add(promW,3.2,'#9b8f79');roads.add(promE,3.2,'#9b8f79');
    // lake roads on both shores
    await rest();const lakeRoad=s=>{const p=[];for(let i=0;i<LAKE.length-1;i++)for(let t=0;t<1;t+=.25){if(s<0&&i===0&&t<.2)continue;if(s<0&&i===3){if(t===0)p.push(shore(3,0,s,17),[474,604],[478,624]);continue;}p.push(shore(i,t,s,s>0?27:i===0&&t>.3&&t<.7?35:17));}return roads.add(p,5,'#8c8780',{minH:.6});};
    await rest();const lw=lakeRoad(1),le=lakeRoad(-1);
    await rest();const uet=roads.add([[-60,-30],[-100,-8],[-140,-20],[-160,-52],[-182,-58],[-196,-44],[-206,-38]],3.6,'#8c8780');
    await rest();const V=[[-480,220],[330,-360],[-360,-420],[680,260],[170,560],[-640,-120],[520,-700],[-330,640],[60,-740],[-700,380],[860,-120]];
    await rest();const country=roadNet(this,roads,[[-30,-140],...V,[92,700],[FALLS-40,rhineZ(FALLS)+70],[-206,-38],[150,-160]],4,'#8c8780');
    await rest();roads.add([[92,700],[120,740],[110,790],[150,820],[150,860],[176,876]],2.2,'#c9b48f');
    await rest();const ETHR=[[54,-22],[57,-34],[57.5,-62],[55,-80],[59,-88]];roads.add(ETHR,3.8,'#8c8780');
    await rest();roads.add([[-206,-38],[-230,40],[-226,140],[-240,240],[-230,330]],2,'#c9b48f');
    // the lanes of the old town, laid with setts, and the pavements along Bahnhofstrasse and the quay
    await rest();const lane=lanes(zRiver,RINGP),walks=laneList(lane).map(([p,w])=>roads.add(p.filter((_,i)=>i%2===0||i===p.length-1),w,'#8d8984',{sett:1})).filter((_,i)=>i<11);
    await rest();for(const [p,d,w] of [[bhf,4.6,3],[bhf,-4.6,3],[lq,3.3,1.8],[RINGP.slice(0,4),3.4,1.7]])roads.add(p.map((a,i)=>{const b=p[Math.max(0,i-1)],c=p[Math.min(p.length-1,i+1)],x=c[0]-b[0],z=c[1]-b[1],l=Math.hypot(x,z);return [a[0]-z/l*d,a[1]+x/l*d];}),w,'#aba394',p===lq?{on:bank.on}:{});
    await rest();roads.add(bank.line(0,7.85),3.45,'#aba394',{on:bank.on,lift:.1});roads.add(bank.line(0,10.7).filter(p=>p[1]>17&&p[1]<33),3.6,'#aba394',{on:bank.on,lift:.08});roads.add(bank.line(1,7.4),2.95,'#aba394',{on:bank.on,lift:.1});roads.add(bank.line(1,13.3),2.9,'#aba394',{on:bank.on,lift:.1});
    await rest();await bits(roads.lay(scene));await rest();bridges(scene,ctx,this,roads);await rest();const farNet=await farRoads(scene,ctx,this,roads);
    await rest();for(const c of roads.curves)if(c.on)c.yf=c.on;plat.push({at:bank});this.pad=bank;
    await rest();ctx.surf=roads.grid();ctx.roads=roads;
    await rest();ctx.cars.push({k:'car',list:traffic(scene,upd,this,[lw,le,ring,...country].map(cv=>roads.curves.find(c=>c.curve===cv)),40,carParts(COLOURS),{speed:11,night,honk:ctx.honk}),colors:COLOURS});
    await rest();lamps(scene,night,roads.curves.slice(0,7),this,20);
    await rest();ctx.people=walkers(scene,upd,this,[...roads.curves.slice(0,7),...walks.slice(0,8).map(cv=>({...roads.curves.find(c=>c.curve===cv),w:.3}))],130,['#d9633b','#2f6fb3','#f4efe6','#3a9a6a','#e2b13c','#1d2230','#b8352c','#8fb3d9']);
    // the numbers go on from here as they always did: every tree and every village outside the town stays where it is
    await rest();reseed(COARSE?2095026116:573439868);
    /* ---------- trees ---------- */
    await rest();const extra=[];for(let t=.03;t<1;t+=.045){for(const s of [1,-1]){const [x,z]=shore(0,t,s,9.5);extra.push({x,z,c:pick(['#7fa857','#6f9c4c','#8bb35f']),s:1.15,fixed:1});}}
    await rest();for(let i=0;i<14;i++){const a=i/14*6.28;extra.push({x:LIND[0]+Math.cos(a)*6.5,y:9.25,z:LIND[1]+Math.sin(a)*6.5,c:'#6f9c4c',s:.95,fixed:1});}
    await rest();for(let i=0;i<6;i++)extra.push({x:CHINA[0]+(rnd()-.5)*26,z:CHINA[1]+(rnd()-.5)*26,c:pick(['#c2663f','#6f9c4c','#8bb35f']),s:1,fixed:1});
    await rest();for(let z=-96;z<20;z+=11)extra.push({x:tx(z)-4.2,z,c:'#7fa857',s:.78,fixed:1,up:1.7},{x:tx(z)+4.2,z:z+5,c:'#7fa857',s:.78,fixed:1,up:1.7});
    await rest();extra.push(...await woods(this));const first=Object.create(this,{height:{value:(x,z)=>this.land(x,z)}});
    await rest();ctx.trees=await bits(planting(scene,first,3800,(x,z,h,sl)=>{const r=wood(x,z,h,sl);return x*x+z*z<OLD*OLD?r:null;},extra));function wood(x,z,h,sl){
      if(h<1.6||h>150||sl>1.15)return null;if(Math.hypot(x+5,z+40)<92&&rnd()<.94)return null;if(Math.hypot(x-62,z+44)<44||x>58&&x<94&&z>-78&&z<-10)return null;const pi=piste(x,z);if(pi&&pi[0]<14)return null;
      if(lineDist(x,z,bhf)<6||lineDist(x,z,promW)<5||lineDist(x,z,promE)<5)return null;
      const forest=fbm(x*.012+7,z*.012);if(forest<.5&&rnd()<.88)return null;
      if(forest<.5&&h<40&&rnd()<.3)return {tall:true,c:pick(['#6f9c4c','#7fa857']),s:.9};
      return forest>.55||h>60?{pine:rnd()<.72,c:pick(['#2f5a3e','#3c6a47','#4c7a55','#2b4f38']),s:1.15}:{c:pick(['#7da557','#6a9850','#8cb262','#9fb85a','#5f8f45']),s:1.05};
    }
    await rest();this.dug=true;
    /* ---------- the old town ---------- */
    await rest();const list=[],town=await oldTown(this,{zr:zRiver,roads,l:lane,bhf,lq,poly:POLY,quays:[promE,promW,wq],uet:[[-60,-30],[-100,-8],[-140,-20],[-160,-52]],
      avoid:[[66,-44,36],[22,-19,12.5],[zRiver(-6)-17.2,-6,11.5],[LIND[0],LIND[1],13.5],[24,30,13.5],[HB[0],HB[1],25],[HB[0]-50,HB[1]-6,25],[-42.7,-24,8],[CHINA[0],CHINA[1],17],[-20,40,12]]});reseed(COARSE?1676011689:1957786794);
    await rest();const chim=[];V.forEach(([x,z])=>{village(this,list,x,z,14,48,swiss);if(!this.water(x,z)){const [cx,cz]=beside(roads,x+8,z+8,8);church(scene,this,cx,cz,rnd()*6,pick(['#4e7d6e','#8f5a45','#5f6670']));col.push([cx,cz,7]);for(let i=list.length-1;i>=0;i--)if(Math.hypot(list[i].x-cx,list[i].z-cz)<10)list.splice(i,1);chim.push([x,this.height(x,z)+9,z]);}});
    await rest();village(this,list,435,595,26,40,swiss);
    await rest();for(const [x,z,r] of ALPS)village(this,list,x,z,5,r*.6,swiss);
    await rest();offRoad(list,roads);list.push(...town,...homes(this));await bits(housing(scene,this,list,night,col));await rest();smoke(scene,upd,chim);for(const r of ctx.trees.rec)if(bank(r.x,r.z)!==null||Math.hypot(r.x-24,r.z-30)<13||town.some(o=>Math.hypot(o.x-r.x,o.z-r.z)<Math.max(o.w,o.d)*.62+.8)||Math.hypot(r.x+5,r.z+40)<95&&laneList(lane).some(([p,w])=>lineDist(r.x,r.z,p)<w/2+.5))ctx.trees.remove(r);
    await rest();const bells=[];ctx.bells=bells;
    await rest();herd(scene,upd,this,V.map(([x,z])=>[x+45,z-30,26]),44,['#f4f2ec','#3b3330','#8a5a3c','#f4f2ec','#b07a4a'],{bells,herds:ctx.herds});
    await rest();herd(scene,upd,this,ALPS.map(([x,z,r])=>[x+8,z+6,r*.55]),34,['#8a5a3c','#f4f2ec','#6b4a35','#b07a4a'],{bells,herds:ctx.herds});
    await rest();vineyards(scene,this);boulders(scene,this,[[150,800,40,16],[-150,715,60,14],[250,960,90,30]]);
    /* ---------- ETH, churches, bridges ---------- */
    await rest();const dark=std('#4a5160');
    // the Polyterrasse: stone slabs, planters with trees, benches
    await rest();const terr=add(scene,new THREE.BoxGeometry(18,1,62),flags('#c6bdad',.75,{snow:.45}),46,12.1,-44);terr.castShadow=false;(ctx.walls3??=[]).push([46,-44,9.2,31.2,0,6,12.6]);add(scene,new THREE.BoxGeometry(18.4,.3,62.4),ashlar('#b3a892'),46,11.55,-44);
    await rest();for(const z of [-72,-56,-22,-14]){add(scene,new THREE.BoxGeometry(2.4,.9,2.4),concrete('#aaa497'),39,13.05,z);add(scene,new THREE.BoxGeometry(2.1,.05,2.1),std('#5a4a3a',{surf:LAYER.forest,span:1.4,grain:1}),39,13.51,z);plant(scene,[{x:39,y:15.7,z,s:.86,c:'#6f9c4c'}]);col.push([39,z,1.4]);}
    await rest();for(const z of [-68,-52,-28])for(const x of [53.5]){const bn=new THREE.Group();for(let i=0;i<4;i++)add(bn,new THREE.BoxGeometry(.13,.06,3),boards('#9a7450',{span:.7}),x-.24+i*.155,13.05,z);for(let i=0;i<2;i++)add(bn,new THREE.BoxGeometry(.05,.14,3),boards('#9a7450',{span:.7}),x+.34,13.24+i*.2,z);for(const q of [-1.2,0,1.2]){add(bn,new THREE.BoxGeometry(.56,.42,.08),iron(),x,12.81,z+q);add(bn,new THREE.BoxGeometry(.06,.62,.08),iron(),x+.38,13.28,z+q);}scene.add(bake(bn));}
    await rest();const gm=new THREE.Group();gm.position.set(22,this.height(22,-22),-22);gm.rotation.y=-.35;const stone=ashlar('#bdb49c'),pale=ashlar('#d2c9b2',{span:1.7}),slate=copper('#4b524f');
    await rest();add(gm,new THREE.BoxGeometry(10,9,20),stone,0,4.5,3);add(gm,hipRoof(11,5,21),tiled(std('#8f6e5a')),0,11.5,3);
    await rest();for(const x of [-3.2,3.2]){add(gm,new THREE.BoxGeometry(4.2,20,4.2),stone,x,10,-7);for(const y of [9.2,14.4,20.1])add(gm,new THREE.BoxGeometry(4.7,.42,4.7),pale,x,y,-7);add(gm,new THREE.CylinderGeometry(1.95,2.25,3.6,8),stone,x,22.1,-7,.39);for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;add(gm,new THREE.ConeGeometry(.34,1.9,4),pale,x+Math.cos(a)*2.7,21.2,-7+Math.sin(a)*2.7);}
      add(gm,new THREE.CylinderGeometry(2.25,2.25,.3,8),pale,x,24,-7,.39);const dm=add(gm,new THREE.SphereGeometry(2.05,16,9,0,Math.PI*2,0,Math.PI/2),slate,x,24.1,-7,.39);dm.scale.y=1.45;add(gm,new THREE.CylinderGeometry(.42,.5,.9,8),pale,x,27.2,-7);add(gm,new THREE.ConeGeometry(.2,2,8),gold(),x,28.6,-7);add(gm,new THREE.SphereGeometry(.26,10,8),gold(),x,28,-7);}for(const [y,o] of [[8.75,.45],[.5,.35]])add(gm,new THREE.BoxGeometry(10+o,.4,20+o),pale,0,y,3);for(const q of [-1,1])for(let i=0;i<6;i++)add(gm,new THREE.BoxGeometry(.5,7.6,.7),stone,q*5.15,4,-5.3+i*3.4);
    await rest();{ const L=[];for(const x of [-3.2,3.2]){L.push(...faces(x,-7,2.1,[[15.4,.72,3.2,[-.95,.95]],[10.4,.6,2.4,[-.9,.9]]]));for(let i=0;i<8;i+=2){const a=i*Math.PI/4;L.push([x+Math.sin(a)*2.05,20.9,-7+Math.cos(a)*2.05,a,.75,2.3]);}}for(const s of [-1,1])for(let i=0;i<5;i++)L.push([s*5,3.6,-3+i*3.4,s*Math.PI/2,1.05,3.8]);L.push([0,.3,-7.2,Math.PI,2.1,4.4]);arches(gm,night,L);}
    await rest();for(const x of [-3.2,3.2]){const cl=add(gm,new THREE.CylinderGeometry(1.05,1.05,.16,18),std('#20263a'),x,18.8,-9.15);cl.rotation.x=Math.PI/2;const r=add(gm,new THREE.TorusGeometry(1.05,.11,5,20),gold(),x,18.8,-9.2);void r;}
    await rest();scene.add(mass(bake(gm)));hands(gm,upd,[-3.2,3.2].map(x=>[x,18.8,-9.27,Math.PI,1.05]));col.push([22,-22,9]);
    await rest();const fx=zRiver(-6)-17.2,fm=new THREE.Group();fm.scale.set(.84,1,.9);fm.position.set(fx,this.height(fx,-6),-6);
    await rest();add(fm,new THREE.BoxGeometry(8,8,18),stone,0,4,2);add(fm,new THREE.BoxGeometry(3.6,16,3.6),stone,0,8,-8);add(fm,new THREE.BoxGeometry(4.1,.4,4.1),pale,0,11,-8);add(fm,new THREE.BoxGeometry(4.2,.45,4.2),pale,0,16,-8);add(fm,new THREE.ConeGeometry(2.4,12,8),copper('#5e9484',{flatShading:true}),0,22,-8);add(fm,hipRoof(8.8,4,18.8),tiled(std('#8a5a4c')),0,10,2);{const L=faces(0,-8,1.8,[[11.6,.7,2.9,[-.8,.8]]]);for(const s of [-1,1])for(let i=0;i<5;i++)L.push([s*4,2.2,-4+i*3.2,s*Math.PI/2,1,4.2]);L.push([0,1.6,11,0,2,5]);arches(fm,night,L);}
    await rest();scene.add(mass(bake(fm)));col.push([fx,-12,3.2],[fx,-6.5,3.2],[fx,-1,3.2]);
    // St. Peter: the tower with the big clock faces
    await rest();const sp=new THREE.Group();sp.position.set(-42.7,this.height(-42.7,-27),-27);sp.rotation.y=.44;
    await rest();add(sp,new THREE.BoxGeometry(4.2,19,4.2),lime('#e6ddca'),0,9.5,0);add(sp,new THREE.ConeGeometry(3.1,10,4),copper('#4f8073',{flatShading:true}),0,24,0,Math.PI/4);for(const q of [-1,1])for(const e of [-1,1])add(sp,new THREE.BoxGeometry(.45,18.6,.45),ashlar('#b9ae98',{span:1.5}),q*1.95,9.3,e*1.95);
    await rest();for(let i=0;i<4;i++){const a=i*Math.PI/2,d=add(sp,new THREE.CylinderGeometry(1.7,1.7,.2,20),std('#20263a'),Math.sin(a)*2.15,15.5,Math.cos(a)*2.15);d.rotation.x=Math.PI/2;d.rotation.z=a;
      const r=add(sp,new THREE.TorusGeometry(1.7,.14,8,36),gold(),Math.sin(a)*2.2,15.5,Math.cos(a)*2.2);r.rotation.y=a;}
    await rest();add(sp,new THREE.BoxGeometry(5,6,9),lime('#e6ddca'),0,3,5.5);add(sp,new THREE.BoxGeometry(5.2,.9,9.2),ashlar('#b9ae98'),0,.4,5.5);add(sp,hipRoof(5.6,2.6,9.6),tiled(std('#9c4a33')),0,7.2,5.5);add(sp,new THREE.BoxGeometry(4.7,.4,4.7),ashlar('#c4b89f'),0,18.6,0);arches(sp,night,[...faces(0,0,2.1,[[9,.7,2.6,[-.8,.8]]]).filter(a=>a[2]<1),...[-1,1].flatMap(s=>[3,5.5,8].map(z=>[s*2.5,1.6,z,s*Math.PI/2,.9,3]))]);scene.add(mass(bake(sp)));hands(sp,upd,[0,1,2,3].map(i=>{const a=i*Math.PI/2;return [Math.sin(a)*2.29,15.5,Math.cos(a)*2.29,a,1.7];}));col.push([-42.7,-27,2.7],[-40.3,-22,2.8]);
    // Lindenhof: a raised square with linden trees and a low wall
    await rest();{const sq=new THREE.Group(),flat=(r,h,m,y,sh=true)=>{const q=add(sq,new THREE.CylinderGeometry(r,r,h,56),m,0,y,0);q.scale.z=1.42;q.castShadow=sh;};sq.position.set(LIND[0],0,LIND[1]);
      const lw2=add(sq,new THREE.CylinderGeometry(8.7,9.3,13.2,56,1,true),rubble('#b0a690',{side:THREE.DoubleSide,flatShading:false}),0,2.6,0);lw2.scale.z=1.42;flat(8.95,.28,ashlar('#c6bca6',{flatShading:false,span:1.6}),9.12,false);flat(8.55,.3,std('#b3a68c',{surf:LAYER.forest,span:3,grain:.9}),9.14,false);add(sq,rbox(1.4,1,1.4,.08,1),ashlar('#a49b88'),0,9.5,0);
      // a flight of steps up along the wall
      const sm=ashlar('#bdb39e'),n=22,lo=this.height(LIND[0]+7.3,LIND[1]+9.1)+.2;for(let i=0;i<n;i++){const a=mix(.72,1.98,i/(n-1)),r=9.75,c=Math.cos(a),q=Math.sin(a),y=mix(lo,9.02,i/(n-1)),dx=-q*r,dz=c*r*1.42;add(sq,new THREE.BoxGeometry(1.75,y+1,Math.hypot(dx,dz)*.82/(n-1)+.12),sm,c*r,(y-1)/2,q*r*1.42,Math.atan2(dx,dz));}
      scene.add(mass(bake(sq),.25));this.pad=(x,z)=>{const u=(x-LIND[0])/8.6,v=(z-LIND[1])/12.2;return u*u+v*v<1?9.29:bank(x,z);};}
    await rest();for(const z of [-70,-20]){const x=zRiver(z);const b=bake(stoneBridge(14.4,6,3));b.position.set(x,3.12,z);b.rotation.y=Math.atan(.35);scene.add(b);rail(ctx,x,z,14.4,6);plat.push({seg:[x-7.4*.944,z+7.4*.33,x+7.4*.944,z-7.4*.33],w:5.5,y:3.16});}
    await rest();{ const z=10,x=zRiver(z);const b=bake(stoneBridge(14.8,8,3));b.position.set(x,3.12,z);b.rotation.y=Math.atan(.35);scene.add(b);rail(ctx,x,z,14.8,8);plat.push({seg:[x-7.6*.944,z+7.6*.33,x+7.6*.944,z-7.6*.33],w:7.5,y:3.16});}
    await rest();ctx.walls3??=[];quayWalls(scene,ctx,zRiver,bank);
    await rest();ctx.hulls??=[];hauptbahnhof(scene,this,ctx);polybahn(scene,this,ctx);chinagarten(scene,this,ctx);
    /* ---------- tram on Bahnhofstrasse ---------- */
    await rest();for(const s of [-.7,.7]){const pts=[];for(let z=-100;z<=18;z+=4)pts.push(new THREE.Vector3(tx(z)+s,meshH(this,tx(z),z)+.25,z));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x5a5f68})));}
    await rest();const trams=[0,1].map(k=>{const g=new THREE.Group();for(let i=0;i<3;i++){coach(g,6.75,2.4,2.9,'#1f5aa0',{z:i*7,arm:i===1,ends:i===1?0:1});if(i<2)add(g,new THREE.BoxGeometry(2.1,2.3,.5),iron('#23262b'),0,1.45,i*7+3.5);}scene.add(bake(g));(ctx.hulls??=[]).push({o:g,s:[1.22,10.45,3.25],oz:7});ctx.rides.push({k:'tram',o:g,seat:[0,1.5,7],r:9,out:3});return g;});
    await rest();upd.push(t=>trams.forEach((g,k)=>{const u=(Math.sin(t*.06+k*2.4)+1)/2,z=mix(-98,4,u),x=tx(z);g.position.set(x+(k?1.4:-1.4),gnd(this,x,z),z);g.rotation.y=Math.atan(.35)+(k?Math.PI:0);}));
    /* ---------- S-Bahn along the lake ---------- */
    await rest();const track=[];for(let i=0;i<LAKE.length-1;i++){const l=Math.hypot(LAKE[i+1][0]-LAKE[i][0],LAKE[i+1][1]-LAKE[i][1]);for(let s=0;s<1;s+=6/l)track.push(shore(i,s,1,16));}
    await rest();const tp=track.map(([x,z])=>new THREE.Vector3(x,Math.max(1.6,meshH(this,x,z))+.3,z));
    await rest();for(const off of [-.7,.7])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tp.map(p=>p.clone().add(new THREE.Vector3(off,0,0)))),new THREE.LineBasicMaterial({color:0x5a5f68})));
    await rest();const cars=[];for(let i=0;i<5;i++){const g=new THREE.Group();coach(g,8.4,2.8,3.3,'#b81f2c',{y:.15,arm:i===0,ends:i===0||i===4?1:0,roof:'#8a8f96'});if(i<4)add(g,new THREE.BoxGeometry(2.3,2.5,.8),iron('#23262b'),0,1.8,-4.5);scene.add(bake(g));cars.push(g);ctx.hulls.push({o:g,s:[1.42,4.5,3.65]});if(i<2)ctx.rides.push({k:'train',o:g,seat:[0,1.8,0],r:9,out:4});}
    await rest();const curve=new THREE.CatmullRomCurve3(tp),CL=curve.getLength();
    await rest();upd.push(t=>{const u=(Math.sin(t*22/CL*1.6)+1)/2*(1-50/CL);cars.forEach((g,i)=>{const s=Math.min(1,u+i*9/CL);curve.getPointAt(s,T);curve.getPointAt(Math.min(1,s+.001),T2);g.position.copy(T);g.lookAt(T2.x,T.y,T2.z);});});
    /* ---------- boats, a lake steamer, swans ---------- */
    await rest();const boats=[];for(let i=0;i<20;i++){const g=new THREE.Group();g.add(dinghy(i%4?'#efece2':pick(['#b9583a','#48709b','#d9b65a'])));scene.add(bake(g));boats.push({g,seg:i%6,s:rnd(),off:(rnd()-.5)*.8,dir:i%2?1:-1});}
    await rest();upd.push((t,dt)=>boats.forEach((b,i)=>{b.s+=dt*.004*b.dir;if(b.s>1||b.s<0){b.dir*=-1;b.s=Math.min(1,Math.max(0,b.s));}const [ax,az]=LAKE[b.seg+1],[bx,bz]=LAKE[b.seg+2],w=LW[b.seg+1]*b.off;
      b.g.position.set(mix(ax,bx,b.s)+w*.8,.2+Math.sin(t*1.5+i)*.12,mix(az,bz,b.s)-w*.6);b.g.rotation.y=Math.atan2(WIND.x,WIND.z)+.6;b.g.rotation.z=Math.min(.25,WIND.speed*.03);}));
    await rest();const steam=[0,1].map(k=>{const g=steamer();scene.add(bake(g));ctx.hulls.push({o:g,s:[2.9,15,3.4]});ctx.rides.push({k:'steamer',o:g,seat:[0,1.6,5.4],r:16,out:0});return {g,u:k*.5,dir:k?-1:1};});
    await rest();const lakePts=LAKE.slice(0,6).map(([x,z])=>new THREE.Vector3(x,0,z));lakePts[0]=new THREE.Vector3(56,0,110);const lc=new THREE.CatmullRomCurve3(lakePts),LL=lc.getLength();
    await rest();upd.push((t,dt)=>steam.forEach(s=>{s.u+=s.dir*dt*2.8/LL;if(s.u>1||s.u<0){s.dir*=-1;s.u=Math.min(1,Math.max(0,s.u));}lc.getPointAt(s.u,T);lc.getPointAt(Math.min(1,Math.max(0,s.u+.002*s.dir)),T2);
      s.g.position.set(T.x+(s.dir>0?14:-14),.25+Math.sin(t)*.05,T.z);s.g.lookAt(T2.x+(s.dir>0?14:-14),.25,T2.z);}));
    await rest();swans(scene,upd,this);
    await rest();const moor=[];for(const [i,t0,t1,sd] of [[0,.12,.42,1],[0,.15,.5,-1],[1,.05,.3,1]])for(let t=t0;t<t1;t+=.022){const [x,z]=shore(i,t,sd,-4.5),[ax,az]=LAKE[i],[bx,bz]=LAKE[i+1];if(this.height(x,z)>-.8)continue;
      moor.push({x,y:.1,z,ry:Math.atan2(bx-ax,bz-az)+Math.PI/2*sd+(rnd()-.5)*.15,c:pick(['#e6e1d5','#a5835c','#ddd6c6','#4a6d8f','#94473a'])});}
    await rest();const mb=inst(afloat([hullGeo(4.2,1.5,.6),hullGeo(3.7,.86,.02).translate(0,.26,0),new THREE.BoxGeometry(1.24,.05,.28).translate(0,.47,.45),new THREE.BoxGeometry(1.12,.05,.28).translate(0,.47,-.75),new THREE.BoxGeometry(.62,.05,.4).translate(0,.52,1.6)]),boards('#ffffff',{span:.8,grain:.6}),moor);scene.add(mb);
    await rest();const op=[24,30],og=new THREE.Group();og.position.set(op[0],this.height(...op)-.3,op[1]);og.rotation.y=-.6;
    await rest();const os=ashlar('#ddd3bd'),ob=ashlar('#beb39b'),ol=lime('#e3dac6');add(og,new THREE.BoxGeometry(18,9,12),ol,0,4.5,0);add(og,new THREE.BoxGeometry(18.8,9,14.6),ob,0,-4.4,.8);add(og,hipRoof(18.6,3.4,12.6),copper('#6a9685',{flatShading:true}),0,10.6,0);for(const [y,o,h] of [[8.75,.7,.35],[6.1,.3,.25],[.55,.3,1.1]])add(og,new THREE.BoxGeometry(18+o,h,12+o),os,0,y,0);
    await rest();for(let i=-3;i<=3;i++){add(og,new THREE.CylinderGeometry(.32,.38,5.6,GFX.lite?8:16),ashlar('#e2d9c5',{flatShading:false}),i*2.2,3.6,6.6);for(const y of [.75,6.45])add(og,new THREE.BoxGeometry(.95,.24,.95),os,i*2.2,y,6.6);}
    await rest();add(og,new THREE.BoxGeometry(16,1,1.5),os,0,7.05,6.6);add(og,new THREE.BoxGeometry(16.4,.2,1.9),os,0,7.65,6.6);{const f=new THREE.Shape();f.moveTo(-8,0);f.lineTo(8,0);f.lineTo(0,2.3);f.lineTo(-8,0);add(og,new THREE.ExtrudeGeometry(f,{depth:1.3,bevelEnabled:false}),os,0,7.75,5.95);}
    await rest();{const L=[];for(let i=-3;i<3;i++)L.push([i*2.2+1.1,1.4,6,0,1.15,4]);for(const s of [-1,1])for(let i=-1;i<2;i++)L.push([s*9,2,i*3.4,s*Math.PI/2,1.2,4]);arches(og,night,L);}scene.add(mass(bake(og),.3));col.push([op[0],op[1],9]);
    /* ---------- Rapperswil castle and the wooden footbridge ---------- */
    await rest();const cx=458,cz=618,cy=this.height(cx,cz),cs=new THREE.Group();cs.position.set(cx,cy-.5,cz);
    await rest();const st2=rubble('#b8ad97'),ct=()=>tiled(std('#87503d'));add(cs,new THREE.BoxGeometry(22,7,14),st2,0,3.5,0);
    await rest();for(const [x,z,hh] of [[-11,-7,14],[11,-7,11],[11,7,12]]){add(cs,new THREE.CylinderGeometry(2.6,2.8,hh,GFX.lite?10:20),rubble('#b8ad97',{flatShading:false}),x,hh/2,z);add(cs,new THREE.ConeGeometry(3.2,4,GFX.lite?10:16),ct(),x,hh+2,z);for(let k=0;k<4;k++){const a=k*1.57+.8;add(cs,new THREE.BoxGeometry(.4,1.1,.4),pane(),x+Math.sin(a)*2.55,hh-2.2,z+Math.cos(a)*2.55,a);}}for(let i=-4;i<=4;i++)for(const e of [-1,1]){add(cs,new THREE.BoxGeometry(.75,1.15,.14),ashlar('#cfc4ab',{span:1.4}),i*2.1,4.3,e*7.02);add(cs,new THREE.BoxGeometry(.5,.9,.2),pane(),i*2.1,4.3,e*7.02);}add(cs,hipRoof(22.8,3.4,14.8),ct(),0,8.7,0);
    await rest();add(cs,new THREE.BoxGeometry(7,18,7),st2,-11,9,7);add(cs,new THREE.ConeGeometry(5.2,5,4),ct(),-11,20.5,7,Math.PI/4);for(let k=0;k<4;k++)for(const y of [11,15.2]){const a=k*1.5708;add(cs,new THREE.BoxGeometry(.7,1.5,.3),pane(),-11+Math.sin(a)*3.45,y,7+Math.cos(a)*3.45,a);}
    await rest();scene.add(mass(bake(cs)));col.push([cx,cz,13]);
    await rest();const nx0=415-.7*26,nz0=645+.7*26,nx1=415+.7*26,nz1=645-.7*26,bl=Math.hypot(nx1-nx0,nz1-nz0),ba=Math.atan2(nx1-nx0,nz1-nz0);
    await rest();add(scene,new THREE.BoxGeometry(3,.5,bl),boards('#94785a'),(nx0+nx1)/2,1.5,(nz0+nz1)/2,ba);
    await rest();const fb=new THREE.Group();for(let i=0;i<=12;i++){const u=i/12;for(const e of [-1.35,1.35]){const X=mix(nx0,nx1,u)+Math.cos(ba)*e,Q=mix(nz0,nz1,u)-Math.sin(ba)*e;add(fb,new THREE.CylinderGeometry(.15,.17,5,7),boards('#6d5642'),X,-.8,Q);add(fb,new THREE.BoxGeometry(.09,1,.09),boards('#86694c'),X,2.25,Q);}}for(const e of [-1.35,1.35])for(const y of [2.3,2.72])add(fb,new THREE.BoxGeometry(.07,.09,bl),boards('#86694c'),(nx0+nx1)/2+Math.cos(ba)*e,y,(nz0+nz1)/2-Math.sin(ba)*e,ba);scene.add(bake(fb));
    await rest();plat.push({seg:[nx0,nz0,nx1,nz1],w:3,y:1.75});
    /* ---------- Uetliberg tower ---------- */
    await rest();const ux=-213,uz=-40,uy=this.height(ux,uz),ut=new THREE.Group();ut.position.set(ux,uy,uz);
    await rest();for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,m=add(ut,new THREE.CylinderGeometry(.18,.26,32,8),iron('#6b7076'),Math.cos(a)*2.2,16,Math.sin(a)*2.2);m.rotation.z=Math.cos(a)*.06;m.rotation.x=-Math.sin(a)*.06;}
    await rest();for(let y=4;y<32;y+=4){const w=3.3*(1-y/75);for(let i=0;i<4;i++){const a=i*Math.PI/2,o=w/2+.02;add(ut,new THREE.BoxGeometry(w,.12,.12),iron('#6b7076'),Math.sin(a)*o,y,Math.cos(a)*o,a);const d=add(ut,new THREE.BoxGeometry(.07,Math.hypot(w,4),.07),iron('#7c8187'),Math.sin(a)*o,y-2,Math.cos(a)*o);d.rotation.order='YXZ';d.rotation.y=a;d.rotation.z=(y%8?1:-1)*Math.atan2(w,4);}add(ut,new THREE.BoxGeometry(2.6,.08,1),iron('#8b9095'),0,y,((y/4)%2-.5)*1.4);const st=add(ut,new THREE.BoxGeometry(.8,.08,4.6),iron('#8b9095'),((y/4)%2?.8:-.8),y-2,0);st.rotation.x=((y/4)%2?1:-1)*.95;}
    await rest();add(ut,new THREE.BoxGeometry(5.2,.22,5.2),iron('#6b7076'),0,30.45,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const y of [31,31.55])add(ut,new THREE.BoxGeometry(5.2,.07,.07),iron('#7c8187'),Math.sin(a)*2.56,y,Math.cos(a)*2.56,a);for(let k=-6;k<=6;k++)add(ut,new THREE.BoxGeometry(.04,1.1,.04),iron('#7c8187'),Math.sin(a)*2.56+Math.cos(a)*k*.42,31,Math.cos(a)*2.56-Math.sin(a)*k*.42);}add(ut,new THREE.CylinderGeometry(.06,.14,7,8),coat('#c8cbce'),0,35,0);
    await rest();scene.add(mass(bake(ut)));col.push([ux,uz,3.4]);
    /* ---------- Rhine: upstream water, the falls with spray, Laufen castle ---------- */
    await rest();const rs=[];for(let x=FALLS-2;x<=2146;x+=8){const z=rhineZ(x);rs.push(x,0,z-16,x,0,z+16);}
    await rest();const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(rs),3));
    await rest();const idx=[];for(let i=0;i<rs.length/6-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}rg.setIndex(idx);rg.computeVertexNormals();
    await rest();waterMesh(scene,this,upd,{y:17.4,geo:rg,shallow:'#79bcc0',deep:'#3c7f98',amp:.6});
    await rest();const zf=rhineZ(FALLS);for(let i=0;i<14;i++){rnd();rnd();}
    // three steps of white water between the two rocks
    await rest();for(const [dx,dz,w,h] of [[-1.6,0,31,18],[-4.4,-9,9,9.5],[-4.6,8.6,12,8],[-5.4,.4,5,6.5]]){const c=cascade(w,h);c.position.set(FALLS+dx,h/2-.6,zf+dz);c.rotation.y=-Math.PI/2;scene.add(c);}
    await rest();{const R=[];for(const [x,z,q,y,t] of [[-4.6,-3.4,4.3,4.2,2.5],[-4.4,4.4,3.9,4.6,2.7],[-6.2,-5.6,2.6,1.4],[-6,6.6,2.4,1.2],[-7,-13,2.4,1],[-7.5,12.5,2.8,1],[-10,1,1.6,0]])R.push({x:FALLS+x,y,z:zf+z,s:q*.9,sy:q*(t||1.25),ry:z*3+x,c:'#a0968a'});scene.add(inst(rockGeo(),rubble('#ffffff',{span:2.6}),R));}
    await rest();const SP=260,spp=new Float32Array(SP*3),sa=new Float32Array(SP).map(()=>Math.random()*3);
    await rest();const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(spp,3));gorge(scene,this,zf,upd);const spr=new THREE.Points(sg,sprayMat(6.5,.3));spr.frustumCulled=false;scene.add(spr);
    await rest();upd.push((t,dt)=>{for(let i=0;i<SP;i++){sa[i]+=dt;if(sa[i]>3)sa[i]=0;const a=sa[i],r=(i*7.31)%1;spp[i*3]=FALLS-6-a*4+WIND.x*a*2;spp[i*3+1]=.5+a*5-a*a*.9;spp[i*3+2]=zf-14+r*28+WIND.z*a*2;}sg.attributes.position.needsUpdate=true;});
    await rest();const lx=FALLS-30,lz=zf+46,lc2=new THREE.Group();lc2.position.set(lx,this.height(lx,lz)-.3,lz);
    await rest();const ll=lime('#e2d8c3'),lt=()=>tiled(std('#8a4d3c'));add(lc2,new THREE.BoxGeometry(18,8,9),ll,0,4,0);add(lc2,new THREE.BoxGeometry(18.3,1.6,9.3),rubble('#a89e8c'),0,.4,0);add(lc2,hipRoof(19,5,10),lt(),0,10.5,0);for(let i=-3;i<=4;i++)for(const e of [-1,1])for(const y of [2.9,5.9]){add(lc2,new THREE.BoxGeometry(1,1.5,.12),ashlar('#c9bea6',{span:1.4}),i*2.1,y,e*4.52);add(lc2,new THREE.BoxGeometry(.72,1.2,.18),pane(),i*2.1,y,e*4.52);}
    await rest();add(lc2,new THREE.BoxGeometry(4,15,4),ll,-8,7.5,0);add(lc2,new THREE.ConeGeometry(3.2,6,4),lt(),-8,18,0,Math.PI/4);for(let k=0;k<4;k++){const a=k*1.5708;add(lc2,new THREE.BoxGeometry(.7,1.3,.2),pane(),-8+Math.sin(a)*2,12.6,Math.cos(a)*2,a);}
    await rest();scene.add(mass(bake(lc2)));col.push([lx,lz,10]);
    /* ---------- mountain hut and cable car ---------- */
    await rest();const hx=176,hz=884,hy=this.height(hx,hz),hut=new THREE.Group();hut.position.set(hx,hy-.4,hz);
    await rest();add(hut,new THREE.BoxGeometry(9,5,6),boards('#80573b'),0,2.5,0);add(hut,new THREE.BoxGeometry(9.2,1.6,6.2),rubble('#a79e90'),0,.8,0);add(hut,hipRoof(10.4,3,7.4),tiled(std('#68615c')),0,6.5,0);for(let i=-2;i<=2;i++)for(const e of [-1,1]){add(hut,new THREE.BoxGeometry(1,1.2,.1),boards('#c9bfa9',{span:.6}),i*1.7,3,e*3.02);add(hut,new THREE.BoxGeometry(.74,.94,.16),pane(),i*1.7,3,e*3.02);for(const q of [-1,1])add(hut,new THREE.BoxGeometry(.3,1.2,.12),boards('#8d3b2e',{span:.4}),i*1.7+q*.68,3,e*3.03);}add(hut,new THREE.BoxGeometry(1.1,2.1,.14),boards('#5f402c',{span:.6}),3.6,1.1,3.08);scene.add(mass(bake(hut)));col.push([hx,hz,6]);
    await rest();const A=new THREE.Vector3(92,this.height(92,700)+8,700),B=new THREE.Vector3(hx-10,hy+10,hz-10);
    await rest();for(const off of [-1.2,1.2])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([A.clone().add(new THREE.Vector3(off,0,0)),B.clone().add(new THREE.Vector3(off,0,0))]),new THREE.LineBasicMaterial({color:0x30343c})));
    await rest();for(const p of [A,B,A.clone().lerp(B,.5)]){const gh=this.height(p.x,p.z);add(scene,new THREE.CylinderGeometry(.35,.7,Math.max(1,p.y-gh+1),10),concrete('#a5a29a',{flatShading:false}),p.x,(p.y+gh)/2,p.z);add(scene,new THREE.BoxGeometry(3.4,.3,.5),iron('#6b7076'),p.x,p.y+.2,p.z);}
    await rest();const gond=[0,1].map(i=>{const g=new THREE.Group(),c=coat(i?'#b9482f':'#d8a83c'),gl=pane();add(g,rbox(3,1.1,2.4,.22,2),c,0,-.72,0);add(g,rbox(2.86,1.2,2.26,.16,2),gl,0,.22,0);add(g,rbox(3,.4,2.4,.16,2),c,0,1,0);for(const a of [-1,0,1])for(const e of [-1,1])add(g,new THREE.BoxGeometry(.1,1.2,.08),c,a*1.38,.22,e*1.12);add(g,new THREE.CylinderGeometry(.05,.05,1.6,6),iron(),0,1.9,0);scene.add(bake(g));return g;});gond.forEach(o=>ctx.rides.push({k:'gondola',o,seat:[0,-.6,0],r:13,out:4}));
    await rest();upd.push(t=>gond.forEach((g,i)=>{const u=(Math.sin(t*.03+i*Math.PI)+1)/2;g.position.copy(A).lerp(B,u);g.position.y-=2.4;g.position.x+=i?1.2:-1.2;g.rotation.z=Math.sin(t*1.3)*.02*WIND.speed;}));
    /* ---------- Swiss flags that follow the wind ---------- */
    await rest();for(const [x,z] of [[46,-76],[46,-12],[8,-36],[hx+6,hz+4],[cx,cz-14],[HB[0]+18,HB[1]+12]]){const y=Math.hypot(x-46,z+44)<40?12.6:this.height(x,z);
      add(scene,new THREE.CylinderGeometry(.08,.08,7,5),coat('#d3d4d2'),x,y+3.5,z);const f=new THREE.Group();f.position.set(x,y+6.1,z);scene.add(f);
      add(f,new THREE.BoxGeometry(.05,1.6,1.6),std('#d52b1e'),0,0,.85);add(f,new THREE.BoxGeometry(.07,.36,1.1),std('#ffffff'),0,0,.85);add(f,new THREE.BoxGeometry(.07,1.1,.36),std('#ffffff'),0,0,.85);
      upd.push(t=>{f.rotation.y=Math.atan2(WIND.x,WIND.z)+Math.sin(t*(2+WIND.speed*.4)+x)*.08*WIND.speed;});}
    await rest();installations(scene,ctx);
    /* ---------- sky, haze, far mountains ---------- */
    await rest();birds(scene,upd,ctx.thermals,{per:4,flocks:4});clouds(scene,upd,this.size,ctx.thermals);stars(scene,night);
    await rest();ranges(scene,upd,[
      {r:3650,f:2.2,seed:3,haze:.36,hazeY:150,rock:'#5d6b4c',dark:'#3f4f38',amp:a=>112+80*Math.max(0,-Math.sin(a))+66*Math.max(0,-Math.cos(a))},
      {r:4350,f:3.4,seed:7,haze:.38,hazeY:330,rock:'#77716a',dark:'#4d5a45',snow:'#eceef0',snowY:480,amp:a=>190+860*Math.pow(Math.max(0,Math.sin(a)),1.4)+70*Math.max(0,-Math.cos(a))},
      {r:5000,f:5,seed:11,haze:.48,hazeY:430,rock:'#77736f',dark:'#5a5f58',snow:'#eceef0',snowY:560,amp:a=>160+1070*Math.pow(Math.max(0,Math.sin(a+.25)),1.6)}]);
    await rest();mist(scene,upd,mistSpots(this,[[60,120,900],[300,480,900],[-150,-860,500],[-400,0,1100],[200,-400,1000]],70));
    /* ---------- the new land around it ---------- */
    await rest();reseed(880221);await frame(scene,this);await farBuild(scene,ctx,this,farNet);
  }
};
// boulders at the water's edge, ledges and shrubs on the banks below the falls, foam and drifting spray
function gorge(scene,map,zf,upd){let q=6151;const R=()=>(q=(q*16807)%2147483647)/2147483647,st=[],bu=[],lite=GFX.lite;for(let i=0;i<5200&&(st.length<(lite?46:110)||bu.length<(lite?50:170));i++){const x=FALLS-88+R()*112,z=zf-66+R()*132,h=map.height(x,z);if(h<-1||h>24||x>FALLS-1&&Math.abs(z-rhineZ(x))<19)continue;const sl=Math.hypot(map.height(x+1.5,z)-h,map.height(x,z+1.5)-h)/1.5;
    if(h<1.1&&st.length<(lite?46:120)){const s=.5+R()*R()*2.3;st.push({x,y:h+s*.1,z,s,sy:s*.75,ry:R()*6,rx:R()*.6,c:['#a39988','#8f8676','#b0a694'][i%3]});}
    else if(h>1.6&&bu.length<(lite?50:170)&&fbm(x*.09+3,z*.09)>.47){const s=(1.3+R()*2.4)*(sl>1.4?.8:1);bu.push({x,y:h-.15*s,z,s,sy:s*(.7+R()*.5),ry:R()*6,c:leafTint(['#5f8f45','#6f9a4c','#4f7f3c','#7d9a4a'][i%4],.55+R()*.3)});}}
  scene.add(inst(rockGeo(),rubble('#ffffff',{span:2.2}),st),inst(bushGeo('twig',lite?6:14),leafMaterial(.08),bu));
  for(const [dx,r] of [[-19,17],[-9,11]]){const f=foam(r);f.position.set(FALLS+dx,.32+r*.004,zf);scene.add(f);}
  // a slow veil of spray over the pool
  const n=lite?26:70,p=new Float32Array(n*3),a=Array.from({length:n},()=>[R()*9,R(),R()]),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,sprayMat(17,.1));m.frustumCulled=false;scene.add(m);
  upd.push((t,dt)=>{for(let i=0;i<n;i++){const e=a[i];e[0]=(e[0]+dt)%9;const k=e[0]/9;p[i*3]=FALLS-5-k*(9+e[1]*8)+WIND.x*k*7;p[i*3+1]=.6+Math.sin(k*2.6)*(5+e[2]*6);p[i*3+2]=zf-13+e[1]*26+WIND.z*k*7;}g.attributes.position.needsUpdate=true;});}
// open boats ride a little higher than the lake, or the waves would show inside
const afloat=l=>mergeSoft(l).translate(0,.12,0);
function mistSpots(map,areas,n){const out=[];for(const [cx,cz,R] of areas)for(let i=0,c=0;i<n*2&&c<n/areas.length;i++){const x=cx+(rnd()-.5)*R,z=cz+(rnd()-.5)*R,h=map.height(x,z);if(h>18)continue;c++;out.push([x,Math.max(0,h)+3+rnd()*6,z,90+rnd()*120]);}return out;}

function hauptbahnhof(scene,map,{col,night}){
  const [x,z]=HB,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y-.4,z);
  const st=ashlar('#cfc3a8'),band=ashlar('#bcb096',{span:1.7}),roof=std('#5d6165',{surf:LAYER.paving,span:2.4,grain:.8,roughness:.7}),dark=iron('#4a4f55');
  add(g,new THREE.BoxGeometry(46,12,12),st,0,6,0);add(g,new THREE.BoxGeometry(14,17,13),st,0,8.5,0);
  for(const [y,o,h] of [[11.8,.8,.5],[6.6,.35,.28],[1,.4,1.6]]){add(g,new THREE.BoxGeometry(46+o,h,12+o),band,0,y,0);}for(const [y,o,h] of [[16.8,.9,.5],[12.6,.4,.3]])add(g,new THREE.BoxGeometry(14+o,h,13+o),band,0,y,0);
  for(const s of [-1,1]){add(g,new THREE.BoxGeometry(6,15,7),st,s*20,7.5,0);add(g,new THREE.BoxGeometry(6.6,.45,13),band,s*20,14.8,0);add(g,hipRoof(6.6,3,7.6),roof,s*20,16.5,0);}
  add(g,hipRoof(34,4,13),roof,0,14,0);add(g,hipRoof(15,3.4,14),roof,0,18.7,0);
  {const L=[[0,1.2,6.6,0,6.4,9.6],[-4.9,1.6,6.55,0,1.7,6],[4.9,1.6,6.55,0,1.7,6]];for(let i=-6;i<=6;i++)if(Math.abs(i)>2)L.push([i*3.3,1.9,6.05,0,1.7,4],[i*3.3,7.3,6.05,0,1.4,3.4]);for(let i=-6;i<=6;i++)if(Math.abs(i)>2)L.push([i*3.3,7.3,-6.05,Math.PI,1.4,3.4]);for(const z2 of [-3.6,0,3.6])L.push([23.02,1.9,z2,Math.PI/2,1.7,4],[23.02,7.3,z2,Math.PI/2,1.4,3.4]);for(const q of [-1,1])for(const e of [-1.6,1.6])L.push([q*20+e,12,3.55,0,1,2.2]);arches(g,night,L,'#c3b79d');}
  // the train hall reaching west
  const hall=new THREE.Mesh(new THREE.CylinderGeometry(13,13,64,20,1,true,-Math.PI/2,Math.PI),hallGlass());hall.rotation.z=Math.PI/2;hall.position.set(-50,6,-6);hall.scale.set(1,1,.55);hall.castShadow=true;g.add(hall);
  for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(13,.35,6,28,Math.PI),dark);r.position.set(-20-i*15,6,-6);r.rotation.y=Math.PI/2;r.scale.set(1,.55,1);g.add(r);}
  for(let i=0;i<4;i++){const tr=new THREE.Group();for(let k=0;k<3;k++)coach(tr,18.2,2.7,3.2,i%2?'#b81f2c':'#e4e2dc',{z:(k-1)*18.7,low:i%2?'#eceae3':'#b81f2c',ends:k===1?0:1});tr.rotation.y=Math.PI/2;tr.position.set(-56,0,-14+i*5.6);g.add(tr);}
  scene.add(mass(bake(g)));col.push([x,z,9],[x-16,z,7],[x+16,z,7],[x-30,z-6,12],[x-50,z-6,12],[x-70,z-6,12]);
}
// the train hall: ribbed glass and steel sheets
function hallGlass(){const m=std('#8f979c',{side:THREE.DoubleSide,flatShading:false,roughness:.4,surf:-1}),p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p.call(m,s,r);s.vertexShader='varying vec3 vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=vec3(atan(position.x,position.z)*13.,position.y,normal.z);');s.fragmentShader='varying vec3 vH;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 q=vH.xy/vec2(1.36,1.),f=abs(fract(q)-.5),w=fwidth(q);float a=1.-smoothstep(.2,.7,max(w.x,w.y)),k=smoothstep(.5-.07-w.y,.5-.05,f.y),j=smoothstep(.5-.05-w.x,.5-.03,f.x),gl=step(abs(vH.x),7.5);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.72,.76,.78),vec3(.10,.13,.15),gl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.17,.18),max(k,j)*a);}`);};m.customProgramCacheKey=()=>'hall';m.userData.std=0;return m;}
function polybahn(scene,map,{upd,rides,night,hulls}){
  const [a,b]=POLY,A=new THREE.Vector3(a[0],map.height(...a)+.6,a[1]),B=new THREE.Vector3(b[0],12.9,b[1]);
  const dir=B.clone().sub(A),L=dir.length(),ang=Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),ry=Math.atan2(dir.x,dir.z);
  // the viaduct: deck, rails, sleepers, railings and slim piers with a head
  const deck=new THREE.Group(),iron=std('#59606b',{roughness:.6}),rust=std('#7a5a48'),steel=std('#aab0b8',{metalness:.6,roughness:.35}),stone=std('#b9ad98'),green=std('#3f6b58',{roughness:.6});deck.position.set((A.x+B.x)/2,(A.y+B.y)/2-.4,(A.z+B.z)/2);deck.rotation.set(-ang,ry,0,'YXZ');
  add(deck,new THREE.BoxGeometry(2.9,.3,L),iron,0,-.1,0);for(const s of [-1,1]){add(deck,new THREE.BoxGeometry(.24,.62,L),iron,s*1.2,-.42,0);add(deck,new THREE.BoxGeometry(.09,.14,L),steel,s*.62,.2,0);add(deck,new THREE.BoxGeometry(.06,.06,L),green,s*1.42,.98,0);add(deck,new THREE.BoxGeometry(.05,.05,L),green,s*1.42,.55,0);}
  for(let q=-L/2+.4;q<L/2;q+=1.1)add(deck,new THREE.BoxGeometry(1.8,.08,.26),rust,0,.09,q);for(let q=-L/2+.6;q<L/2;q+=2.2)for(const s of [-1,1])add(deck,new THREE.BoxGeometry(.06,.95,.06),green,s*1.42,.5,q);scene.add(bake(deck));deck.userData.step=.3;mass(deck);
  const pg=new THREE.Group();for(let i=1;i<8;i++){const p=A.clone().lerp(B,i/8),gh=meshH(map,p.x,p.z),h=p.y-gh-.95;if(h<.6)continue;add(pg,new THREE.CylinderGeometry(.42,.58,h,10),stone,p.x,gh+h/2,p.z);add(pg,new THREE.BoxGeometry(1.2,.32,2.9),stone,p.x,gh+h+.05,p.z,ry-Math.PI/2);add(pg,new THREE.BoxGeometry(1.5,.5,1.5),stone,p.x,gh+.2,p.z);}
  // two little stations with a tiled roof
  for(const [p,s,w,h] of [[A,-1,7,5.2],[B,1,6,4.6]]){const x=p.x+s*(w/2),y=p.y-.6,g=new THREE.Group(),wall=std('#ead3a4'),trim=std('#f6efdf'),low=std('#b9a98d');g.position.set(x,y,p.z);add(g,new THREE.BoxGeometry(w,h+2,7),wall,0,h/2-1,0);add(g,new THREE.BoxGeometry(w+.3,1.2+2,7.3),low,0,-.4,0);add(g,new THREE.BoxGeometry(w+.7,.3,7.7),trim,0,h,0);add(g,new THREE.BoxGeometry(w+.2,.18,7.2),trim,0,h*.7,0);
    for(const q of [-1,1])for(const e of [-1,1])add(g,new THREE.BoxGeometry(.4,h,.4),trim,q*(w/2),h/2,e*3.5);add(g,hipRoof(w+1.6,2.2,8.6),tiled(std('#a8482f')),0,h+1.2,0);const st=[];for(const e of [-1,1])for(let k=-1;k<=1;k++)st.push([k*w*.3,1.5,e*3.52,e>0?0:Math.PI,1.05,2.2]);for(const k of [-1,1])st.push([s*(w/2+.02),1.5,k*2,s>0?Math.PI/2:-Math.PI/2,1.05,2.2]);st.push([s*(w/2+.02),.25,0,s>0?Math.PI/2:-Math.PI/2,1.5,2.9]);st.push([-s*(w/2+.02),.5,0,s>0?-Math.PI/2:Math.PI/2,2.9,3.5]);arches(g,night,st,'#f6efdf');
    const c=add(g,new THREE.CylinderGeometry(.62,.62,.12,24),std('#fbf7ec',{flatShading:false}),s*(w/2+.12),h*.7+.5,0);c.rotation.z=Math.PI/2;for(const [l,r] of [[.42,.6],[.56,-1.3]])add(g,new THREE.BoxGeometry(.03,l,.06),std('#1d2230'),s*(w/2+.2),h*.7+.5+Math.cos(r)*l*.45,Math.sin(r)*l*.45).rotation.x=r;pg.add(g);}
  scene.add(mass(bake(pg)));
  // the red car: stepped cabin, panorama glass, lamps, brass rails
  const car=new THREE.Group(),red=std('#c8202e',{roughness:.35}),glass=std('#26303f',{roughness:.12}),cream=std('#f4f2ec');add(car,rbox(2.4,1.25,5.2,.18,2),red,0,1,0);add(car,rbox(2.28,1.1,4.9,.12,2),glass,0,2,0);add(car,rbox(2.5,.3,5.4,.12,2),cream,0,2.68,0);add(car,new THREE.BoxGeometry(2.44,.09,5.22),cream,0,1.32,0);for(const z of [-2.35,-.82,.82,2.35])for(const e of [-1,1])add(car,new THREE.BoxGeometry(.08,1.1,.14),red,e*1.13,2,z);add(car,rbox(2,.34,4.4,.1,1),std('#3a414d'),0,.3,0);for(const e of [-1,1])for(const f of [-1,1])add(car,new THREE.SphereGeometry(.13,10,8),std('#fff3cf',{flatShading:false}),e*.75,.9,f*2.6);
  car.rotation.order='YXZ';car.rotation.y=ry;car.rotation.x=-ang;scene.add(bake(car));hulls.push({o:car,s:[1.25,2.65,2.9]});rides.push({k:'polybahn',o:car,seat:[0,1.2,0],r:7,out:3});
  upd.push(t=>{const u=ss(0,1,(Math.sin(t*.09)+1)/2);car.position.copy(A).lerp(B,u);});
}
function chinagarten(scene,map,{col}){
  const [x,z]=CHINA,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=.6;
  add(g,new THREE.BoxGeometry(12,.5,12),ashlar('#cfc6b2'),0,.25,0);add(g,new THREE.BoxGeometry(12.6,.24,12.6),ashlar('#b3aa97'),0,.1,0);const rd=std('#8f2f25',{roughness:.45,flatShading:false,span:1.6,grain:.4}),yt=()=>tiled(std('#b98f35',{roughness:.45}),.26,.3);
  for(const [a,b] of [[-4,-4],[4,-4],[-4,4],[4,4]]){add(g,new THREE.CylinderGeometry(.24,.26,4,14),rd,a,2.3,b);add(g,new THREE.CylinderGeometry(.4,.45,.3,14),ashlar('#b3aa97',{flatShading:false}),a,.6,b);}for(const e of [-1,1])for(const [y,h,w] of [[4.15,.36,.24],[3.5,.14,.1],[1.1,.1,.09]]){add(g,new THREE.BoxGeometry(8,h,w),rd,0,y,e*4);if(y>2||e<0)add(g,new THREE.BoxGeometry(w,h,8),rd,e*4,y,0);}for(let i=-9;i<=9;i++)add(g,new THREE.BoxGeometry(.05,.6,.05),rd,i*.4,.8,-4);
  const r1=add(g,new THREE.ConeGeometry(8.4,2.6,4),yt(),0,5.4,0,Math.PI/4);r1.scale.set(1,1,1);
  const r2=add(g,new THREE.ConeGeometry(4.6,2.2,4),yt(),0,7.4,0,Math.PI/4);void r2;for(const [R,y] of [[5.9,4.25],[3.25,6.45]])for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,c=add(g,new THREE.ConeGeometry(.16,1.1,6),std('#8d6a2c'),Math.sin(a)*R*1.36,y+.28,Math.cos(a)*R*1.36);c.rotation.order='YXZ';c.rotation.y=a;c.rotation.x=.9;}
  add(g,new THREE.SphereGeometry(.4,8,6),gold(),0,8.7,0);
  const pond=new THREE.Mesh(new THREE.CircleGeometry(7,20),std('#3f6457',{roughness:.06,surf:-1,envMapIntensity:1.4}));pond.rotation.x=-Math.PI/2;pond.position.set(10,.2,-6);g.add(pond);
  for(const e of [-.72,.72])for(const [q,y] of [[.13,0],[.07,.75]])add(g,new THREE.TorusGeometry(3,q,6,22,Math.PI),rd,10+e,y,-6).rotation.y=Math.PI/2;for(let i=1;i<16;i++){const a=i/16*Math.PI;add(g,new THREE.BoxGeometry(1.4,.1,.62),boards('#8d6a48',{span:.5}),10,Math.sin(a)*2.96,-6+Math.cos(a)*2.96);if(i%3===2)for(const e of [-.72,.72])add(g,new THREE.BoxGeometry(.08,.8,.08),rd,10+e,Math.sin(a)*3+.38,-6+Math.cos(a)*3);}
  scene.add(mass(bake(g),.3));col.push([x,z,7]);
}
function vineyards(scene,map){
  const rows=[];
  for(const [cx,cz] of [[170,250],[250,340],[330,450],[205,295],[120,195]]){
    let best=null;for(let k=0;k<40;k++){const x=cx+(rnd()-.5)*80,z=cz+(rnd()-.5)*80,h=map.height(x,z);if(h<4||map.water(x,z))continue;const gx=(map.height(x+4,z)-map.height(x-4,z))/8,gz=(map.height(x,z+4)-map.height(x,z-4))/8;const s=Math.hypot(gx,gz);if(s>.12&&s<.6&&(!best||-gz-gx*.3>best.k))best={x,z,k:-gz-gx*.3,gx,gz};}
    if(!best)continue;const a=Math.atan2(best.gx,best.gz);
    for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++){const ox=Math.cos(a)*i*2.6+Math.sin(a)*j*5.2,oz=-Math.sin(a)*i*2.6+Math.cos(a)*j*5.2,x=best.x+ox,z=best.z+oz,h=map.height(x,z);if(h<2||map.water(x,z))continue;
      rows.push({x,y:meshH(map,x,z)+.55,z,sx:.7,sy:1.1,sz:5,ry:a+Math.PI/2,c:pick(['#5f8f3c','#6f9c45','#7aa34c'])});}
  }
  // leaves on wires between posts
  {const n=GFX.lite?6:18,L=[];for(let i=0;i<n;i++)L.push([i%3?'twig':'twig2',0,-.35,-2.4+(i+.5)*4.8/n,[(i%2?.4:-.4),1,.25*Math.sin(i*2.1)],1.15,1.15,i*1.1,.45,1.15]);scene.add(inst(cards(L,.7),leafMaterial(.1),rows.map(r=>({...r,sx:1,sy:1,sz:1,c:leafTint(r.c)})),!GFX.lite));
    scene.add(inst(new THREE.CylinderGeometry(.045,.05,1.7,5),boards('#ffffff',{span:.6}),rows.flatMap(r=>[-2.4,0].map(o=>({x:r.x+Math.sin(r.ry)*o,y:r.y+.2,z:r.z+Math.cos(r.ry)*o,c:'#8d7458'}))),false));}
}
function swans(scene,upd,map){
  const list=[];for(let i=0;i<18;i++){const t=rnd()*.9,[x,z]=shore(0,t,rnd()<.5?1:-1,-6-rnd()*14);list.push({x,z,ry:rnd()*6,y:.2});}
  const B=(sx,sy,sz,x,y,z,rx=0)=>new THREE.SphereGeometry(1,GFX.lite?8:14,GFX.lite?6:10).scale(sx,sy,sz).rotateX(rx).translate(x,y,z),wh=()=>std('#f3f1ea',{flatShading:false,span:1.2,grain:.3,bump:.3}),nk=new THREE.CatmullRomCurve3([[0,.1,.42],[0,.34,.62],[0,.66,.56],[0,.92,.5],[0,1.06,.6],[0,1.02,.72]].map(p=>new THREE.Vector3(...p)));
  const body=inst(mergeSoft([B(.3,.24,.66,0,.12,0),B(.13,.2,.5,.2,.26,-.12,.18),B(.13,.2,.5,-.2,.26,-.12,.18),B(.1,.08,.3,0,.24,-.68,.5)]),wh(),list),neck=inst(mergeSoft([new THREE.TubeGeometry(nk,GFX.lite?8:16,.062,GFX.lite?5:8),B(.075,.08,.12,0,1.04,.72,.3)]),wh(),list),beak=inst(new THREE.ConeGeometry(.045,.22,6).rotateX(Math.PI/2+.35).translate(0,.985,.9),std('#c9652c',{flatShading:false}),list);scene.add(body,neck,beak);
  const o={x:0,y:0,z:0,ry:0,rx:0};
  upd.push((t,dt)=>{list.forEach((s,i)=>{s.ry+=Math.sin(t*.2+i)*dt*.2;const nx=s.x+Math.sin(s.ry)*dt*.5,nz=s.z+Math.cos(s.ry)*dt*.5;if(map.height(nx,nz)<-1.2){s.x=nx;s.z=nz;}else s.ry+=dt*2;
    o.x=s.x;o.z=s.z;o.y=Math.sin(t*1.4+i)*.04;o.ry=s.ry;o.rx=0;for(const m of [body,neck,beak])setInst(m,i,o);});body.instanceMatrix.needsUpdate=neck.instanceMatrix.needsUpdate=beak.instanceMatrix.needsUpdate=true;});
}

/* ETH terrace: a three-storey frame, a walkable beam, Bloch spheres */
function installations(scene,{upd,night,col,plat}){
  const Y=12.6;
  const fr={x:44,z:-62,u:[0,0,0],v:[0,0,0]},fg=new THREE.Group();fg.position.set(fr.x,Y,fr.z);scene.add(fg);
  const slabs=[0,1,2].map(i=>add(fg,new THREE.BoxGeometry(6,.45,5),std(i===2?'#d9633b':'#30353f'),0,(i+1)*3.4,0));
  const cols=[];for(let s=0;s<3;s++)for(const [cx,cz] of [[-2.6,-2.1],[2.6,-2.1],[-2.6,2.1],[2.6,2.1]])cols.push({m:add(fg,new THREE.BoxGeometry(.3,3.4,.3),std('#30353f'),cx,s*3.4+1.7,cz),s,cx});
  const kf=46,K=[[2*kf,-kf,0],[-kf,2*kf,-kf],[0,-kf,kf]];col.push([fr.x,fr.z,3.6]);
  upd.push((t,dt,pl)=>{
    if(pl){const d=Math.hypot(pl.pos.x-fr.x,pl.pos.z-fr.z);if(d<5.2&&pl.speed>1.5&&!fr.cool){const a=Math.min(9,pl.speed*.9)*(pl.vel.x>=0?1:-1);for(let i=0;i<3;i++)fr.v[i]+=a*(i+1)/3;fr.cool=1;}if(d>7)fr.cool=0;}
    const gust=WIND.speed*.012*Math.sin(t*1.1);
    const n=6,h=Math.min(dt,.05)/n;for(let s=0;s<n;s++){for(let i=0;i<3;i++){let f=gust*(i+1);for(let j=0;j<3;j++)f-=K[i][j]*fr.u[j]+.035*K[i][j]*fr.v[j];fr.v[i]+=(f-.1*fr.v[i])*h;}for(let i=0;i<3;i++)fr.u[i]=Math.max(-2.2,Math.min(2.2,fr.u[i]+fr.v[i]*h));}
    slabs.forEach((m,i)=>{m.position.x=fr.u[i];});
    cols.forEach(c=>{const lo=c.s?fr.u[c.s-1]:0,hi=fr.u[c.s];c.m.position.x=c.cx+(lo+hi)/2;c.m.rotation.z=-Math.atan2(hi-lo,3.4);});
  });
  const bx=44,bz=-46,L=16,bg=new THREE.BoxGeometry(2.2,.6,L,1,1,48),base=Float32Array.from(bg.attributes.position.array);
  bg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(bg.attributes.position.count*3),3));
  add(scene,bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:true}),bx,Y+1.3,bz);
  for(const z of [-L/2,L/2])add(scene,new THREE.BoxGeometry(2.6,1.2,1),std('#30353f'),bx,Y+.6,bz+z);
  const st={a:.5,amp:0},defl=(s,a)=>{const b=1-a;return s<=a?s*b*(1-s*s-b*b):a*(1-s)*(1-(1-s)**2-a*a);},cc=new THREE.Color();
  upd.push((t,dt,pl)=>{
    const on=pl&&pl.onPlat&&pl.onPlat.beam;if(on)st.a=Math.min(.98,Math.max(.02,(pl.pos.z-(bz-L/2))/L));
    const prev=st.amp;st.amp+=((on?1:0)-st.amp)*Math.min(1,dt*5);if(Math.abs(st.amp-prev)<1e-4&&st.amp<1e-3&&st.init)return;st.init=1;
    const a=bg.attributes.position.array,c=bg.attributes.color.array;
    for(let i=0;i<a.length;i+=3){const s=(base[i+2]+L/2)/L,m=s<=st.a?s*(1-st.a):st.a*(1-s);a[i+1]=base[i+1]-defl(s,st.a)*6*st.amp;
      cc.setHSL(.6-.6*Math.min(1,m*4*st.amp),.72,.52);c[i]=cc.r;c[i+1]=cc.g;c[i+2]=cc.b;}
    bg.attributes.position.needsUpdate=bg.attributes.color.needsUpdate=true;bg.computeVertexNormals();
  });
  plat.push({x0:bx-1.1,x1:bx+1.1,z0:bz-L/2,z1:bz+L/2,y:Y+1.6,beam:true,dy:z=>-defl((z-(bz-L/2))/L,st.a)*6*st.amp});
  const qb=[];for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(44,Y+3,-30+i*-3.2);
    const sph=new THREE.Mesh(new THREE.SphereGeometry(1.2,20,14),new THREE.MeshStandardMaterial({color:0xbfd8ea,transparent:true,opacity:.3,roughness:.1,emissive:0x2a6fb0,emissiveIntensity:0}));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2,.03,6,40),std('#30353f'));ring.rotation.x=Math.PI/2;
    const ar=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.2,6),std('#d9633b',{emissive:0xd9633b,emissiveIntensity:.3}));ar.geometry.translate(0,.6,0);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),std('#d9633b',{emissive:0xd9633b,emissiveIntensity:.5}));tip.position.y=1.2;ar.add(tip);
    g.add(sph,ring,ar);scene.add(g);qb.push({g,ar,sph});add(scene,new THREE.CylinderGeometry(.35,.5,1.4,8),std('#30353f'),44,Y+.7,-30+i*-3.2);}
  upd.push(t=>qb.forEach((q,i)=>{q.ar.rotation.set(.7+Math.sin(t*.6+i)*.5,t*(1+i*.4),0);q.g.position.y=Y+3+Math.sin(t*1.3+i)*.2;}));
  night.push(k=>qb.forEach(q=>{q.sph.material.emissiveIntensity=.9*k;}));
}

/* =====================================================================
   POKHARA valley: Phewa, Lakeside, Seti gorge, airport, Begnas,
   Sarangkot, Peace Pagoda, terraces, Dhampus, Annapurna Sanctuary
   ===================================================================== */
const pLake=(x,z)=>ellipse(x,z,0,40,145,58,.12),bLake=(x,z)=>ellipse(x,z,760,-60,110,40,.4),rLake=(x,z)=>ellipse(x,z,830,140,60,28,-.3);
const seti=z=>330+Math.sin(z*.006)*40;
const pk=(x,z,px,pz,H,R)=>H*Math.exp(-((x-px)**2+(z-pz)**2)/R);
const BINDHYA=[262,-152];
const PTERR=(x,z)=>Math.max(ss(230,290,z)*ss(-520,-450,x)*ss(-80,-150,x),ss(95,45,Math.hypot((x+250)*.9,z+420))*.95,ss(1,.6,ellipse(x,z,-60,-60,130,34,0))*.9);
// The great peaks, wherever the land is above the last trees. Machhapuchhre is one broad, steep pyramid with two summits side by side;
// its neighbours are lower and massive. Each is a four-sided mountain that grows steeper towards the top, with spurs on its faces.
const smax=(a,b,k)=>{const t=Math.max(0,k-Math.abs(a-b))/k;return Math.max(a,b)+t*t*k*.25;};
const pyramid=(x,z,cx,cz,H,R,rot,p,foot)=>{const c=Math.cos(rot),s=Math.sin(rot),u=(x-cx)*c+(z-cz)*s,v=(z-cz)*c-(x-cx)*s,d=(.6*Math.max(Math.abs(u),Math.abs(v))*1.12+.4*Math.hypot(u,v))/R,t=1-d*(1+(fbm(x*.011+cx,z*.011,3)-.5)*.34*Math.min(1,d*3));if(t<=0)return foot;return foot+(H-foot)*Math.pow(t,p)+(ridge(x*.016+cx,z*.016,4)-.72)*74*Math.min(1,t*4)*Math.min(1,d*4.5);};
const himal=(x,z)=>{const foot=212+ss(-700,-1010,z)*(18+Math.pow(ridge(x*.006+3,z*.006),1.6)*96);let h=foot;
  h=smax(h,pyramid(x,z,-318,-1050,505,345,.35,1.15,foot),40);h=smax(h,pyramid(x,z,-150,-1130,450,300,.9,1.1,foot),40);h=smax(h,pyramid(x,z,-20,-1200,520,340,.2,1.1,foot),40);h=smax(h,pyramid(x,z,450,-1065,455,345,.6,1.12,foot),40);h=smax(h,pyramid(x,z,680,-1050,400,320,.1,1.1,foot),40);h=smax(h,pyramid(x,z,-630,-1060,420,330,.5,1.1,foot),40);
  return smax(h,Math.max(pyramid(x,z,126,-1040,712,400,.72,1.62,foot),pyramid(x,z,176,-1052,692,400,.88,1.62,foot)),12);};
const NEPALI=['#cf8f7f','#d9b3aa','#86a5ba','#b7c9cd','#dcc283','#d3a06c','#a5b98a','#b3a3b8','#e8e1d2','#8fb8a9','#b8654e','#e4dccb','#e2cba0','#cdd1a0','#cd9797','#96b3bd'];
const TIN=['#5d7796','#94503f','#5c8370','#83878a','#4a7299','#a2573f'];
const nepali=(x,z,w)=>{const flat=rnd()<.8;return {x,z,w,d:w*(1+rnd()*.3),h:3.6+rnd()*5.5,ry:rnd()*.6,type:flat?'flat':(rnd()<.5?'hip':'gable'),body:pick(NEPALI),roof:pick(TIN),tank:flat&&rnd()<.65?pick(['#2a2d33','#2a2d33','#3d6fb6','#e9c346']):null,top:flat&&rnd()<.35,trim:pick(['#aaa398','#c4bcac','#989084'])};};
const TERR=['#a6cf5a','#9bc957','#b2d26a','#a1cb5e'];
const PADDY=['#9fc6c2*','#a6cf5a','#8fc04e','#dcc25e','#c49a62','#e9cf48','#b7d36c','#93bfc0*','#7fb04a','#c9cf6a'];

export const POKHARA={
  id:'pokhara',name:'Pokhara',size:SIZE,res:452,bound:BOUND,span:SPAN2,fieldPal:PADDY,fieldSize:[40,26],terrPal:TERR,hedge:'#7a8f45',bund:'#9b6e45',
  spawn:[172,52],yaw:-2.5,lat:28.2,windDir:-1.57,windBase:3.5,
  goto:[['Lakeside',[172,52]],['Sarangkot',[-55,-118]],['Peace Pagoda',[-28,122]],['Bindhyabasini',[248,-140]],['Annapurna Base Camp',[-30,-866]],['Royal square',[958,1026]],['Great stupa',[1195,745]],['Mustang',[-1190,-786]]],
  water(x,z){return this.height(x,z)<-.5;},
  // the old valley up to its edge, the wider country beyond it
  height(x,z){const f=x*x+z*z;return f>1400*1400?beyond(x,z,0):f>P_OLD*P_OLD?beyond(x,z,this.valley(x,z)):this.valley(x,z);},
  valley(x,z){
    let h=4+fbm(x*.008,z*.008)*9;
    h+=ss(350,900,Math.hypot(x-150,z))*40*fbm(x*.003+2,z*.003);
    h+=ss(-30,-120,z)*58*(.75+fbm(x*.02,z*.02)*.5)*(.25+.75*ss(70,-40,x));
    if(z<-250)h+=ss(-250,-650,z)*(40+ridge(x*.006,z*.006)*130);
    if(z<-640){h+=ss(-640,-960,z)*(90+Math.pow(ridge(x*.005+3,z*.005),1.4)*270);
      h+=pk(x,z,150,-866,150,9000)+pk(x,z,143,-862,95,1500)+pk(x,z,166,-872,88,1100)+pk(x,z,-280,-960,240,6000)+pk(x,z,-60,-1110,300,9000)+pk(x,z,-380,-880,170,3500)+pk(x,z,330,-1000,200,8000);}
    if(z<-640&&h>200)h=mix(h,himal(x,z),ss(200,290,h));
    h=mix(h,182+fbm(x*.05,z*.05)*5,ss(150,42,Math.hypot(x+40,z+880)));
    h=mix(h,96,ss(42,20,Math.hypot(x+250,z+420)));
    h+=46*Math.exp(-((z-140+Math.sin(x*.012)*14)**2)/1300)*ss(170,40,x)*ss(-560,-420,x)*(.8+fbm(x*.03+2,z*.03)*.4);
    h=mix(h,72,ss(18,8,Math.hypot(x+60,z+125)));
    h=mix(h,50,ss(14,7,Math.hypot(x+40,z-134)));
    const tz=ss(230,290,z)*ss(-520,-450,x)*ss(-80,-150,x);
    if(tz>0){const hh=h+ss(230,480,z)*50*fbm(x*.01,z*.01);h=mix(h,Math.floor(hh/2.4)*2.4+.3,tz);}
    h=mix(h,7+fbm(x*.04,z*.04),ss(270,180,Math.hypot((x-340)*.75,z-40)));
    {const d=Math.hypot(x-BINDHYA[0],z-BINDHYA[1]);h+=17*Math.exp(-d*d/900);h=mix(h,23.5,ss(13,8,d));}
    h=mix(h,3.4+fbm(x*.05,z*.05)*.6,ss(80,45,Math.hypot((x-185)*.8,z-50)));
    if(Math.abs(z+70)<34&&x>350&&x<580)h=mix(h,7.2,ss(32,12,Math.abs(z+70))*ss(350,375,x)*ss(580,555,x));
    if(z>-700){const d=Math.abs(x-seti(z));h=mix(h,Math.min(h,-4),ss(13,6,d)*ss(-420,-330,z));}
    h=mix(h,-5,ss(1.22,.84,pLake(x,z)));h=mix(h,2.2,ss(9,5,Math.hypot(x+30,z-30)));
    h=mix(h,-5,ss(1.12,.84,bLake(x,z)));h=mix(h,-5,ss(1.12,.84,rLake(x,z)));
    return h;
  },
  color(x,z,h,sl,o,gx,gz){
    const n=fbm(x*.08,z*.08),m=fbm(x*.02+1,z*.02+4);
    paint(o,'#76a647');paint(o,'#9cc458',m*.85);shade(o,.88+n*.22);
    const city=ss(1.15,.8,ellipse(x,z,480,10,150,235,0)),lake=ss(80,55,Math.hypot((x-185)*.8,z-50));
    const forest=ss(.48,.6,fbm(x*.012+3,z*.012))*ss(10,20,h)*(1-ss(150,200,h));
    // valley paddies and fields
    const flat=ss(.24,.1,sl)*ss(45,22,h)*ss(1.5,3.2,h)*(1-forest)*(1-city)*(1-lake);
    o[3]=flat;
    // hillside terraces: contour bands of paddy with earth bunds
    const tr=PTERR(x,z)*(1-ss(.7,1.1,sl));
    if(tr>0){o[4]=tr*(1-ss(.45,.7,sl));if(sl>.45)paint(o,'#a8774c',tr*ss(.45,.8,sl)*.7);}
    paint(o,'#336b34',forest*.88);if(forest>.5)shade(o,.9+n*.18);
    // red earth on bare slopes
    const red=ss(.62,.76,fbm(x*.03+9,z*.03))*ss(.3,.5,sl)*(1-ss(.8,1.1,sl))*ss(14,26,h)*(1-ss(110,140,h))*ss(1.5,2.2,pLake(x,z));paint(o,'#9c6647',red*.6);
    const abc=ss(150,60,Math.hypot(x+40,z+880)),mus=120*dry(x,z);
    alpine(o,x,z,h,sl,gx,gz,{steep0:.85,steep1:1.45,rock0:130+mus,rock1:175+mus,snow0:205*(1-abc)+400*abc+mus,snow1:245*(1-abc)+440*abc+mus,snowSteep:1.2+ss(260,380,h)*.55,minH:40,granite:'#7d7a78',rockA:'#665f59',rockB:'#857968',rockC:'#433f3c'});
    if(abc>0){paint2(o,'#9a907f','#8f9a5c',n,abc*.75*(1-ss(.6,1,sl)));}
    if(z>-400&&Math.abs(x-seti(z))<18)paint2(o,'#8d8478','#a8a092',n,ss(.8,1.5,sl)*.9);
    if(city>0){paint2(o,'#8c8374','#766d61',n,city*.85*ss(1.2,2.4,h));paint(o,'#8bb05a',city*ss(.52,.64,fbm(x*.045+2,z*.045+7))*.7);}
    if(lake>0&&h>1.3){paint2(o,'#b09f80','#9c8c70',n,lake*.7);paint(o,'#8cb35a',lake*ss(.48,.6,fbm(x*.05+4,z*.05))*.75);}
    if(h<1.5)paint(o,'#a89872',ss(1.5,.3,h));tint(o,x,z,h,sl);
  },
  places:[
    {id:'home',name:'Home',pos:[160,40]},
    {id:'lakeside',name:'Lakeside',pos:[186,84]},
    {id:'barahi',name:'Tal Barahi',pos:[-30,30]},
    {id:'sarangkot',name:'Sarangkot',pos:[-60,-125]},
    {id:'pagoda',name:'Peace Pagoda',pos:[-40,134]},
    {id:'bindhya',name:'Bindhyabasini',pos:BINDHYA},
    {id:'seti',name:'Seti gorge',pos:[seti(70),70]},
    {id:'begnas',name:'Begnas Tal',pos:[760,-60]},
    {id:'dhampus',name:'Dhampus',pos:[-250,-420]},
    {id:'abc',name:'Annapurna Base Camp',pos:[-40,-880]},
    {id:'square',name:'Royal Square',pos:[SQ[0],SQ[1]]},
    {id:'stupa',name:'Great Stupa',pos:[ST[0],ST[1]]},
    {id:'bandipur',name:'Bandipur',pos:[105,1290]},
    {id:'terai',name:'Terai',pos:[-30,1530]},
    {id:'tea',name:'Tea gardens',pos:[1390,110]},
    {id:'gandaki',name:'Kali Gandaki gorge',pos:[-1460,420]},
    {id:'mustang',name:'Mustang',pos:[-1190,-890]},
    {id:'strip',name:'Mountain airstrip',pos:[-1262,-680]},
    {id:'fishtail',name:'Machhapuchhre',pos:[150,-1045],far:true},
    {id:'south',name:'Annapurna South',pos:[-318,-1050],far:true},
    {id:'anna',name:'Annapurna I',pos:[-20,-1200],far:true}
  ],
  thermals:[[-60,-90],[-150,-200],[-250,-360],[100,-300],[250,-450],[-40,-700],[450,200],[-300,300],[600,-200],[150,-600],[-420,-120],[40,-480],[960,900],[1330,520],[-1240,-300],[100,1230],[-900,500]],
  async build(scene,ctx){
    await rest();reseed(7);const {upd,night,col,plat}=ctx;MASS=ctx.mass=[];
    await rest();scene.add(await bits(ground(this)));crags(this,95);await rest();waterMesh(scene,this,upd,{shallow:'#8fcdb8',deep:'#2e6f86'});
    /* ---------- roads and trails ---------- */
    await rest();const roads=draped(this),ROAD='#7f7a73',TRAIL='#c49a6c';
    await rest();const lakeside=[[150,152],[176,112],[184,72],[180,32],[170,-6],[148,-36],[118,-56]];roads.add(lakeside,5,ROAD);
    await rest();const east1=[[182,74],[236,62],[290,40],[seti(30)-16,30],[seti(10),6],[seti(0)+18,0],[400,6],[470,10],[560,0],[640,-14],[680,-22]];
    await rest();const east2=[[176,112],[230,128],[290,140],[seti(140),140],[400,146],[470,130],[560,120]];
    await rest();roads.add(east1,4.6,ROAD,{minH:-6});roads.add(east2,4.6,ROAD,{minH:-6});
    await rest();const streets=[[[420,-200],[420,-80],[426,40],[420,220]],[[500,-200],[504,-100],[500,40],[496,220]],[[360,-150],[460,-150],[600,-150]],[[360,80],[470,84],[600,80]],[[360,180],[480,186],[600,180]],[[seti(-160)+30,-160],[300,-150],[BINDHYA[0]+20,BINDHYA[1]+6]]];
    await rest();for(const s of streets)roads.add(s,4,ROAD,{minH:-6});
    await rest();const sar=[[118,-56],[86,-82],[44,-70],[14,-98],[-24,-92],[-46,-112],[-60,-120]];
    await rest();const pag=[[70,112],[30,126],[0,118],[-22,130],[-40,128]];
    await rest();const abct=[[-250,-420],[-226,-500],[-180,-560],[-150,-640],[-120,-700],[-96,-760],[-70,-820],[-40,-872]];
    await rest();const ridgeT=[[-60,-125],[-110,-200],[-170,-290],[-230,-370],[-250,-420]];
    await rest();for(const t of [sar,pag,abct,ridgeT])roads.add(t,2,TRAIL,{step:2});
    await rest();const V=[[-40,-170],[-250,-420],[680,30],[-300,330],[-150,-300],[520,-380],[100,260],[880,-200]];
    await rest();const country=roadNet(this,roads,[[440,0],...V.filter(([x,z])=>z>-350),[640,-14],[-60,-125]],3.6,ROAD,.15);
    await rest();const mids=roads.curves.map(middle),inner=[1,2].map(i=>mids[i].filter(([x])=>x<274&&x>(i<2?185:178))),walk=LANES.map(p=>roads.add(p,3.4,'#9a958b',{flag:1,lift:.1})),street=ctx.bazaar=pavements(this,roads,mids[0],inner);
    // the roads out to the wider country
    const outer=[];for(const w of WAYS){await rest();outer.push(roads.add(w.map(([x,z])=>[x,z]),4,ROAD,{minH:-6}));}
    await rest();roads.under=[[-60,-125,8.8,72.08]];await bits(roads.lay(scene));await rest();bridges(scene,ctx,this,roads);
    await rest();const rc=cv=>roads.curves.find(c=>c.curve===cv);
    await rest();ctx.surf=roads.grid();ctx.roads=roads;
    await rest();ctx.cars.push({k:'bus',list:traffic(scene,upd,this,roads.curves.slice(0,9),16,[{geo:wheels(1.1,[2.6,-2.5],.5,.5),y:.5,colors:['#1d2027']},{geo:rbox(2.4,2.5,8,.22,GFX.lite?1:2),y:1.75,o:{flatShading:false,roughness:.42,surf:-1},colors:['#e94b3c','#2f6fb3','#f2c84b','#3a9a6a','#f08a3c','#9b59b6','#e8a0a0','#3fb0c9']},{geo:mergeSoft([new THREE.BoxGeometry(2.45,.75,7.2),new THREE.BoxGeometry(1.9,.9,8.04).translate(0,.02,0)]),y:2.25,colors:['#1a2027'],o:{roughness:.1,surf:-1}},{geo:mergeSoft([-2.9,-1.75,-.6,.55,1.7,2.85].map(z=>new THREE.BoxGeometry(2.5,.78,.12).translate(0,0,z))),y:2.25,flat:1,colors:['#d9d2c2']},{geo:new THREE.BoxGeometry(2.48,.35,8.05),y:1.3,colors:['#f4efe6','#f2c84b','#f4efe6']},{geo:new THREE.BoxGeometry(2,.4,5),y:3.2,colors:['#6b5440','#3b3330']}],{speed:8,night,lights:[8,2.1,1.1],honk:ctx.honk,stop:14}),colors:['#e94b3c','#2f6fb3','#f2c84b','#3a9a6a','#f08a3c','#9b59b6','#e8a0a0','#3fb0c9']});
    await rest();ctx.cars.push({k:'car',list:traffic(scene,upd,this,[...roads.curves.slice(0,9),...country.map(rc)],22,carParts(COLOURS),{speed:10,night,honk:ctx.honk}),colors:COLOURS});
    await rest();lamps(scene,night,roads.curves.slice(0,9),this,24);
    await rest();ctx.people=walkers(scene,upd,this,[...roads.curves.slice(0,13),...[0,0,1,1,2].map(i=>roads.curves[i]),...walk.map(cv=>({...rc(cv),w:.4}))],150,['#d9453a','#f2c84b','#2f6fb3','#e98b8b','#3a9a6a','#f4efe6','#9b59b6','#f08a3c']);
    /* ---------- trees ---------- */
    await rest();reseed(COARSE?1169940575:1469662394);
    await rest();const wood=P_woods(this,roads);
    await rest();ctx.trees=await bits(planting(scene,Object.assign(Object.create(this),{size:2600,height:this.valley,skip:(x,z)=>x*x+z*z>P_OLD*P_OLD}),3900,(x,z,h,sl)=>{
      if(h<1.6||h>190||sl>1.25)return null;if(Math.hypot((x-185)*.8,z-50)<60&&rnd()<.6)return null;if(Math.hypot((x-340)*.75,z-40)<190&&rnd()<.86)return null;
      if(PTERR(x,z)>.3&&rnd()<.94)return null;if(Math.hypot(x+40,z+880)<160)return null;if(lineDist(x,z,lakeside)<5)return null;
      const forest=fbm(x*.012+3,z*.012);if(forest<.46&&rnd()<.8)return null;
      if(h<60&&forest<.5&&rnd()<.2)return {c:pick(['#7fbf52','#93c95a']),s:.7,squash:1.5};
      return h>90?{pine:true,c:pick(['#2f5a3e','#3c6a47','#4c7a55']),s:1.1}:{c:pick(['#3f8a3d','#2f7a37','#56a044','#4a9440','#6aa84a']),s:1.1};
    },street.tree.map(([x,z],i)=>({x,z,c:['#4f8a3c','#447d38','#5f9a45'][i%3],s:.78+(i*7%5)*.05,fixed:1,up:1.6+(i%3)*.25})).concat(wood)));
    /* ---------- houses ---------- */
    await rest();const list=[];
    await rest();const town=pokhara(this,{roads,main:mids[0],ways:inner,streets:[...mids.slice(3,8),...[1,2].map(i=>mids[i].filter(([x])=>x>352&&x<606))],lake:pLake,seti,avoid:[[172,52,12],[160,40,7],[440,-40,9],[520,103,8],[470,-120,8],[300,170,8],[600,-60,7],[...BINDHYA,18],[470,-46,18]]});
    await rest();for(let k=0;k<900&&list.length<50;k++){const a=rnd()*6.28,d=24+rnd()*40,x=BINDHYA[0]+Math.cos(a)*d,z=BINDHYA[1]+Math.sin(a)*d;if(Math.abs(x-seti(z))<18||this.height(x,z)<2)continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;list.push(nepali(x,z,3+rnd()*1.6));}
    await rest();reseed(COARSE?547139066:1363540349);
    await rest();const chim=[];
    await rest();V.forEach(([x,z])=>{village(this,list,x,z,12,40,nepali);chim.push([x,this.height(x,z)+6,z]);});
    await rest();village(this,list,-40,-880,7,22,(x,z,w)=>({x,z,w,d:w*1.3,h:3,ry:rnd()*6,type:'gable',body:'#e9e2d6',roof:pick(['#3f6fb5','#2f8a6a','#c2553e'])}));
    // tea houses along the trails
    await rest();for(const [x,z] of [[-226,-500],[-180,-560],[-150,-640],[-110,-720],[-80,-800],[-110,-200],[-170,-290],[14,-98]]){const a=Math.atan2(5,1)+rnd();list.push({x:x+Math.cos(a)*7,z:z+Math.sin(a)*7,w:4.2,d:6,h:3.4,ry:rnd()*6,type:'gable',body:pick(['#efe8dc','#f4efe6','#e9dcc8']),roof:pick(['#3f6fb5','#2f8a6a','#c2553e','#4f6fa8'])});}
    await rest();offRoad(list,roads);list.push(...town);await bits(housing(scene,this,list,night,col));await rest();smoke(scene,upd,chim);for(const r of ctx.trees.rec)if(!street.tree.some(([x,z])=>Math.hypot(x-r.x,z-r.z)<.1)&&(town.some(o=>Math.hypot(o.x-r.x,o.z-r.z)<Math.max(o.w,o.d)*.62+.8)||r.x>135&&r.x<250&&r.z>-60&&r.z<160&&!roads.clear(r.x,r.z,.3,2.2)))ctx.trees.remove(r);
    await rest();herd(scene,upd,this,[[-320,300,40],[60,250,30],[640,20,30],[720,100,40]],30,['#3b3330','#2e2a28','#8a5a3c','#f4f2ec'],{herds:ctx.herds});
    await rest();herd(scene,upd,this,[[-150,-300,30],[-40,-170,24],[520,-380,30]],24,['#f4f2ec','#8a5a3c','#3b3330','#c9b18f'],{scale:.55});
    /* ---------- home ---------- */
    await rest();const home=new THREE.Group();home.position.set(160,this.height(160,40),40);home.rotation.y=-.4;
    await rest();const hb=brick('#a4553c'),hs=concrete('#c9c0b0'),hw=boards('#5b3d29',{span:.7});add(home,new THREE.BoxGeometry(6,5,5),hb,0,2.5,0);add(home,new THREE.BoxGeometry(6.5,.3,5.5),hs,0,5.1,0);add(home,new THREE.BoxGeometry(6.08,.22,5.08),hs,0,2.65,0);add(home,new THREE.BoxGeometry(6.2,.7,5.2),ashlar('#a99e8b'),0,.2,0);add(home,new THREE.BoxGeometry(4,2.6,4),hb,-.6,6.5,0);add(home,new THREE.BoxGeometry(4.5,.24,4.5),hs,-.6,7.9,0);
    // carved window frames, a wooden door with a step
    await rest();const wi=(x,y,z,ry)=>{const q=new THREE.Group();q.position.set(x,y,z);q.rotation.y=ry;add(q,new THREE.BoxGeometry(1.3,1.35,.14),hw,0,0,0);add(q,new THREE.BoxGeometry(.86,.96,.2),pane(),0,0,0);for(const o of [-.15,.15])add(q,new THREE.BoxGeometry(.05,.96,.24),hw,o,0,0);add(q,new THREE.BoxGeometry(.86,.05,.24),hw,0,.16,0);add(q,new THREE.BoxGeometry(1.75,.14,.26),hw,0,.72,0);add(q,new THREE.BoxGeometry(1.6,.1,.3),hw,0,-.72,0);home.add(q);};
    await rest();for(const x of [-1.8,0,1.8])wi(x,3.9,2.52,0);for(const x of [-1.9,1.9])wi(x,1.45,2.52,0);for(const e of [-1,1])for(const z of [-1.2,1.2])for(const y of [1.45,3.9])wi(e*3.02,y,z,e*Math.PI/2);wi(-.6,6.6,2.02,0);
    await rest();add(home,new THREE.BoxGeometry(1.5,2.4,.16),hw,0,1.25,2.52);add(home,new THREE.BoxGeometry(1.06,2.05,.24),boards('#7a4a2e',{span:.6}),0,1.1,2.52);add(home,new THREE.BoxGeometry(1.9,.2,.7),ashlar('#a99e8b'),0,.12,2.9);for(let i=0;i<16;i++){const x=-3.1+i*.413;add(home,new THREE.BoxGeometry(.05,.75,.05),iron(),x,5.62,2.62);}add(home,new THREE.BoxGeometry(6.3,.06,.08),iron(),0,6,2.62);
    await rest();add(home,new THREE.CylinderGeometry(.6,.62,1.3,18),coat('#24262a',{roughness:.5}),1.8,5.9,-1.2);add(home,new THREE.CylinderGeometry(.26,.26,.14,12),coat('#24262a',{roughness:.5}),1.8,6.6,-1.2);
    await rest();scene.add(mass(bake(home),.3));home.updateMatrixWorld();col.push([160,40,4.2]);
    await rest();bunting(scene,upd,home.localToWorld(new THREE.Vector3(-2.6,8,0)),new THREE.Vector3(166,this.height(166,46)+5,46),.8,FLAGS);
    await rest();const shoreT=[];for(let k=0;k<200&&shoreT.length<60;k++){const a=-.9+rnd()*1.6,x=Math.cos(a)*145*1.12,z=40+Math.sin(a)*58*1.12+rnd()*6;const h=this.height(x,z);if(h<1.4)continue;const s=.9+rnd()*.6;shoreT.push({x,y:h+s*2.6,z,s,c:pick(['#4f8f45','#5c9a44','#66a04c'])});}
    await rest();plant(scene,shoreT.map(o=>({...o,ry:o.x*3})));
    /* ---------- temples and stupas ---------- */
    await rest();const st=new THREE.Group();st.position.set(-40,50,134);const wh=lime('#eeebe2',{flatShading:false,span:3.6,grain:.6,bump:.35}),sg=GFX.lite?24:48,ye=lime('#cfa24a',{span:2}),ring=[[0,0],[1.35,0],[1.35,.3]];
    // two walks with a coping, the bell, the square harmika and thirteen gilded rings
    await rest();for(const [r0,r1,y,h] of [[10,10.8,0,2.4],[7.6,8,2.4,2.4]]){add(st,new THREE.CylinderGeometry(r0,r1,h,sg),wh,0,y+h/2,0);add(st,new THREE.CylinderGeometry(r0+.28,r0+.28,.26,sg),wh,0,y+h-.12,0);add(st,new THREE.CylinderGeometry(r1+.12,r1+.2,.4,sg),ashlar('#b9b09c',{flatShading:false}),0,y+.2,0);}
    await rest();add(st,new THREE.LatheGeometry([[5.95,0],[5.95,.35],[5.6,.45],[5.72,1],[5.7,1.9],[5.45,3],[4.9,4],[4.05,4.85],[2.9,5.45],[1.7,5.75],[0,5.8]].map(p=>new THREE.Vector2(...p)),sg),wh,0,4.8,0);
    await rest();add(st,new THREE.BoxGeometry(2.5,1.5,2.5),wh,0,11.2,0);add(st,new THREE.BoxGeometry(2.9,.26,2.9),ye,0,12.05,0);for(let i=0;i<13;i++){const t=i/12;add(st,new THREE.CylinderGeometry(1.15*(1-t*.82),1.2*(1-t*.8),.3,GFX.lite?10:20),gold(),0,12.4+i*.36,0);}add(st,new THREE.ConeGeometry(.22,1.7,10),gold(),0,17.7,0);add(st,new THREE.SphereGeometry(.28,12,8),gold(),0,17,0);void ring;
    await rest();for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,q=new THREE.Group();q.position.set(Math.sin(a)*5.55,4.8,Math.cos(a)*5.55);q.rotation.y=a;add(q,new THREE.BoxGeometry(2.5,2.9,.7),wh,0,1.45,0);add(q,new THREE.CylinderGeometry(1.25,1.25,.7,20).rotateX(Math.PI/2),wh,0,2.9,0);add(q,new THREE.BoxGeometry(1.6,2.4,.76),lime('#5d3b2a'),0,1.5,0);add(q,new THREE.CylinderGeometry(.8,.8,.76,18).rotateX(Math.PI/2),lime('#5d3b2a'),0,2.7,0);add(q,new THREE.CylinderGeometry(.42,.56,.9,12),gold(),0,.95,.3);add(q,new THREE.SphereGeometry(.42,12,9),gold(),0,1.6,.3);add(q,new THREE.SphereGeometry(.24,12,9),gold(),0,2.1,.32);st.add(q);}
    await rest();{const n=7;for(let i=0;i<n;i++)add(st,new THREE.BoxGeometry(3.4,.35,.5),ashlar('#cfc6b4'),Math.sin(.4)*(11.6-i*.34),.17+i*.34,Math.cos(.4)*(11.6-i*.34),.4);}
    await rest();scene.add(mass(bake(st),.3));col.push([-40,134,11]);
    await rest();const tb=new THREE.Group();tb.position.set(-30,2.2,30);
    await rest();newar(tb,[[4,3,2.95],[2.4,1.6,1.85]],0);
    await rest();scene.add(mass(bake(tb),.3));
    await rest();bindhyabasini(scene,this,ctx);boulders(scene,this,[[-40,-880,110,90],[-150,-640,40,14],[-96,-760,40,14]]);
    await rest();for(const [x,z,s] of [[440,-40,1],[520,103,.8],[470,-120,.9],[300,170,.8]])pagoda(scene,this,x,z,s,col);
    await rest();for(const [x,z,s] of [[-46,-110,.5],[-232,-412,.55],[-28,-866,.6],[600,-60,.7],[-120,-700,.4],[60,250,.45]])stupa(scene,this,x,z,s,col);
    /* ---------- the lake: doonga boats ---------- */
    await rest();const boats=[];for(let i=0;i<30;i++){const L=i<23?[0,40,145,58]:[760,-60,110,40],a=rnd()*Math.PI*2,r=.25+rnd()*.55;boats.push({L,x:L[0]+Math.cos(a)*L[2]*r,y:.1,z:L[1]+Math.sin(a)*L[3]*r,ry:rnd()*6,c:pick(['#a8402f','#34648f','#c99f3f','#3f7a58','#b2612f','#4d8b97','#b98476']),can:i%3===0});}
    await rest();const doonga=()=>afloat([hullGeo(4.6,1.25,.5),hullGeo(4.1,.74,.02).translate(0,.22,0),...[-1.1,.2,1.3].map(z=>new THREE.BoxGeometry(1.05,.05,.26).translate(0,.42,z))]),bm=inst(doonga(),boards('#ffffff',{span:.9,grain:.8}),boats);scene.add(bm);
    await rest();const stand=[];for(let a=-.32;a<.42;a+=.026){const c=Math.cos(.12),sn=Math.sin(.12),u=Math.cos(a)*145*.95,v=Math.sin(a)*58*.95,x=u*c-v*sn,z=40+u*sn+v*c;if(this.height(x,z)>-.6)continue;
      stand.push({x,y:.05,z,ry:Math.atan2(-x,40-z)+(rnd()-.5)*.12,c:pick(['#a8402f','#34648f','#c99f3f','#3f7a58','#b2612f','#4d8b97','#b98476','#d8d0be'])});}
    await rest();scene.add(inst(doonga(),boards('#ffffff',{span:.9,grain:.8}),stand));
    await rest();const cans=boats.filter(b=>b.can),cm=inst(mergeSoft([-1,-.5,0,.5].map((x,i)=>new THREE.PlaneGeometry(.38,2.2).rotateX(-Math.PI/2).rotateZ(-x*.5-.12).translate(x*.7+.17,.1-.3*Math.pow(x+.25,2),0))),std('#ffffff',{side:THREE.DoubleSide,span:1.8,grain:.4}),cans.map(b=>({...b,c:pick(['#f4efe6','#d9453a','#2f6fb3','#f2c84b'])})),true);scene.add(cm);
    await rest();const pm=inst(new THREE.CylinderGeometry(.05,.05,1.2,4),boards('#8a6a4a',{span:.5}),cans.flatMap(b=>[b,b,b,b]),false);scene.add(pm);
    await rest();const O={x:0,y:0,z:0,ry:0,rx:0};
    await rest();upd.push((t,dt)=>{let ci=0;boats.forEach((b,i)=>{b.x+=Math.sin(b.ry)*.6*dt+WIND.x*WIND.speed*.02*dt;b.z+=Math.cos(b.ry)*.6*dt+WIND.z*WIND.speed*.02*dt;
      if(ellipse(b.x,b.z,b.L[0],b.L[1],b.L[2],b.L[3],0)>.8)b.ry=Math.atan2(b.L[0]-b.x,b.L[1]-b.z);b.y=.05+Math.sin(t*1.4+i)*.1;b.rx=Math.sin(t+i)*.05*(1+WIND.speed*.1);setInst(bm,i,b);
      if(b.can){O.ry=b.ry;O.rx=b.rx;O.x=b.x;O.z=b.z;O.y=b.y+1.75;setInst(cm,ci,O);for(let p=0;p<4;p++){const sx=(p&1?.6:-.6),sz=(p&2?.9:-.9);O.x=b.x+Math.cos(b.ry)*sx+Math.sin(b.ry)*sz;O.z=b.z-Math.sin(b.ry)*sx+Math.cos(b.ry)*sz;O.y=b.y+1.15;setInst(pm,ci*4+p,O);}ci++;}});
      bm.instanceMatrix.needsUpdate=cm.instanceMatrix.needsUpdate=pm.instanceMatrix.needsUpdate=true;});
    /* ---------- Sarangkot launch, prayer flags ---------- */
    await rest();const pad=add(scene,new THREE.CylinderGeometry(9,10,1,40),flags('#a89a80',.8),-60,71.7,-125);pad.castShadow=false;plat.push({seg:[-60.1,-125,-59.9,-125],w:18,y:72.2});
    await rest();const pole=(x,z,h)=>{const y=this.height(x,z);add(scene,new THREE.CylinderGeometry(.1,.12,h,5),std('#6b5440'),x,y+h/2,z);return new THREE.Vector3(x,y+h,z);};
    await rest();bunting(scene,upd,pole(-68,-118,7),pole(-50,-132,7),1.2,FLAGS);bunting(scene,upd,pole(-68,-118,7),pole(-58,-112,5),.6,FLAGS);bunting(scene,upd,pole(-50,-132,7),pole(-40,-122,5),.7,FLAGS);
    await rest();bunting(scene,upd,pole(-46,128,6),pole(-34,140,6),.8,FLAGS);bunting(scene,upd,pole(-46,128,6),pole(-52,142,5),.6,FLAGS);
    await rest();bunting(scene,upd,pole(-52,-872,6),pole(-28,-890,6),1,FLAGS);bunting(scene,upd,pole(-52,-872,6),pole(-30,-866,5),.8,FLAGS);bunting(scene,upd,pole(-246,-414,6),pole(-232,-428,6),.8,FLAGS);
    /* ---------- suspension bridges over the Seti ---------- */
    await rest();for(const z of [50,235,-100]){const x=seti(z);suspension(scene,upd,this,x-19,z,x+19,z,plat);}
    /* ---------- airport ---------- */
    await rest();add(scene,new THREE.BoxGeometry(190,.2,12),std('#4a4a49',{surf:LAYER.asphalt,span:2.3,grain:1,bump:.8}),465,7.25,-70).castShadow=false;
    await rest();for(let i=0;i<12;i++)add(scene,new THREE.BoxGeometry(8,.02,.6),std('#d8d3c6',{surf:LAYER.asphalt,span:2,grain:.9}),380+i*16,7.36,-70).castShadow=false;
    await rest();const term=new THREE.Group();term.position.set(470,7.2,-46);const tw=lime('#ded3bd'),tc=concrete('#b9b1a2'),tg=pane();add(term,new THREE.BoxGeometry(26,5,9),tw,0,2.5,0);add(term,new THREE.BoxGeometry(27.6,.5,11),tc,0,5.3,.4);add(term,new THREE.BoxGeometry(26.2,.7,9.2),tc,0,.3,0);for(let i=-5;i<=5;i++)for(const e of [-1,1]){add(term,new THREE.BoxGeometry(1.7,2.6,.12),tg,i*2.3,2.6,e*4.5);add(term,new THREE.BoxGeometry(.12,2.7,.2),iron(),i*2.3,2.6,e*4.5);add(term,new THREE.BoxGeometry(1.7,.08,.2),iron(),i*2.3,3.2,e*4.5);}for(let i=-5;i<=5;i+=2)add(term,new THREE.CylinderGeometry(.14,.16,5,10),tc,i*2.3+1.1,2.5,5.6);add(term,new THREE.BoxGeometry(4,9,4),tw,10,4.5,0);add(term,new THREE.CylinderGeometry(2.7,2.3,1.6,8),tg,10,9.8,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;add(term,new THREE.BoxGeometry(.12,1.7,.12),iron(),10+Math.sin(a)*2.5,9.8,Math.cos(a)*2.5,a);}add(term,new THREE.CylinderGeometry(3,3,.3,8),tc,10,10.7,0);add(term,new THREE.CylinderGeometry(2.6,2.4,.3,8),tc,10,8.95,0);scene.add(mass(bake(term)));col.push([470,-46,13]);
    // a small turboprop: round fuselage, high wing, two engines
    await rest();const plane=new THREE.Group();{const w=coat('#eceae4'),bl=coat('#2d5a8c'),gl=pane(),n=GFX.lite?10:20;add(plane,new THREE.LatheGeometry([[0,-6],[.16,-5.9],[.42,-5],[.72,-3.6],[.92,-2],[.95,0],[.95,2.8],[.86,4],[.6,4.9],[.25,5.4],[0,5.5]].map(p=>new THREE.Vector2(...p)),n).rotateX(Math.PI/2),w,0,0,0);
      add(plane,rbox(15.4,.2,1.9,.09,2),w,0,.95,.6);add(plane,rbox(5.2,.14,1.2,.06,2),w,0,2.5,-5.2);const f=add(plane,rbox(.16,2.7,1.7,.07,2),bl,0,1.3,-5);f.rotation.x=-.25;add(plane,rbox(1.2,.5,.7,.16,2),gl,0,.5,4.2);for(let i=0;i<7;i++)for(const s of [-1,1])add(plane,new THREE.SphereGeometry(.17,8,6).scale(.3,1,.8),gl,s*.92,.24,2.6-i*.85);for(const s of [-1,1]){add(plane,new THREE.BoxGeometry(.03,.16,8.4),bl,s*.945,-.1,0);add(plane,new THREE.CylinderGeometry(.3,.4,2.4,12).rotateX(Math.PI/2),w,s*3,.7,1.2);add(plane,new THREE.ConeGeometry(.2,.4,10).rotateX(Math.PI/2),bl,s*3,.7,2.6);add(plane,new THREE.CylinderGeometry(1.15,1.15,.02,20).rotateX(Math.PI/2),std('#8f959a',{transparent:true,opacity:.22,flatShading:false}),s*3,.7,2.5).castShadow=false;}}
    await rest();scene.add(bake(plane));(ctx.hulls??=[]).push({o:plane,s:[.95,5.4,2],oy:-1});ctx.rides.push({k:'plane',o:plane,seat:[0,.4,2],r:26,out:9});
    await rest();const route=new THREE.CatmullRomCurve3([[375,8.6,-70],[470,8.6,-70],[560,18,-70],[700,90,-60],[820,170,-250],[600,220,-480],[250,200,-420],[60,150,-250],[150,70,-110],[290,30,-75]].map(p=>new THREE.Vector3(...p)),true);
    await rest();let pu=0;upd.push((t,dt)=>{pu=(pu+dt*.0042)%1;route.getPointAt(pu,T);route.getPointAt((pu+.002)%1,T2);plane.position.copy(T);plane.lookAt(T2);});
    /* ---------- paragliders ---------- */
    await rest();const gliders=[];for(let i=0;i<16;i++){const g=new THREE.Group(),arc=Math.PI*.62,tg=new THREE.TorusGeometry(4,.42,6,22,arc);tg.rotateZ((Math.PI-arc)/2);tg.scale(1,1,3.2);
      const can=new THREE.Mesh(tg,std(['#d9633b','#f2c84b','#2f6fb3','#3a9a6a','#e8a0a0','#9b59b6','#f4efe6'][i%7]));can.position.y=2.4;g.add(can);g.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.5),std('#30353f')));
      scene.add(bake(g));const th=i<8?ctx.thermals[i%2]:ctx.thermals[i%ctx.thermals.length];gliders.push({g,th,r:25+rnd()*35,y:th.y+40+rnd()*110,s:.08+rnd()*.06,p:rnd()*6});}
    await rest();upd.push((t,dt,pl,env)=>gliders.forEach(o=>{const a=t*o.s+o.p;o.g.position.set(o.th.x+Math.cos(a)*o.r+WIND.x*8,o.y+Math.sin(t*.2+o.p)*6+(env?env.sun:1)*20,o.th.z+Math.sin(a)*o.r+WIND.z*8);o.g.rotation.y=-a;o.g.rotation.z=.25;}));
    /* ---------- sky, haze, far mountains ---------- */
    await rest();birds(scene,upd,ctx.thermals,{per:4,flocks:3,raptors:true});clouds(scene,upd,this.size,ctx.thermals,[[0,-1000,330,900,16],[-300,-900,290,500,8]]);stars(scene,night);
    // banana plants around Lakeside and the villages, and prayer flags strung between rooftops
    await rest();const ban=[];for(let k=0;k<900&&ban.length<120;k++){const c=k%3===0?[175,50,70]:pick(V.map(([x,z])=>[x,z,45])),x=c[0]+(rnd()-.5)*c[2]*2,z=c[1]+(rnd()-.5)*c[2]*2,h=this.height(x,z);
      if(h<1.6||h>80||list.some(b=>Math.hypot(b.x-x,b.z-z)<4)||lineDist(x,z,lakeside)<4)continue;ban.push([x,z]);}
    await rest();bananas(scene,this,ban,ctx.cut);
    await rest();const lk=list.filter(b=>b.x>140&&b.x<240&&b.z>-30&&b.z<130&&b.type==='flat');
    await rest();for(let i=0;i<12&&lk.length>2;i++){const a=pick(lk),b=lk.filter(o=>o!==a&&Math.hypot(o.x-a.x,o.z-a.z)<22&&Math.hypot(o.x-a.x,o.z-a.z)>8)[0];if(!b)continue;
      bunting(scene,upd,new THREE.Vector3(a.x,this.height(a.x,a.z)+a.h+.2,a.z),new THREE.Vector3(b.x,this.height(b.x,b.z)+b.h+.2,b.z),.7,FLAGS);}
    await rest();const north=a=>Math.max(0,-Math.sin(a));
    await rest();ranges(scene,upd,[
      {r:4300,f:2.6,seed:5,haze:.42,hazeY:180,rock:'#56693f',dark:'#3a4d30',amp:a=>150+110*Math.max(0,Math.sin(a))+240*north(a)},
      {r:4750,f:2.6,seed:9,haze:.5,hazeY:430,rock:'#69635e',dark:'#4a5440',snow:'#eef0f2',snowY:520,amp:a=>240+1000*Math.pow(north(a),1.2)},
      {r:5200,f:3.3,seed:13,haze:.58,hazeY:540,rock:'#6b6663',dark:'#53584f',snow:'#eef0f2',snowY:580,amp:a=>200+1080*Math.pow(Math.max(0,-Math.sin(a-.2)),1.5)}]);
    await rest();mist(scene,upd,mistSpots(this,[[0,40,320],[330,0,700],[760,-60,260],[-300,250,500],[500,250,600]],80));
    await wide(scene,ctx,this);
  }
};
function bindhyabasini(scene,map,{col,upd,plat}){
  const [x,z]=BINDHYA,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y-.2,z);
  const wh=lime('#ece6d8',{flatShading:false,span:3}),pl=ashlar('#bdb39e');add(g,new THREE.BoxGeometry(22,8,22),pl,0,-2.8,0);add(g,new THREE.BoxGeometry(22.3,.14,22.3),flags('#b9ad9a',.7),0,1.16,0);add(g,new THREE.BoxGeometry(14,1,14),pl,0,1.6,0);add(g,new THREE.BoxGeometry(14.3,.14,14.3),flags('#c3b8a5',.6),0,2.08,0);for(const [w,o,y0] of [[4,7,1.2],[5,11,0]])for(let i=0;i<4;i++)add(g,new THREE.BoxGeometry(w,.26,.4),pl,0,y0+.13+i*.26,o+1.4-i*.4);
  // the slope falls away in front: the steps go on down to the grass
  for(let i=1;i<20;i++){const t=.26-.3*i,q=12.45+.3*i;add(g,new THREE.BoxGeometry(5,1.4,.31),pl,0,t-.7,q);if(y-.2+t<map.height(x,z+q)+.3){plat.push({seg:[x,z+q+.2,x,z+11],w:4.9,stair:1,yf:(X,Z)=>{const d=Z-z;return y-.2+(d>12.45?.41-(d-12.45):Math.min(1.24,.41+(12.45-d)*.65));}});break;}}
 
  const prof=[];for(let i=0;i<=44;i++){const t=i/44;prof.push(new THREE.Vector2(3.3*(1-t*t*.82)+.2+(i%4<2?.09:0),2+t*11));}
  const sh=new THREE.Mesh(new THREE.LatheGeometry(prof,8),lime('#ece6d8',{span:2.4}));sh.castShadow=true;sh.receiveShadow=true;g.add(sh);for(let i=0;i<4;i++){const a=i*Math.PI/2;add(g,new THREE.ConeGeometry(.9,5.6,4),wh,Math.sin(a)*2.9,4.7,Math.cos(a)*2.9,a+Math.PI/4);}
  add(g,new THREE.SphereGeometry(.9,18,12).scale(1,.7,1),gold(),0,13.3,0);add(g,new THREE.ConeGeometry(.22,2.2,10),gold(),0,14.9,0);add(g,new THREE.SphereGeometry(.34,12,8),gold(),0,14,0);
  {const q=new THREE.Group();q.position.set(0,2.1,5.4);newar(q,[[4.6,3.6,3.4]],0,'#ece6d8');g.add(q);}
  for(const [a,b] of [[-8,-8],[8,-8],[-8,8],[8,8]]){const q=new THREE.Group();q.position.set(a,1.2,b);newar(q,[[2.5,2.5,1.9]],0);g.add(q);}
  scene.add(mass(bake(g),.3));col.push([x,z,7.5],[x-8,z-8,2],[x+8,z-8,2],[x-8,z+8,2],[x+8,z+8,2]);
  const p0=new THREE.Vector3(x,y+14,z);for(const [dx,dz] of [[-11,-11],[11,-11],[-11,11],[11,11]])bunting(scene,upd,p0,new THREE.Vector3(x+dx,y+1.6,z+dz),.5,FLAGS);
}
function pagoda(scene,map,x,z,s,col){const g=new THREE.Group(),y=map.height(x,z);g.position.set(x,y,z);g.scale.setScalar(s*1.4);
  const st=brick('#9a5a42');for(let i=0;i<3;i++)add(g,new THREE.BoxGeometry(8-i*.9,.36,8-i*.9),i===2?flags('#a89a86',.5):st,0,.17+i*.33,0);for(let i=0;i<4;i++)add(g,new THREE.BoxGeometry(1.8,.24,.36),ashlar('#a99e8b'),0,.12+i*.24,4.6-i*.34);newar(g,[[4.6,2.7,3.7],[3.2,1.9,2.75],[2,1.5,1.9]],1);scene.add(mass(bake(g),.3));col.push([x,z,4*s*1.4]);}
// a temple of the valley: brick walls, dark carved wood, tiled roofs one above the other on slanted struts, a gilded top. tiers: [width, height of the wall, how far the roof reaches]
function newar(g,tiers,y,wall){const wd=boards('#5a3a27',{span:.6}),wl=wall?lime(wall):brick('#9c4f39'),lite=GFX.lite;tiers.forEach(([w,h,R],i)=>{add(g,new THREE.BoxGeometry(w,h,w),wl,0,y+h/2,0);const rh=R*.62,roof=add(g,new THREE.ConeGeometry(R*1.4142,rh,4),tiled(std(i%2?'#8a4c39':'#914f3b'),.2,.18),0,y+h+rh/2-.12,0,Math.PI/4);void roof;add(g,new THREE.BoxGeometry(R*2-.1,.1,R*2-.1),wd,0,y+h-.14,0);for(const q of [.16,h-.22])add(g,new THREE.BoxGeometry(w+.14,.16,w+.14),wd,0,y+q,0);
    for(let k=0;k<4;k++){const a=k*Math.PI/2,s=Math.sin(a),c=Math.cos(a),o=w/2;if(!lite)for(let j=-2;j<=2;j++){const u=j/2*(w/2-.16),b=add(g,new THREE.BoxGeometry(.11,Math.hypot(R-o,h*.42)*.92,.09),wd,s*((R+o)/2-.12)+c*u,y+h*.78-.1,c*((R+o)/2-.12)-s*u);b.rotation.order='YXZ';b.rotation.y=a;b.rotation.x=Math.atan2(R-o,h*.42);}
      const door=!i&&!k,ww=door?w*.3:w*.26,hh=door?h*.72:h*.4,yy=door?y+hh/2+.1:y+h*.52;add(g,new THREE.BoxGeometry(ww+.34,hh+.3,.12),wd,s*(o+.02),yy,c*(o+.02),a);add(g,new THREE.BoxGeometry(ww,hh,.18),door?boards('#3d2719',{span:.4}):std('#1c1410'),s*(o+.02),yy,c*(o+.02),a);add(g,new THREE.BoxGeometry(ww+.8,.12,.22),wd,s*(o+.02),yy+hh/2+.16,c*(o+.02),a);if(!door&&!lite)for(let j=-2;j<=2;j++)add(g,new THREE.BoxGeometry(.035,hh,.24),wd,s*(o+.02)+c*j*ww/5,yy,c*(o+.02)-s*j*ww/5,a);}
    y+=h+rh-R*.18;});add(g,new THREE.CylinderGeometry(.2,.34,.4,12),gold(),0,y+.1,0);add(g,new THREE.SphereGeometry(.24,12,8),gold(),0,y+.42,0);add(g,new THREE.ConeGeometry(.12,.9,8),gold(),0,y+1,0);}
function stupa(scene,map,x,z,s,col){const g=new THREE.Group(),y=map.height(x,z);g.position.set(x,y-.2,z);g.scale.setScalar(s*2);const wh=lime('#ece8dd',{flatShading:false,span:2.6,grain:.7,bump:.4}),n=GFX.lite?16:32;
  add(g,new THREE.BoxGeometry(6,1,6),lime('#e3dccb'),0,.5,0);add(g,new THREE.BoxGeometry(6.2,.14,6.2),ashlar('#b9b09c'),0,1,0);add(g,new THREE.BoxGeometry(4.6,.8,4.6),lime('#e3dccb'),0,1.4,0);add(g,new THREE.LatheGeometry([[2.5,0],[2.5,.16],[2.36,.2],[2.4,.6],[2.3,1.15],[2,1.7],[1.45,2.15],[.75,2.4],[0,2.45]].map(p=>new THREE.Vector2(...p)),n),wh,0,1.8,0);
  add(g,new THREE.BoxGeometry(1.35,.95,1.35),lime('#d2a64c',{span:1.4}),0,4.6,0);add(g,new THREE.BoxGeometry(1.6,.14,1.6),gold(),0,5.12,0);for(let i=0;i<10;i++){const t=i/9;add(g,new THREE.CylinderGeometry(.62*(1-t*.8),.66*(1-t*.78),.17,n/2),gold(),0,5.3+i*.2,0);}add(g,new THREE.ConeGeometry(.12,.9,8),gold(),0,7.7,0);
  // the painted eyes that look to all four sides
  for(let k=0;k<4;k++){const a=k*Math.PI/2,s2=Math.sin(a),c=Math.cos(a);for(const e of [-1,1]){add(g,new THREE.SphereGeometry(.17,10,6).scale(1.15,.5,.12),std('#f4efe2',{surf:-1,flatShading:false}),s2*.69+c*e*.3,4.68,c*.69-s2*e*.3,a);add(g,new THREE.SphereGeometry(.075,8,6).scale(1,1,.3),std('#1d2f4a',{surf:-1,flatShading:false}),s2*.705+c*e*.3,4.68,c*.705-s2*e*.3,a);add(g,new THREE.BoxGeometry(.4,.035,.03),std('#7a2a1e',{surf:-1}),s2*.69+c*e*.3,4.83,c*.69-s2*e*.3,a);}}
  scene.add(mass(bake(g),.3));col.push([x,z,3*s*2]);}
// a Nepali footbridge: towers, a sagging deck on cables, prayer flags along the handrail
function suspension(scene,upd,map,ax,az,bx,bz,plat){
  // from the edge of one bank to the edge of the other
  {const l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,go=(x,z,s)=>{const h=meshH(map,x,z);let d=0;while(d<l*.4&&meshH(map,x+ux*s*(d+.5),z+uz*s*(d+.5))>h-.3)d+=.5;return Math.max(0,d-.8)*s;},p=go(ax,az,1),q=go(bx,bz,-1);ax+=ux*p;az+=uz*p;bx+=ux*q;bz+=uz*q;}
  const L=Math.hypot(bx-ax,bz-az),ry=Math.atan2(bx-ax,bz-az),ya=Math.max(4,meshH(map,ax,az)),yb=Math.max(4,meshH(map,bx,bz)),pts=[],sag=.055*L,n=24;
  const g=new THREE.Group();scene.add(g);
  for(const [x,z,y] of [[ax,az,ya],[bx,bz,yb]])for(const s of [-1,1]){const px=x+Math.cos(ry)*s*1.3,pz=z-Math.sin(ry)*s*1.3;{add(g,new THREE.BoxGeometry(.24,4.4,.24),iron('#6e7479'),px,y+2.2,pz);add(g,new THREE.BoxGeometry(.9,1.2,.9),concrete('#a7a196'),px,y+.2,pz);}}
  const planks=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([mix(ax,bx,t),mix(ya,yb,t)-Math.sin(Math.PI*t)*sag+.1,mix(az,bz,t)]);if(i<n)planks.push({x:mix(ax,bx,t+.5/n),y:mix(ya,yb,t+.5/n)-Math.sin(Math.PI*(t+.5/n))*sag+.1,z:mix(az,bz,t+.5/n),sx:2,sy:.18,sz:L/n*1.02,ry,c:i%2?'#8f9397':'#83878b'});}
  scene.add(inst(new THREE.BoxGeometry(1,.45,1),iron('#ffffff',{surf:LAYER.concrete,span:1.2,grain:.8}),planks));
  for(const s of [-1,1]){const ox=Math.cos(ry)*s*1.1,oz=-Math.sin(ry)*s*1.1;
    const top=pts.map(([x,y,z],i)=>new THREE.Vector3(x+ox,y+1.1+Math.sin(Math.PI*i/n)*.4+ (i===0||i===n?2.2:0),z+oz));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(top),new THREE.LineBasicMaterial({color:0x30343c})));
    const hang=[];pts.forEach(([x,y,z],i)=>{hang.push(new THREE.Vector3(x+ox,y,z+oz),top[i]);});g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hang),new THREE.LineBasicMaterial({color:0x5a5f68})));
    bunting(scene,upd,top[1].clone().add(new THREE.Vector3(0,.3,0)),top[n-1].clone().add(new THREE.Vector3(0,.3,0)),.3,FLAGS);}
  const mid=pts.map(p=>p[1]);
  plat.push({seg:[ax,az,bx,bz],w:2.2,y:Math.min(...mid)+.2,yf:(x,z)=>{const t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/(L*L)));return mix(ya,yb,t)-Math.sin(Math.PI*t)*sag+.2;}});
}
export {ALPS,zRiver,tx,shore,LAKE,HB,LIND,CHINA,seti,BINDHYA};
export const MAPS={zurich:ZURICH,pokhara:POKHARA};
// what is said and written differently in each place
export const LOCAL={amazon:{land:'Amazônia',money:n=>`R$ ${n}`,rate:1.4,hush:'Psiu!',morning:'Bom dia!'},alps:{land:'Schweiz',money:n=>`CHF ${n}.–`,rate:1.3,hush:'Pssst!',morning:'Guete Morge!'},zurich:{land:'Schweiz',money:n=>`CHF ${n}.–`,rate:1,hush:'Nachtruhe!',morning:'Guete Morge!'},pokhara:{land:'नेपाल',money:n=>`रु ${n*100}`,rate:.7,hush:'Shhh.',morning:'शुभ प्रभात'},naya:{land:'Six neighbours',money:n=>`$ ${n}`,rate:1.2,hush:'Shhh.',morning:'Good morning.'}};
