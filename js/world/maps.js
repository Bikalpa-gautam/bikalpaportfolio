import * as THREE from 'three';
import {rbox,hipRoof,tiled,std,rnd,reseed,pick,ss,mix,hash,fbm,ridge,ellipse,polyDist,lineDist,nearAny,inst,setInst,add,bake,merge,plant,terrainMesh,meshH,waterMesh,Roads,traffic,trees,clouds,stars,houses,bunting,smoke,herd,birds,sway,hullGeo,SEASON,weathered,ranges,mist,boulders,bananas,lamps,walkers,paint,paint2,shade,field,alpine,WIND} from './common.js?v=8';

const FLAGS=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
const T=new THREE.Vector3(),T2=new THREE.Vector3();
function church(scene,map,x,z,ry,spire,body='#f2eee6'){const g=new THREE.Group();g.position.set(x,map.height(x,z)-.4,z);g.rotation.y=ry;
  add(g,new THREE.BoxGeometry(6,6,12),std(body),0,3,0);add(g,hipRoof(6.8,3.4,12.8),tiled(std('#8f5a45')),0,7.7,0);
  add(g,new THREE.BoxGeometry(3,13,3),std(body),0,6.5,-6.5);add(g,new THREE.ConeGeometry(2.1,6,4),std(spire||'#4e7d6e'),0,16,-6.5,Math.PI/4);scene.add(bake(g));return g;}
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
// cars in traffic: a bevelled side profile, dark glass, a roof and wheels. y is where the part is hung, so profiles are written in metres above the road
const prof=(pts,w,y,b=.07)=>{const s=new THREE.Shape(pts.map(([x,q])=>new THREE.Vector2(x,q-y))),g=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:3});g.translate(0,0,-(w-2*b)/2);g.rotateY(-Math.PI/2);return g;};
export const carGeo=()=>prof([[-2,.4],[-2.02,.92],[-1.7,1.06],[1,1.04],[1.95,.88],[2.04,.66],[2.02,.4]],1.8,.75,.09),cabGeo=()=>prof([[-1.62,1],[-1.2,1.55],[.3,1.57],[1,1]],1.56,1.55),roofGeo=()=>prof([[-1.22,1.52],[-1.1,1.63],[.2,1.65],[.36,1.54]],1.5,1.55,.04),
  wheels=(tr,zs,r,y)=>merge(zs.flatMap(z=>[-1,1].flatMap(s=>[[new THREE.CylinderGeometry(r,r,.24,11),s*tr,r-y,z,0,0,Math.PI/2],[new THREE.CylinderGeometry(r*.5,r*.5,.27,6),s*tr,r-y,z,0,0,Math.PI/2]])));
export const carParts=C=>[{geo:carGeo(),y:.75,colors:C,o:{roughness:.4}},{geo:cabGeo(),y:1.55,colors:['#26303f'],o:{roughness:.15}},{geo:roofGeo(),y:1.55,colors:C},{geo:wheels(.8,[1.25,-1.25],.36,.36),y:.36,colors:['#1d2027']}];

// arched windows on the big buildings: [x,y,z,turn,width,height], glass that glows after dark and a pale stone frame
function arches(g,night,list,frame='#efe6d4'){
  const sh=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI);s.lineTo(-w/2,0);return s;};
  const glass=new THREE.ExtrudeGeometry(sh(1,2.4),{depth:.1,bevelEnabled:false,curveSegments:5}),rim=new THREE.ExtrudeGeometry(sh(1.34,2.72),{depth:.06,bevelEnabled:false,curveSegments:5});rim.translate(0,-.14,0);
  const gm=std('#20263a',{roughness:.3,emissive:0xffc46b,emissiveIntensity:0}),q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),M=new THREE.Matrix4(),P=new THREE.Vector3(),S=new THREE.Vector3();
  for(const [geo,m] of [[glass,gm],[rim,std(frame)]]){const im=new THREE.InstancedMesh(geo,m,list.length);list.forEach(([x,y,z,ry,w,h],i)=>im.setMatrixAt(i,M.compose(P.set(x,y,z),q.setFromAxisAngle(U,ry),S.set(w,h/2.4,1))));im.receiveShadow=true;g.add(im);}
  night.push(k=>{gm.emissiveIntensity=k*.95;});}
