import {rest,bits} from './slice.js?v=24';
import * as THREE from 'three';
import {std,rnd,reseed,pick,ss,mix,fbm,ridge,inst,add,rbox,mergeSoft,ground,waterMesh,meshH,clouds,stars,birds,paint,paint2,shade,WIND,GFX,LAYER,Solids,smoke,C} from './common.js?v=24';
import {fuse as bake,ranges,crags,draped,mist,bushGeo} from './nature.js?v=24';
import {ashlar,boards,iron,paint as coat,flags,cascade,foam,sprayMat,rubble,gold} from './landmarks.js?v=24';
import {leafMaterial,leafTint,loadWild} from './foliage.js?v=24';
import {plantGeo,curtainGeo,overgrown} from './jungle.js?v=24';
import {stranger} from './human.js?v=24';
import {hullGeo} from './common.js?v=24';
import {Wood} from './wood.js?v=24';
import {Fauna} from './fauna.js?v=24';
import {camps,CAMPS,WAYS} from './camps.js?v=24';
import {SPAN2,PADS2,WAYS2,PLACES2,shapeFar,isle,farFree,paintFar,TINT2,rimAt,bare,farlands} from './amazon2.js?v=24';
// The rainforest: a wide brown river with side arms and lagoons, a table mountain with a waterfall, a research station,
// a village on stilts, a walkway in the treetops and a stone city that the forest has taken back.

/* ---------- lines on the map: rivers and trails ---------- */
class Lines{constructor(defs,step,margin){this.C=24;this.G=new Map();this.L=defs.map((d,k)=>{const cv=new THREE.CatmullRomCurve3(d.p.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal'),L=cv.getLength(),n=Math.ceil(L/step),P=[];for(let i=0;i<=n;i++){const q=cv.getPointAt(i/n);P.push([q.x,q.z,d.wf?d.wf(q.x,q.z):d.w]);}
    for(let i=0;i<n;i++){const R=Math.max(P[i][2],P[i+1][2])+margin+step;for(let a=Math.floor((P[i][0]-R)/this.C);a<=Math.floor((P[i][0]+R)/this.C);a++)for(let b=Math.floor((P[i][1]-R)/this.C);b<=Math.floor((P[i][1]+R)/this.C);b++){const q=(a+500)*1000+b+500;let l=this.G.get(q);if(!l)this.G.set(q,l=[]);l.push(k*4096+i);}}return {...d,P,L,cv,curve:cv};});this.m=margin;this.o={e:0,k:0,i:0,tx:0,tz:0};}
  near(x,z){const l=this.G.get((Math.floor(x/this.C)+500)*1000+Math.floor(z/this.C)+500);if(!l)return null;let be=1e9;const o=this.o;for(const c of l){const k=c>>12,i=c&4095,P=this.L[k].P,p=P[i],q=P[i+1],dx=q[0]-p[0],dz=q[1]-p[1],m=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/m)),e=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)-p[2]-(q[2]-p[2])*t;if(e<be){be=e;o.k=k;o.i=i;const r=Math.sqrt(m);o.tx=dx/r;o.tz=dz/r;}}if(be>this.m)return null;o.e=be;return o;}}
const wob=(w,a,f)=>(x,z)=>w+a*(fbm(x*f+3,z*f)-.5)*2;
const grow=(w,a,f,sx,sz,more,far)=>{const q=wob(w,a,f);return (x,z)=>q(x,z)+more*ss(0,far,Math.hypot(x-sx,z-sz));};
const TEPUI=[900,-1010,295],FO=[-.44,.898],LIP=[TEPUI[0]+FO[0]*295,TEPUI[1]+FO[1]*295],POOL=[LIP[0]+FO[0]*38,LIP[1]+FO[1]*38];
const RIV=new Lines([
  {id:'main',v:1.5,wf:wob(58,16,.004),p:[[-1720,260],[-1250,120],[-900,330],[-520,420],[-180,180],[120,20],[420,160],[760,330],[1080,120],[1380,-160],[1760,-60]]},
  {id:'north',v:.9,wf:wob(16,4,.01),p:[[-260,-1720],[-160,-1250],[-380,-900],[-240,-560],[-60,-300],[60,24]]},
  {id:'falls',v:1.4,wf:wob(12,3,.012),p:[[POOL[0],POOL[1]],[716,-590],[600,-440],[640,-200],[700,40],[770,310]]},
  {id:'south',v:-.8,wf:wob(15,4,.01),p:[[380,1720],[300,1250],[520,900],[380,640],[430,380],[460,190]]},
  {id:'west',v:-.7,wf:wob(13,4,.01),p:[[-900,1720],[-760,1200],[-980,900],[-760,640],[-640,430]]},
  {id:'oxbow',v:0,wf:wob(24,5,.01),p:[[-760,40],[-790,-90],[-660,-190],[-520,-150],[-480,-10]]},
  {id:'gut',v:.3,w:13,p:[[232,802],[340,818],[455,790]]},
  {id:'lake',v:0,wf:wob(72,14,.012),p:[[150,780],[215,805]]},
  {id:'pool',v:0,w:32,p:[[POOL[0]-1,POOL[1]],[POOL[0]+1,POOL[1]]]},
  // the land beyond the old edge: every river goes on from where it ended, wider and lazier; in the west a black river joins the brown one
  {id:'east2',v:1.4,wf:grow(58,16,.004,1760,-60,24,500),p:[[1760,-60],[2110,30],[2480,-90],[2950,60],[3700,-60]]},
  {id:'north2',v:-.8,wf:grow(16,4,.01,-260,-1720,12,400),p:[[-260,-1720],[-345,-2100],[-260,-2480],[-400,-3000],[-300,-3700]]},
  {id:'south2',v:.8,wf:grow(15,4,.01,380,1720,12,400),p:[[380,1720],[455,2130],[350,2500],[520,3000],[420,3700]]},
  {id:'west2',v:.7,wf:grow(13,4,.01,-900,1720,13,400),p:[[-900,1720],[-1010,2130],[-900,2500],[-1050,3000],[-940,3700]]},
  {id:'meet',v:-1.4,wf:grow(58,16,.004,-1720,260,44,230),p:[[-1720,260],[-1960,331]]},
  {id:'brown',v:-1.4,wf:grow(66,8,.006,-1900,312,18,900),p:[[-1900,312],[-2090,262],[-2290,110],[-2520,-150],[-2950,-300],[-3700,-260]]},
  {id:'black',v:-.7,wf:grow(70,10,.006,-1900,318,14,900),p:[[-1900,318],[-2050,420],[-2160,600],[-2330,830],[-2560,1100],[-3000,1400],[-3700,1650]]},
  {id:'gorge',v:1.2,w:9,p:[[1958,-250],[1957,-150],[1975,20]]}
],14,64);
const TR=[[-76,-481],[-99,-465],[-121,-450],[-179,-410],[-201,-395],[-226,-378]];
// clearings: middle, radius, height
export const PADS=[{id:'station',x:192,z:-62,r:30,y:3.1},{id:'village',x:58,z:742,r:30,y:2.2},{id:'tree',x:-60,z:-494,r:13,y:4.2},{id:'falls',x:664,z:-650,r:17,y:3.4},{id:'city',x:-820,z:-770,r:98,y:11},...CAMPS,...PADS2];
const PATH=new Lines([
  {id:'a',w:1.3,p:[[180,-78],[120,-180],[20,-330],[-50,-478]]},
  {id:'b',w:1.2,p:[[-236,-368],[-400,-470],[-590,-600],[-716,-706],[-770,-738]]},
  {id:'c',w:1.3,p:[[206,-84],[330,-190],[440,-360],[530,-530],[652,-644]]},
  {id:'d',w:1.2,p:[[214,140],[160,300],[120,480],[80,640],[64,722]]},
  {id:'e',w:1.1,p:[[-160,110],[-300,40],[-430,20],[-470,40]]},
  ...WAYS.map((p,i)=>({id:'w'+i,w:1.15,p})),...WAYS2.map((p,i)=>({id:'far'+i,w:1.25,p}))
],10,14);
const pads=(x,z)=>{for(const p of PADS)if(Math.hypot(x-p.x,z-p.z)<p.r)return p;return null;};
const CITY=PADS[4],CS=Math.sin(.6),CC=Math.cos(.6),toC=(x,z)=>{const dx=x-CITY.x,dz=z-CITY.z;return [dx*CC-dz*CS,dx*CS+dz*CC];},fromC=(u,v)=>[CITY.x+u*CC+v*CS,CITY.z-u*CS+v*CC];
export {fromC};
const bank=e=>e>=0?Math.min(2.6,.10*e+.03):Math.max(-5.4,.28*e);

