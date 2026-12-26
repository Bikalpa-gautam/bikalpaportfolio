import * as THREE from 'three';
import {meshH,mix,ss,add,bake,std as std0,rnd} from './common.js?v=19';
import {runLine} from './zermatt.js?v=19';
import {zRiver,tx,shore,HB,LIND,CHINA,seti,LAKE,PISTE} from './maps.js?v=19';
import {riverLine} from './amazon.js?v=19';
import {person,spot,figure} from './extras.js?v=19';
import {WORK} from './content.js?v=19';
// Things to do. Progress lives in this browser only (localStorage), nothing is sent anywhere.
const std=(c,o={})=>std0(c,{dry:true,...o}),ACC='#d9633b';
export const time=s=>{const m=s/60|0,r=(s-m*60).toFixed(1).padStart(4,'0');return m+':'+r;};
// medals: gold, silver, bronze in seconds
export const RACES=[
  {id:'slalom',map:'alps',kind:'ski',name:'Slalom',r:4.6,medals:[54,64,80],pts:()=>runLine('race',36,6.5,.03,.96)},
  {id:'wall',map:'alps',kind:'ski',name:'The Wall',r:8,medals:[72,86,108],pts:()=>runLine('wall',84,0,.015,.96)},
  {id:'glacier',map:'alps',kind:'board',name:'Glacier by snowboard',r:6,medals:[42,50,62],pts:()=>runLine('glacier',58,7,.02,.95)},
  {id:'rio',map:'amazon',kind:'jetski',name:'Up the river',r:11,at:[200,-37],medals:[62,72,90],pts:()=>riverLine('main',150,-880,72,20)},
  {id:'table',map:'amazon',kind:'fly',name:'Down from the table mountain',r:13,at:[806,-842],medals:[47,56,74],pts:()=>[[776,-770,236],[735,-682,206],[690,-590,176],[640,-480,146],[560,-366,116],[470,-262,90],[380,-182,66],[300,-120,46],[240,-84,28]]},
  {id:'lake',map:'zurich',kind:'roadster',name:'Bahnhofstrasse to the Seedamm',r:7,medals:[34,41,55],pts:()=>[[tx(-96),-96],[tx(-60),-60],[tx(-24),-24],[tx(6),6],[-26,28],...[[0,.16],[0,.42],[0,.72],[1,.05],[1,.3],[1,.55],[1,.8],[2,.05],[2,.3],[2,.55],[2,.8]].map(([i,t])=>shore(i,t,1,27))]},
  {id:'steam',map:'zurich',kind:'boat',name:'Down the lake',r:9,medals:[57,65,82],pts:()=>[[0,.36,.2],[0,.6,-.5],[0,.85,.5],[1,.12,-.5],[1,.35,.5],[1,.58,-.5],[1,.8,.5],[2,.05,-.4],[2,.3,.4],[2,.55,-.3],[2,.8,0]].map(([i,t,s])=>{const w=mix([8,55,62,48][i],[55,62,48,12][i],t);return shore(i,t,Math.sign(s)||1,-w+Math.abs(s)*w*.9);})},
  {id:'downhill',map:'zurich',kind:'ski',name:'Glärnisch downhill',r:7,medals:[33,40,54],pts:()=>PISTE.map(([x,z])=>[x,z])},
  {id:'dome',map:'zurich',kind:'fly',name:'Around the dome',r:11,medals:[62,76,100],pts:()=>[[-196,-34,96],[-150,-60,89],[-100,-90,81],[-40,-110,72],[30,-104,63],[96,-80,55],[112,-30,49],[84,16,43],[36,24,37],[-6,-4,30],[-34,-34,21]]},
  {id:'ocean',map:'naya',kind:'super',name:'Ocean Avenue sprint',r:8,medals:[38,44,56],pts:()=>[[170,226],[170,160],[170,80],[170,0],[170,-80],[170,-160],[170,-240],[160,-318],[100,-320],[30,-320],[-40,-300],[-40,-230],[-40,-150],[-40,-80],[-40,-10],[-40,60],[-40,140],[-20,238],[60,240],[140,240]]},
  {id:'setu',map:'naya',kind:'muscle',name:'Over the Setu Bridge',r:8,medals:[31,37,48],pts:()=>[[90,-40],[20,-40],[-60,-40],[-140,-40],[-215,-40],[-290,-40],[-354,-40],[-420,-40],[-490,-40],[-552,10],[-556,90],[-560,180],[-600,250],[-670,260],[-722,210],[-731,120]]},
  {id:'canal',map:'naya',kind:'jetski',name:'Round the pier',r:9,medals:[39,46,58],pts:()=>[[268,-90],[290,-30],[306,30],[316,82],[366,96],[372,146],[322,164],[284,186],[290,240],[340,250],[366,190],[392,110],[366,30],[330,-40],[296,-90]]},
  {id:'towers',map:'naya',kind:'plane',name:'Between the towers',r:19,medals:[60,72,90],pts:()=>[[-640,120,60],[-560,20,70],[-440,-40,82],[-310,-60,86],[-222,-110,80],[-110,-180,74],[-38,-215,70],[60,-180,66],[140,-80,62],[250,20,58],[330,140,62],[300,300,66],[120,420,64],[-80,460,72],[-250,470,84],[-330,520,86]]},
  {id:'phewa',map:'pokhara',kind:'fly',name:'Sarangkot to the shore',r:10,medals:[32,42,62],pts:()=>[[-50,-112,86],[-70,-60,80],[-60,-6,72],[-30,34,62],[20,62,52],[70,60,43],[104,30,35],[128,40,24],[148,62,13]]},
  {id:'begnas',map:'pokhara',kind:'moto',name:'Lakeside to Begnas',r:6.5,medals:[27,34,48],pts:()=>[[182,74],[236,62],[290,40],[seti(30)-16,30],[seti(10),6],[400,6],[470,10],[560,0],[640,-14],[680,-22]].flatMap((p,i,a)=>i<a.length-1&&Math.hypot(a[i+1][0]-p[0],a[i+1][1]-p[1])>60?[p,[(p[0]+a[i+1][0])/2,(p[1]+a[i+1][1])/2]]:[p])},
  {id:'barahi',map:'pokhara',kind:'boat',name:'Around Tal Barahi',r:9,medals:[26,32,44],pts:()=>[[96,56],[60,72],[14,74],[-34,66],[-76,48],[-92,20],[-62,4],[-30,8],[6,14],[44,22],[86,40]]},
  {id:'himal',map:'pokhara',kind:'heli',name:'Up to base camp',r:15,medals:[39,47,63],pts:()=>[[380,-120,60],[280,-190,90],[170,-260,125],[60,-330,160],[-60,-400,195],[-130,-490,228],[-110,-600,252],[-60,-690,258],[-20,-750,268],[-26,-800,254],[-36,-846,228],[-40,-880,206]]}
];
// which project is written on which roll, and where it lies
const SHEETS={zurich:[[3,44,-24.5],[1,44,-54.6],[2,0,-70,1],[5,-222,-28],[7,415,645,1]],pokhara:[[0,-68,-118],[4,0,140,2],[6,-24,118],[8,452,-34]],naya:[]};