// clock hands that tell the time of this little world
function hands(g,upd,list){const m=std('#e6c565',{metalness:.4,roughness:.4,dry:true}),H=[];for(const [x,y,z,ry,r] of list){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=ry;g.add(p);const mk=(l,w)=>{const q=new THREE.Group();add(q,new THREE.BoxGeometry(w,l,.05),m,0,l*.4,0);p.add(q);return q;};H.push([mk(r*.58,r*.13),mk(r*.86,r*.08)]);}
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
// a point on the lake shore: segment i at t, side s (1 = west, -1 = east), extra distance off the water line
function shore(i,t,s,off){const [ax,az]=LAKE[i],[bx,bz]=LAKE[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l,w=mix(LW[i],LW[i+1],t)+off;return [mix(ax,bx,t)+nx*w*s,mix(az,bz,t)+nz*w*s];}
// the groomed run down the Glärnisch: x, z, height
export const PISTE=[[238,908,350],[282,884,322],[296,844,298],[256,818,270],[210,806,244],[196,768,220],[236,744,194],[278,722,168],[272,682,144],[224,664,116],[184,640,90],[196,600,64],[236,574,40]];
const PO=[0,0];
export function piste(x,z){if(x<150||x>340||z<535||z>945)return null;let b=1e9,h=0;for(let i=0;i<PISTE.length-1;i++){const [ax,az,ah]=PISTE[i],[bx,bz,bh]=PISTE[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-ax-dx*t,z-az-dz*t);if(d<b){b=d;h=mix(ah,bh,t);}}PO[0]=b;PO[1]=h;return b<34?PO:null;}
const CHINA=shore(0,.5,-1,16);
const OLD=['#efe4cf','#e9d3ab','#dba27f','#cf9a74','#b9c7b0','#a9bccb','#e6d38f','#f2ece0','#d7b8a0','#9fb3a0','#e2b8a8','#c9d3c4','#e8c3a0','#bfcbd8'];
const ZROOF=['#9c4a33','#8a3f2e','#b0573b','#7a4336','#6e5a52','#5f6670','#a35a3e'];
const ZFIELD=['#d9bf63','#c99a4e','#b3cc6e','#6f9a48','#9a7a55','#ead14a','#9db57a','#c4cf7a','#82a957','#d2b276'];
const swiss=(x,z,w,h)=>h>58?{x,z,w,d:w*1.2,h:3.6+rnd()*1.6,ry:rnd()*6.28,type:'chalet',body:pick(['#8a5a3c','#7a4f35','#9a6a48','#6f4a33']),roof:pick(['#5a5f68','#6b5446','#4f545c'])}
  :{x,z,w,d:w*1.25,h:4+rnd()*2.6,ry:rnd()*6.28,type:rnd()<.6?'gable':'hip',body:pick(['#efe7d8','#e8dcc6','#f3eee4','#e7d2b0','#d8c5a8','#c9d6d4','#e8c9a8','#f0dcc0']),roof:pick(['#a8513b','#94493a','#7d7f86','#6b4a3a','#b35f43'])};

export const ZURICH={
  id:'zurich',name:'Zürich',size:2600,res:452,bound:1220,fieldPal:ZFIELD,hedge:'#55793b',
  spawn:[52,-40],yaw:-.62,lat:47.4,windDir:.15,windBase:4.5,
  goto:[['ETH',[52,-40]],['Hauptbahnhof',[-60,-104]],['Chinagarten',[CHINA[0]+8,CHINA[1]-6]],['Uetliberg',[-198,-34]],['Rapperswil',[425,592]],['Rhine Falls',[-172,-832]],['Glärnisch',[176,872]]],
  // the Limmat carries swimmers out of the lake, towards the station
  current(x,z,o){const d=Math.abs(x-zRiver(z));if(z<34&&d<9){o[0]=-Math.sin(Math.atan(.35))*2.6;o[1]=-2.6;}else o[0]=o[1]=0;},
  water(x,z){return this.height(x,z)<-.5;},
  height(x,z){
    const R=Math.hypot(x,z);
    let h=4+fbm(x*.008,z*.008)*9;
    h+=ss(250,800,R)*38*fbm(x*.003+5,z*.003+1);
    h+=ss(10,230,x)*34*(.7+fbm(x*.02+3,z*.02)*.6)*ss(650,250,Math.hypot(x-150,z+80));
    h+=62*Math.exp(-((x+215+Math.sin(z*.01)*12)**2)/1600)*(.75+fbm(x*.03,z*.03)*.5)*ss(-650,-380,z)*ss(560,320,z);
    if(z<-520)h=mix(h,26+fbm(x*.01,z*.01)*8,ss(-520,-640,z));
    h=mix(h,3+fbm(x*.05,z*.05),ss(80,40,Math.hypot(x+5,z+40)));
    h=mix(h,12.5,ss(40,27,Math.hypot(x-62,(z+44)*.55)));
    h=mix(h,8.6,ss(13,8,Math.hypot(x-LIND[0],(z-LIND[1])*.8)));
    h+=14*Math.exp(-((x-458)**2+(z-618)**2)/500);
    const L=polyDist(x,z,LAKE,LW);
    if(L.e<2.8)h=mix(Math.min(h,1.4+(L.e-1)*20),h,ss(1.15,2.8,L.e));
    if(z>600){const up=ss(600,920,z)*(70+Math.pow(ridge(x*.005,z*.005),1.3)*250+fbm(x*.03,z*.03)*30),d=Math.hypot(x-250,z-960);h+=(up+130*Math.exp(-d*d/5000))*ss(1.1,4.2,L.e);}
    for(const [ax,az,r,ah] of ALPS){const d=Math.hypot(x-ax,z-az);if(d<r)h=mix(h,ah+fbm(x*.04,z*.04)*7,ss(r,r*.4,d));}
    const pi=piste(x,z);if(pi)h=mix(h,pi[1],ss(29,11,pi[0]));
    if(L.e<1.3)h=mix(h,-5,ss(1.12,.8,L.e));
    if(z<32){const dr=Math.abs(x-zRiver(z));h=mix(h,Math.min(h,-3.5),ss(10,5,dr)*ss(32,22,z));}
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
    alpine(o,x,z,h,sl,gx,gz,{steep0:.8,steep1:1.35,rock0:110,rock1:150,snow0:165,snow1:200,snowSteep:1.15,minH:30,granite:'#a2a5aa'});
    const pi=piste(x,z);if(pi){o[3]*=ss(10,24,pi[0]);paint2(o,'#f6f7f8','#c6d6ee',n*.7,ss(13.5,10,pi[0]));}
    if(city>0)paint2(o,'#d4c8b4','#c1b39d',n,city*ss(1.2,2.4,h)*.95);
    if(h<1.5)paint(o,'#d8cdb0',ss(1.5,.4,h));
    if(z<-680&&z>-1040&&Math.abs(z-rhineZ(x))<30&&h>-1&&h<17&&x>FALLS-60)paint(o,'#8a8378',ss(30,16,Math.abs(z-rhineZ(x)))*.6);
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
    {id:'glar',name:'Glärnisch',pos:[250,960],far:true}
  ],
  thermals:[[-180,-60],[-230,200],[140,-120],[320,40],[-420,-300],[200,700],[500,760],[-500,500],[700,-300],[0,-600],[-60,380],[380,-560]],
  build(scene,ctx){
    reseed(21);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this,upd,{shallow:'#86c7c4',deep:'#2c6a8e'});
    const roads=new Roads(this);
    /* ---------- streets ---------- */
    const bhf=[];for(let z=22;z>=-104;z-=8)bhf.push([tx(z),z]);roads.add(bhf,6,'#b5ab9c');const BURK=[[tx(22),22],[-28.5,34],[-32.5,46]];roads.add(BURK,5,'#8c8780');
    const lq=[];for(let z=24;z>=-104;z-=8)lq.push([zRiver(z)+12.5,z]);roads.add(lq,4.6,'#8c8780');
    const wq=[];for(let z=18;z>=-30;z-=8)wq.push([zRiver(z)-11.5,z]);roads.add(wq,4,'#8c8780');
    const RINGP=[[tx(-104),-104],[-20,-110],[20,-100],[60,-86],[92,-81],[105,-57],[106,-20],[91,10],[67,28],[55.6,45.5]],ring=roads.add(RINGP,5,'#8c8780');
    // promenades along both shores near the city
    const promW=[],promE=[];for(let t=0;t<=1.001;t+=.1){promW.push(shore(0,t,1,5));promE.push(shore(0,t,-1,5));}for(let t=.1;t<=.5;t+=.1)promE.push(shore(1,t,-1,5));
    roads.add(promW,3.2,'#ddd2bc');roads.add(promE,3.2,'#ddd2bc');
    // lake roads on both shores
    const lakeRoad=s=>{const p=[];for(let i=0;i<LAKE.length-1;i++)for(let t=0;t<1;t+=.25){if(s<0&&i===0&&t<.2)continue;if(s<0&&i===3){if(t===0)p.push(shore(3,0,s,17),[474,604],[478,624]);continue;}p.push(shore(i,t,s,s>0?27:i===0&&t>.3&&t<.7?35:17));}return roads.add(p,5,'#8c8780',{minH:.6});};
    const lw=lakeRoad(1),le=lakeRoad(-1);
    const uet=roads.add([[-60,-30],[-100,-8],[-140,-20],[-160,-52],[-182,-58],[-196,-44],[-206,-38]],3.6,'#8c8780');
    const V=[[-480,220],[330,-360],[-360,-420],[680,260],[170,560],[-640,-120],[520,-700],[-330,640],[60,-740],[-700,380],[860,-120]];
    const country=roadNet(this,roads,[[-30,-140],...V,[92,700],[FALLS-40,rhineZ(FALLS)+70],[-206,-38],[150,-160]],4,'#8c8780');
    roads.add([[92,700],[120,740],[110,790],[150,820],[150,860],[176,876]],2.2,'#c9b48f');
    const ETHR=[[54,-22],[57,-34],[57.5,-62],[55,-80],[59,-88]];roads.add(ETHR,3.8,'#8c8780');
    roads.add([[-206,-38],[-230,40],[-226,140],[-240,240],[-230,330]],2,'#c9b48f');
    roads.build(scene);
    ctx.surf=roads.grid();ctx.roads=roads;
    ctx.cars.push({k:'car',list:traffic(scene,upd,this,[lw,le,ring,...country].map(cv=>roads.curves.find(c=>c.curve===cv)),40,carParts(['#f4f2ec','#c7cbd1','#2f3b52','#b8352c','#1d2230','#3a6ea5','#e2b13c','#7d8590']),{speed:11,night,lights:[4.1,1.5,.85],honk:ctx.honk}),colors:['#f4f2ec','#c7cbd1','#2f3b52','#b8352c','#1d2230','#3a6ea5','#e2b13c','#7d8590']});
    lamps(scene,night,roads.curves.slice(0,7),this,20);
    ctx.people=walkers(scene,upd,this,roads.curves.slice(0,7),96,['#d9633b','#2f6fb3','#f4efe6','#3a9a6a','#e2b13c','#1d2230','#b8352c','#8fb3d9']);
    /* ---------- trees ---------- */
    const extra=[];for(let t=.03;t<1;t+=.045){for(const s of [1,-1]){const [x,z]=shore(0,t,s,9.5);extra.push({x,z,c:pick(['#7fa857','#6f9c4c','#8bb35f']),s:1.15,fixed:1});}}
    for(let i=0;i<14;i++){const a=i/14*6.28;extra.push({x:LIND[0]+Math.cos(a)*6.5,z:LIND[1]+Math.sin(a)*6.5,c:'#6f9c4c',s:.95,fixed:1});}
    for(let i=0;i<6;i++)extra.push({x:CHINA[0]+(rnd()-.5)*26,z:CHINA[1]+(rnd()-.5)*26,c:pick(['#c2663f','#6f9c4c','#8bb35f']),s:1,fixed:1});
    for(let z=-96;z<20;z+=11)extra.push({x:tx(z)-4.2,z,c:'#7fa857',s:.75,fixed:1,tall:false},{x:tx(z)+4.2,z:z+5,c:'#7fa857',s:.75,fixed:1});
    ctx.trees=trees(scene,this,3800,(x,z,h,sl)=>{
      if(h<1.6||h>150||sl>1.15)return null;if(Math.hypot(x+5,z+40)<92&&rnd()<.94)return null;if(Math.hypot(x-62,z+44)<44||x>58&&x<94&&z>-78&&z<-10)return null;const pi=piste(x,z);if(pi&&pi[0]<14)return null;
      if(lineDist(x,z,bhf)<6||lineDist(x,z,promW)<5||lineDist(x,z,promE)<5)return null;
      const forest=fbm(x*.012+7,z*.012);if(forest<.5&&rnd()<.88)return null;
      if(forest<.5&&h<40&&rnd()<.3)return {tall:true,c:pick(['#6f9c4c','#7fa857']),s:.9};
      return forest>.55||h>60?{pine:rnd()<.72,c:pick(['#2f5a3e','#3c6a47','#4c7a55','#2b4f38']),s:1.15}:{c:pick(['#7da557','#6a9850','#8cb262','#9fb85a','#5f8f45']),s:1.05};
    },extra);
    /* ---------- the old town ---------- */
    const list=[],avoid=[[66,-44,40],[22,-22,13],[zRiver(-6)-16,-6,10],[LIND[0],LIND[1],12],[24,30,14],[HB[0],HB[1],28],[HB[0]-50,HB[1]-6,28],[-42.7,-27,6],[-39.8,-20,6],[CHINA[0],CHINA[1],18],[-20,40,14]];
    for(let k=0;k<3200&&list.length<230;k++){
      const x=(rnd()-.5)*170-5,z=(rnd()-.5)*200-50,h=this.height(x,z);
      if(h<1.4||h>14||this.water(x,z))continue;if(z<35&&Math.abs(x-zRiver(z))<14)continue;
      if(nearAny(x,z,avoid))continue;if(lineDist(x,z,bhf)<6.5||lineDist(x,z,lq)<5||lineDist(x,z,RINGP)<5||lineDist(x,z,wq)<4.5||lineDist(x,z,POLY)<5||lineDist(x,z,promE)<6||lineDist(x,z,promW)<6||lineDist(x,z,ETHR)<5||lineDist(x,z,BURK)<6)continue;
      if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;
      const w=3.3+rnd()*1.9,ry=Math.atan2(1,.35)+(rnd()<.5?0:Math.PI/2)+(rnd()-.5)*.1,old=Math.hypot(x-zRiver(z),0)<60&&z<20;
      list.push({x,z,w,d:w*(1.1+rnd()*.5),h:old?7+rnd()*5:5+rnd()*4,ry,type:rnd()<(old?.82:.5)?'gable':'hip',body:pick(OLD),roof:pick(ZROOF)});
    }
    const chim=[];V.forEach(([x,z])=>{village(this,list,x,z,14,48,swiss);if(!this.water(x,z)){const [cx,cz]=beside(roads,x+8,z+8,8);church(scene,this,cx,cz,rnd()*6,pick(['#4e7d6e','#8f5a45','#5f6670']));col.push([cx,cz,7]);for(let i=list.length-1;i>=0;i--)if(Math.hypot(list[i].x-cx,list[i].z-cz)<10)list.splice(i,1);chim.push([x,this.height(x,z)+9,z]);}});
    village(this,list,435,595,26,40,swiss);
    for(const [x,z,r] of ALPS)village(this,list,x,z,5,r*.6,swiss);
    offRoad(list,roads);houses(scene,this,list,night,col);smoke(scene,upd,chim);
    const bells=[];ctx.bells=bells;
    herd(scene,upd,this,V.map(([x,z])=>[x+45,z-30,26]),44,['#f4f2ec','#3b3330','#8a5a3c','#f4f2ec','#b07a4a'],{bells,herds:ctx.herds});
    herd(scene,upd,this,ALPS.map(([x,z,r])=>[x+8,z+6,r*.55]),34,['#8a5a3c','#f4f2ec','#6b4a35','#b07a4a'],{bells,herds:ctx.herds});
    vineyards(scene,this);boulders(scene,this,[[150,800,40,16],[-150,715,60,14],[250,960,90,30]]);
    /* ---------- ETH, churches, bridges ---------- */
    const dark=std('#4a5160');
    // the Polyterrasse: stone slabs, planters with trees, benches
    const pc=document.createElement('canvas');pc.width=pc.height=128;const pg=pc.getContext('2d');pg.fillStyle='#ddd5c7';pg.fillRect(0,0,128,128);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){pg.fillStyle=['#d8cfc0','#e1d9cb','#d3cab9'][(i*3+j*5)%3];pg.fillRect(i*32+1,j*32+1,30,30);}
    const ptex=new THREE.CanvasTexture(pc);ptex.wrapS=ptex.wrapT=THREE.RepeatWrapping;ptex.repeat.set(4.5,15.5);ptex.colorSpace=THREE.SRGBColorSpace;
    const terr=add(scene,new THREE.BoxGeometry(18,1,62),new THREE.MeshStandardMaterial({map:ptex,roughness:.95}),46,12.1,-44);terr.castShadow=false;
    for(const z of [-72,-56,-22,-14]){add(scene,new THREE.BoxGeometry(2.4,.9,2.4),std('#9a9286'),39,13.05,z);plant(scene,[{x:39,y:15.7,z,s:.86,c:'#6f9c4c'}]);col.push([39,z,1.4]);}
    for(const z of [-68,-52,-28])for(const x of [53.5]){add(scene,new THREE.BoxGeometry(.7,.45,3),std('#7a5b43'),x,12.85,z);add(scene,new THREE.BoxGeometry(.12,.6,3),std('#7a5b43'),x+.32,13.3,z);}
    const gm=new THREE.Group();gm.position.set(22,this.height(22,-22),-22);gm.rotation.y=-.35;const stone=std('#cfc6ae'),pale=std('#ebe2cc'),slate=std('#4a5358');
    add(gm,new THREE.BoxGeometry(10,9,20),stone,0,4.5,3);add(gm,hipRoof(11,5,21),tiled(std('#8f6e5a')),0,11.5,3);
    for(const x of [-3.2,3.2]){add(gm,new THREE.BoxGeometry(4.2,20,4.2),stone,x,10,-7);for(const y of [9.2,14.4,20.1])add(gm,new THREE.BoxGeometry(4.7,.42,4.7),pale,x,y,-7);add(gm,new THREE.CylinderGeometry(1.95,2.25,3.6,8),stone,x,22.1,-7,.39);for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;add(gm,new THREE.ConeGeometry(.34,1.9,4),pale,x+Math.cos(a)*2.7,21.2,-7+Math.sin(a)*2.7);}
      add(gm,new THREE.CylinderGeometry(2.25,2.25,.3,8),pale,x,24,-7,.39);const dm=add(gm,new THREE.SphereGeometry(2.05,8,7,0,Math.PI*2,0,Math.PI/2),slate,x,24.1,-7,.39);dm.scale.y=1.45;add(gm,new THREE.CylinderGeometry(.42,.5,.9,8),pale,x,27.2,-7);add(gm,new THREE.ConeGeometry(.3,2,6),std('#c8a64b',{metalness:.4,roughness:.4}),x,28.6,-7);}
    { const L=[];for(const x of [-3.2,3.2]){L.push(...faces(x,-7,2.1,[[15.4,.72,3.2,[-.95,.95]],[10.4,.6,2.4,[-.9,.9]]]));for(let i=0;i<8;i+=2){const a=i*Math.PI/4;L.push([x+Math.sin(a)*2.05,20.9,-7+Math.cos(a)*2.05,a,.75,2.3]);}}for(const s of [-1,1])for(let i=0;i<5;i++)L.push([s*5,3.6,-3+i*3.4,s*Math.PI/2,1.05,3.8]);L.push([0,.3,-7.2,Math.PI,2.1,4.4]);arches(gm,night,L);}
    for(const x of [-3.2,3.2]){const cl=add(gm,new THREE.CylinderGeometry(1.05,1.05,.16,18),std('#20263a'),x,18.8,-9.15);cl.rotation.x=Math.PI/2;const r=add(gm,new THREE.TorusGeometry(1.05,.11,5,20),std('#d8b04f',{metalness:.4,roughness:.4}),x,18.8,-9.2);void r;}
    scene.add(bake(gm));hands(gm,upd,[-3.2,3.2].map(x=>[x,18.8,-9.27,Math.PI,1.05]));col.push([22,-22,9]);
    const fx=zRiver(-6)-17.2,fm=new THREE.Group();fm.scale.set(.84,1,.9);fm.position.set(fx,this.height(fx,-6),-6);
    add(fm,new THREE.BoxGeometry(8,8,18),stone,0,4,2);add(fm,new THREE.BoxGeometry(3.6,16,3.6),stone,0,8,-8);add(fm,new THREE.BoxGeometry(4.1,.4,4.1),pale,0,11,-8);add(fm,new THREE.BoxGeometry(4.2,.45,4.2),pale,0,16,-8);add(fm,new THREE.ConeGeometry(2.4,12,8),std('#6f9c8d'),0,22,-8);add(fm,hipRoof(8.8,4,18.8),tiled(std('#8a5a4c')),0,10,2);{const L=faces(0,-8,1.8,[[11.6,.7,2.9,[-.8,.8]]]);for(const s of [-1,1])for(let i=0;i<5;i++)L.push([s*4,2.2,-4+i*3.2,s*Math.PI/2,1,4.2]);L.push([0,1.6,11,0,2,5]);arches(fm,night,L);}
    scene.add(bake(fm));col.push([fx,-12,3.2],[fx,-6.5,3.2],[fx,-1,3.2]);
    // St. Peter: the tower with the big clock faces
    const sp=new THREE.Group();sp.position.set(-42.7,this.height(-42.7,-27),-27);sp.rotation.y=.44;
    add(sp,new THREE.BoxGeometry(4.2,19,4.2),std('#ece4d4'),0,9.5,0);add(sp,new THREE.ConeGeometry(3.1,10,4),std('#4f7f78'),0,24,0,Math.PI/4);
    for(let i=0;i<4;i++){const a=i*Math.PI/2,d=add(sp,new THREE.CylinderGeometry(1.7,1.7,.2,20),std('#20263a'),Math.sin(a)*2.15,15.5,Math.cos(a)*2.15);d.rotation.x=Math.PI/2;d.rotation.z=a;
      const r=add(sp,new THREE.TorusGeometry(1.7,.16,6,24),std('#d8b04f',{metalness:.4,roughness:.4}),Math.sin(a)*2.2,15.5,Math.cos(a)*2.2);r.rotation.y=a;}
    add(sp,new THREE.BoxGeometry(5,6,9),std('#ece4d4'),0,3,5.5);add(sp,hipRoof(5.6,2.6,9.6),tiled(std('#9c4a33')),0,7.2,5.5);add(sp,new THREE.BoxGeometry(4.7,.4,4.7),std('#d2c5ab'),0,18.6,0);arches(sp,night,[...faces(0,0,2.1,[[9,.7,2.6,[-.8,.8]]]).filter(a=>a[2]<1),...[-1,1].flatMap(s=>[3,5.5,8].map(z=>[s*2.5,1.6,z,s*Math.PI/2,.9,3]))]);scene.add(bake(sp));hands(sp,upd,[0,1,2,3].map(i=>{const a=i*Math.PI/2;return [Math.sin(a)*2.29,15.5,Math.cos(a)*2.29,a,1.7];}));col.push([-42.7,-27,2.7],[-40.3,-22,2.8]);
    // Lindenhof: a raised square with linden trees and a low wall
    const lw2=new THREE.Mesh(new THREE.CylinderGeometry(8.7,9,8,28,1,true),std('#c9bca6',{side:THREE.DoubleSide}));lw2.position.set(LIND[0],5.2,LIND[1]);lw2.scale.z=1.42;scene.add(lw2);
    add(scene,new THREE.BoxGeometry(1.4,1,1.4),std('#8c8f96'),LIND[0],9.1,LIND[1]);
    for(const z of [-70,-20]){const x=zRiver(z);add(scene,new THREE.BoxGeometry(18,1,6),std('#b7ae9e'),x,2.6,z,-Math.atan(.35));plat.push({seg:[x-8.5*.94,z+8.5*.33,x+8.5*.94,z-8.5*.33],w:5.5,y:3.1});}
    { const z=10,x=zRiver(z);add(scene,new THREE.BoxGeometry(22,1,8),std('#b7ae9e'),x,2.6,z,-Math.atan(.35));plat.push({seg:[x-10.5*.94,z+10.5*.33,x+10.5*.94,z-10.5*.33],w:7.5,y:3.1});}
    const quay=[];for(let z=-560;z<26;z+=4)for(const s of [-1,1]){const x=zRiver(z)+s*6.2;quay.push({x,y:.6,z,sx:1,sy:2.2,sz:4.2,ry:Math.atan(.35),c:'#b9b2a4'});}
    scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),quay,false));
    hauptbahnhof(scene,this,ctx);polybahn(scene,this,ctx);chinagarten(scene,this,ctx);
    /* ---------- tram on Bahnhofstrasse ---------- */
    for(const s of [-.7,.7]){const pts=[];for(let z=-100;z<=18;z+=4)pts.push(new THREE.Vector3(tx(z)+s,meshH(this,tx(z),z)+.25,z));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x5a5f68})));}
    const trams=[0,1].map(k=>{const g=new THREE.Group();for(let i=0;i<3;i++){add(g,new THREE.BoxGeometry(2.4,2.6,6.6),std('#2f6fb3'),0,1.6,i*7);add(g,new THREE.BoxGeometry(2.45,.9,6.65),std('#f4f2ec'),0,2.3,i*7);add(g,new THREE.BoxGeometry(2.46,.7,6.2),std('#2a2f3a'),0,2.15,i*7);}scene.add(bake(g));ctx.rides.push({k:'tram',o:g,seat:[0,1.5,7],r:9,out:3});return g;});
    upd.push(t=>trams.forEach((g,k)=>{const u=(Math.sin(t*.06+k*2.4)+1)/2,z=mix(-98,4,u),x=tx(z);g.position.set(x+(k?1.4:-1.4),meshH(this,x,z),z);g.rotation.y=Math.atan(.35)+(k?Math.PI:0);}));
    /* ---------- S-Bahn along the lake ---------- */
    const track=[];for(let i=0;i<LAKE.length-1;i++){const l=Math.hypot(LAKE[i+1][0]-LAKE[i][0],LAKE[i+1][1]-LAKE[i][1]);for(let s=0;s<1;s+=6/l)track.push(shore(i,s,1,16));}
    const tp=track.map(([x,z])=>new THREE.Vector3(x,Math.max(1.6,meshH(this,x,z))+.3,z));
    for(const off of [-.7,.7])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tp.map(p=>p.clone().add(new THREE.Vector3(off,0,0)))),new THREE.LineBasicMaterial({color:0x5a5f68})));
    const cars=[];for(let i=0;i<5;i++){const g=new THREE.Group();add(g,new THREE.BoxGeometry(2.8,3,8),std(i===0?'#c8102e':'#d7263d'),0,1.8,0);add(g,new THREE.BoxGeometry(2.85,.7,8.05),std('#f4f2ec'),0,2.6,0);add(g,new THREE.BoxGeometry(2.86,.8,7),std('#2a2f3a'),0,2.05,0);scene.add(bake(g));cars.push(g);if(i<2)ctx.rides.push({k:'train',o:g,seat:[0,1.8,0],r:9,out:4});}
    const curve=new THREE.CatmullRomCurve3(tp),CL=curve.getLength();
    upd.push(t=>{const u=(Math.sin(t*22/CL*1.6)+1)/2*(1-50/CL);cars.forEach((g,i)=>{const s=Math.min(1,u+i*9/CL);curve.getPointAt(s,T);curve.getPointAt(Math.min(1,s+.001),T2);g.position.copy(T);g.lookAt(T2.x,T.y,T2.z);});});
    /* ---------- boats, a lake steamer, swans ---------- */
    const boats=[];for(let i=0;i<20;i++){const g=new THREE.Group();add(g,new THREE.BoxGeometry(1.6,.7,5),std('#f4f2ec'),0,.3,0);const sail=add(g,new THREE.ConeGeometry(1.6,6,3),std(i%4?'#f7f3ea':pick(['#d9633b','#2f6fb3','#f2c84b'])),0,3.6,.4);sail.scale.z=.12;scene.add(bake(g));boats.push({g,seg:i%6,s:rnd(),off:(rnd()-.5)*.8,dir:i%2?1:-1});}
    upd.push((t,dt)=>boats.forEach((b,i)=>{b.s+=dt*.004*b.dir;if(b.s>1||b.s<0){b.dir*=-1;b.s=Math.min(1,Math.max(0,b.s));}const [ax,az]=LAKE[b.seg+1],[bx,bz]=LAKE[b.seg+2],w=LW[b.seg+1]*b.off;
      b.g.position.set(mix(ax,bx,b.s)+w*.8,.2+Math.sin(t*1.5+i)*.12,mix(az,bz,b.s)-w*.6);b.g.rotation.y=Math.atan2(WIND.x,WIND.z)+.6;b.g.rotation.z=Math.min(.25,WIND.speed*.03);}));
    const steam=[0,1].map(k=>{const g=new THREE.Group();add(g,hullGeo(16,4.4,1.6),std('#f4f2ec'),0,-.6,0);add(g,new THREE.BoxGeometry(3.2,1.8,8),std('#f4f2ec'),0,1.8,-.5);add(g,new THREE.BoxGeometry(3.25,.5,8.05),std('#2a2f3a'),0,2.1,-.5);
      add(g,new THREE.CylinderGeometry(.55,.6,2.6,10),std('#e2b13c'),0,3.6,1);for(const s of [-1,1])add(g,new THREE.CylinderGeometry(1.4,1.4,.9,12),std('#f4f2ec'),s*2.3,.8,1).rotation.z=Math.PI/2;
      add(g,new THREE.BoxGeometry(.06,1,1.4),std('#d52b1e'),0,3,-7.6);scene.add(bake(g));ctx.rides.push({k:'steamer',o:g,seat:[0,1.6,5.4],r:16,out:0});return {g,u:k*.5,dir:k?-1:1};});
    const lakePts=LAKE.slice(0,6).map(([x,z])=>new THREE.Vector3(x,0,z));lakePts[0]=new THREE.Vector3(20,0,50);const lc=new THREE.CatmullRomCurve3(lakePts),LL=lc.getLength();
    upd.push((t,dt)=>steam.forEach(s=>{s.u+=s.dir*dt*2.8/LL;if(s.u>1||s.u<0){s.dir*=-1;s.u=Math.min(1,Math.max(0,s.u));}lc.getPointAt(s.u,T);lc.getPointAt(Math.min(1,Math.max(0,s.u+.002*s.dir)),T2);
      s.g.position.set(T.x+(s.dir>0?14:-14),.25+Math.sin(t)*.05,T.z);s.g.lookAt(T2.x+(s.dir>0?14:-14),.25,T2.z);}));
    swans(scene,upd,this);
    const moor=[];for(const [i,t0,t1,sd] of [[0,.12,.42,1],[0,.15,.5,-1],[1,.05,.3,1]])for(let t=t0;t<t1;t+=.022){const [x,z]=shore(i,t,sd,-4.5),[ax,az]=LAKE[i],[bx,bz]=LAKE[i+1];if(this.height(x,z)>-.8)continue;
      moor.push({x,y:.1,z,ry:Math.atan2(bx-ax,bz-az)+Math.PI/2*sd+(rnd()-.5)*.15,c:pick(['#f4f2ec','#f4f2ec','#e8e2d6','#2f6fb3','#b8352c'])});}
    const mb=inst(hullGeo(4.2,1.5,.6),std('#ffffff'),moor);scene.add(mb);
    const op=[24,30],og=new THREE.Group();og.position.set(op[0],this.height(...op)-.3,op[1]);og.rotation.y=-.6;
    add(og,new THREE.BoxGeometry(18,9,12),std('#efe6d3'),0,4.5,0);add(og,new THREE.BoxGeometry(18.8,9,14.6),std('#d8cdb6'),0,-4.4,.8);add(og,hipRoof(18.6,3.4,12.6),tiled(std('#6f9c8d')),0,10.6,0);
    for(let i=-3;i<=3;i++)add(og,new THREE.CylinderGeometry(.35,.38,6,8),std('#f6f1e6'),i*2.2,3.6,6.4);
    add(og,new THREE.BoxGeometry(16,1,1.4),std('#e6dcc8'),0,7.1,6.6);add(og,new THREE.ConeGeometry(4.4,2,3),std('#efe6d3'),0,8.4,6.4,Math.PI).scale.set(1.6,1,.35);
    {const L=[];for(let i=-3;i<3;i++)L.push([i*2.2+1.1,1.4,6,0,1.15,4]);for(const s of [-1,1])for(let i=-1;i<2;i++)L.push([s*9,2,i*3.4,s*Math.PI/2,1.2,4]);arches(og,night,L);}scene.add(bake(og));col.push([op[0],op[1],9]);
    /* ---------- Rapperswil castle and the wooden footbridge ---------- */
    const cx=458,cz=618,cy=this.height(cx,cz),cs=new THREE.Group();cs.position.set(cx,cy-.5,cz);
    const st2=std('#cbbfa9');add(cs,new THREE.BoxGeometry(22,7,14),st2,0,3.5,0);
    for(const [x,z,hh] of [[-11,-7,14],[11,-7,11],[11,7,12]]){add(cs,new THREE.CylinderGeometry(2.6,2.8,hh,10),st2,x,hh/2,z);add(cs,new THREE.ConeGeometry(3.2,4,10),std('#7c4a3a'),x,hh+2,z);}
    add(cs,new THREE.BoxGeometry(7,18,7),st2,-11,9,7);add(cs,new THREE.ConeGeometry(5.2,5,4),std('#7c4a3a'),-11,20.5,7,Math.PI/4);
    scene.add(bake(cs));col.push([cx,cz,13]);
    const nx0=415-.7*26,nz0=645+.7*26,nx1=415+.7*26,nz1=645-.7*26,bl=Math.hypot(nx1-nx0,nz1-nz0),ba=Math.atan2(nx1-nx0,nz1-nz0);
    add(scene,new THREE.BoxGeometry(3,.5,bl),std('#9b7653'),(nx0+nx1)/2,1.5,(nz0+nz1)/2,ba);
    for(let i=0;i<=12;i++){const u=i/12;add(scene,new THREE.CylinderGeometry(.18,.18,5,5),std('#6b5440'),mix(nx0,nx1,u),-.8,mix(nz0,nz1,u));}
    plat.push({seg:[nx0,nz0,nx1,nz1],w:3,y:1.75});
    /* ---------- Uetliberg tower ---------- */
    const ux=-213,uz=-40,uy=this.height(ux,uz),ut=new THREE.Group();ut.position.set(ux,uy,uz);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,m=add(ut,new THREE.CylinderGeometry(.25,.35,32,5),std('#5b616c'),Math.cos(a)*2.2,16,Math.sin(a)*2.2);m.rotation.z=Math.cos(a)*.06;m.rotation.x=-Math.sin(a)*.06;}
    for(let y=4;y<32;y+=4)add(ut,new THREE.BoxGeometry(4.6,.25,4.6),std('#5b616c'),0,y,0);add(ut,new THREE.BoxGeometry(5.2,1.2,5.2),std('#d9633b'),0,31,0);
    scene.add(bake(ut));col.push([ux,uz,3.4]);
    /* ---------- Rhine: upstream water, the falls with spray, Laufen castle ---------- */
    const rs=[];for(let x=FALLS-2;x<=1300;x+=8){const z=rhineZ(x);rs.push(x,0,z-16,x,0,z+16);}
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(rs),3));
    const idx=[];for(let i=0;i<rs.length/6-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}rg.setIndex(idx);rg.computeVertexNormals();
    waterMesh(scene,this,upd,{y:17.4,geo:rg,shallow:'#79bcc0',deep:'#3c7f98',amp:.6});
    const zf=rhineZ(FALLS),foam=[],fmat=new THREE.MeshStandardMaterial({color:0xf4f8fb,transparent:true,opacity:.85,roughness:.4});
    for(let i=0;i<14;i++){const m=add(scene,new THREE.BoxGeometry(1.4+rnd(),17.6,1.9),fmat,FALLS-1.5-rnd()*2,8.8,zf-14+i*2);m.castShadow=false;foam.push(m);}
    for(const [dz,s] of [[-3,4],[4,3.4]])add(scene,new THREE.IcosahedronGeometry(s,0),std('#6f6a62'),FALLS-4,9+s,zf+dz);
    upd.push(t=>foam.forEach((m,i)=>{m.scale.x=1+Math.sin(t*9+i*1.7)*.3;}));
    const SP=260,spp=new Float32Array(SP*3),sa=new Float32Array(SP).map(()=>Math.random()*3);
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(spp,3));const spr=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.4,transparent:true,opacity:.6,depthWrite:false}));spr.frustumCulled=false;scene.add(spr);
    upd.push((t,dt)=>{for(let i=0;i<SP;i++){sa[i]+=dt;if(sa[i]>3)sa[i]=0;const a=sa[i],r=(i*7.31)%1;spp[i*3]=FALLS-6-a*4+WIND.x*a*2;spp[i*3+1]=.5+a*5-a*a*.9;spp[i*3+2]=zf-14+r*28+WIND.z*a*2;}sg.attributes.position.needsUpdate=true;});
    const lx=FALLS-30,lz=zf+46,lc2=new THREE.Group();lc2.position.set(lx,this.height(lx,lz)-.3,lz);
    add(lc2,new THREE.BoxGeometry(18,8,9),std('#efe6d3'),0,4,0);add(lc2,hipRoof(19,5,10),tiled(std('#8f4a3a')),0,10.5,0);
    add(lc2,new THREE.BoxGeometry(4,15,4),std('#efe6d3'),-8,7.5,0);add(lc2,new THREE.ConeGeometry(3.2,6,4),std('#8f4a3a'),-8,18,0,Math.PI/4);
    scene.add(bake(lc2));col.push([lx,lz,10]);
    /* ---------- mountain hut and cable car ---------- */
    const hx=176,hz=884,hy=this.height(hx,hz),hut=new THREE.Group();hut.position.set(hx,hy-.4,hz);
    add(hut,new THREE.BoxGeometry(9,5,6),std('#8a5a3c'),0,2.5,0);add(hut,new THREE.BoxGeometry(9.2,1.6,6.2),std('#eee7dc'),0,.8,0);add(hut,hipRoof(10.4,3,7.4),tiled(std('#5a5f68')),0,6.5,0);scene.add(bake(hut));col.push([hx,hz,6]);
    const A=new THREE.Vector3(92,this.height(92,700)+8,700),B=new THREE.Vector3(hx-10,hy+10,hz-10);
    for(const off of [-1.2,1.2])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([A.clone().add(new THREE.Vector3(off,0,0)),B.clone().add(new THREE.Vector3(off,0,0))]),new THREE.LineBasicMaterial({color:0x30343c})));
    for(const p of [A,B,A.clone().lerp(B,.5)]){const gh=this.height(p.x,p.z);add(scene,new THREE.BoxGeometry(1.2,Math.max(1,p.y-gh+1),1.2),std('#8b8f98'),p.x,(p.y+gh)/2,p.z);}
    const gond=[0,1].map(i=>add(scene,new THREE.BoxGeometry(3,2.6,2.4),std(i?'#d9633b':'#f2c84b'),0,0,0));gond.forEach(o=>ctx.rides.push({k:'gondola',o,seat:[0,-.6,0],r:13,out:4}));
    upd.push(t=>gond.forEach((g,i)=>{const u=(Math.sin(t*.03+i*Math.PI)+1)/2;g.position.copy(A).lerp(B,u);g.position.y-=2.4;g.position.x+=i?1.2:-1.2;g.rotation.z=Math.sin(t*1.3)*.02*WIND.speed;}));
    /* ---------- Swiss flags that follow the wind ---------- */
    for(const [x,z] of [[46,-76],[46,-12],[8,-36],[hx+6,hz+4],[cx,cz-14],[HB[0]+18,HB[1]+12]]){const y=Math.hypot(x-46,z+44)<40?12.6:this.height(x,z);
      add(scene,new THREE.CylinderGeometry(.08,.08,7,5),std('#cfcfcf'),x,y+3.5,z);const f=new THREE.Group();f.position.set(x,y+6.1,z);scene.add(f);
      add(f,new THREE.BoxGeometry(.05,1.6,1.6),std('#d52b1e'),0,0,.85);add(f,new THREE.BoxGeometry(.07,.36,1.1),std('#ffffff'),0,0,.85);add(f,new THREE.BoxGeometry(.07,1.1,.36),std('#ffffff'),0,0,.85);
      upd.push(t=>{f.rotation.y=Math.atan2(WIND.x,WIND.z)+Math.sin(t*(2+WIND.speed*.4)+x)*.08*WIND.speed;});}
    installations(scene,ctx);
    /* ---------- sky, haze, far mountains ---------- */
    birds(scene,upd,ctx.thermals,{per:4,flocks:4});clouds(scene,upd,this.size,ctx.thermals);stars(scene,night);
    ranges(scene,upd,[
      {r:2150,f:2.2,seed:3,haze:.42,hazeY:90,rock:'#6f7f72',dark:'#5d6b62',amp:a=>60+50*Math.max(0,-Math.sin(a))+40*Math.max(0,-Math.cos(a))},
      {r:2600,f:3.4,seed:7,haze:.5,hazeY:200,rock:'#7f8795',snow:'#f2f5fa',snowY:300,amp:a=>110+520*Math.pow(Math.max(0,Math.sin(a)),1.4)+40*Math.max(0,-Math.cos(a))},
      {r:3000,f:5,seed:11,haze:.66,hazeY:260,rock:'#8e97a6',snow:'#f4f6fa',snowY:340,amp:a=>90+640*Math.pow(Math.max(0,Math.sin(a+.25)),1.6)}]);
    mist(scene,upd,mistSpots(this,[[60,120,900],[300,480,900],[-150,-860,500],[-400,0,1100],[200,-400,1000]],70));
  }
};
function mistSpots(map,areas,n){const out=[];for(const [cx,cz,R] of areas)for(let i=0,c=0;i<n*2&&c<n/areas.length;i++){const x=cx+(rnd()-.5)*R,z=cz+(rnd()-.5)*R,h=map.height(x,z);if(h>18)continue;c++;out.push([x,Math.max(0,h)+3+rnd()*6,z,90+rnd()*120]);}return out;}