// points along a river, swinging from side to side
export const riverLine=(id,x0,x1,step,side)=>{const l=RIV.L.find(q=>q.id===id).P.filter(p=>Math.min(x0,x1)<p[0]&&p[0]<Math.max(x0,x1));if(x1<x0)l.reverse();const o=[],k=Math.max(1,Math.round(step/14));for(let i=0;i<l.length;i+=k){const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,q=(o.length%2?1:-1)*side*(o.length?1:0);o.push([l[i][0]-(b[1]-a[1])/m*q,l[i][1]+(b[0]-a[0])/m*q]);}return o;};
export const AMAZON={
  id:'amazon',name:'Amazon',size:4900,res:520,bound:2300,span:SPAN2,apron:3200,own:true,wild:true,hedge:'#3f5a2a',lat:3,windDir:2.2,windBase:1.1,cloud:.55,
  spawn:[196,-60],yaw:.15,rivers:RIV.L.map(r=>({P:r.P,id:r.id})),trails:PATH.L.map(r=>r.P),fallAt:POOL,
  goto:[['River station',[196,-60]],['Village',[58,732]],['Treetop walk',[-60,-494]],['Waterfall',[664,-650]],['Table mountain',[800,-850]],['Stone city',[-752,-722]],['Floating village',[-2036,575]],['Steamship',[-1384,-1096]]],
  rim(x,z){return rimAt(this,x,z);},bare,river:(x,z)=>RIV.near(x,z),open:(x,z)=>!!pads(x,z)||(PATH.near(x,z)||{e:9}).e<3,
  water(x,z){return this.height(x,z)<-.1;},
  current(x,z,o){const r=RIV.near(x,z);if(r&&r.e<0){const v=RIV.L[r.k].v*ss(0,-8,r.e);o[0]=r.tx*v;o[1]=r.tz*v;}else o[0]=o[1]=0;},
  height(x,z){let h=3+(fbm(x*.0042,z*.0042)-.4)*11+(fbm(x*.021+5,z*.021)-.5)*3.6;h+=24*ss(.52,.78,fbm(x*.0021+9,z*.0021+4));h=Math.max(h,.9+h*.12);
    // the table mountain, with flutes in its walls and a rough top
    const dx=x-TEPUI[0],dz=z-TEPUI[1],d=Math.hypot(dx,dz);if(d<440){const at=(dx*FO[0]+dz*FO[1])/(d||1),nf=1-ss(.86,.96,at),a=Math.atan2(dz,dx),r=TEPUI[2]+nf*((fbm(Math.cos(a)*1.7+4,Math.sin(a)*1.7+1.5)-.5)*170+(ridge(Math.cos(a)*5,Math.sin(a)*5+2.5)-.5)*34);h+=ss(r+92,r+14,d)*26*(1-.85*ss(.93,.98,at));const top=226+(fbm(x*.018,z*.018)-.5)*26*nf+(ridge(x*.05,z*.05)-.5)*8*nf*ss(r-30,r-70,d);h=mix(h,top,ss(r+15,r-13,d));
      // the stream on top cuts a notch into the edge
      const u=dx*FO[0]+dz*FO[1],w=Math.abs(dx*FO[1]-dz*FO[0]);if(u>150)h-=5*ss(24,12,w)*ss(r+4,r-14,d)*ss(150,190,u);}
    const far=Math.max(Math.abs(x),Math.abs(z));if(far>1060)h=shapeFar(x,z,h,far);
    for(const p of PADS){const q=Math.hypot(x-p.x,z-p.z),k=ss(p.r+(p.id==='city'?60:16),p.r,q);if(k>0)h=mix(h,p.y,k);}
    const r=RIV.near(x,z);if(r){if(far>1640)r.e*=1-.38*ss(1640,2050,far);const st=mix(1,2.6,ss(.45,.62,fbm(x*.012+7,z*.012))),b=r.e>0?Math.min(bank(r.e*st),h):bank(r.e);h=r.e>0?mix(h,b,ss(34/st+6,3,r.e)):b;}if(x<-1520){const i=isle(x,z);if(i>h)h=i;}return h;},
  // how thick the forest stands; low: what grows on the floor
  dens(x,z,low){const r=RIV.near(x,z);if(r&&r.e<(low?2.5:5.5))return x<-1520&&isle(x,z)>1?(low?.6:.4):0;const q0=farFree(x,z,low);if(q0!==null)return q0;let k=low?1:.94;const h=meshH(this,x,z);if(h<.5)return 0;const p=pads(x,z);if(p){if(p.id!=='city')return low&&Math.hypot(x-p.x,z-p.z)>p.r-4?.6:0;const [u,v]=toC(x,z);if(Math.abs(u)<31&&v<34&&v>-34||Math.abs(u)<26&&v>=34&&v<84||Math.abs(Math.abs(u)-46)<11&&Math.abs(v-32)<15)return 0;k=low?.62:.36;}
    const t=PATH.near(x,z);if(t){if(t.e<(low?-.35:1.4))return 0;}if(h>9){const g=Math.hypot(meshH(this,x+5,z)-h,meshH(this,x,z+5)-h)/5;if(g>1.15)return 0;if(g>.7)k*=.5;if(h>170)k*=low?.7:.28;}for(const q of TR)if(Math.hypot(x-q[0],z-q[1])<(low?2.6:7.5))return 0;if(Math.hypot(x-POOL[0],z-POOL[1])<52)return low?.5:0;
    // small gaps where a giant has fallen
    if(fbm(x*.017+20,z*.017)>.70)k*=low?1:.12;return k;},
  color(x,z,h,sl,o,gx,gz){const n=fbm(x*.05,z*.05),m=fbm(x*.012+4,z*.012);paint2(o,'#6b5634','#80683f',n);paint2(o,'#5c6e36','#4b6029',n,ss(.40,.60,m)*.85);const r=RIV.near(x,z);
    if(r&&r.e<26&&h<4){paint2(o,'#a58d62','#8a7047',n,ss(17,4,r.e+n*8)*ss(3.4,1.6,h));paint2(o,'#5b472c','#6c5636',n,ss(3.6,.4,r.e)*.85);}
    const p=pads(x,z);if(p&&p.id!=='city')paint2(o,'#8f7a50','#6f8040',ss(.42,.6,n),ss(p.r+3,p.r-7,Math.hypot(x-p.x,z-p.z))*.9);if(p&&p.id==='city')paint2(o,'#5d6340','#71725a',n,.75);
    if(paintFar(x,z,h,sl,o,n)){}else if(h>14&&sl>.55){const k=ss(.6,1.3,sl)*ss(14,40,h),st=.5+.5*Math.sin(h*.21+fbm(x*.03,z*.03)*7);paint2(o,'#8d7a6b','#b89a80',st*.7+.3*n,k);paint2(o,'#4f4a48','#3d3a3b',n,k*ss(.55,.75,fbm(x*.06,h*.012))*.85);}else if(h>170)paint2(o,'#7b7658','#8f8670',n,.55);
    shade(o,.80+.34*fbm(x*.17,z*.17));void gx;void gz;},
  places:[{id:'station',name:'River station',pos:[192,-62]},{id:'stilts',name:'Village',pos:[58,742]},{id:'treetop',name:'Treetop walk',pos:[-150,-430]},{id:'falls',name:'Waterfall',pos:POOL},{id:'city',name:'Stone city',pos:[CITY.x,CITY.z]},{id:'oxbow',name:'Caiman lagoon',pos:[-650,-120]},...CAMPS.filter(c=>c.name).map(c=>({id:c.id,name:c.name,pos:[c.x,c.z]})),...PLACES2],
  thermals:[[320,-420],[-420,-260],[900,-1010],[-300,620],[560,620],[-1000,120],[1100,-320],[-1700,-300],[1700,420],[-1300,900],[200,1500],[-700,-1650],[1950,-760]],
  async build(scene,ctx){
    await rest();reseed(4711);loadWild(lite_()?2:6).catch(()=>{});const {upd,night,plat}=ctx,map=this,lite=GFX.lite;ctx.cars=[];const S=ctx.solids=new Solids(12);
    await rest();scene.add(await bits(ground(this)));await bits(shaded(this));crags(this,46,{high:120,size:26});
    await rest();waterMesh(scene,this,upd,{shallow:'#8d7a4c',deep:'#6f6038',amp:.16,murk:1.9,shore:'.13,.17,.10',tint:TINT2});
    /* ---------- the forest ---------- */
    await rest();const W=new Wood(scene,this,(x,z,l)=>this.dens(x,z,l),TR.map(([x,z],i)=>({k:0,x,z,y:meshH(this,x,z),H:33+i%3*2.5,r:1.35,W:7.6,cl:1,big:1})));ctx.wood=W;ctx.trees=W.api();
    await rest();const who=new THREE.Vector3();upd.push((t,dt,pl,env,cam)=>{if(!cam)return;if(pl){who.copy(pl.pos);who.y+=1.1;}W.update(cam,pl&&pl.mode!=='fly'&&cam.position.distanceTo(who)<26?who:null);// eyes get used to the shade
      const under=this.dens(cam.position.x,cam.position.z)>.3&&cam.position.y-meshH(this,cam.position.x,cam.position.z)<17?1:0;map.shade_=(map.shade_||0)+(under-(map.shade_||0))*Math.min(1,dt*1.1);});
    /* ---------- trails ---------- */
    await rest();const roads=draped(this);for(const l of PATH.L)roads.add(l.p,l.w*1.35,'#57452b');await bits(roads.lay(scene));ctx.roads=roads;ctx.surf=()=>0;
    /* ---------- places ---------- */
    await rest();const F=ctx.fires=[];station(scene,ctx,this,F);village(scene,ctx,this,F);treetops(scene,ctx,this);falls(scene,ctx,this,F);city(scene,ctx,this);lilies(scene,this);
    await rest();fires(scene,ctx,F);
    /* ---------- far away: hills covered in forest ---------- */
    await rest();ranges(scene,upd,[{r:3500,f:2,seed:21,haze:.46,hazeY:95,snowY:9e9,rock:'#3f5a34',dark:'#314a2b',snow:'#fff',amp:a=>62+50*Math.sin(a*3+.4)},{r:4500,f:3,seed:8,haze:.64,hazeY:145,snowY:9e9,rock:'#4a6645',dark:'#3f5a3e',snow:'#fff',amp:a=>115+180*Math.max(0,Math.sin(a*2.1+4.2))}]);
    await rest();const M=[];for(const l of RIV.L.slice(0,9))if(l.v)for(let i=6;i<l.P.length-6;i+=lite?16:9)M.push([l.P[i][0]+(rnd()-.5)*40,2,l.P[i][1]+(rnd()-.5)*40,60+rnd()*70]);for(let i=0;i<(lite?10:26);i++){const x=(rnd()-.5)*2400,z=(rnd()-.5)*2400;M.push([x,this.height(x,z)+16,z,90+rnd()*60]);}mist(scene,upd,M);
    await rest();ctx.park=[['boat',188,4,1.5,'#d9633b'],['boat',198,9,1.5,'#f4f2ec'],['jetski',178,1,1.4,'#3fb6a8'],['jetski',173,3,1.4,'#e2b13c'],['heli',214,-74,2.4,'#d7332a'],['boat',98,742,.4,'#3f6a8a'],['boat',690,-628,2.2,'#d9633b'],['boat',-168,136,.3,'#f4f2ec']];
    await rest();ctx.zips=[];ctx.radars=[];ctx.buskers=[];ctx.taken=[];ctx.dogs=[];ctx.bells=[];
    await rest();birds(scene,upd,ctx.thermals,{per:lite?2:4,flocks:lite?2:4});clouds(scene,upd,4000,ctx.thermals);stars(scene,night);
    await rest();camps(scene,ctx,this,{hut,pier,log,hearth});beams(scene,ctx,this);butterflies(scene,ctx,this);ctx.fauna=new Fauna(scene,ctx,this,W);await rest();await farlands(scene,ctx,this,{hut,pier,log,hearth,canoe,folk,F,RIV});void plat;void S;
  }
};
/* ---------- parts ---------- */
const lite_=()=>GFX.lite;
// how much forest stands over every point of the ground, for its colour
function* shaded(map){const {X,Z,W,mask:M}=map,nx=X.length-1,nz=Z.length-1,s=GFX.lite?2:1;for(let j=0;j<=nz;j+=s){for(let i=0;i<=nx;i+=s){const p=pads(X[i],Z[j]);M[(j*W+i)*2]=p&&p.id!=='city'?.26:map.dens(X[i],Z[j]);}yield;}if(s>1)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)if(i%2||j%2){const a=i-i%2,b=j-j%2,c=Math.min(nx-nx%2,a+(i%2)*2),d=Math.min(nz-nz%2,b+(j%2)*2);M[(j*W+i)*2]=(M[(b*W+a)*2]+M[(b*W+c)*2]+M[(d*W+a)*2]+M[(d*W+c)*2])/4;}}
const WD='#7a5c3e',thatch=()=>std('#a08a58',{surf:LAYER.bark,span:.55,grain:1,bump:2.2,flatShading:false});
// a house on posts under a deep roof of palm leaves; open: no walls. Floor at 1.3
function hut(scene,ctx,map,x,z,ry,w,d,o={}){const g=new THREE.Group(),y=o.y??meshH(map,x,z),fl=o.fl??1.3,wd=boards(o.c||WD),dk=boards('#5d4530'),th=thatch(),H=2.5;g.position.set(x,y,z);g.rotation.y=ry;
  for(const a of [-1,0,1])for(const b of [-1,0,1])if(a||b||!o.open)add(g,new THREE.CylinderGeometry(.12,.15,fl+(o.deep||1)+(a&&b?H:0),7),dk,a*(w/2-.2),(fl-(o.deep||1)+(a&&b?H:0))/2,b*(d/2-.2));
  add(g,new THREE.BoxGeometry(w+.3,.14,d+.3),wd,0,fl,0);for(let i=0;i<w/.42;i++)add(g,new THREE.BoxGeometry(.38,.05,d+.36),wd,-w/2+.2+i*.42,fl+.09,0);
  if(!o.open){const wl=boards(o.wall||'#8d6b48');add(g,new THREE.BoxGeometry(w,H,.1),wl,0,fl+H/2,-d/2+.05);for(const s of [-1,1])add(g,new THREE.BoxGeometry(.1,H,d*.62),wl,s*(w/2-.05),fl+H/2,-d*.19);add(g,new THREE.BoxGeometry(w*.34,H,.1),wl,-w*.33,fl+H/2,d*.12);add(g,new THREE.BoxGeometry(w*.34,H,.1),wl,w*.33,fl+H/2,d*.12);add(g,new THREE.BoxGeometry(w,.5,.1),wl,0,fl+H-.25,d*.12);
    add(g,new THREE.BoxGeometry(1.2,.9,.14),std('#1c2126',{roughness:.3}),-w*.33,fl+1.35,d*.12);add(g,new THREE.BoxGeometry(1.2,.9,.14),std('#1c2126',{roughness:.3}),w*.33,fl+1.35,d*.12);const R=[g.position.x,g.position.z],L=(a,b)=>[x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry)];void R;
    // walls one can walk between: back, sides, and the front beside the doorway
    const W=(a,b,hw,hd)=>ctx.solids.add(...L(a,b),hw,hd,ry,y+fl-.2,y+fl+H);W(0,-d/2+.05,w/2,.07);for(const s of [-1,1]){W(s*(w/2-.05),-d*.19,.07,d*.31);W(s*w*.33,d*.12,w*.17,.07);}ctx.solids.add(...L(0,0),w/2+.6,d/2+.6,ry,y+fl+H,y+fl+H+.02,{rf:u=>w*.42*Math.max(0,1-Math.abs(u)/(w/2+.9))+.1});}
  // rail
  for(const [a,b,l,r] of [[-w/2,d*.31,d*.38,0],[w/2,d*.31,d*.38,0]])add(g,new THREE.BoxGeometry(.07,.07,l),dk,a,fl+.95,b,r);
  // roof: courses of leaves, each a little over the one below
  const rise=w*.42,over=.9,n=5,sl=Math.hypot(w/2+over,rise+.35);for(const s of [-1,1]){const a=Math.atan2(rise+.35,w/2+over);for(let i=0;i<n;i++){const t=(i+.5)/n,m=new THREE.BoxGeometry(sl/n*1.35,.16,d+1.9-i*.10,GFX.lite?1:2,1,GFX.lite?6:14),p=m.attributes.position;for(let k=0;k<p.count;k++)if(p.getX(k)>0){p.setX(k,p.getX(k)+(fbm(p.getZ(k)*2.3+i*7,i)-.5)*.5);p.setY(k,p.getY(k)-.05);}m.computeVertexNormals();const q=add(g,m,th,s*(w/2+over)*t,fl+H+rise-(rise+.35)*t+.10+(n-i)*.012,0);q.rotation.z=-s*a;if(s<0)q.rotation.set(0,Math.PI,0),q.rotation.z=-a;}}
  add(g,new THREE.CylinderGeometry(.24,.24,d+1.6,8).rotateX(Math.PI/2),th,0,fl+H+rise+.06,0);for(const e of [-1,1]){const t=new THREE.Shape();t.moveTo(-w/2,0);t.lineTo(w/2,0);t.lineTo(0,rise);add(g,new THREE.ShapeGeometry(t),boards('#6d5238',{side:THREE.DoubleSide}),0,fl+H,e*(d/2-.1));}
  // stairs in front
  const st=o.st??1;if(st){for(let i=0;i<5;i++)add(g,new THREE.BoxGeometry(1.5,.08,.34),wd,0,fl-(i+.6)*fl/5.4,d/2+.3+i*.34);const c=Math.cos(ry),s=Math.sin(ry),q=(a,b)=>[x+a*c+b*s,z-a*s+b*c],p0=q(0,d/2),p1=q(0,d/2+2.1);ctx.plat.push({seg:[...p0,...p1],w:1.7,stair:1,yf:(px,pz)=>{const l=((px-p0[0])*(p1[0]-p0[0])+(pz-p0[1])*(p1[1]-p0[1]))/(2.1*2.1);return y+.1+(fl+.05)*(1-Math.max(0,Math.min(1,l)));}});}
  {const c=Math.cos(ry),s=Math.sin(ry);ctx.plat.push({at:(px,pz)=>{const dx=px-x,dz=pz-z,a=dx*c-dz*s,b=dx*s+dz*c;return Math.abs(a)<w/2+.15&&Math.abs(b)<d/2+.15?y+fl+.12:null;}});}
  scene.add(bake(g));return {x,z,y,fl,ry,w,d,at:(a,b)=>[x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry)]};}