const KEY='bg-world-1';let S={v:{},r:{},b:{},g:{},n:{}};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch(e){}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
export const progress=S;

export class Play{
  constructor(h){this.h=h;this.race=null;this.fare=null;this.pin=null;this.route=null;this.rt=0;this.shots=[];this.idle=0;
    this.gateMat=std(ACC,{emissive:0xd9633b,emissiveIntensity:.9});this.nextMat=std('#f4efe6',{emissive:0xf4efe6,emissiveIntensity:.25,transparent:true,opacity:.6});}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.race=null;this.fare=null;this.pin=null;this.route=null;this.graph=null;this.marks=[];this.shots.length=0;
    const beam=(c,r,h)=>{const g=new THREE.CylinderGeometry(r,r,h,18,1,true);g.translate(0,h/2,0);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c).convertLinearToSRGB()},k:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(c*pow(1.-v.y,2.2)*.2*k,1.);}'}));m.renderOrder=3;m.frustumCulled=false;return m;};this.beamOf=beam;
    // starts
    this.starts=RACES.filter(r=>r.map===map.id).map(r=>{const pts=r.pts(map),[x,z,y]=pts[0],air=y!==undefined,[X,Z]=air||r.kind==='boat'?(r.kind==='boat'?this.shoreOf(x,z):[x,z]):[x,z];const at=r.at||(r.id==='towers'?[-622,170]:null),sx=at?at[0]:air?(r.id==='himal'?412:r.id==='phewa'?-58:-198):X,sz=at?at[1]:air?(r.id==='himal'?-60:r.id==='phewa'?-120:-30):Z,g=new THREE.Group();g.position.set(sx,this.h.gh(sx,sz)+.12,sz);
      const ring=add(g,new THREE.TorusGeometry(1.9,.13,6,30),std(ACC,{emissive:0xd9633b,emissiveIntensity:.7}),0,.1,0);ring.rotation.x=Math.PI/2;g.add(beam(ACC,1.8,16));const fl=new THREE.Group();fl.position.y=2.5;add(fl,new THREE.CylinderGeometry(.05,.05,2.2,5),std('#1d2230'),-.6,0,0);for(let i=0;i<4;i++)for(let j=0;j<3;j++)add(fl,new THREE.BoxGeometry(.32,.32,.05),std((i+j)%2?'#1d2230':'#f4efe6'),-.4+i*.32,.94-j*.32,0);bake(fl);g.add(fl);scene.add(g);return {r,pts,x:sx,z:sz,y:g.position.y,g,fl};});
    // blueprints
    this.sheets=(SHEETS[map.id]||[]).map(([i,x,z,k])=>{if(k===1&&map.id==='zurich'&&x===0)x=zRiver(z);if(k===2)x=seti(z);const y=k===2?10:this.h.gh(x,z,k?6:1e9),g=new THREE.Group();g.position.set(x,y+1.15,z);const p=add(g,new THREE.CylinderGeometry(.17,.17,1.15,12),std('#3568a8',{emissive:0x2a5fae,emissiveIntensity:.5}),0,0,0);p.rotation.z=1.15;for(const s of [-1,1]){const e=add(g,new THREE.CylinderGeometry(.19,.19,.09,12),std('#f4efe6'),s*.52*Math.sin(1.15),-s*.52*Math.cos(1.15)*-1,0);e.rotation.z=1.15;e.position.set(-s*.55*Math.sin(1.15),s*.55*Math.cos(1.15),0);}g.add(beam('#5f9be8',.55,9));g.children[g.children.length-1].position.y=-1;scene.add(g);g.visible=!S.b[i];return {i,g,x,y,z};});
    // gate pool
    this.arch=[0,1].map(k=>{const g=new THREE.Group(),m=k?this.nextMat:this.gateMat;g.hoop=add(g,new THREE.TorusGeometry(1,.045,8,36),m,0,0,0);g.half=add(g,new THREE.TorusGeometry(1,.05,8,24,Math.PI),m,0,0,0);g.buoy=[-1,1].map(s=>{const b=new THREE.Group();add(b,new THREE.CylinderGeometry(.5,.75,1.1,10),m,0,.3,0);add(b,new THREE.ConeGeometry(.42,1.2,8),std('#f4efe6'),0,1.35,0);g.add(b);b.s=s;return b;});g.visible=false;g.traverse(o=>{o.castShadow=false;});scene.add(g);return g;});
    {const s=new THREE.Shape();s.moveTo(0,1.15);s.lineTo(.92,-.75);s.lineTo(0,-.32);s.lineTo(-.92,-.75);const g=new THREE.ExtrudeGeometry(s,{depth:.26,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:1});g.translate(0,0,-.13);g.rotateX(Math.PI/2);g.rotateX(-.75);this.arrow=new THREE.Mesh(g,std(ACC,{emissive:0xd9633b,emissiveIntensity:.55,fog:false}));}this.arrow.visible=false;scene.add(this.arrow);
    this.goal=new THREE.Group();const gr=add(this.goal,new THREE.TorusGeometry(3.4,.16,6,34),std('#f2c84b',{emissive:0xf2c84b,emissiveIntensity:.8}),0,.2,0);gr.rotation.x=Math.PI/2;this.goal.add(beam('#f2c84b',3.2,60));this.goal.visible=false;scene.add(this.goal);
    this.guest=null;this.cool=6;this.count=0;}
  shoreOf(x,z){for(let k=0;k<900;k++){const a=k*2.4,q=Math.sqrt(k)*2.2,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(meshH(this.map,X,Z)>.7&&!(this.ctx.plan||this.ctx.col).some(([c,d,e])=>Math.hypot(X-c,Z-d)<e+2))return [X,Z];}return [x,z];}

  // something here to press E on?
  near(p,ski){if(this.race)return null;let b=null,bd=1e9;const t=(d,o)=>{if(d<bd){bd=d;b=o;}};
    if(p.mode==='walk'||ski){for(const s of this.starts){if(ski&&!/^(ski|board)$/.test(s.r.kind))continue;const d=Math.hypot(s.x-p.pos.x,s.z-p.pos.z);if(d<3.2&&Math.abs(s.y-p.pos.y)<4)t(d-3,{x:s.x,y:s.y+4.6,z:s.z,go:()=>this.begin(s)});}
      for(const z of this.ctx.zips){const d=Math.hypot(z.base[0]-p.pos.x,z.base[1]-p.pos.z);if(d<5.5)t(d,{x:z.base[0],y:p.pos.y+3.2,z:z.base[1],go:()=>this.h.fleet.grab(z)});}
      for(const g of this.ctx.dogs){const d=Math.hypot(g.x-p.pos.x,g.z-p.pos.z);if(!g.friend&&d<2.8)t(d,{x:g.x,y:g.y+1.9,z:g.z,go:()=>{this.ctx.dogs.forEach(q=>q.friend=false);g.friend=true;g.jump=1;S.n.dog=1;save();this.h.sfx.chime(5);}});}}
    return b;}

  /* ---------- races ---------- */
  begin(s){const {r,pts}=s,p=this.h.player,F=this.h.fleet;const [x,z,y]=pts[0],[x1,z1]=pts[1],yaw=Math.atan2(x1-x,z1-z);let mine=null;if(this.used){F.list.includes(this.used)&&this.used!==F.cur&&F.remove(this.used);this.used=null;}
    if(r.kind==='fly'){p.teleport(x,z,yaw);p.pos.y=y;p.toggleFly();p.boost=0;p.vel.y=0;}
    else{const sk=/^(ski|board)$/.test(r.kind);if(sk&&this.h.unski)this.h.unski();mine=F.spawn(r.kind,x-Math.sin(yaw)*5,z-Math.cos(yaw)*5,yaw,ACC,y!==undefined?{y}:sk&&this.map.cold?{own:1}:{});this.used=mine;F.enter(mine);p.camYaw=yaw;}
    if(this.h.fleet.camMode===3)this.h.fleet.camMode=0;
    this.race={s,r,pts,i:1,t:-3.2,yaw,mine,rec:[],rt:0,hold:[p.pos.x,p.pos.y,p.pos.z],n:0};
    const g=S.g[r.id];if(g){this.race.old=g;this.ghost=this.h.ghost(r.kind);this.scene.add(this.ghost);}
    this.pin=null;this.h.task(true);this.show();}
  show(){const R=this.race;for(let k=0;k<2;k++){const a=this.arch[k],i=R.i+k,p=R.pts[i];if(!p){a.visible=false;continue;}const q=R.pts[i-1],n=R.pts[i+1]||p,air=p[2]!==undefined,boat=R.r.kind==='boat',yaw=Math.atan2(n[0]-q[0],n[1]-q[1]);a.visible=true;a.rotation.y=yaw;const rr=R.r.r;a.hoop.visible=air;a.half.visible=!air&&!boat;a.buoy.forEach(b=>{b.visible=boat;b.position.set(b.s*rr*.8,0,0);});a.hoop.scale.setScalar(rr);a.half.scale.set(rr*.9,rr*.9,rr*.9);a.position.set(p[0],air?p[2]:boat?0:this.h.gh(p[0],p[1],1e9)-.2,p[1]);}}
  quit(){const R=this.race;if(!R)return;this.race=null;for(const a of this.arch)a.visible=false;this.arrow.visible=false;if(this.ghost){this.scene.remove(this.ghost);this.ghost=null;}this.h.task(false);}
  finish(){const R=this.race,t=R.t,r=R.r;this.last=r.id;const best=S.r[r.id],m=r.medals.findIndex(x=>t<=x);const rec=!best||t<best;if(rec){S.r[r.id]=+t.toFixed(2);if(R.rec.length<900)S.g[r.id]=R.rec;save();}
    this.quit();this.h.sfx.chime(m===0?7:3);this.h.medal(m,t,best,rec);const p=this.h.player.pos;if(m>=0||rec)for(let i=0;i<(m===0?9:m===1?6:4);i++){const a=this.h.player.camYaw+(Math.random()-.5)*1.1,d=48+Math.random()*34;this.shots.push([.25+i*.32+Math.random()*.2,p.x+Math.sin(a)*d,p.y+16+Math.random()*20,p.z+Math.cos(a)*d]);}}
  festival(x,y,z,n=26){for(let i=0;i<n;i++)this.shots.push([i*.42+Math.random()*.3,x+(Math.random()-.5)*150,y+Math.random()*50,z+(Math.random()-.5)*150]);}

  /* ---------- the way there ---------- */
  net(){if(this.graph)return this.graph;const N=[],P=new THREE.Vector3(),H=new Map();for(const {curve,L,w} of this.ctx.roads.curves){if(w<(this.map.wild?0:3.4))continue;const n=Math.ceil(L/9);let prev=-1;for(let i=0;i<=n;i++){curve.getPointAt(i/n,P);const id=N.length;N.push({x:P.x,z:P.z,e:[]});if(prev>=0&&!(meshH(this.map,P.x,P.z)<-.6&&!this.bridged(P.x,P.z))){N[id].e.push(prev);N[prev].e.push(id);}prev=id;}}
    N.forEach((q,i)=>{const k=(q.x>>4)*4096+(q.z>>4);(H.get(k)||H.set(k,[]).get(k)).push(i);});N.forEach((q,i)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const j of H.get(((q.x>>4)+a)*4096+(q.z>>4)+b)||[])if(j>i&&Math.hypot(N[j].x-q.x,N[j].z-q.z)<12&&!q.e.includes(j)){q.e.push(j);N[j].e.push(i);}});return this.graph=N;}
  bridged(x,z){return this.ctx.plat.some(p=>this.h.player.platY(p,x,z)!==null);}
  path(x,z,X,Z){const N=this.net();if(!N.length)return [[x,z],[X,Z]];const near=(a,b)=>{let k=0,d=1e9;N.forEach((q,i)=>{const e=Math.hypot(q.x-a,q.z-b);if(e<d&&q.e.length){d=e;k=i;}});return k;},s=near(x,z),t=near(X,Z),D=new Float64Array(N.length).fill(1e9),B=new Int32Array(N.length).fill(-1),done=new Uint8Array(N.length),q=[[0,s]];D[s]=0;
    const up=e=>{let i=q.length;q.push(e);while(i){const p=i-1>>1;if(q[p][0]<=e[0])break;q[i]=q[p];i=p;}q[i]=e;},pop=()=>{const r=q[0],e=q.pop();if(q.length){let i=0;for(;;){let c=i*2+1;if(c>=q.length)break;if(c+1<q.length&&q[c+1][0]<q[c][0])c++;if(q[c][0]>=e[0])break;q[i]=q[c];i=c;}q[i]=e;}return r;},hx=N[t].x,hz=N[t].z;
    while(q.length){const u=pop()[1];if(done[u])continue;done[u]=1;if(u===t)break;for(const v of N[u].e){const d=D[u]+Math.hypot(N[v].x-N[u].x,N[v].z-N[u].z);if(d<D[v]){D[v]=d;B[v]=u;up([d+Math.hypot(N[v].x-hx,N[v].z-hz),v]);}}}
    if(D[t]>1e8)return [[x,z],[X,Z]];const out=[];for(let k=t;k>=0;k=B[k])out.push([N[k].x,N[k].z]);out.reverse();out.push([X,Z]);return out;}
  aim(x,z){this.pin=[x,z];this.route=null;this.rt=0;this.goal.position.set(x,Math.max(this.h.gh(x,z),0),z);this.goal.visible=true;}
  clear(){this.pin=null;this.route=null;this.goal.visible=false;this.arrow.visible=false;}

  /* ---------- fares: someone at the kerb with an arm up ---------- */
  hail(p){const P=new THREE.Vector3(),T=new THREE.Vector3(),cs=this.ctx.roads.curves.filter(c=>c.w>3.9);for(let k=0;k<60;k++){const c=cs[Math.random()*cs.length|0],u=Math.random();c.curve.getPointAt(u,P);const d=Math.hypot(P.x-p.pos.x,P.z-p.pos.z);if(d<45||d>190||meshH(this.map,P.x,P.z)<.8)continue;c.curve.getTangentAt(u,T);const s=Math.random()<.5?-1:1,x=P.x-T.z*(c.w/2+1)*s,z=P.z+T.x*(c.w/2+1)*s,y=meshH(this.map,x,z);if(y<.8||(this.ctx.plan||this.ctx.col).some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.6))continue;
      const shirts=['#d9633b','#2f6fb3','#f2c84b','#3a9a6a','#9b59b6'],ry=Math.atan2(P.x-x,P.z-z),sh=shirts[Math.random()*5|0],F=figure(this.ctx,Math.random()*9000|0,{shirt:sh},{x,y,z,ry},'wave'),g=F?new THREE.Group():person(sh,'#2b3340',['#c99a74','#e0b48f','#8a5a3c'][Math.random()*3|0]);add(g,new THREE.BoxGeometry(.26,.40,.16),std('#6b4a35',{flatShading:false}),.42,.22,0);add(g,new THREE.BoxGeometry(.10,.03,.03),std('#2b2320'),.42,.44,0);if(!F)bake(g,false);g.fig=F;g.add(this.beamOf('#f2c84b',.8,12));g.position.set(x,y,z);g.rotation.y=Math.atan2(P.x-x,P.z-z);this.scene.add(g);this.guest={g,x,y,z,t:0};return;}}
  board(){const G=this.guest;this.scene.remove(G.g);if(G.g.fig)this.ctx.crew.remove(G.g.fig);this.guest=null;const near=this.map.places.filter(q=>!q.far&&Math.hypot(q.pos[0]-G.x,q.pos[1]-G.z)>120&&Math.hypot(q.pos[0]-G.x,q.pos[1]-G.z)<760&&this.reach(q.pos)),q=near[Math.random()*near.length|0];if(!q)return;const N=this.net();let b=null,bd=1e9;for(const n of N){const d=Math.hypot(n.x-q.pos[0],n.z-q.pos[1]);if(d<bd&&n.e.length){bd=d;b=n;}}
    this.aim(b.x,b.z);const pa=this.path(G.x,G.z,b.x,b.z);let L=0;for(let i=1;i<pa.length;i++)L+=Math.hypot(pa[i][0]-pa[i-1][0],pa[i][1]-pa[i-1][1]);this.fare={q,left:18+L/11,shirt:1};this.h.sfx.chime(0);this.h.toast(q.name);this.h.say('greet');this.h.task(true);}
  reach([x,z]){return this.net().some(n=>Math.hypot(n.x-x,n.z-z)<60);}

  update(dt,p,env,t){
    const v=p.veh,sp=p.speed;
    // starts and sheets turn slowly; sheets are picked up by touching them
    for(const s of this.starts){s.g.visible=!this.race&&Math.hypot(s.x-p.pos.x,s.z-p.pos.z)<620;s.fl.rotation.y=t*.9;}
    for(const s of this.sheets){if(!s.g.visible)continue;s.g.rotation.y=t*1.3;s.g.position.y=s.y+1.15+Math.sin(t*2+s.i)*.14;if(!this.race&&Math.hypot(s.x-p.pos.x,s.z-p.pos.z)<2.4&&Math.abs(p.pos.y-s.y)<4){s.g.visible=false;S.b[s.i]=1;save();this.h.sfx.chime(2);for(let k=0;k<34;k++)this.h.puffs.add(s.x,s.y+1.2,s.z,(Math.random()-.5)*6,Math.random()*5,(Math.random()-.5)*6,1.1,.2,.55,.75,1,2,0,2,5);this.h.sheet(s.i);}}
    // stamps
    if((this.idle-=dt)<0){this.idle=.4;for(const q of this.map.places){const k=this.map.id+'.'+q.id;if(!S.v[k]&&Math.hypot(q.pos[0]-p.pos.x,q.pos[1]-p.pos.z)<(q.far?150:34)&&!this.race){S.v[k]=1;save();this.h.stamp(q);break;}}}
    for(const d of this.ctx.dogs)d.update(dt,p,env);
    // fireworks
    for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i];if((s[0]-=dt)<=0){this.shots.splice(i,1);const c=[[1,.45,.25],[1,.85,.45],[.55,.8,1],[.6,1,.65],[1,.6,.85]][Math.random()*5|0];this.h.puffs.firework(s[1],s[2],s[3],c,84,14+Math.random()*7);this.h.sfx.bang(Math.hypot(s[1]-p.pos.x,s[2]-p.pos.y,s[3]-p.pos.z));}}
    const R=this.race;
    if(R){const was=R.t;R.t+=dt;
      if(R.t<0){for(const k of [-3,-2,-1])if(was<k&&R.t>=k){this.h.sfx.beep(false);this.h.count(-k);}const [x,z,y]=R.pts[0];if(R.r.kind==='fly'){p.pos.set(x,y,z);p.yaw=p.camYaw=R.yaw;p.vario=0;p.vel.set(0,0,0);}else{const m=R.mine;m.x=x-Math.sin(R.yaw)*5;m.z=z-Math.cos(R.yaw)*5;m.vx=m.vz=0;m.yaw=R.yaw;if(y!==undefined){m.y=y;m.vy=0;}}}
      else{if(was<0){this.h.sfx.beep(true);this.h.count(0);}
        const g=R.pts[R.i],d=Math.hypot(g[0]-p.pos.x,g[1]-p.pos.z),dy=g[2]!==undefined?Math.abs(g[2]-p.pos.y-1.5):0;
        if(d<R.r.r*(g[2]!==undefined?1.02:1.05)&&dy<R.r.r*1.02){R.i++;R.n=0;for(let k=0;k<16;k++)this.h.puffs.add(p.pos.x,p.pos.y+1.5,p.pos.z,(Math.random()-.5)*9+p.vel.x*.5,Math.random()*6,(Math.random()-.5)*9+p.vel.z*.5,.7,.16,1,.62,.36,2,-.08,2,6);if(R.i>=R.pts.length){this.finish();return;}this.h.sfx.beep(false);this.show();}
        if((R.rt-=dt)<0){R.rt=.2;R.rec.push([Math.round(p.pos.x*10)/10,Math.round(p.pos.y*10)/10,Math.round(p.pos.z*10)/10,Math.round(p.yaw*100)/100]);}
        const O=R.old;if(O&&this.ghost){const f=R.t/.2,i=Math.min(O.length-2,f|0),a=O[i],b=O[i+1],u=Math.min(1,f-i);if(a&&b){this.ghost.position.set(mix(a[0],b[0],u),mix(a[1],b[1],u)-(this.ghost.dy||0),mix(a[2],b[2],u));this.ghost.rotation.y=a[3];}this.ghost.visible=f<O.length;}
        const same=R.r.kind==='fly'?p.mode==='fly':this.h.fleet.cur===R.mine;if(!same&&(R.n+=dt)>1.2){this.quit();this.h.toast('');return;}
        this.h.clock(Math.max(0,R.t),R.i-1,R.pts.length-1,S.r[R.r.id]);}
      const g=R.pts[R.i];this.point(p,g[0],g[2]!==undefined?g[2]:null,g[1],t);this.arch[0].scale.setScalar(1+Math.sin(t*5)*.025);return;}
    // taxi
    const cab=v&&v.k.type==='ground'&&!v.k.ski&&!v.k.animal&&v.k.engine;
    if(this.guest){const G=this.guest;G.t+=dt;const d=Math.hypot(G.x-p.pos.x,G.z-p.pos.z);if(G.g.arms){G.g.arms[1].rotation.x=-2.9;G.g.arms[1].rotation.z=Math.sin(t*7)*.35;}if(cab&&d<8&&sp<2.2)this.board();else if(d>260||!cab&&G.t>50){this.scene.remove(G.g);if(G.g.fig)this.ctx.crew.remove(G.g.fig);this.guest=null;this.cool=8;}}
    else if(cab&&!this.fare&&(this.cool-=dt)<0){this.cool=9;this.hail(p);}
    if(this.fare){const f=this.fare;f.left-=dt;this.h.clock(Math.max(0,f.left),-1);if(!cab&&(f.out=(f.out||0)+dt)>6||f.left<0){this.fare=null;this.clear();this.h.task(false);this.h.sfx.honk('car',.4);this.cool=14;}else{if(cab)f.out=0;const d=Math.hypot(this.pin[0]-p.pos.x,this.pin[1]-p.pos.z);if(d<9&&sp<2.5){const gx=this.pin[0]+2,gz=this.pin[1],gy=this.h.gh(gx,gz),crew=this.ctx.crew,F=figure(this.ctx,Math.random()*9000|0,{shirt:'#2f6fb3'},{x:gx,y:gy,z:gz,ry:Math.atan2(p.pos.x-gx,p.pos.z-gz)},'wave'),g=F?new THREE.Group():person('#2f6fb3');g.position.set(gx,gy,gz);this.scene.add(g);this.left=g;if(F)setTimeout(()=>crew.remove(F),14000);S.n.fares=(S.n.fares||0)+1;save();this.fare=null;this.clear();this.h.task(false);this.h.sfx.chime(4);this.h.paid(S.n.fares,this.map.id);this.h.say('thanks');this.cool=11;setTimeout(()=>g.parent&&g.parent.remove(g),14000);}}}
    // guidance to a pin
    if(this.pin){const [x,z]=this.pin,d=Math.hypot(x-p.pos.x,z-p.pos.z);if(!this.fare&&d<7){this.clear();this.h.sfx.chime(0);}
      else{const road=v?v.k.type==='ground':p.mode==='walk';if((this.rt-=dt)<0){this.rt=1.6;this.route=road&&d>40?this.path(p.pos.x,p.pos.z,x,z):[[p.pos.x,p.pos.z],[x,z]];}
        const r=this.route;if(r){let k=0,b=1e9;for(let i=0;i<r.length;i++){const q=Math.hypot(r[i][0]-p.pos.x,r[i][1]-p.pos.z);if(q<b){b=q;k=i;}}let q=r[Math.min(r.length-1,k+(v?3:2))];if(d<30)q=[x,z];this.point(p,q[0],null,q[1],t);}}
    }else this.arrow.visible=false;
  }
  point(p,x,y,z,t){const a=this.arrow,h=p.veh?(p.veh.name==='bus'?5.6:p.veh.k.type==='heli'?5.2:p.veh.k.type==='balloon'?24:3.4):p.mode==='fly'?8:3.2;a.visible=true;a.position.set(p.pos.x,p.pos.y+h+Math.sin(t*3)*.12,p.pos.z);const dy=y===null?0:Math.max(-14,Math.min(14,y-p.pos.y));a.lookAt(x,a.position.y+dy,z);a.scale.setScalar(p.veh||p.mode==='fly'?1:.72);}
}
export {WORK};