function hauptbahnhof(scene,map,{col}){
  const [x,z]=HB,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y-.4,z);
  const st=std('#d9ccb3'),roof=std('#5f6670'),dark=std('#3a4152');
  add(g,new THREE.BoxGeometry(46,12,12),st,0,6,0);add(g,new THREE.BoxGeometry(14,17,13),st,0,8.5,0);
  add(g,new THREE.BoxGeometry(8,7,.4),dark,0,5,6.6);const ar=add(g,new THREE.CircleGeometry(4,16,0,Math.PI),dark,0,8.5,6.81);ar.castShadow=false;
  for(const s of [-1,1]){add(g,new THREE.BoxGeometry(6,15,7),st,s*20,7.5,0);add(g,hipRoof(6.6,3,7.6),roof,s*20,16.5,0);}
  add(g,hipRoof(34,4,13),roof,0,14,0);add(g,hipRoof(15,3.4,14),roof,0,18.7,0);
  for(let i=-5;i<=5;i++)if(Math.abs(i)>1)add(g,new THREE.BoxGeometry(1.4,5,.3),dark,i*3.6,6,6.1);
  // the train hall reaching west
  const hall=new THREE.Mesh(new THREE.CylinderGeometry(13,13,64,20,1,true,-Math.PI/2,Math.PI),std('#8c939e',{side:THREE.DoubleSide}));hall.rotation.z=Math.PI/2;hall.position.set(-50,6,-6);hall.scale.set(1,1,.55);hall.castShadow=true;g.add(hall);
  for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(13,.35,5,20,Math.PI),dark);r.position.set(-20-i*15,6,-6);r.rotation.y=Math.PI/2;r.scale.set(1,.55,1);g.add(r);}
  for(let i=0;i<4;i++){const tr=new THREE.Group();add(tr,new THREE.BoxGeometry(56,2.8,2.6),std(i%2?'#c8102e':'#f4f2ec'),0,1.6,0);add(tr,new THREE.BoxGeometry(56.2,.7,2.65),std('#2a2f3a'),0,2.1,0);tr.position.set(-56,0,-14+i*5.6);g.add(tr);}
  scene.add(bake(g));col.push([x,z,9],[x-16,z,7],[x+16,z,7],[x-30,z-6,12],[x-50,z-6,12],[x-70,z-6,12]);
}
function polybahn(scene,map,{upd,rides,night}){
  const [a,b]=POLY,A=new THREE.Vector3(a[0],map.height(...a)+.6,a[1]),B=new THREE.Vector3(b[0],12.9,b[1]);
  const dir=B.clone().sub(A),L=dir.length(),ang=Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),ry=Math.atan2(dir.x,dir.z);
  // the viaduct: deck, rails, sleepers, railings and slim piers with a head
  const deck=new THREE.Group(),iron=std('#59606b',{roughness:.6}),rust=std('#7a5a48'),steel=std('#aab0b8',{metalness:.6,roughness:.35}),stone=std('#b9ad98'),green=std('#3f6b58',{roughness:.6});deck.position.set((A.x+B.x)/2,(A.y+B.y)/2-.4,(A.z+B.z)/2);deck.rotation.set(-ang,ry,0,'YXZ');
  add(deck,new THREE.BoxGeometry(2.9,.3,L),iron,0,-.1,0);for(const s of [-1,1]){add(deck,new THREE.BoxGeometry(.24,.62,L),iron,s*1.2,-.42,0);add(deck,new THREE.BoxGeometry(.09,.14,L),steel,s*.62,.2,0);add(deck,new THREE.BoxGeometry(.06,.06,L),green,s*1.42,.98,0);add(deck,new THREE.BoxGeometry(.05,.05,L),green,s*1.42,.55,0);}
  for(let q=-L/2+.4;q<L/2;q+=1.1)add(deck,new THREE.BoxGeometry(1.8,.08,.26),rust,0,.09,q);for(let q=-L/2+.6;q<L/2;q+=2.2)for(const s of [-1,1])add(deck,new THREE.BoxGeometry(.06,.95,.06),green,s*1.42,.5,q);scene.add(bake(deck));
  const pg=new THREE.Group();for(let i=1;i<8;i++){const p=A.clone().lerp(B,i/8),gh=meshH(map,p.x,p.z),h=p.y-gh-.95;if(h<.6)continue;add(pg,new THREE.CylinderGeometry(.42,.58,h,10),stone,p.x,gh+h/2,p.z);add(pg,new THREE.BoxGeometry(1.2,.32,2.9),stone,p.x,gh+h+.05,p.z,ry-Math.PI/2);add(pg,new THREE.BoxGeometry(1.5,.5,1.5),stone,p.x,gh+.2,p.z);}
  // two little stations with a tiled roof
  for(const [p,s,w,h] of [[A,-1,7,5.2],[B,1,6,4.6]]){const x=p.x+s*(w/2),y=p.y-.6,g=new THREE.Group(),wall=std('#ead3a4'),trim=std('#f6efdf'),low=std('#b9a98d');g.position.set(x,y,p.z);add(g,new THREE.BoxGeometry(w,h+2,7),wall,0,h/2-1,0);add(g,new THREE.BoxGeometry(w+.3,1.2+2,7.3),low,0,-.4,0);add(g,new THREE.BoxGeometry(w+.7,.3,7.7),trim,0,h,0);add(g,new THREE.BoxGeometry(w+.2,.18,7.2),trim,0,h*.7,0);
    for(const q of [-1,1])for(const e of [-1,1])add(g,new THREE.BoxGeometry(.4,h,.4),trim,q*(w/2),h/2,e*3.5);add(g,hipRoof(w+1.6,2.2,8.6),tiled(std('#a8482f')),0,h+1.2,0);const st=[];for(const e of [-1,1])for(let k=-1;k<=1;k++)st.push([k*w*.3,1.5,e*3.52,e>0?0:Math.PI,1.05,2.2]);for(const k of [-1,1])st.push([s*(w/2+.02),1.5,k*2,s>0?Math.PI/2:-Math.PI/2,1.05,2.2]);st.push([s*(w/2+.02),.25,0,s>0?Math.PI/2:-Math.PI/2,1.5,2.9]);st.push([-s*(w/2+.02),.5,0,s>0?-Math.PI/2:Math.PI/2,2.9,3.5]);arches(g,night,st,'#f6efdf');
    const c=add(g,new THREE.CylinderGeometry(.62,.62,.12,24),std('#fbf7ec',{flatShading:false}),s*(w/2+.12),h*.7+.5,0);c.rotation.z=Math.PI/2;for(const [l,r] of [[.42,.6],[.56,-1.3]])add(g,new THREE.BoxGeometry(.03,l,.06),std('#1d2230'),s*(w/2+.2),h*.7+.5+Math.cos(r)*l*.45,Math.sin(r)*l*.45).rotation.x=r;pg.add(g);}
  scene.add(bake(pg));
  // the red car: stepped cabin, panorama glass, lamps, brass rails
  const car=new THREE.Group(),red=std('#c8202e',{roughness:.35}),glass=std('#26303f',{roughness:.12}),cream=std('#f4f2ec');add(car,rbox(2.4,1.25,5.2,.18,2),red,0,1,0);add(car,rbox(2.28,1.1,4.9,.12,2),glass,0,2,0);add(car,rbox(2.5,.3,5.4,.12,2),cream,0,2.68,0);add(car,new THREE.BoxGeometry(2.44,.09,5.22),cream,0,1.32,0);for(const z of [-2.35,-.82,.82,2.35])for(const e of [-1,1])add(car,new THREE.BoxGeometry(.08,1.1,.14),red,e*1.13,2,z);add(car,rbox(2,.34,4.4,.1,1),std('#3a414d'),0,.3,0);for(const e of [-1,1])for(const f of [-1,1])add(car,new THREE.SphereGeometry(.13,10,8),std('#fff3cf',{flatShading:false}),e*.75,.9,f*2.6);
  car.rotation.order='YXZ';car.rotation.y=ry;car.rotation.x=-ang;scene.add(bake(car));rides.push({k:'polybahn',o:car,seat:[0,1.2,0],r:7,out:3});
  upd.push(t=>{const u=ss(0,1,(Math.sin(t*.09)+1)/2);car.position.copy(A).lerp(B,u);});
}
function chinagarten(scene,map,{col}){
  const [x,z]=CHINA,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=.6;
  add(g,new THREE.BoxGeometry(12,.5,12),std('#e6dcc8'),0,.25,0);
  for(const [a,b] of [[-4,-4],[4,-4],[-4,4],[4,4]])add(g,new THREE.CylinderGeometry(.35,.35,4,8),std('#b8362c'),a,2.3,b);
  const r1=add(g,new THREE.ConeGeometry(8.4,2.6,4),std('#e2b13c',{roughness:.6}),0,5.4,0,Math.PI/4);r1.scale.set(1,1,1);
  const r2=add(g,new THREE.ConeGeometry(4.6,2.2,4),std('#e2b13c',{roughness:.6}),0,7.4,0,Math.PI/4);
  add(g,new THREE.SphereGeometry(.4,8,6),std('#d8b04f',{metalness:.4}),0,8.7,0);
  const pond=new THREE.Mesh(new THREE.CircleGeometry(7,20),std('#5fa3b8',{roughness:.2}));pond.rotation.x=-Math.PI/2;pond.position.set(10,.2,-6);g.add(pond);
  const br=add(g,new THREE.TorusGeometry(3,.35,5,12,Math.PI),std('#b8362c'),10,0,-6);br.rotation.y=Math.PI/2;
  scene.add(bake(g));col.push([x,z,7]);
}
function vineyards(scene,map){
  const rows=[];
  for(const [cx,cz] of [[170,250],[250,340],[330,450],[205,295],[120,195]]){
    let best=null;for(let k=0;k<40;k++){const x=cx+(rnd()-.5)*80,z=cz+(rnd()-.5)*80,h=map.height(x,z);if(h<4||map.water(x,z))continue;const gx=(map.height(x+4,z)-map.height(x-4,z))/8,gz=(map.height(x,z+4)-map.height(x,z-4))/8;const s=Math.hypot(gx,gz);if(s>.12&&s<.6&&(!best||-gz-gx*.3>best.k))best={x,z,k:-gz-gx*.3,gx,gz};}
    if(!best)continue;const a=Math.atan2(best.gx,best.gz);
    for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++){const ox=Math.cos(a)*i*2.6+Math.sin(a)*j*5.2,oz=-Math.sin(a)*i*2.6+Math.cos(a)*j*5.2,x=best.x+ox,z=best.z+oz,h=map.height(x,z);if(h<2||map.water(x,z))continue;
      rows.push({x,y:meshH(map,x,z)+.55,z,sx:.7,sy:1.1,sz:5,ry:a+Math.PI/2,c:pick(['#5f8f3c','#6f9c45','#7aa34c'])});}
  }
  scene.add(inst(new THREE.BoxGeometry(1,1,1),sway(std('#ffffff'),.1),rows));
}
function swans(scene,upd,map){
  const list=[];for(let i=0;i<18;i++){const t=rnd()*.9,[x,z]=shore(0,t,rnd()<.5?1:-1,-6-rnd()*14);list.push({x,z,ry:rnd()*6,y:.2});}
  const body=inst(hullGeo(1.6,.8,.5),std('#fbfaf6'),list),neck=inst(new THREE.CylinderGeometry(.1,.14,1.1,5),std('#fbfaf6'),list),beak=inst(new THREE.ConeGeometry(.09,.32,5),std('#e07a3a'),list);scene.add(body,neck,beak);
  const o={x:0,y:0,z:0,ry:0,rx:0};
  upd.push((t,dt)=>{list.forEach((s,i)=>{s.ry+=Math.sin(t*.2+i)*dt*.2;const nx=s.x+Math.sin(s.ry)*dt*.5,nz=s.z+Math.cos(s.ry)*dt*.5;if(map.height(nx,nz)<-1.2){s.x=nx;s.z=nz;}else s.ry+=dt*2;
    o.x=s.x;o.z=s.z;o.y=-.05+Math.sin(t*1.4+i)*.05;o.ry=s.ry;o.rx=0;setInst(body,i,o);o.x=s.x+Math.sin(s.ry)*.55;o.z=s.z+Math.cos(s.ry)*.55;o.y=.95;o.rx=-.15;setInst(neck,i,o);
    o.x=s.x+Math.sin(s.ry)*.78;o.z=s.z+Math.cos(s.ry)*.78;o.y=1.42;o.rx=Math.PI/2;setInst(beak,i,o);});body.instanceMatrix.needsUpdate=neck.instanceMatrix.needsUpdate=beak.instanceMatrix.needsUpdate=true;});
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
const NEPALI=['#e98b8b','#f0b3c2','#7fb2e0','#a8d1ee','#f2cf63','#f5a65b','#9ccf88','#c8a6e0','#f4efe6','#7fd1c1','#e9604f','#f4efe6','#f7d9a8','#d9e8a0','#ef8fb0','#89c9e8'];
const TIN=['#4f6fa8','#a8473a','#3f8a6a','#5f6670','#2f6fb3','#c2553e'];
const nepali=(x,z,w)=>{const flat=rnd()<.8;return {x,z,w,d:w*(1+rnd()*.3),h:3.6+rnd()*5.5,ry:rnd()*.6,type:flat?'flat':(rnd()<.5?'hip':'gable'),body:pick(NEPALI),roof:pick(TIN),tank:flat&&rnd()<.65?pick(['#2a2d33','#2a2d33','#3d6fb6','#e9c346']):null,top:flat&&rnd()<.35,trim:pick(['#bdb6aa','#d9d2c4','#a9a196'])};};
const TERR=['#a6cf5a','#9bc957','#b2d26a','#a1cb5e'];
const PADDY=['#9fc6c2*','#a6cf5a','#8fc04e','#dcc25e','#c49a62','#e9cf48','#b7d36c','#93bfc0*','#7fb04a','#c9cf6a'];

export const POKHARA={
  id:'pokhara',name:'Pokhara',size:2600,res:452,bound:1220,fieldPal:PADDY,fieldSize:[40,26],terrPal:TERR,hedge:'#7a8f45',bund:'#9b6e45',
  spawn:[172,52],yaw:-2.5,lat:28.2,windDir:-1.57,windBase:3.5,
  goto:[['Lakeside',[172,52]],['Sarangkot',[-55,-118]],['Peace Pagoda',[-28,122]],['Bindhyabasini',[248,-140]],['Begnas Tal',[640,-10]],['Annapurna Base Camp',[-30,-866]]],
  water(x,z){return this.height(x,z)<-.5;},
  height(x,z){
    let h=4+fbm(x*.008,z*.008)*9;
    h+=ss(350,900,Math.hypot(x-150,z))*40*fbm(x*.003+2,z*.003);
    h+=ss(-30,-120,z)*58*(.75+fbm(x*.02,z*.02)*.5)*(.25+.75*ss(70,-40,x));
    if(z<-250)h+=ss(-250,-650,z)*(40+ridge(x*.006,z*.006)*130);
    if(z<-640){h+=ss(-640,-960,z)*(90+Math.pow(ridge(x*.005+3,z*.005),1.4)*270);
      h+=pk(x,z,150,-866,150,9000)+pk(x,z,143,-862,95,1500)+pk(x,z,166,-872,88,1100)+pk(x,z,-280,-960,240,6000)+pk(x,z,-60,-1110,300,9000)+pk(x,z,-380,-880,170,3500)+pk(x,z,330,-1000,200,8000);}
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
    const red=ss(.62,.76,fbm(x*.03+9,z*.03))*ss(.3,.5,sl)*(1-ss(.8,1.1,sl))*ss(14,26,h)*(1-ss(110,140,h))*ss(1.5,2.2,pLake(x,z));paint(o,'#b9714a',red*.6);
    const abc=ss(150,60,Math.hypot(x+40,z+880));
    alpine(o,x,z,h,sl,gx,gz,{steep0:.85,steep1:1.45,rock0:130,rock1:175,snow0:205*(1-abc)+400*abc,snow1:245*(1-abc)+440*abc,snowSteep:1.25+ss(260,380,h)*1.1,minH:40,granite:'#9a9ea6',rockA:'#7a726b',rockB:'#988a78',rockC:'#55504c'});
    if(abc>0){paint2(o,'#9a907f','#8f9a5c',n,abc*.75*(1-ss(.6,1,sl)));}
    if(z>-400&&Math.abs(x-seti(z))<18)paint2(o,'#8d8478','#a8a092',n,ss(.8,1.5,sl)*.9);
    if(city>0){paint2(o,'#cfc6b6','#b9ae9c',n,city*.85*ss(1.2,2.4,h));paint(o,'#8bb05a',city*ss(.52,.64,fbm(x*.045+2,z*.045+7))*.7);}
    if(lake>0&&h>1.3){paint2(o,'#d2c4a4','#bfae8c',n,lake*.7);paint(o,'#8cb35a',lake*ss(.48,.6,fbm(x*.05+4,z*.05))*.75);}
    if(h<1.5)paint(o,'#d2c39e',ss(1.5,.3,h));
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
    {id:'fishtail',name:'Machhapuchhre',pos:[150,-860],far:true},
    {id:'south',name:'Annapurna South',pos:[-280,-960],far:true},
    {id:'anna',name:'Annapurna I',pos:[-60,-1110],far:true}
  ],
  thermals:[[-60,-90],[-150,-200],[-250,-360],[100,-300],[250,-450],[-40,-700],[450,200],[-300,300],[600,-200],[150,-600],[-420,-120],[40,-480]],
  build(scene,ctx){
    reseed(7);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this,upd,{shallow:'#8fcdb8',deep:'#2e6f86'});
    /* ---------- roads and trails ---------- */
    const roads=new Roads(this),ROAD='#7f7a73',TRAIL='#c49a6c';
    const lakeside=[[150,152],[176,112],[184,72],[180,32],[170,-6],[148,-36],[118,-56]];roads.add(lakeside,5,ROAD);
    const east1=[[182,74],[236,62],[290,40],[seti(30)-16,30],[seti(10),6],[seti(0)+18,0],[400,6],[470,10],[560,0],[640,-14],[680,-22]];
    const east2=[[176,112],[230,128],[290,140],[seti(140),140],[400,146],[470,130],[560,120]];
    roads.add(east1,4.6,ROAD,{minH:-6});roads.add(east2,4.6,ROAD,{minH:-6});
    const streets=[[[420,-200],[420,-80],[426,40],[420,220]],[[500,-200],[504,-100],[500,40],[496,220]],[[360,-150],[460,-150],[600,-150]],[[360,80],[470,84],[600,80]],[[360,180],[480,186],[600,180]],[[seti(-160)+30,-160],[300,-150],[BINDHYA[0]+20,BINDHYA[1]+6]]];
    for(const s of streets)roads.add(s,4,ROAD,{minH:-6});
    const sar=[[118,-56],[86,-82],[44,-70],[14,-98],[-24,-92],[-46,-112],[-60,-120]];
    const pag=[[70,112],[30,126],[0,118],[-22,130],[-40,128]];
    const abct=[[-250,-420],[-226,-500],[-180,-560],[-150,-640],[-120,-700],[-96,-760],[-70,-820],[-40,-872]];
    const ridgeT=[[-60,-125],[-110,-200],[-170,-290],[-230,-370],[-250,-420]];
    for(const t of [sar,pag,abct,ridgeT])roads.add(t,2,TRAIL,{step:2});
    const V=[[-40,-170],[-250,-420],[680,30],[-300,330],[-150,-300],[520,-380],[100,260],[880,-200]];
    const country=roadNet(this,roads,[[440,0],...V.filter(([x,z])=>z>-350),[640,-14],[-60,-125]],3.6,ROAD,.15);
    roads.build(scene);
    const rc=cv=>roads.curves.find(c=>c.curve===cv);
    ctx.surf=roads.grid();ctx.roads=roads;
    ctx.cars.push({k:'bus',list:traffic(scene,upd,this,roads.curves.slice(0,9),16,[{geo:wheels(1.1,[2.6,-2.5],.5,.5),y:.5,colors:['#1d2027']},{geo:new THREE.BoxGeometry(2.4,2.5,8),y:1.75,colors:['#e94b3c','#2f6fb3','#f2c84b','#3a9a6a','#f08a3c','#9b59b6','#e8a0a0','#3fb0c9']},{geo:new THREE.BoxGeometry(2.46,.75,7.3),y:2.25,colors:['#2b303b']},{geo:new THREE.BoxGeometry(2.48,.35,8.05),y:1.3,colors:['#f4efe6','#f2c84b','#f4efe6']},{geo:new THREE.BoxGeometry(2,.4,5),y:3.2,colors:['#6b5440','#3b3330']}],{speed:8,night,lights:[8,2.1,1.1],honk:ctx.honk,stop:14}),colors:['#e94b3c','#2f6fb3','#f2c84b','#3a9a6a','#f08a3c','#9b59b6','#e8a0a0','#3fb0c9']});
    ctx.cars.push({k:'car',list:traffic(scene,upd,this,[...roads.curves.slice(0,9),...country.map(rc)],22,carParts(['#f4f2ec','#f4f2ec','#d9453a','#c7cbd1','#2f6fb3']),{speed:10,night,lights:[4.1,1.5,.85],honk:ctx.honk}),colors:['#f4f2ec','#f4f2ec','#d9453a','#c7cbd1','#2f6fb3']});
    lamps(scene,night,roads.curves.slice(0,9),this,24);
    ctx.people=walkers(scene,upd,this,roads.curves.slice(0,13),90,['#d9453a','#f2c84b','#2f6fb3','#e98b8b','#3a9a6a','#f4efe6','#9b59b6','#f08a3c']);
    /* ---------- trees ---------- */
    ctx.trees=trees(scene,this,3900,(x,z,h,sl)=>{
      if(h<1.6||h>190||sl>1.25)return null;if(Math.hypot((x-185)*.8,z-50)<60&&rnd()<.6)return null;if(Math.hypot((x-340)*.75,z-40)<190&&rnd()<.86)return null;
      if(PTERR(x,z)>.3&&rnd()<.94)return null;if(Math.hypot(x+40,z+880)<160)return null;if(lineDist(x,z,lakeside)<5)return null;
      const forest=fbm(x*.012+3,z*.012);if(forest<.46&&rnd()<.8)return null;
      if(h<60&&forest<.5&&rnd()<.2)return {c:pick(['#7fbf52','#93c95a']),s:.7,squash:1.5};
      return h>90?{pine:true,c:pick(['#2f5a3e','#3c6a47','#4c7a55']),s:1.1}:{c:pick(['#3f8a3d','#2f7a37','#56a044','#4a9440','#6aa84a']),s:1.1};
    });
    /* ---------- houses ---------- */
    const list=[];
    for(let k=0;k<2600&&list.length<140;k++){const x=140+rnd()*100,z=-40+rnd()*170,h=this.height(x,z);
      if(h<1.5||pLake(x,z)<1.32||Math.hypot(x-172,z-52)<16||Math.hypot(x-160,z-40)<9||lineDist(x,z,lakeside)<5.5||lineDist(x,z,east1)<5||lineDist(x,z,east2)<5)continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<5.6))continue;list.push(nepali(x,z,3+rnd()*2));}
    for(let k=0;k<6000&&list.length<470;k++){const x=360+rnd()*240,z=-200+rnd()*420,h=this.height(x,z);
      if(h<3||Math.abs(x-seti(z))<20||(Math.abs(z+70)<22&&x>340&&x<590))continue;if(streets.some(s=>lineDist(x,z,s)<5)||lineDist(x,z,east1)<5||lineDist(x,z,east2)<5)continue;
      if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;list.push(nepali(x,z,3+rnd()*2));}
    for(let k=0;k<900&&list.length<520;k++){const a=rnd()*6.28,d=24+rnd()*40,x=BINDHYA[0]+Math.cos(a)*d,z=BINDHYA[1]+Math.sin(a)*d;if(Math.abs(x-seti(z))<18||this.height(x,z)<2)continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;list.push(nepali(x,z,3+rnd()*1.6));}
    const chim=[];
    V.forEach(([x,z])=>{village(this,list,x,z,12,40,nepali);chim.push([x,this.height(x,z)+6,z]);});
    village(this,list,-40,-880,7,22,(x,z,w)=>({x,z,w,d:w*1.3,h:3,ry:rnd()*6,type:'gable',body:'#e9e2d6',roof:pick(['#3f6fb5','#2f8a6a','#c2553e'])}));
    // tea houses along the trails
    for(const [x,z] of [[-226,-500],[-180,-560],[-150,-640],[-110,-720],[-80,-800],[-110,-200],[-170,-290],[14,-98]]){const a=Math.atan2(5,1)+rnd();list.push({x:x+Math.cos(a)*7,z:z+Math.sin(a)*7,w:4.2,d:6,h:3.4,ry:rnd()*6,type:'gable',body:pick(['#efe8dc','#f4efe6','#e9dcc8']),roof:pick(['#3f6fb5','#2f8a6a','#c2553e','#4f6fa8'])});}
    offRoad(list,roads);houses(scene,this,list,night,col);smoke(scene,upd,chim);
    herd(scene,upd,this,[[-320,300,40],[60,250,30],[640,20,30],[720,100,40]],30,['#3b3330','#2e2a28','#8a5a3c','#f4f2ec'],{herds:ctx.herds});
    herd(scene,upd,this,[[-150,-300,30],[-40,-170,24],[520,-380,30]],24,['#f4f2ec','#8a5a3c','#3b3330','#c9b18f'],{scale:.55});
    /* ---------- home ---------- */
    const home=new THREE.Group();home.position.set(160,this.height(160,40),40);home.rotation.y=-.4;
    add(home,new THREE.BoxGeometry(6,5,5),std('#b5523b'),0,2.5,0);add(home,new THREE.BoxGeometry(6.2,.4,5.2),std('#f4efe6'),0,5.1,0);add(home,new THREE.BoxGeometry(4,2.6,4),std('#b5523b'),-.6,6.5,0);add(home,new THREE.BoxGeometry(4.2,.3,4.2),std('#f4efe6'),-.6,7.9,0);
    for(const x of [-1.8,0,1.8])add(home,new THREE.BoxGeometry(.9,1.2,.1),std('#5a3b28'),x,2.8,2.55);add(home,new THREE.BoxGeometry(1.1,2,.1),std('#5a3b28'),0,1,2.55);
    add(home,new THREE.CylinderGeometry(.62,.62,1.3,10),std('#2a2d33'),1.8,6.3,-1.2);
    scene.add(bake(home));home.updateMatrixWorld();col.push([160,40,4.2]);
    bunting(scene,upd,home.localToWorld(new THREE.Vector3(-2.6,8,0)),new THREE.Vector3(166,this.height(166,46)+5,46),.8,FLAGS);
    const shoreT=[];for(let k=0;k<200&&shoreT.length<60;k++){const a=-.9+rnd()*1.6,x=Math.cos(a)*145*1.12,z=40+Math.sin(a)*58*1.12+rnd()*6;const h=this.height(x,z);if(h<1.4)continue;const s=.9+rnd()*.6;shoreT.push({x,y:h+s*2.6,z,s,c:pick(['#4f8f45','#5c9a44','#66a04c'])});}
    plant(scene,shoreT.map(o=>({...o,ry:o.x*3})));
    /* ---------- temples and stupas ---------- */
    const st=new THREE.Group();st.position.set(-40,50,134);const wh=std('#f7f5ef');
    add(st,new THREE.CylinderGeometry(10,11,2.4,24),wh,0,1.2,0);add(st,new THREE.CylinderGeometry(7.6,8,2.4,24),wh,0,3.6,0);
    add(st,new THREE.SphereGeometry(5.6,22,11,0,Math.PI*2,0,Math.PI/2),wh,0,4.8,0);
    add(st,new THREE.BoxGeometry(2.6,1.8,2.6),std('#c9a447'),0,11,0);add(st,new THREE.ConeGeometry(1.2,6.5,12),std('#d8b04f',{metalness:.4,roughness:.4}),0,14.8,0);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;add(st,new THREE.BoxGeometry(1.6,2.2,.3),std('#d8b04f',{metalness:.3}),Math.sin(a)*5.4,6.2,Math.cos(a)*5.4,a);}
    scene.add(bake(st));col.push([-40,134,11]);
    const tb=new THREE.Group();tb.position.set(-30,2.2,30);
    add(tb,new THREE.BoxGeometry(4,3,4),std('#f2e6d0'),0,1.5,0);add(tb,new THREE.ConeGeometry(4.2,2,4),std('#b8442f'),0,3.8,0,Math.PI/4);
    add(tb,new THREE.BoxGeometry(2.4,1.6,2.4),std('#f2e6d0'),0,5,0);add(tb,new THREE.ConeGeometry(2.6,1.6,4),std('#b8442f'),0,6.4,0,Math.PI/4);add(tb,new THREE.ConeGeometry(.3,1.6,6),std('#d8b04f',{metalness:.4}),0,7.8,0);
    scene.add(bake(tb));
    bindhyabasini(scene,this,ctx);boulders(scene,this,[[-40,-880,110,90],[-150,-640,40,14],[-96,-760,40,14]]);
    for(const [x,z,s] of [[440,-40,1],[520,103,.8],[470,-120,.9],[300,170,.8]])pagoda(scene,this,x,z,s,col);
    for(const [x,z,s] of [[-46,-110,.5],[-232,-412,.55],[-28,-866,.6],[600,-60,.7],[-120,-700,.4],[60,250,.45]])stupa(scene,this,x,z,s,col);
    /* ---------- the lake: doonga boats ---------- */
    const boats=[];for(let i=0;i<30;i++){const L=i<23?[0,40,145,58]:[760,-60,110,40],a=rnd()*Math.PI*2,r=.25+rnd()*.55;boats.push({L,x:L[0]+Math.cos(a)*L[2]*r,y:.1,z:L[1]+Math.sin(a)*L[3]*r,ry:rnd()*6,c:pick(['#d9453a','#2f6fb3','#f2c84b','#3a9a6a','#e07a3a','#3fb0c9','#e8a0a0']),can:i%3===0});}
    const bm=inst(hullGeo(4.6,1.25,.5),std('#ffffff'),boats);scene.add(bm);
    const stand=[];for(let a=-.32;a<.42;a+=.026){const c=Math.cos(.12),sn=Math.sin(.12),u=Math.cos(a)*145*.95,v=Math.sin(a)*58*.95,x=u*c-v*sn,z=40+u*sn+v*c;if(this.height(x,z)>-.6)continue;
      stand.push({x,y:.05,z,ry:Math.atan2(-x,40-z)+(rnd()-.5)*.12,c:pick(['#d9453a','#2f6fb3','#f2c84b','#3a9a6a','#e07a3a','#3fb0c9','#e8a0a0','#f4efe6'])});}
    scene.add(inst(hullGeo(4.6,1.25,.5),std('#ffffff'),stand));
    const cans=boats.filter(b=>b.can),cm=inst(new THREE.BoxGeometry(1.4,.12,2.2),std('#ffffff'),cans.map(b=>({...b,c:pick(['#f4efe6','#d9453a','#2f6fb3','#f2c84b'])})),true);scene.add(cm);
    const pm=inst(new THREE.CylinderGeometry(.05,.05,1.2,4),std('#5a4636'),cans.flatMap(b=>[b,b,b,b]),false);scene.add(pm);
    const O={x:0,y:0,z:0,ry:0,rx:0};
    upd.push((t,dt)=>{let ci=0;boats.forEach((b,i)=>{b.x+=Math.sin(b.ry)*.6*dt+WIND.x*WIND.speed*.02*dt;b.z+=Math.cos(b.ry)*.6*dt+WIND.z*WIND.speed*.02*dt;
      if(ellipse(b.x,b.z,b.L[0],b.L[1],b.L[2],b.L[3],0)>.8)b.ry=Math.atan2(b.L[0]-b.x,b.L[1]-b.z);b.y=.05+Math.sin(t*1.4+i)*.1;b.rx=Math.sin(t+i)*.05*(1+WIND.speed*.1);setInst(bm,i,b);
      if(b.can){O.ry=b.ry;O.rx=b.rx;O.x=b.x;O.z=b.z;O.y=b.y+1.75;setInst(cm,ci,O);for(let p=0;p<4;p++){const sx=(p&1?.6:-.6),sz=(p&2?.9:-.9);O.x=b.x+Math.cos(b.ry)*sx+Math.sin(b.ry)*sz;O.z=b.z-Math.sin(b.ry)*sx+Math.cos(b.ry)*sz;O.y=b.y+1.15;setInst(pm,ci*4+p,O);}ci++;}});
      bm.instanceMatrix.needsUpdate=cm.instanceMatrix.needsUpdate=pm.instanceMatrix.needsUpdate=true;});
    /* ---------- Sarangkot launch, prayer flags ---------- */
    const pad=add(scene,new THREE.CylinderGeometry(9,10,1,16),std('#c9b89a'),-60,71.7,-125);pad.castShadow=false;
    const pole=(x,z,h)=>{const y=this.height(x,z);add(scene,new THREE.CylinderGeometry(.1,.12,h,5),std('#6b5440'),x,y+h/2,z);return new THREE.Vector3(x,y+h,z);};
    bunting(scene,upd,pole(-68,-118,7),pole(-50,-132,7),1.2,FLAGS);bunting(scene,upd,pole(-68,-118,7),pole(-58,-112,5),.6,FLAGS);bunting(scene,upd,pole(-50,-132,7),pole(-40,-122,5),.7,FLAGS);
    bunting(scene,upd,pole(-46,128,6),pole(-34,140,6),.8,FLAGS);bunting(scene,upd,pole(-46,128,6),pole(-52,142,5),.6,FLAGS);
    bunting(scene,upd,pole(-52,-872,6),pole(-28,-890,6),1,FLAGS);bunting(scene,upd,pole(-52,-872,6),pole(-30,-866,5),.8,FLAGS);bunting(scene,upd,pole(-246,-414,6),pole(-232,-428,6),.8,FLAGS);
    /* ---------- suspension bridges over the Seti ---------- */
    for(const z of [0,140,-160]){const x=seti(z);suspension(scene,upd,this,x-19,z,x+19,z,plat);}
    /* ---------- airport ---------- */
    add(scene,new THREE.BoxGeometry(190,.2,12),std('#5d6168'),465,7.25,-70).castShadow=false;
    for(let i=0;i<12;i++)add(scene,new THREE.BoxGeometry(8,.05,.6),std('#f4efe6'),380+i*16,7.4,-70).castShadow=false;
    const term=new THREE.Group();term.position.set(470,7.2,-46);add(term,new THREE.BoxGeometry(26,5,9),std('#efe3cf'),0,2.5,0);add(term,new THREE.BoxGeometry(27,.6,10),std('#b5523b'),0,5.3,0);add(term,new THREE.BoxGeometry(4,9,4),std('#efe3cf'),10,4.5,0);add(term,new THREE.BoxGeometry(5,1.6,5),std('#2a2f3a'),10,9.6,0);scene.add(bake(term));col.push([470,-46,13]);
    const plane=new THREE.Group();add(plane,new THREE.BoxGeometry(1.8,1.8,11),std('#f4f2ec'),0,0,0);add(plane,new THREE.BoxGeometry(15,.25,2.2),std('#f4f2ec'),0,.6,.6);
    add(plane,new THREE.BoxGeometry(5,.2,1.4),std('#f4f2ec'),0,.4,-4.8);add(plane,new THREE.BoxGeometry(.2,2.4,1.8),std('#2f6fb3'),0,1.6,-4.9);add(plane,new THREE.BoxGeometry(1.85,.4,11.05),std('#2f6fb3'),0,-.3,0);
    for(const s of [-1,1])add(plane,new THREE.CylinderGeometry(.45,.45,1.6,8),std('#30353f'),s*3,.3,2.2).rotation.x=Math.PI/2;
    scene.add(bake(plane));ctx.rides.push({k:'plane',o:plane,seat:[0,.4,2],r:26,out:9});
    const route=new THREE.CatmullRomCurve3([[375,8.6,-70],[470,8.6,-70],[560,18,-70],[700,90,-60],[820,170,-250],[600,220,-480],[250,200,-420],[60,150,-250],[150,70,-110],[290,30,-75]].map(p=>new THREE.Vector3(...p)),true);
    let pu=0;upd.push((t,dt)=>{pu=(pu+dt*.0042)%1;route.getPointAt(pu,T);route.getPointAt((pu+.002)%1,T2);plane.position.copy(T);plane.lookAt(T2);});
    /* ---------- paragliders ---------- */
    const gliders=[];for(let i=0;i<16;i++){const g=new THREE.Group(),arc=Math.PI*.62,tg=new THREE.TorusGeometry(4,.42,6,22,arc);tg.rotateZ((Math.PI-arc)/2);tg.scale(1,1,3.2);
      const can=new THREE.Mesh(tg,std(['#d9633b','#f2c84b','#2f6fb3','#3a9a6a','#e8a0a0','#9b59b6','#f4efe6'][i%7]));can.position.y=2.4;g.add(can);g.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.5),std('#30353f')));
      scene.add(bake(g));const th=i<8?ctx.thermals[i%2]:ctx.thermals[i%ctx.thermals.length];gliders.push({g,th,r:25+rnd()*35,y:th.y+40+rnd()*110,s:.08+rnd()*.06,p:rnd()*6});}
    upd.push((t,dt,pl,env)=>gliders.forEach(o=>{const a=t*o.s+o.p;o.g.position.set(o.th.x+Math.cos(a)*o.r+WIND.x*8,o.y+Math.sin(t*.2+o.p)*6+(env?env.sun:1)*20,o.th.z+Math.sin(a)*o.r+WIND.z*8);o.g.rotation.y=-a;o.g.rotation.z=.25;}));
    /* ---------- sky, haze, far mountains ---------- */
    birds(scene,upd,ctx.thermals,{per:4,flocks:3,raptors:true});clouds(scene,upd,this.size,ctx.thermals,[[0,-1000,330,900,16],[-300,-900,290,500,8]]);stars(scene,night);
    // banana plants around Lakeside and the villages, and prayer flags strung between rooftops
    const ban=[];for(let k=0;k<900&&ban.length<120;k++){const c=k%3===0?[175,50,70]:pick(V.map(([x,z])=>[x,z,45])),x=c[0]+(rnd()-.5)*c[2]*2,z=c[1]+(rnd()-.5)*c[2]*2,h=this.height(x,z);
      if(h<1.6||h>80||list.some(b=>Math.hypot(b.x-x,b.z-z)<4)||lineDist(x,z,lakeside)<4)continue;ban.push([x,z]);}
    bananas(scene,this,ban,ctx.cut);
    const lk=list.filter(b=>b.x>140&&b.x<240&&b.z>-30&&b.z<130&&b.type==='flat');
    for(let i=0;i<12&&lk.length>2;i++){const a=pick(lk),b=lk.filter(o=>o!==a&&Math.hypot(o.x-a.x,o.z-a.z)<22&&Math.hypot(o.x-a.x,o.z-a.z)>8)[0];if(!b)continue;
      bunting(scene,upd,new THREE.Vector3(a.x,this.height(a.x,a.z)+a.h+.2,a.z),new THREE.Vector3(b.x,this.height(b.x,b.z)+b.h+.2,b.z),.7,FLAGS);}
    const north=a=>Math.max(0,-Math.sin(a));
    ranges(scene,upd,[
      {r:2100,f:2.6,seed:5,haze:.38,hazeY:90,rock:'#5f7d5a',dark:'#4f6a4c',amp:a=>70+60*Math.max(0,Math.sin(a))+120*north(a)},
      {r:2550,f:4,seed:9,haze:.46,hazeY:240,rock:'#7a8192',snow:'#f4f6fa',snowY:360,amp:a=>120+820*Math.pow(north(a),1.2)},
      {r:3000,f:6,seed:13,haze:.6,hazeY:320,rock:'#8a92a4',snow:'#f6f7fb',snowY:420,amp:a=>100+1050*Math.pow(Math.max(0,-Math.sin(a-.2)),1.5)}]);
    mist(scene,upd,mistSpots(this,[[0,40,320],[330,0,700],[760,-60,260],[-300,250,500],[500,250,600]],80));
  }
};
function bindhyabasini(scene,map,{col,upd}){
  const [x,z]=BINDHYA,y=map.height(x,z),g=new THREE.Group();g.position.set(x,y-.2,z);
  add(g,new THREE.BoxGeometry(22,1.2,22),std('#d9cdb6'),0,.6,0);add(g,new THREE.BoxGeometry(14,1,14),std('#e8dfcc'),0,1.6,0);
  const prof=[];for(let i=0;i<=10;i++){const t=i/10;prof.push(new THREE.Vector2(3.4*(1-t*t*.82)+.2,2+t*11));}
  const sh=new THREE.Mesh(new THREE.LatheGeometry(prof,8),std('#f7f3ea'));sh.position.y=0;sh.castShadow=true;g.add(sh);
  add(g,new THREE.SphereGeometry(.9,10,8),std('#d8b04f',{metalness:.5,roughness:.35}),0,13.4,0);add(g,new THREE.ConeGeometry(.35,2,8),std('#d8b04f',{metalness:.5,roughness:.35}),0,15.1,0);
  add(g,new THREE.BoxGeometry(5,4.4,5),std('#f7f3ea'),0,3.8,5.4);add(g,new THREE.ConeGeometry(4,1.6,4),std('#b8442f'),0,6.8,5.4,Math.PI/4);
  for(const [a,b] of [[-8,-8],[8,-8],[-8,8],[8,8]]){add(g,new THREE.BoxGeometry(2.6,2.6,2.6),std('#f2e6d0'),a,2.5,b);add(g,new THREE.ConeGeometry(2.4,1.4,4),std('#b8442f'),a,4.5,b,Math.PI/4);}
  scene.add(bake(g));col.push([x,z,7.5],[x-8,z-8,2],[x+8,z-8,2],[x-8,z+8,2],[x+8,z+8,2]);
  const p0=new THREE.Vector3(x,y+14,z);for(const [dx,dz] of [[-11,-11],[11,-11],[-11,11],[11,11]])bunting(scene,upd,p0,new THREE.Vector3(x+dx,y+1.6,z+dz),.5,FLAGS);
}
function pagoda(scene,map,x,z,s,col){const g=new THREE.Group(),y=map.height(x,z);g.position.set(x,y,z);g.scale.setScalar(s*1.4);
  add(g,new THREE.BoxGeometry(8,1,8),std('#c9b8a0'),0,.5,0);let yy=1,w=5;
  for(let i=0;i<3;i++){add(g,new THREE.BoxGeometry(w,2.6,w),std(i?'#7a3b2e':'#8a4a36'),0,yy+1.3,0);add(g,new THREE.ConeGeometry(w*.95,1.6,4),std('#9c4a33'),0,yy+3.2,0,Math.PI/4);yy+=3.2;w*=.72;}
  add(g,new THREE.ConeGeometry(.4,2,6),std('#d8b04f',{metalness:.5}),0,yy+1.2,0);scene.add(bake(g));col.push([x,z,4*s*1.4]);}