// planks over water, from a to b
function pier(scene,ctx,a,b,w,y){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),g=new THREE.Group(),wd=boards('#8a6b48'),dk=boards('#4f3b29');g.position.set(a[0],y,a[1]);g.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);for(let i=0;i<L/.34;i++)add(g,new THREE.BoxGeometry(w,.08,.3),wd,(rnd()-.5)*.05,0,i*.34+.15);for(let i=0;i<=L/3.2;i++)for(const s of [-1,1])add(g,new THREE.CylinderGeometry(.11,.13,4.4,7),dk,s*(w/2+.06),-1.7+(i%2?.55:.1),Math.min(L-.1,i*3.2+.2));for(const s of [-1,1])add(g,new THREE.BoxGeometry(.1,.16,L),dk,s*(w/2-.2),-.12,L/2);scene.add(bake(g));ctx.plat.push({seg:[...a,...b],w:w+.2,yf:()=>y+.05});}
function log(g,x,y,z,ry,l=1.8){const m=add(g,new THREE.CylinderGeometry(.2,.22,l,9).rotateZ(Math.PI/2),std('#6b5138',{surf:LAYER.bark,span:.6,grain:1,bump:1.6,flatShading:false}),x,y+.2,z,ry);return m;}
const canoe=(c='#7a5a3c')=>{const g=new THREE.Group();add(g,hullGeo(4.6,.95,.6),boards(c,{side:THREE.DoubleSide}),0,.12,0);for(const z of [-1,.9])add(g,new THREE.BoxGeometry(.8,.05,.26),boards('#94724c'),0,.34,z);const p=add(g,new THREE.CylinderGeometry(.025,.025,1.9,5).rotateX(Math.PI/2),boards('#b08a58'),.22,.42,.2);p.rotation.y=.12;return bake(g);};
function hammock(scene,a,b,y,c){const n=12,m=5,P=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=i/n,s=j/m-.5,k=Math.sin(t*Math.PI),nx=-(b[1]-a[1]),nz=b[0]-a[0],l=Math.hypot(nx,nz);P.push(a[0]+(b[0]-a[0])*t+nx/l*s*1.1*k,y-1.0*k*(1-Math.pow(Math.abs(s)*2,2)*.35)-.0,a[1]+(b[1]-a[1])*t+nz/l*s*1.1*k);if(i<n&&j<m){const q=i*(m+1)+j;I.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const o=new THREE.Mesh(g,std(c,{side:THREE.DoubleSide,flatShading:false,span:.5,grain:.6}));o.castShadow=o.receiveShadow=true;scene.add(o);}
// fires: real light after dark, embers by day; every fire is a place to rest
function fires(scene,ctx,F){const g=new THREE.PlaneGeometry(1,1,1,4).translate(0,.5,0),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:WIND.t},vertexShader:'attribute float aS;varying vec2 vU;varying float vS;uniform float uT;void main(){vU=uv;vS=aS;vec3 p=position;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);float s=length(instanceMatrix[0].xyz);p.x+=sin(uT*7.+aS*9.+p.y*4.)*.09*p.y;vec3 w=c.xyz+r*p.x*s+vec3(0.,p.y*s*1.35,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying vec2 vU;varying float vS;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 u=vU;float a=n(vec2(u.x*4.+vS*7.,u.y*3.-uT*2.6))*.65+n(vec2(u.x*9.,u.y*7.-uT*4.4))*.35,d=abs(u.x-.5)*2.,f=smoothstep(.0,.35,a*1.25-u.y*.95-d*d*.75+.10)*smoothstep(0.,.08,u.y);vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.78,.32),smoothstep(.2,.9,f-u.y*.3));gl_FragColor=vec4(c*f*1.7,1.);}'});
  const L=[];for(const f of F){L.push({x:f.x,y:f.y+.1,z:f.z,s:f.s||1.1});L.push({x:f.x+.12,y:f.y+.1,z:f.z+.05,s:(f.s||1.1)*.7});}const q=inst(g,m,L,false);q.geometry=g.clone();q.geometry.setAttribute('aS',new THREE.InstancedBufferAttribute(new Float32Array(L.map((_,i)=>i*.37%1)),1));q.frustumCulled=false;q.receiveShadow=false;scene.add(q);
  const li=GFX.lite?null:new THREE.PointLight('#ff9a4a',0,26,1.7);if(li)scene.add(li);ctx.upd.push((t,dt,pl,env)=>{if(!li)return;const p=pl?pl.pos:null;if(!p){li.intensity=0;return;}let b=null,bd=60;for(const f of F){const d=Math.hypot(f.x-p.x,f.z-p.z);if(d<bd&&Math.abs(f.y-p.y)<30){bd=d;b=f;}}if(b){li.position.set(b.x,b.y+1.3,b.z);li.intensity=(12+30*env.night)*(.85+.15*Math.sin(t*11)*Math.sin(t*7.3));}else li.intensity=0;});
  smoke(scene,ctx.upd,F.filter(f=>!f.torch).map(f=>[f.x,f.y+1.6,f.z]));}