function stupa(scene,map,x,z,s,col){const g=new THREE.Group(),y=map.height(x,z);g.position.set(x,y-.2,z);g.scale.setScalar(s*2);const wh=std('#f7f5ef');
  add(g,new THREE.BoxGeometry(6,1,6),wh,0,.5,0);add(g,new THREE.BoxGeometry(4.6,.8,4.6),wh,0,1.4,0);add(g,new THREE.SphereGeometry(2.4,16,8,0,Math.PI*2,0,Math.PI/2),wh,0,1.8,0);
  add(g,new THREE.BoxGeometry(1.4,1,1.4),std('#d8b04f',{metalness:.3}),0,4.6,0);add(g,new THREE.ConeGeometry(.7,2.6,10),std('#d8b04f',{metalness:.4}),0,6.4,0);
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2])add(g,new THREE.BoxGeometry(.9,.5,.06),std('#2f6fb3'),Math.sin(a)*.72,4.7,Math.cos(a)*.72,a);
  scene.add(bake(g));col.push([x,z,3*s*2]);}
// a Nepali footbridge: towers, a sagging deck on cables, prayer flags along the handrail
function suspension(scene,upd,map,ax,az,bx,bz,plat){
  const L=Math.hypot(bx-ax,bz-az),ry=Math.atan2(bx-ax,bz-az),ya=Math.max(4,map.height(ax,az)),yb=Math.max(4,map.height(bx,bz)),pts=[],sag=1.6,n=24;
  const g=new THREE.Group();scene.add(g);
  for(const [x,z,y] of [[ax,az,ya],[bx,bz,yb]])for(const s of [-1,1]){const px=x+Math.cos(ry)*s*1.3,pz=z-Math.sin(ry)*s*1.3;add(g,new THREE.BoxGeometry(.5,4.4,.5),std('#5d6168'),px,y+2.2,pz);}
  const planks=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([mix(ax,bx,t),mix(ya,yb,t)-Math.sin(Math.PI*t)*sag+.1,mix(az,bz,t)]);if(i<n)planks.push({x:mix(ax,bx,t+.5/n),y:mix(ya,yb,t+.5/n)-Math.sin(Math.PI*(t+.5/n))*sag+.1,z:mix(az,bz,t+.5/n),sx:2,sy:.18,sz:L/n*1.02,ry,c:i%2?'#8b8f98':'#7d828c'});}
  scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),planks));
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