function hearth(g,F,x,y,z){const st=rubble('#8d877d',{flatShading:true});for(let i=0;i<9;i++){const a=i/9*6.28;add(g,new THREE.DodecahedronGeometry(.2+.05*(i%3),0),st,x+Math.cos(a)*.72,y+.1,z+Math.sin(a)*.72);}for(let i=0;i<4;i++){const l=add(g,new THREE.CylinderGeometry(.07,.09,1,6),std('#2f241b'),x,y+.24,z);l.rotation.set(1.1,i*1.57,0,'YXZ');}F.push({x,y,z});}
const folk=(ctx,seed,x,y,z,ry,clip,o={})=>{if(!ctx.crew)return;const p=ctx.crew.add({...stranger(seed,{skin:['#b07a55','#a06a45','#8a5a3c','#c99a74'],hairs:['#1d1713','#2a1f1b'],...o})},{x,y,z,ry});p.play(clip);return p;};
/* ---------- the river station ---------- */
function station(scene,ctx,map,F){const g=new THREE.Group(),y=3.1;scene.add(g);const A=hut(scene,ctx,map,176,-70,1.25,8.4,7,{wall:'#7c8f86'}),B=hut(scene,ctx,map,205,-84,.1,7,6,{wall:'#8d6b48'}),T=hut(scene,ctx,map,196,-42,.15,6,5,{open:1,fl:.5,st:0});void A;void B;
  hearth(g,F,190,y,-59);for(const [a,r] of [[.3,2.4],[2.2,2.5],[4.1,2.4]])log(g,190+Math.cos(a)*r,y,-59+Math.sin(a)*r,-a+1.57);
  // table with maps, boxes, fuel, aerial and solar cells
  add(g,rbox(2.6,.08,1.1,.03),boards('#a07a50'),196,y+1.38,-42,.15);for(const s of [-1,1])add(g,new THREE.BoxGeometry(.1,.76,.9),boards('#5d4530'),196+s*1.05,y+1,-42,.15);add(g,new THREE.BoxGeometry(1,.012,.7),std('#e9dfc4'),195.6,y+1.43,-42,.4);add(g,new THREE.CylinderGeometry(.05,.05,.12,8),coat('#c9462f'),196.8,y+1.48,-41.8);
  const cr=boards('#8f7046',{span:.7}),mt=coat('#4f6a52');for(const [x,z,s,q] of [[184,-79,.8,.2],[185.2,-79.4,.8,1.1],[184.5,-79.2,.7,.5],[211,-60,.9,.3]])add(g,new THREE.BoxGeometry(s,s*.8,s),cr,x,y+(q===.5?1.05:s*.4),z,q);for(let i=0;i<4;i++)add(g,new THREE.CylinderGeometry(.29,.29,.88,14),coat(['#2f6fb3','#c9462f','#2f6fb3','#d8a83c'][i]),180.4+i*.62,y+.44,-52-(i%2)*.4);
  add(g,new THREE.CylinderGeometry(.04,.06,11,6),iron('#8d9298'),212,y+5.5,-88);for(let i=0;i<4;i++)add(g,new THREE.BoxGeometry(1.4-.2*i,.04,.04),iron('#8d9298'),212,y+8+i*.7,-88);for(let i=0;i<3;i++){const p=add(g,new THREE.BoxGeometry(1.6,.05,1),coat('#16263f',{roughness:.2}),219,y+1.3,-60+i*1.9);p.rotation.z=.5;add(g,new THREE.BoxGeometry(.08,1.3,.08),iron(),219,y+.6,-60+i*1.9);}
  add(g,new THREE.BoxGeometry(.9,.55,.4),mt,199,y+.3,-52,.4);bake(g);
  pier(scene,ctx,[190,-43.6],[190,4],2.2,.95);pier(scene,ctx,[190,3],[180,5],1.8,.95);
  hammock(scene,[200,-68.5],[203.4,-66.4],y+2.1,'#c9633b');for(const [x,z] of [[200,-68.5],[203.4,-66.4]]){const p=add(scene,new THREE.CylinderGeometry(.1,.13,2.8,7),boards('#5d4530'),x,y+1.3,z);p.updateMatrix();}
  folk(ctx,811,192.4,y,-57.4,-2.3,'talk');folk(ctx,824,188.2,y,-57.2,2.5,'idle');folk(ctx,843,195.2,y+.62,-43.2,.2,'phone');folk(ctx,862,190.6,1,-20,.4,'idle');}
/* ---------- the village at the lake ---------- */
function village(scene,ctx,map,F){const g=new THREE.Group(),y=2.2;scene.add(g);const H=[[74,712,1.2],[86,736,1.5],[88,760,1.7],[74,784,2.0],[48,722,1.0],[42,756,1.75]];H.forEach(([x,z,ry],i)=>hut(scene,ctx,map,x,z,ry+(i<4?0:3.14),5.4+i%2,5,{y:i<4?.55:undefined,fl:i<4?1.1:1.2,deep:i<4?4:1,st:i<4?0:1,wall:['#5f8f9a','#b5764a','#8d6b48','#6f9a7a','#a88a5a','#94604a'][i],c:'#7a5c3e'}));
  // walkways on posts from house to house
  const W=[[62,716],[78,724],[82,748],[80,772],[70,776]];for(let i=0;i<W.length-1;i++)pier(scene,ctx,W[i],W[i+1],1.6,1.62);pier(scene,ctx,[82,748],[100,748],1.8,1.1);ctx.plat.push({seg:[57,714,62,716],w:1.8,stair:1,yf:(x)=>mix(meshH(map,57,714),1.67,Math.max(0,Math.min(1,(x-57)/5)))});
  hearth(g,F,60,y,740);for(const [a,r] of [[.8,2.3],[3,2.4],[5,2.3]])log(g,60+Math.cos(a)*r,y,740+Math.sin(a)*r,-a+1.57);
  // baskets, drying fish, a garden of manioc
  for(let i=0;i<7;i++)add(g,new THREE.CylinderGeometry(.3,.22,.34,12,1,true),std('#b08a4f',{side:THREE.DoubleSide,span:.4,grain:1}),52+i%3*.7,y+.17,732-(i/3|0)*.7);for(const x of [66,69.6])add(g,new THREE.CylinderGeometry(.06,.08,1.9,6),boards('#5d4530'),x,y+.95,752);add(g,new THREE.CylinderGeometry(.03,.03,3.7,5).rotateZ(Math.PI/2),boards('#8a6b48'),67.8,y+1.8,752);for(let i=0;i<9;i++)add(g,rbox(.05,.42,.13,.02,1),std('#a9a08f',{roughness:.5}),66.3+i*.38,y+1.55,752);bake(g);
  const GD=[];for(let i=0;i<34;i++)GD.push({x:34+(i%6)*1.3+rnd()*.3,y:map.height(34+(i%6)*1.3,738+(i/6|0)*1.6)-.1,z:738+(i/6|0)*1.6,s:.9+rnd()*.5,ry:i*2.1,c:leafTint(pick(['#6aa544','#5a9440','#7fb04c']))});scene.add(inst(bushGeo('twig',GFX.lite?6:11),leafMaterial(.12),GD));
  hammock(scene,[50,744],[53.4,746.6],y+2.1,'#3f7f9a');for(const p of [[50,744],[53.4,746.6]])add(scene,new THREE.CylinderGeometry(.1,.13,2.8,7),boards('#5d4530'),p[0],y+1.3,p[1]);
  const cn=[];for(const [x,z,r,c] of [[104,753,.3,'#7a5a3c'],[106,744,.8,'#94604a'],[92,726,2.1,'#6d5238'],[128,770,1.2,'#7a5a3c'],[96,768,2.7,'#a4743e']]){const o=canoe(c);o.position.set(x,0,z);o.rotation.y=r;scene.add(o);cn.push([o,x,z,r]);}ctx.upd.push(t=>cn.forEach(([o,x,z,r],i)=>{o.position.y=.02+Math.sin(t*1.1+i*2)*.04;o.rotation.z=Math.sin(t*.9+i)*.03;o.rotation.y=r+Math.sin(t*.2+i)*.05;}));
  folk(ctx,901,61.6,y,741.4,-2.2,'talk');folk(ctx,914,58.2,y,741.9,2.4,'idle');folk(ctx,923,66.6,y,750.9,.1,'idle');folk(ctx,936,96,1.15,748,1.4,'ground');folk(ctx,941,80.6,1.67,760,2.9,'walk');folk(ctx,957,47,y,735,1,'wave');folk(ctx,962,128,.18,770,1.2,'sit');}
/* ---------- in the crowns: a stair round a trunk, platforms, hanging bridges ---------- */
function treetops(scene,ctx,map){const {plat}=ctx,g=new THREE.Group(),wd=boards('#8a6b48'),dk=boards('#5d4530'),rp=std('#a8956c',{flatShading:false}),Y=TR.map(([x,z],i)=>20.5+[0,.8,1.6,1.4,.6,0][i]);scene.add(g);
  TR.forEach(([x,z],i)=>{const y=Y[i];add(g,new THREE.CylinderGeometry(3.5,3.5,.16,18),wd,x,y-.08,z);add(g,new THREE.CylinderGeometry(3.3,1.5,1.5,10,1,true),dk,x,y-.9,z);plat.push({at:(px,pz)=>{const d=Math.hypot(px-x,pz-z);return d<3.6?y:null;}});
    const gap=[TR[i-1],TR[i+1]].filter(Boolean).map(q=>Math.atan2(q[1]-z,q[0]-x));if(i===0)gap.push(-1.9);if(i===5)gap.push(1.2);
    for(let k=0;k<22;k++){const a=k/22*6.283,cl=gap.some(q=>Math.abs(Math.atan2(Math.sin(a-q),Math.cos(a-q)))<.40);if(cl)continue;const p=[x+Math.cos(a)*3.4,z+Math.sin(a)*3.4];if(k%2===0)add(g,new THREE.CylinderGeometry(.05,.05,1.1,5),dk,p[0],y+.55,p[1]);for(const h of [.6,1.05])add(g,new THREE.BoxGeometry(1.0,.05,.05),rp,p[0],y+h,p[1],-a+1.571);ctx.solids.add(p[0],p[1],.52,.06,-a+1.571,y-.1,y+1.05,{});}});
  // stairs round the first and the last trunk
  for(const [i,a0] of [[0,-1.9],[5,1.2]]){const [x,z]=TR[i],y0=meshH(map,x,z)-.1,H=Y[i]-y0,turns=3,A=turns*6.2832,n=78;for(let k=0;k<n;k++){const t=k/(n-1),a=a0+A*(t-1),r=3.2;const s=add(g,new THREE.BoxGeometry(1.5,.09,.5),wd,x+Math.cos(a)*r,y0+H*t-.05,z+Math.sin(a)*r,-a);void s;if(k%3===0){add(g,new THREE.CylinderGeometry(.04,.04,1,5),dk,x+Math.cos(a)*3.9,y0+H*t+.5,z+Math.sin(a)*3.9);if(k%6===0){const b=add(g,new THREE.CylinderGeometry(.06,.06,2.2,5),dk,x+Math.cos(a)*2.1,y0+H*t-.5,z+Math.sin(a)*2.1);b.rotation.set(0,-a,.95);}}const q=add(g,new THREE.BoxGeometry(.05,.05,.98),rp,x+Math.cos(a)*3.9,y0+H*t+.98,z+Math.sin(a)*3.9,-a);q.rotation.x=.26;}
    for(let k=0;k<turns;k++)plat.push({stair:1,at:(px,pz)=>{const d=Math.hypot(px-x,pz-z);if(d<1.3||d>4)return null;let a=Math.atan2(pz-z,px-x)-a0;a-=Math.floor(a/6.2832)*6.2832;const t=(k+a/6.2832)/turns;return y0+.1+H*t;}});}
  // bridges
  const pl=[],rail=[];for(let i=0;i<TR.length-1;i++){const [ax,az]=TR[i],[bx,bz]=TR[i+1],L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,sx=ax+ux*3.3,sz=az+uz*3.3,l=L-6.6,ry=Math.atan2(ux,uz),sag=l*.055,yy=s=>mix(Y[i],Y[i+1],s/l)-sag*4*(s/l)*(1-s/l);for(let s=.15;s<l;s+=.42)pl.push({x:sx+ux*s,y:yy(s)-.04,z:sz+uz*s,ry,rx:-Math.atan2(yy(s+.3)-yy(s-.3),.6),c:pick(['#8a6b48','#7c5f40','#97774f'])});
    plat.push({seg:[sx,sz,sx+ux*l,sz+uz*l],w:1.5,yf:(px,pz)=>yy(Math.max(0,Math.min(l,(px-sx)*ux+(pz-sz)*uz)))});
    for(const e of [-1,1])for(const h of [.02,.55,1.05]){const P=[];for(let k=0;k<=20;k++){const s=l*k/20;P.push(new THREE.Vector3(sx+ux*s-uz*e*.72,yy(s)+h,sz+uz*s+ux*e*.72));}rail.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),GFX.lite?14:40,h<.1?.045:.028,5));}
    for(const e of [-1,1])for(let s=.6;s<l;s+=1.5)rail.push(new THREE.CylinderGeometry(.014,.014,1.04,4).translate(sx+ux*s-uz*e*.72,yy(s)+.53,sz+uz*s+ux*e*.72));const n=Math.ceil(l/5);for(let k=0;k<n;k++){const s=(k+.5)*l/n;for(const e of [-1,1])ctx.solids.add(sx+ux*s-uz*e*.98,sz+uz*s+ux*e*.98,.10,l/n/2,ry,yy(s)-.6,yy(s)+1.1);}}
  scene.add(inst(new THREE.BoxGeometry(1.44,.06,.34),boards('#ffffff',{span:.9}),pl));const m=new THREE.Mesh(mergeSoft(rail),rp);m.castShadow=true;scene.add(m);bake(g);}
/* ---------- the waterfall ---------- */
function falls(scene,ctx,map,F){const ry=Math.atan2(FO[0],FO[1]),W=30,S0=-34,S1=36,ny=GFX.lite?26:60,H=228;for(const [w,off,lift,sd] of [[W,0,1.3,0],[W*.55,2.5,2.4,3],[W*.4,-4,2.9,7]]){const m=cascade(w,H,GFX.lite),nx=GFX.lite?8:20,g=new THREE.PlaneGeometry(w,H,nx,ny),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)+H/2)/H,u=p.getX(i)+off,q=mix(S1,S0,t),x=LIP[0]+FO[0]*q+FO[1]*u,z=LIP[1]+FO[1]*q-FO[0]*u,gy=Math.max(meshH(map,x,z),-.5),ed=Math.sin(u*1.3+sd)*.5;p.setY(i,gy+lift+ed*.4);p.setZ(i,q+lift*.35*(t<.97?1:0));p.setX(i,u-off);}
      // never through the rock between two corners of the ground: the sheet hangs free on the steep part
      for(let i=0;i<=nx;i++){let far=-1e9;for(let j=0;j<=ny;j++){const k=j*(nx+1)+i;far=Math.max(far,p.getZ(k));}void far;}
      g.computeVertexNormals();m.geometry=g;m.position.set(LIP[0]+FO[1]*off,0,LIP[1]-FO[0]*off);m.rotation.y=ry;m.renderOrder=1+(lift>2?1:0);scene.add(m);}
  const f=foam(27);f.position.set(POOL[0]-FO[0]*4,.12,POOL[1]-FO[1]*4);f.rotation.y=ry+Math.PI/2;scene.add(f);
  // stream on the table
  {const P=[],I=[],n=30;for(let i=0;i<=n;i++){const q=-150+i*4,wd=11+3*Math.sin(i*.5);for(const s of [-1,1]){const x=LIP[0]+FO[0]*q+FO[1]*s*wd,z=LIP[1]+FO[1]*q-FO[0]*s*wd;P.push(x,0,z);}if(i<n){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}}let y=1e9;for(let i=0;i<=n;i++){const q=-150+i*4,h=meshH(map,LIP[0]+FO[0]*q,LIP[1]+FO[1]*q);y=Math.max(h,q>-40?h:0);P[i*6+1]=P[i*6+4]=y+.55;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#6a7a70',roughness:.12,side:THREE.DoubleSide}));scene.add(m);}
  // boulders in the pool, spray
  const R=[];for(let i=0;i<34;i++){const a=rnd()*6.28,r=18+rnd()*22,x=POOL[0]+Math.cos(a)*r,z=POOL[1]+Math.sin(a)*r,h=map.height(x,z);if(h<-2.6)continue;const s=.8+rnd()*2.1;R.push({x,y:h+s*.2,z,s,sy:s*.8,ry:a*3,c:pick(['#6d675f','#7b746a','#5b5751'])});ctx.solids.add(x,z,s*.72,s*.72,a*3,h-1,h+s*.8);}scene.add(inst(new THREE.DodecahedronGeometry(1,1),rubble('#ffffff',{span:2}),R));
  const N=GFX.lite?120:320,p=new Float32Array(N*3),a=new Float32Array(N).map(()=>Math.random()*4),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const s=new THREE.Points(g,sprayMat(11,.22));s.frustumCulled=false;scene.add(s);ctx.upd.push((t,dt,pl)=>{if(pl&&Math.hypot(pl.pos.x-POOL[0],pl.pos.z-POOL[1])>700)return;for(let i=0;i<N;i++){a[i]+=dt;if(a[i]>4)a[i]=0;const q=a[i],u=((i*7.31)%1-.5)*20,o=-10+q*7;p[i*3]=POOL[0]+FO[0]*o+FO[1]*u+WIND.x*q*2;p[i*3+1]=1+q*6-q*q*.8;p[i*3+2]=POOL[1]+FO[1]*o-FO[0]*u+WIND.z*q*2;}g.attributes.position.needsUpdate=true;});
  const c=new THREE.Group(),y=3.4;scene.add(c);hearth(c,F,664,y,-650);log(c,666.4,y,-651,.6);log(c,662.4,y,-652.2,2.2);
  // two tents
  for(const [x,z,r,k] of [[657,-655,.7,'#c9633b'],[668,-660,-.4,'#4f7f6a']]){const t=new THREE.BufferGeometry(),w=1.25,h=1.45,l=1.7;t.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,-l,-w,0,l,0,h,l,-w,0,-l,0,h,l,0,h,-l,w,0,-l,0,h,l,w,0,l,w,0,-l,0,h,-l,0,h,l,-w,0,-l,0,h,-l,w,0,-l,-w,0,l,-.35,0,l,0,h,l,.35,0,l,w,0,l,0,h,l],3));t.computeVertexNormals();add(c,t,std(k,{side:THREE.DoubleSide,span:1.2,grain:.3}),x,y,z,r);ctx.solids.add(x,z,1.1,1.6,r,y,y+1.2);}
  bake(c);folk(ctx,1001,666.6,y,-649.4,-2,'ground');}
/* ---------- the stone city ---------- */
function city(scene,ctx,map){const g=new THREE.Group(),y=CITY.y,ry=.6,S=ctx.solids,og=m=>overgrown(m,{y:CITY.y}),st=og(ashlar('#a3a48f',{span:2.2})),s2=og(ashlar('#92957f',{span:1.7})),dk=og(ashlar('#77796a',{span:1.9})),au=gold({roughness:.34}),lite=GFX.lite,B=(u,v,w,h,d,yy,m,r=0,solid=1)=>{const [x,z]=fromC(u,v);const o=add(g,new THREE.BoxGeometry(w,h,d),m,x,y+yy+h/2,z,ry+r);if(solid)S.add(x,z,w/2,d/2,ry+r,y+yy-1,y+yy+h);return o;};scene.add(g);
  // the pyramid: six steps, a stair in front, a chamber on top
  const T=6,TH=3.7,base=46;for(let i=0;i<T;i++){const w=base-i*6.4;B(0,-6,w,TH,w,i*TH,i%2?s2:st);B(0,-6,w+.7,.5,w+.7,(i+1)*TH-.5,dk,0,0);if(!lite)for(let k=0;k<Math.floor(w/4.2);k++)for(const e of [0,1,2,3]){const o=(k+.5)*4.2-Math.floor(w/4.2)*2.1;if(e===0&&Math.abs(o)<5.5)continue;const c=Math.cos(e*1.5708),s=Math.sin(e*1.5708),q=w/2+.05;B(o*c+q*s,-6-o*s+q*c,1.6,1.5,.3,i*TH+1,dk,e*1.5708,0);}}
  const top=T*TH,front=-6+base/2,L=T*3.2+6,v1=front+7.6,v0=-6+(base-(T-1)*6.4)/2-.6;const n=58;for(let i=0;i<n;i++){const t=(i+.5)/n;B(0,mix(v1,v0,t),7.4,top/n+.08,(v1-v0)/n+.25,top*t-top/n/2-.05,i%2?st:s2,0,0);}for(const e of [-1,1]){for(let i=0;i<14;i++){const t=(i+.5)/14;B(e*4.3,mix(v1,v0,t),1.1,.9+top/14,(v1-v0)/14+.1,top*(t-.5/14)-.2,dk,0,0);}}void L;
  {const a=fromC(0,v1),b=fromC(0,v0),l=v1-v0;ctx.plat.push({seg:[...a,...b],w:7.4,stair:1,yf:(x,z)=>{const [,v]=toC(x,z);return y+top*Math.max(0,Math.min(1,(v1-v)/l))+.05;}});// the sides of the stair are solid
    for(let i=0;i<10;i++){const t=(i+.5)/10,[x,z]=fromC(0,mix(v1,v0,t));for(const e of [-1,1]){const [px,pz]=fromC(e*4.3,mix(v1,v0,t));S.add(px,pz,.55,l/20,ry,y-1,y+top*t+.8);}void x;void z;}}
  // chamber with a doorway to the front
  const ct=top;B(-3.3,-7,1.2,3.6,8,ct,st);B(3.3,-7,1.2,3.6,8,ct,st);B(0,-10.6,7.8,3.6,1.2,ct,st);for(const e of [-1,1])B(e*2.35,-3.4,1.2,3.6,1,ct,s2);B(0,-7,9,.8,9.4,ct+3.6,dk,0,0);B(0,-7,7,1.5,7.4,ct+4.4,st,0,0);B(0,-7,5,1.4,1,ct+5.9,s2,0,0);for(let i=-2;i<=2;i++)B(i,-7,.5,.8,1.3,ct+7.3,dk,0,0);B(0,-8.6,1.9,1.1,1.4,ct,dk);
  // the mask: a cat's face in gold
  const m=new THREE.Group(),[mx,mz]=fromC(0,-8.5);m.position.set(mx,y+ct+1.72,mz);m.rotation.y=ry;add(m,new THREE.SphereGeometry(.42,20,14).scale(1,1.12,.55),au,0,0,0);for(const e of [-1,1]){add(m,new THREE.SphereGeometry(.1,10,8),coat('#1f8f7a',{roughness:.15}),e*.17,.1,.18);add(m,new THREE.ConeGeometry(.13,.26,8),au,e*.3,.46,0).rotation.z=-e*.3;add(m,new THREE.ConeGeometry(.03,.16,6).rotateX(Math.PI),coat('#efe6d2'),e*.1,-.32,.2);add(m,new THREE.TorusGeometry(.13,.025,6,16),au,e*.17,.1,.17);}add(m,new THREE.SphereGeometry(.09,10,8),au,0,-.05,.24);for(let i=0;i<13;i++){const a=mix(-.35,3.49,i/12);add(m,new THREE.ConeGeometry(.05,.24,5),au,Math.cos(a)*.52,Math.sin(a)*.56,-.05).rotation.z=a-1.571;}scene.add(m);ctx.mask={g:m,x:mx,y:y+ct+1.7,z:mz,top:y+ct};
  ctx.upd.push((t,dt,pl,env)=>{m.position.y=y+ct+1.72+Math.sin(t*1.2)*.03;au.emissive&&au.emissive.setRGB(.10*env.night,.07*env.night,.02*env.night);});
  // the square: slabs, standing stones, broken columns, side buildings, a gate
  {const p=add(g,new THREE.BoxGeometry(50,.24,48),overgrown(ashlar('#7d7f6d',{span:3.2}),{y:-99,flat:.62}),...(()=>{const [x,z]=fromC(0,58);return [x,y-.02,z];})(),ry);p.receiveShadow=true;}
  for(let i=0;i<8;i++){const e=i%2?1:-1,v=42+(i>>1)*11,h=[3.4,2.6,3.9,1.6,3.2,3.7,2.2,3][i];const o=B(e*17,v,1.5,h,.6,0,i%3?st:s2);o.rotation.z=(rnd()-.5)*.16;for(let k=0;k<h/.7-1;k++)B(e*17,v+.0,1.2,.34,.7,.35+k*.7,dk,0,0);}
  for(const e of [-1,1]){B(e*46,32,20,3.6,26,0,st);B(e*46,32,20.8,.5,26.8,3.6,dk);B(e*46,32,12,3.4,18,4.1,s2);B(e*46,32,12.8,.5,18.8,7.5,dk);for(let k=0;k<5;k++)B(e*35.4,21+k*5.4,.5,2.3,2,.6,s2,0,0);}
  for(const e of [-1,1]){B(e*5.4,86,3,6.4,3,0,st);B(e*5.4,86,3.7,.6,3.7,6.4,dk);}B(0,86,14.6,1.5,2.6,7,s2,0,0);B(0,86,9,1,2.2,8.5,dk,0,0);for(let i=0;i<10;i++){const u=(i%2?1:-1)*(23+rnd()*3),v=38+i*4.4,h=1+rnd()*3.4,[x,z]=fromC(u,v),c=add(g,new THREE.CylinderGeometry(.55,.62,h,12),i%2?st:s2,x,y+h/2,z);c.rotation.z=(rnd()-.5)*.08;S.add(x,z,.5,.5,0,y-1,y+h);}
  bake(g);
  // stone cats guard the stair (from the same shape as the living one, once the animals are here)
  ctx.stoneCats=[-1,1].map(e=>{const [x,z]=fromC(e*8.6,front+9.6);B(e*8.6,front+9.6,2.6,1.5,4.6,0,dk);return {x,y:y+1.5,z,ry,m:st};});
  // heads carved from single blocks, half sunk into the ground
  for(const [u,v,r,s] of [[-29,64,.5,1.7],[31,74,-.5,1.45],[-12,92,.2,1.2]]){const h=new THREE.Group(),[x,z]=fromC(u,v);h.position.set(x,map.height(x,z)-.5,z);h.rotation.y=ry+r;h.scale.setScalar(s);const q=og(ashlar('#97998a',{flatShading:false}));add(h,rbox(1.9,2.3,1.7,.55,4),q,0,1,0);add(h,rbox(2.1,.7,1.9,.28,3),q,0,1.95,0);add(h,rbox(.5,.62,.5,.16,3),q,0,1.02,.86);add(h,rbox(1.0,.17,.3,.07,2),q,0,.55,.84);add(h,rbox(1.0,.17,.28,.07,2),q,0,.37,.82);for(const e of [-1,1]){add(h,rbox(.52,.2,.2,.08,2),q,e*.45,1.32,.82);add(h,rbox(.6,.16,.3,.07,2),q,e*.45,1.52,.84);add(h,rbox(.2,.7,.5,.09,2),q,e*.98,1.1,.05);}scene.add(bake(h));S.add(x,z,1*s,.95*s,ry+r,y-2,y+2.1*s);}
  // what grows on it: ferns on every step, creepers over the edges, roots
  const GR=[],col=['#4f9a3a','#3d8433','#68a845','#2f7431'].map(c=>leafTint(c));for(let i=0;i<(lite?170:520);i++){const k=rnd()*T|0,w=(base-k*6.4)/2-(k?.0:.0),e=rnd()*4|0,o=(rnd()*2-1)*w,q=w-1.4-rnd()*1.4,c=Math.cos(e*1.5708),s=Math.sin(e*1.5708),u=o*c+q*s,v=-o*s+q*c;if(e===0&&Math.abs(o)<5.6)continue;const [x,z]=fromC(u,-6+v);GR.push({x,y:y+(k+1)*TH-.05,z,s:.5+rnd()*.9,ry:rnd()*6,c:pick(col)});}
  for(let i=0;i<(lite?60:220);i++){const u=(rnd()-.5)*50,v=36+rnd()*46,[x,z]=fromC(u,v);if(Math.abs(u)<5&&rnd()<.8)continue;GR.push({x,y:y+.05,z,s:.35+rnd()*.6,ry:rnd()*6,c:pick(col)});}for(const e of [-1,1])for(let i=0;i<(lite?14:50);i++){const [x,z]=fromC(e*46+(rnd()-.5)*18,32+(rnd()-.5)*24),r=rnd()<.5;GR.push({x,y:y+(r?4.05:8),z,s:.5+rnd()*.9,ry:rnd()*6,c:pick(col)});}
  const K=['fern','seed','strap','ear','split'],wl=leafMaterial(.10,{wild:1});K.forEach((k,i)=>scene.add(inst(plantGeo(k,lite),wl,GR.filter((_,j)=>[0,1,2,0,1,3,0,4][j%8]===i))));
  const HG=[];for(let i=0;i<(lite?60:190);i++){const k=rnd()*T|0,w=(base-k*6.4)/2,e=rnd()*4|0,o=(rnd()*2-1)*w*.96,c=Math.cos(e*1.5708),s=Math.sin(e*1.5708),q=w+.42;if(e===0&&Math.abs(o)<5.6)continue;const [x,z]=fromC(o*c+q*s,-6-o*s+q*c);HG.push({x,y:y+(k+1)*TH-.2,z,s:.7+rnd()*.7,sy:-(1+rnd()*2.1),ry:ry+e*1.5708,c:pick(col)});}scene.add(inst(curtainGeo(),leafMaterial(.10,{wild:1}),HG.map(o=>({...o,sx:o.s*1.9,sz:o.s*1.1,sy:-o.sy*1.5}))));}
/* ---------- giant water lilies ---------- */
function lilies(scene,map){const L=[],n=GFX.lite?46:130;for(let i=0;i<n*4&&L.length<n;i++){const [cx,cz,R]=i%3?[182,792,86]:[-650,-150,120],a=rnd()*6.28,r=R*Math.sqrt(rnd()),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,h=map.height(x,z),s=.55+rnd()*.75;if(h>-.7||h<-4.4||L.some(q=>Math.hypot(q.x-x,q.z-z)<(q.s+s)*1.05)||Math.hypot(x-100,z-748)<9)continue;L.push({x,y:.06,z,s,ry:a*3,c:pick(['#5a8a3a','#6b9a44','#4a7a36'])});}
  const m=24,P=[],I=[],C0=[];const ring=[[0,0],[.5,.0],[.93,.02],[1,.13],[1.01,.13]];ring.forEach(([r,y],j)=>{for(let i=0;i<=m;i++){const a=.12+i/m*(6.2832-.24);P.push(Math.cos(a)*r,y,Math.sin(a)*r);C0.push(j>2?.75:1,j>2?.45:1,j>2?.4:1);if(j&&i<m){const q=j*(m+1)+i;I.push(q-m-1,q-m,q,q-m,q+1,q);}}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C0,3));g.setIndex(I);g.computeVertexNormals();const q=inst(g,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide,flatShading:false,roughness:.5,surf:-1}),L,false);scene.add(q);
  const fl=[];for(let i=0;i<L.length;i+=4){const o=L[i];fl.push({x:o.x+o.s*.9,y:.2,z:o.z+o.s*.5,s:.2,ry:i,c:i%8?'#f4e6ec':'#e58ab0'});}const pt=[];for(let k=0;k<3;k++)for(let i=0;i<8;i++){const t=new THREE.SphereGeometry(1,6,5).scale(.22,.75,.10).translate(0,.7,0);t.rotateX(.25+k*.38);t.rotateY(i/8*6.283+k*.4);pt.push(t);}scene.add(inst(mergeSoft(pt),std('#ffffff',{flatShading:false}),fl,false));void C;}

/* ---------- light that finds its way through the leaves ---------- */
const h2=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s);};
function beams(scene,ctx,map){const n=GFX.lite?22:70,S=8,g=new THREE.PlaneGeometry(1,1,1,1).translate(0,.5,0),U={uSun:{value:new THREE.Vector3(0,1,0)},uK:{value:0},uT:WIND.t,uC:{value:new THREE.Color(1,.93,.72)}},m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U,
    vertexShader:'uniform vec3 uSun;varying vec2 vU;varying float vF,vS;void main(){vec3 c=instanceMatrix[3].xyz;float w=length(instanceMatrix[0].xyz);vS=c.x*.7+c.z;vU=vec2(position.x*2.,position.y);vec3 v=normalize(cameraPosition-c),r=normalize(cross(uSun,v));vec3 p=c+uSun*position.y*30.+r*position.x*w*(1.+.35*position.y);vF=smoothstep(3.,9.,distance(cameraPosition.xz,c.xz))*(1.-smoothstep(38.,62.,distance(cameraPosition.xz,c.xz)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform float uK,uT;uniform vec3 uC;varying vec2 vU;varying float vF,vS;void main(){float a=1.-abs(vU.x);a=a*a*(3.-2.*a);float s=.55+.45*sin(vU.x*9.+vS*5.+sin(uT*.25+vS)*1.6);float y=smoothstep(0.,.10,vU.y)*(1.-smoothstep(.45,1.,vU.y));gl_FragColor=vec4(uC*a*s*y*vF*uK*(.75+.25*sin(uT*.4+vS*3.)),1.);}'});
  const q=inst(g,m,Array.from({length:n},()=>({x:0,y:-99,z:0})),false);q.frustumCulled=false;q.receiveShadow=false;q.renderOrder=3;scene.add(q);const M=new THREE.Matrix4();let key='';
  ctx.upd.push((t,dt,pl,env,cam)=>{if(!cam)return;const el=env.dir.y,k=ss(.25,.6,el)*(1-ss(.985,1,el))*env.sun*(1-env.night);U.uSun.value.copy(env.dir);if(U.uSun.value.y<.3)U.uSun.value.y=.3;U.uSun.value.x+=.18;U.uSun.value.normalize();U.uK.value=.34*k;q.visible=k>.02;if(!q.visible)return;const a=Math.round(cam.position.x/S),b=Math.round(cam.position.z/S),kk=a+','+b;if(kk===key)return;key=kk;let c=0;const R=7;const L=[];for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)L.push([i*i+j*j,i,j]);L.sort((u,v)=>u[0]-v[0]);for(const [,i,j] of L){if(c>=n)break;const I=a+i,J=b+j;if(h2(I,J,21)>.42)continue;const x=(I+h2(I,J,22)-.5)*S,z=(J+h2(I,J,23)-.5)*S;if(map.dens(x,z)<.5)continue;const w=.7+1.9*h2(I,J,24);M.makeScale(w,1,w);M.setPosition(x,meshH(map,x,z)-.2,z);q.setMatrixAt(c++,M);}q.count=c;q.instanceMatrix.needsUpdate=true;});}
/* ---------- blue butterflies ---------- */
function butterflies(scene,ctx,map){const n=GFX.lite?6:18,w=new THREE.Shape();w.moveTo(0,.02);w.bezierCurveTo(.05,.16,.17,.17,.18,.09);w.bezierCurveTo(.18,.03,.12,.0,.10,-.01);w.bezierCurveTo(.15,-.05,.12,-.14,.06,-.12);w.bezierCurveTo(.03,-.11,.01,-.06,0,-.04);const g=new THREE.ShapeGeometry(w,5).rotateX(Math.PI/2);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.35});m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position.xz;');s.fragmentShader='varying vec2 vB;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float e=length(vB*vec2(1.,1.1));float k=smoothstep(.155,.115,e);diffuseColor.rgb=mix(vec3(.012,.010,.014),vec3(.02,.20,.95),k);if(!gl_FrontFacing)diffuseColor.rgb=vec3(.16,.10,.06);}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(gl_FrontFacing)totalEmissiveRadiance+=diffuseColor.rgb*.35;');};
  const q=inst(g,m,Array.from({length:n*2},()=>({x:0,y:-99,z:0})),false);q.frustumCulled=false;scene.add(q);const F=Array.from({length:n},(_,i)=>({x:0,y:-99,z:0,p:i*7.7,a:i}));const M=new THREE.Matrix4(),R=new THREE.Matrix4(),E=new THREE.Euler(0,0,0,'YXZ');
  ctx.upd.push((t,dt,pl,env)=>{const p=pl&&pl.pos;q.visible=!!p&&env.night<.5&&p.y-meshH(map,p.x,p.z)<25;if(!q.visible)return;F.forEach((f,i)=>{if(Math.hypot(f.x-p.x,f.z-p.z)>26||f.y<-50){const a=Math.random()*6.28,r=9+Math.random()*13;f.x=p.x+Math.cos(a)*r;f.z=p.z+Math.sin(a)*r;f.y=meshH(map,f.x,f.z)+1+Math.random()*2;}f.a+=Math.sin(t*1.7+f.p)*dt*3;const v=1.5+Math.sin(t*2.3+f.p)*.7;f.x+=Math.sin(f.a)*v*dt;f.z+=Math.cos(f.a)*v*dt;const g0=Math.max(0,meshH(map,f.x,f.z));f.y+=(g0+1.3+Math.sin(t*.6+f.p)*.9-f.y)*dt*1.4+Math.sin(t*11+f.p)*dt*.8;const w=Math.sin(t*13+f.p*3)*1.05+.25;for(const s of [0,1]){E.set(.15,f.a,(s?-1:1)*w);M.makeRotationFromEuler(E);if(s){R.makeScale(-1,1,1);M.multiply(R);}M.setPosition(f.x,f.y,f.z);q.setMatrixAt(i*2+s,M);}});q.instanceMatrix.needsUpdate=true;});}
