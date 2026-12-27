import {rest} from './slice.js?v=23';
import * as THREE from 'three';
import {GFX,LAYER,SKY,SEASON,WIND,std,ss,mix,fbm,inst,add,rbox,hipRoof,tiled,meshH,mergeSoft,merge} from './common.js?v=23';
import {fuse as bake,herd,rockGeo} from './nature.js?v=23';
import {ashlar,lime,concrete,boards,brick,rubble,copper,iron,gold,paint as coat,pane,arches,coach,steamer} from './landmarks.js?v=23';
import {church,carParts} from './maps.js?v=23';
import {traffic} from './common.js?v=23';
import {COLOURS} from './cars.js?v=23';
import {HG,ZW,AP,VD,PK,PA,LK,VILL,FARMS,rz,box,net,wet} from './zurich2.js?v=23';
// What stands on the new land around Zürich (the land itself: zurich2.js). Straight parts are collected in lists and drawn as copies of one box.
const V=new THREE.Vector3(),V2=new THREE.Vector3(),BOX=new THREE.BoxGeometry(1,1,1),own=s=>()=>(s=(s*16807)%2147483647)/2147483647;
class Kit{constructor(root,ctx){this.g=root;this.c=ctx;this.L={};this.w=ctx.walls3??=[];}
  b(k,x,y,z,sx,sy,sz,c='#ffffff',ry=0,rx=0,rz=0){(this.L[k]??=[]).push({x,y,z,sx,sy,sz,c,ry,rx,rz,order:'YXZ'});}
  solid(x,z,hw,hd,y0,y1,ry=0){this.w.push([x,z,hw,hd,ry,y0,y1]);}
  at(cx,cz,ry=0){const s=Math.sin(ry),c=Math.cos(ry),K=this;return {b(k,x,y,z,sx,sy,sz,q,r=0,rx=0,rz=0){K.b(k,cx+x*c+z*s,y,cz-x*s+z*c,sx,sy,sz,q,ry+r,rx,rz);},solid(x,z,hw,hd,y0,y1,r=0){K.solid(cx+x*c+z*s,cz-x*s+z*c,hw,hd,y0,y1,ry+r);}};}
  flush(M){for(const k in this.L){const q=k.split('-'),m=M[q[0]];if(!m)throw new Error('no material '+k);this.g.add(inst(BOX,m,this.L[k],q[1]!=='n'&&!(GFX.lite&&this.L[k].length>400)));}this.L={};}}
// glass fronts of offices: a grid of frames, rooms that are lit after dark, the sky in the panes
function office(night,c,fh,y0,o={}){const m=pane({emissive:0xffcf95,emissiveIntensity:0,...o});m.color.set(c);const prev=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);s.uniforms.uKh=SKY.hor;s.uniforms.uKt=SKY.top;s.fragmentShader='uniform vec3 uKh,uKt;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz);float u=dot(vWQ.xz,vec2(-nw.z,nw.x));vec2 q=vec2(u/1.5,(vWQ.y-${y0.toFixed(2)})/${fh.toFixed(2)}),w=fwidth(q),f=abs(fract(q)-.5);float a=1.-smoothstep(.25,.8,max(w.x,w.y)),ml=max(smoothstep(.45-w.x,.475,f.x),smoothstep(.46-w.y,.48,f.y))*a;
    vec2 id=floor(q/vec2(3.,1.));float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);totalEmissiveRadiance*=step(.52,h)*(.5+.6*fract(h*17.))*(1.-ml);diffuseColor.rgb*=(.75+.5*fract(h*31.))*(1.-.65*ml);
    vec3 v=normalize(vViewPosition);float fr=.07+.55*pow(1.-abs(dot(normal,v)),3.);totalEmissiveRadiance+=mix(uKh,uKt,.5)*fr*(1.-ml)*step(abs(nw.y),.5);}`);};m.customProgramCacheKey=()=>'office'+fh+y0+c+(GFX.lite?'l':'');night.push(k=>{m.emissiveIntensity=k*.9;});return m;}
let M_=null;const mats=(night,extra={})=>({...(M_={wall:std('#ffffff',{span:2.8,grain:.55,bump:.5}),conc:concrete('#ffffff'),metal:iron('#ffffff'),brick:brick('#ffffff'),wood:boards('#ffffff'),stone:ashlar('#ffffff'),dry:std('#ffffff',{dry:true,surf:-1,roughness:.8}),coat:coat('#ffffff'),dark:pane(),clear:new THREE.MeshStandardMaterial({color:0xbfd4d8,roughness:.1,metalness:.1,transparent:true,opacity:.28,depthWrite:false}),rust:std('#ffffff',{steel:2})}),...extra});
// a house of storeys: a body of glass, a band of wall at every floor, piers on all four sides, a flat roof with its plant rooms
function block(F,o){const {x=0,z=0,y,w,d,h,fh=3.4,wall='#cfcac0',roof='#83807a',pier=4.2,gl='gl',k='wall',sp=1.15,gc='#ffffff',top=1}=o,n=Math.max(1,Math.round(h/fh)),f=h/n;
  F.b(gl,x,y+h/2-.6,z,w-.5,h+1.2,d-.5,gc);for(let i=0;i<=n;i++)F.b(k,x,y+i*f,z,w,i?sp:.9,d,wall);
  if(pier){const a=Math.max(2,Math.round(w/pier)),b=Math.max(2,Math.round(d/pier));for(let i=0;i<=a;i++)F.b(k,x-w/2+.2+(w-.4)*i/a,y+h/2,z,.34,h,d+.06,wall);for(let i=0;i<=b;i++)F.b(k,x,y+h/2,z-d/2+.2+(d-.4)*i/b,w+.06,h,.34,wall);}
  F.b('conc',x,y+h+sp/2+.02,z,w-.9,.1,d-.9,roof);if(top){F.b('metal',x+w*.18,y+h+sp/2+1.1,z-d*.12,Math.min(7,w*.32),2.2,Math.min(6,d*.4),'#9a9d9f');F.b('conc',x-w*.24,y+h+sp/2+.9,z+d*.1,Math.min(5,w*.22),1.8,Math.min(5,d*.3),'#a8a49b');}
  F.solid(x,z,w/2,d/2,y-3,y+h+sp/2);}
const far=(upd,g,x,z,r)=>upd.push((t,dt,pl,env,cam)=>{if(cam)g.visible=Math.hypot(cam.position.x-x,cam.position.z-z)<r;});
const close=(cam,x,z,r)=>cam&&Math.hypot(cam.position.x-x,cam.position.z-z)<r;

/* =====================================================================
   The campus on the Hönggerberg
   ===================================================================== */
async function campus(scene,ctx,map){const {upd,night,park}=ctx,[cx,cz,Y]=HG,g=new THREE.Group(),n=new THREE.Group();scene.add(g,n);far(upd,n,cx+50,cz-40,GFX.lite?260:480);
  const K=new Kit(g,ctx),S=new Kit(n,ctx),M=mats(night,{gl:office(night,'#26313a',3.6,Y),bz:std('#ffffff',{span:3.2,grain:.4,bump:.3,roughness:.6,metalness:.25})}),F=K.at(0,0);
  // civil engineering: a long bronze-coloured house along the road with three wings behind it
  const br={k:'bz',wall:'#8a6240',sp:1.55,fh:3.9,pier:2.6,gc:'#cfd6da'};block(F,{...br,x:-1545,z:-570,y:Y,w:22,d:138,h:19.5});for(const [z,h] of [[-622,15.6],[-572,19.5],[-518,15.6]]){block(F,{...br,x:-1577,z,y:Y,w:42,d:17,h});}
  F.b('conc',-1532.6,Y+4.4,-560,4.4,.5,30,'#b9b2a4');for(let i=0;i<6;i++)F.b('conc',-1530.9,Y+2.1,-573+i*5.2,.5,4.4,.5,'#a9a295');F.b('dark',-1533.9,Y+2,-560,.4,3.6,9);
  await rest();
  // chemistry: a spine with five fingers
  const ch={wall:'#c3c6c6',sp:1.2,fh:3.6,pier:3.4,gc:'#e6f0f2'};block(F,{...ch,x:-1346,z:-560,y:Y,w:14,d:150,h:18,pier:5});for(let i=0;i<5;i++){const z=-624+i*32;block(F,{...ch,x:-1376,z,y:Y,w:46,d:15,h:21.6});F.b('metal',-1400.4,Y+12,z,3.2,25,6,i%2?'#a03a30':'#8f9698');F.b('clear-n',-1378,Y+24.4,z,18,4,9);}
  // the slab tower and lower houses round it
  block(F,{x:-1440,z:-478,y:Y,w:40,d:17,h:54,wall:'#c1bbad',fh:3.6,sp:1.3,pier:3.2});F.b('conc',-1417.6,Y+29,-478,5,60,9,'#aaa497');F.b('metal',-1452,Y+60,-478,.3,9,.3,'#c9cbcc');block(F,{x:-1440,z:-452,y:Y,w:58,d:16,h:7.2,wall:'#a89f8f',pier:3.6});
  block(F,{x:-1596,z:-464,y:Y,w:44,d:18,h:14.4,wall:'#b4513c',k:'brick',pier:3});block(F,{x:-1562,z:-668,y:Y,w:52,d:16,h:18,wall:'#d5cdbb',pier:3.2});block(F,{x:-1625,z:-560,y:Y,w:16,d:60,h:18,wall:'#cdbf9f',pier:3.2,top:0});
  await rest();
  // the square: slabs, benches, a pavilion, bicycles, flags; the bus stop
  F.b('conc-n',-1448,Y+.02,-560,64,.12,54,'#b5afa2');for(let i=0;i<4;i++)for(let j=0;j<3;j++)S.b('conc',-1470+i*14,Y+.28,-578+j*17,2.6,.5,2.6,'#a39d91');for(let i=0;i<5;i++){S.b('wood',-1463+i*14-(i>3?6:0),Y+.55,-552,.6,.12,3,'#a07850');S.b('metal',-1463+i*14-(i>3?6:0),Y+.28,-552,.5,.5,2.4,'#4a4f55');}
  block(F,{x:-1424,z:-556,y:Y,w:12,d:26,h:4.2,fh:4.2,wall:'#8c8f90',pier:3,sp:.6,top:0});F.b('coat',-1431,Y+3.6,-556,3,.16,24,'#c7362b');
  const bx=-1492.4;for(const z of [-565,-558,-551])S.b('metal',bx+.9,Y+1.4,z,.14,2.8,.14,'#54595f');S.b('coat',bx,Y+2.85,-558,2.6,.16,16,'#3a4148');S.b('clear-n',bx+.95,Y+1.5,-558,.05,2,14.4);S.b('wood',bx+.4,Y+.55,-558,.55,.1,9,'#a07850');S.b('coat',bx-1.6,Y+1.7,-549,.08,3.4,.08,'#54595f');S.b('coat',bx-1.6,Y+3,-549,.08,.8,.8,'#f2c84b');K.solid(bx+.9,-558,.12,7.3,Y,Y+2.9);
  (ctx.park??=[]).push(['bus',-1495.7,-538,0,'#1f5aa0'],['bike',-1476,-548,.4,'#3a9a6a'],['bike',-1474.6,-548.3,.5,'#d9453a'],['sedan',-1518,-470,1.57,'#8f979c'],['van',-1518,-476,1.57,'#e4e2dc'],['suv',-1518,-482,1.57,'#2b3340']);
  for(let i=0;i<7;i++){S.b('metal',-1477+i*1.1,Y+.45,-545.6,.05,.9,.7,'#8a9096');}
  await rest();await testHall(ctx,K,S,n,upd,Y);await rest();await tunnel(g,K,upd,Y);K.flush(M);await rest();S.flush(M);await rest();}
// the structures laboratory: one walks in at the west end, onto the strong floor
async function testHall(ctx,K,S,n,upd,Y){const X=-1440,Z=-642,F=K.at(X,Z),N=S.at(X,Z),L=56,W=30,H=15,y=Y+.16;
  F.b('conc-n',0,Y+.02,0,L+2,.28,W+2,'#a9a69f');F.b('conc-n',-31,Y,0,8,.24,10,'#a9a69f');
  for(const e of [-1,1]){F.b('conc',0,Y+1.6,e*W/2,L,3.4,.5,'#b9b5ab');F.b('clear-n',0,Y+6.2,e*W/2,L-.6,6,.14);F.b('coat-n',0,Y+12,e*W/2,L,6,.35,'#8d969b');F.solid(0,e*W/2,L/2,.28,Y-1,Y+H);for(let i=0;i<=8;i++){F.b('metal',-L/2+.3+i*(L-.6)/8,Y+H/2,e*(W/2-.45),.4,H,.7,'#c9ccce');}for(const q of [3.3,9.1])F.b('metal',0,Y+q,e*W/2,L,.2,.4,'#6d747a');F.b('metal',0,Y+10.6,e*(W/2-1.2),L-1,.5,.4,'#c9a227');}
  F.b('coat-n',L/2,Y+H/2,0,.4,H,W,'#8d969b');F.solid(L/2,0,.28,W/2,Y-1,Y+H);
  // the west front: a gate 10 m wide that stands open, its two leaves slid aside
  for(const e of [-1,1]){F.b('coat-n',-L/2,Y+H/2,e*(W/4+2.5),.4,H,W/2-5,'#8d969b');F.solid(-L/2,e*(W/4+2.5),.28,W/4-2.5,Y-1,Y+H);F.b('coat',-L/2-.45,Y+4.2,e*7.7,.2,8.2,5.2,'#d9a62e');for(let i=0;i<3;i++)F.b('dark',-L/2-.58,Y+5.6,e*7.7-1.5+i*1.5,.08,1.6,1);}F.b('coat-n',-L/2,Y+11.8,0,.4,6.6,10.2,'#8d969b');F.b('metal',-L/2-.45,Y+8.5,0,.3,.3,22,'#4a4f55');
  F.solid(0,0,L/2,W/2,Y+H,Y+H+.7);for(let i=0;i<8;i++)F.b(i%2?'clear-n':'coat-n',-L/2+3.5+i*7,Y+H+.35,0,7,.3,W+.8,'#a4abaf');for(let i=0;i<=8;i++){const x=-L/2+.3+i*(L-.6)/8;F.b('metal-n',x,Y+H-.1,0,.3,.35,W,'#c9ccce');F.b('metal-n',x,Y+H-1.7,0,.2,.2,W,'#c9ccce');for(let j=0;j<10;j++)N.b('metal-n',x,Y+H-.9,-W/2+1.5+j*3,.12,1.9,.12,'#c9ccce',0,j%2?.85:-.85);}
  await rest();
  // strong floor with its rows of anchor holes
  N.b('conc-n',-2,y+.12,0,36,.24,14,'#8f8c86');K.solid(X-2,Z,18,7,Y-1,y+.24);for(let i=0;i<(GFX.lite?18:36);i++)for(let j=0;j<14;j+=GFX.lite?2:1)N.b('dry-n',-19.5+i*(GFX.lite?2:1),y+.245,-6.5+j,.13,.02,.13,'#2a2b2c');
  const f=y+.24,yb=f+1.75,blue='#2c5f94',yel='#d9a62e';
  // reaction frame: four columns, two heads, the press between them
  for(const e of [-1,1])for(const q of [-.55,.55]){N.b('coat',q,f+3.2,e*2.4,.34,6.4,.4,blue);N.b('coat',q,f+.12,e*2.4,.8,.24,1.2,blue);}for(const q of [-.55,.55])N.b('coat',q,f+5.7,0,.34,.8,5.4,blue);for(const e of [-1,1]){const a=N;a.b('coat',0,f+3.4,e*2.4,1.5,.2,.2,blue);a.b('coat',0,f+1,e*2.4,1.5,.2,.2,blue);K.solid(X,Z+e*2.4,.8,.3,f,f+6.4);}
  N.b('coat',0,f+5.25,0,1.5,.3,1.1,blue);for(const e of [-1,1]){N.b('conc',e*4.7,f+.6,0,1,1.2,1.5,'#b5b0a5');N.b('metal',e*4.7,f+1.3,0,.24,.2,.9,'#d3d6d8');K.solid(X+e*4.7,Z,.5,.75,f,f+1.3);}K.solid(X,Z,5.2,.3,f+1.1,f+2.2);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(10.6,.72,.46,40,1,1),concrete('#c4c0b6'));beam.position.set(X,yb,Z);beam.castShadow=beam.receiveShadow=true;n.add(beam);const P=beam.geometry.attributes.position,B0=P.array.slice(),sag=x=>{const u=Math.min(1.15,Math.abs(x)/4.7);return 1-1.5*u*u+.5*u*u*u;};
  const press=new THREE.Group();press.position.set(X,0,Z);n.add(press);const rod=add(press,new THREE.CylinderGeometry(.14,.14,2.4,14),coat('#e8eaec',{metalness:.6}),0,f+4,0),cell=add(press,new THREE.CylinderGeometry(.24,.24,.36,14),coat(yel),0,f+2.8,0),spr=add(press,rbox(3,.3,.36,.03,1),coat(blue),0,f+2.45,0),roll=[-1.2,1.2].map(x=>add(press,new THREE.CylinderGeometry(.09,.09,.5,10).rotateX(Math.PI/2),coat('#d3d6d8'),x,f+2.2,0));add(press,new THREE.CylinderGeometry(.34,.34,1.5,16),coat('#c7362b'),0,f+4.6,0);
  const ck=Array.from({length:9},(_,i)=>{const m=add(n,new THREE.BoxGeometry(.03,.5,.475),std('#2b2a28',{dry:true,surf:-1}),X-1.8+i*.45,yb,Z);m.castShadow=false;return m;}),gau=Array.from({length:7},(_,i)=>add(n,new THREE.BoxGeometry(.12,.08,.08),coat('#e8762d'),X-3.6+i*1.2,yb,Z+.27));
  // the screen beside the press draws load against deflection while the test runs
  N.b('metal',-3.4,f+.75,4.4,1.8,.08,.9,'#54595f');N.b('metal',-3.4,f+.35,4.4,1.5,.7,.7,'#7c8187');const sc=add(n,new THREE.BoxGeometry(1.5,.95,.06),std('#0d1a22',{dry:true,surf:-1,emissive:0x0a2a35,emissiveIntensity:1}),X-3.4,f+1.4,Z+4.5,Math.PI);sc.castShadow=false;const CN=60,cp=new Float32Array(CN*3),cg=new THREE.BufferGeometry();for(let i=0;i<CN;i++){const u=i/(CN-1);cp.set([X-3.4+.62-u*1.24,f+1.02+.74*Math.min(u*2.3,.72+.22*(u-.31)),Z+4.46],i*3);}cg.setAttribute('position',new THREE.BufferAttribute(cp,3));const cl=new THREE.Line(cg,new THREE.LineBasicMaterial({color:0x6fe0b0}));n.add(cl);
  upd.push((t,dt,pl,env,cam)=>{if(!close(cam,X,Z,160))return;const q=(t*.045)%1,k=q<.62?Math.pow(q/.62,1.15):q<.7?1:Math.max(0,1-(q-.7)/.06)+.06*Math.sin((q-.76)*160)*Math.exp(-Math.max(0,q-.76)*45)*(q>.76?1:0),d=.42*k;for(let i=0;i<P.count;i++)P.array[i*3+1]=B0[i*3+1]-d*sag(B0[i*3]);P.needsUpdate=true;const y1=yb+.36-d*sag(1.2);roll.forEach(r=>{r.position.y=y1+.09;});spr.position.y=y1+.33;cell.position.y=y1+.66;rod.position.y=y1+2.04;
    ck.forEach((c,i)=>{const x=-1.8+i*.45,h=Math.max(.001,k*(1-Math.abs(i-4)*.13));c.scale.set(.4+k,h,1);c.position.y=yb-.355-d*sag(x)+.25*h;});gau.forEach((c,i)=>{c.position.y=yb-d*sag(-3.6+i*1.2);});cg.setDrawRange(0,Math.max(2,Math.round(CN*(q<.7?k:1))));});
  await rest();
  // the crane under the roof
  const cr=new THREE.Group(),yl=coat(yel);cr.position.set(X,Y+11.1,Z);n.add(cr);const br=new THREE.Group();for(const e of [-1,1]){add(br,new THREE.BoxGeometry(.4,.9,W-2.2),yl,e*.9,0,0);add(br,new THREE.BoxGeometry(2.6,.4,.5),iron('#3a3f47'),0,-.35,e*(W/2-1.2));}bake(br);cr.add(br);const tr=new THREE.Group();add(tr,rbox(2.4,.5,1.5,.05,1),coat('#c7362b'),0,.7,0);add(tr,new THREE.CylinderGeometry(.3,.3,1.4,12).rotateZ(Math.PI/2),iron(),0,1.1,0);for(const e of [-.12,.12])add(tr,new THREE.CylinderGeometry(.02,.02,4.4,5),iron(),e,-1.6,0);add(tr,rbox(.5,.6,.3,.04,1),yl,0,-3.9,0);add(tr,new THREE.TorusGeometry(.2,.06,6,14,4.4),iron(),0,-4.4,0);bake(tr);cr.add(tr);
  upd.push((t,dt,pl,env,cam)=>{if(!close(cam,X,Z,200))return;cr.position.x=X+12+Math.sin(t*.07)*10;tr.position.z=Math.sin(t*.11+1)*8;});
  // specimens waiting by the walls: steel sections, cages of bars, cubes, a slab with its load
  for(let i=0;i<5;i++){N.b('metal',12+i*.7,y+.3,-10,.4,.06,7,'#8a4f38');N.b('metal',12+i*.7,y+.55,-10,.06,.5,7,'#8a4f38');N.b('metal',12+i*.7,y+.8,-10,.4,.06,7,'#8a4f38');}for(let i=0;i<14;i++)N.b('conc',-12+(i%7)*.7,y+.3+(i>6?.5:0),11,.5,.5,.5,'#bdb9af');for(let i=0;i<8;i++){N.b('metal',18,y+.5+(i%2)*.7,8+(i>>1)*.24,6,.05,.05,'#7a4a36');}for(let i=0;i<12;i++)N.b('metal',15.2+i*.5,y+.85,8.36,.04,.8,.8,'#7a4a36');
  N.b('conc',17,y+1.4,0,6,.4,4.5,'#c9c4b8');for(const [a,b] of [[-2.6,-1.9],[2.6,-1.9],[-2.6,1.9],[2.6,1.9]])N.b('metal',17+a,y+.6,b,.3,1.2,.3,blue);for(let i=0;i<4;i++)N.b('conc',16+(i%2)*1.6,y+1.95,-.8+(i>>1)*1.6,1,.7,1,'#a8a39a');K.solid(X+17,Z,3,2.25,Y,y+1.6);K.solid(X+13.4,Z-10,1.8,3.5,Y,y+.8);K.solid(X+18,Z+8.4,3,.6,Y,y+1.2);
}
// the wind tunnel behind the hall: funnel, glass section with a model bridge in it, fan
async function tunnel(g,K,upd,Y){const X=-1398,Z=-652,F=K.at(X,Z),t0=new THREE.Group(),wh=coat('#e3e5e4'),y=Y+4.4;t0.position.set(X,y,Z);g.add(t0);const cone=(a,b,l,z)=>add(t0,new THREE.CylinderGeometry(a,b,l,24,1,true).rotateX(Math.PI/2),coat('#d9dcdb',{side:THREE.DoubleSide}),0,0,z);cone(2.1,4,7,11);cone(2.1,2.1,3,6);cone(3.4,2.1,11,-7);for(const [z,r] of [[14.5,4],[7.5,2.12],[4.5,2.12],[-1.5,2.12],[-12.5,3.4]])add(t0,new THREE.TorusGeometry(r,.16,8,28),coat('#2c5f94'),0,0,z);
  F.b('clear-n',0,y,1.5,3.4,3.2,6);F.b('coat',0,y,1.5,3,.08,1.1,'#c7362b');for(const [z,h] of [[11,1],[4.5,2.4],[-1.5,2.4],[-11,1.2]])for(const e of [-1,1])F.b('metal',e*1.6,Y+h/2,z,.3,h+.6,.3,'#54595f');F.solid(0,.5,3.6,14,Y-1,Y+7);add(t0,new THREE.CylinderGeometry(3.5,3.5,2.2,28,1,true).rotateX(Math.PI/2),coat('#2c5f94',{side:THREE.DoubleSide}),0,0,-13.4);bake(t0);
  const fan=new THREE.Group();for(let i=0;i<7;i++){const a=new THREE.Group();a.rotation.z=i/7*6.2832;const q=add(a,new THREE.BoxGeometry(.75,2.9,.08),coat('#4a5056'),0,1.75,0);q.rotation.y=.6;fan.add(a);}add(fan,new THREE.SphereGeometry(.6,14,10),coat('#d9a62e'),0,0,0);fan.position.set(X,y,Z-13.4);bake(fan);g.add(fan);upd.push((t,dt,pl,env,cam)=>{if(close(cam,X,Z,400))fan.rotation.z+=dt*(3+Math.sin(t*.2)*2);});}

/* =====================================================================
   Zürich West
   ===================================================================== */
async function west(scene,ctx,map){const {upd,night}=ctx,Y=ZW[2],g=new THREE.Group();scene.add(g);const K=new Kit(g,ctx),F=K.at(0,0),M=mats(night,{gl:office(night,'#2a3238',3.5,Y),gt:office(night,'#1f5a50',3.7,Y,{envMapIntensity:1.7})}),D=own(4711);
  // the green tower: three prisms, each one wider than the one it stands on
  {const X=-1358,Z=-96,prism=(w,d,c,h)=>{const s=new THREE.Shape();s.moveTo(-w/2+c,-d/2);s.lineTo(w/2-c*.6,-d/2);s.lineTo(w/2,-d/2+c*.8);s.lineTo(w/2,d/2-c);s.lineTo(w/2-c,d/2);s.lineTo(-w/2+c*.7,d/2);s.lineTo(-w/2,d/2-c*.6);s.lineTo(-w/2,-d/2+c);s.lineTo(-w/2+c,-d/2);return new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2);},T=new THREE.Group();T.position.set(X,Y,Z);g.add(T);
    let y=0;for(const [w,d,h,ox] of [[27,21,33.3,0],[31,24,37,1.2],[35,27,40.7,2.6]]){const m=new THREE.Mesh(prism(w,d,6,h),M.gt);m.position.set(ox,y,0);m.castShadow=m.receiveShadow=true;T.add(m);const n=Math.round(h/3.7),pl=prism(w+.3,d+.3,6,.34),L=[];for(let i=0;i<=n;i++)L.push({x:X+ox,y:Y+y+i*3.7-.17,z:Z,c:'#39776a'});g.add(inst(pl,coat('#ffffff'),L));K.solid(X+ox,Z,w/2-1,d/2-1,Y+y-(y?0:3),Y+y+h);y+=h;}
    F.b('metal',X+2.6,Y+y+1.6,Z,14,3,10,'#8a9698');F.b('metal',X-4,Y+y+6,Z+3,.25,12,.25,'#c9cbcc');F.b('conc',X,Y+.1,Z,40,.3,34,'#a9a59b');}
  await rest();
  // the railway viaduct with shops in its arches
  {const Z=52,X0=-1552,X1=-1288,sp=11,n=Math.round((X1-X0)/sp),h=9.4,st=ashlar('#b3a88f',{span:2.2}),s=new THREE.Shape();s.moveTo(-sp/2,0);s.lineTo(-sp/2+1.25,0);s.lineTo(-sp/2+1.25,4);for(let i=0;i<=12;i++){const a=Math.PI-i/12*Math.PI;s.lineTo(Math.cos(a)*4.25,4+Math.sin(a)*3.9);}s.lineTo(sp/2-1.25,0);s.lineTo(sp/2,0);s.lineTo(sp/2,h);s.lineTo(-sp/2,h);const L=[],A=[],fr=[],cols=['#c7362b','#2f6fb3','#e2b13c','#3a9a6a','#8d5a3a'];for(let i=0;i<n;i++){const x=X0+(i+.5)*sp,street=Math.abs(x+1420)<6;L.push({x,y:Y-.2,z:Z-3.6});K.solid(x-sp/2,Z,1.25,3.6,Y-2,Y+h);if(!street){A.push(x);F.b('gs',x,Y+3.6,Z,8.6,7.4,5.6);F.b('metal',x,Y+3.4,Z,.16,7,5.8,'#30353a');F.b('metal',x,Y+4.1,Z,8.5,.2,5.8,'#30353a');F.b('coat',x,Y+3.4,Z-3.9,5.6,.12,1.6,cols[i%5],0,.22);if(i%3===0)F.b('wood',x+2,Y+.5,Z-5,2.4,.9,1.1,'#a07850');K.solid(x,Z,4.3,2.8,Y-1,Y+7);}K.solid(x,Z,sp/2,3.6,Y+7.8,Y+h);}
    M.gs=office(night,'#33383a',3.8,Y);const ga=new THREE.ExtrudeGeometry(s,{depth:7.2,bevelEnabled:false});g.add(inst(ga,st,L));F.b('stone',(X0+X1)/2,Y+h+.05,Z,X1-X0+.6,.4,7.9,'#c9bfa8');for(const e of [-1,1]){F.b('stone',(X0+X1)/2,Y+h+.65,Z+e*3.6,X1-X0,.9,.35,'#b9ae96');for(const r of [-.72,.72])F.b('metal-n',(X0+X1)/2,Y+h+.42,Z+e*1.75+r,X1-X0,.12,.08,'#8a8f94');}for(const [x,e] of [[X0,-1],[X1,1]]){F.b('stone',x+e*5,Y+h/2-2.4,Z,10.6,h+5.2,8.2,'#ab9f87');K.solid(x+e*5,Z,5.3,4.1,Y-6,Y+h);}for(let i=0;i<8;i++){F.b('metal',X0+16+i*33,Y+h+3.4,Z-3.2,.2,6.4,.2,'#5d6469');F.b('metal',X0+16+i*33,Y+h+6.2,Z,.12,.12,6.6,'#5d6469');}
    const cars=[];for(let i=0;i<4;i++){const c=new THREE.Group();coach(c,15,2.8,3.4,'#b81f2c',{low:'#eceae3',ends:i%3?0:1,arm:i===1,roof:'#7d8288'});c.rotation.y=Math.PI/2;g.add(bake(c));cars.push(c);ctx.hulls.push({o:c,s:[1.42,7.5,3.6]});if(i<2)ctx.rides.push({k:'train',o:c,seat:[0,1.8,0],r:9,out:4});}
    upd.push(t=>{const q=(t*.02)%2,u=ss(.03,.97,q<1?q:2-q),x=mix(X0+34,X1-34,u);cars.forEach((c,i)=>c.position.set(x+(i-1.5)*15.4,Y+h+.48,Z-1.75));});}
  await rest();
  // stacked containers with a stair up their side
  {const X=-1462,Z=-78,R=['#8a4a30','#7a4530','#96583a','#6b4636','#a0653f','#7d5a48'];let q=0;for(let i=0;i<9;i++){const c=i<2?4:i<4?3:2;for(let a=0;a<c;a++)F.b('rust',X+(a-(c-1)/2)*2.5*(i%2?1:1),Y+1.32+i*2.62,Z,2.44,2.58,6.1,R[(q+++i)%6]);if(i>1)F.b('dark',X,Y+1.4+i*2.62,Z-3.06,1.7,1.7,.08);F.b('metal',X+(c/2)*2.5+.75,Y+i*2.62+.1,Z,1.4,.1,5.4,'#4a4f55');F.b('metal',X+(c/2)*2.5+.75,Y+i*2.62+1.4,Z,1.1,.12,5.8,'#4a4f55',0,(i%2?1:-1)*.46);}F.b('metal',X,Y+24.7,Z,5.2,.12,6.3,'#3a3f47');for(const e of [-1,1])F.b('metal',X,Y+25.6,Z+e*3.1,5.2,.06,.06,'#c9cbcc');K.solid(X,Z,5,3.05,Y-1,Y+5.2);K.solid(X,Z,3.8,3.05,Y+5.2,Y+10.5);K.solid(X,Z,2.5,3.05,Y+10.5,Y+24);}
  // the hall where ships for the lakes were built: brick, saw-tooth roof with north light, a glass box on top
  {const X=-1500,Z=-104,w=64,d=34;F.b('brick',X,Y+6,Z,w,12.4,d,'#a86a4c');for(const [y,h] of [[.5,1.2],[11.9,.6]])F.b('stone',X,Y+y,Z,w+.4,h,d+.4,'#b9ae98');for(let i=0;i<13;i++)for(const e of [-1,1]){F.b('gs',X-w/2+4+i*4.7,Y+6,Z+e*d/2,3,7.6,.3);F.b('brick',X-w/2+1.7+i*4.7,Y+6,Z+e*d/2,.7,12,.7,'#96583f');}for(let i=0;i<6;i++){F.b('metal',X-w/2+5.8+i*10.5,Y+14.1,Z,10.8,.25,d,'#6d7276',0,0,-.38);F.b('gs',X-w/2+.8+i*10.5+(10.2),Y+14,Z,.2,4,d-.4);}F.b('gs',X+14,Y+18.6,Z,16,6,20);F.b('metal',X+14,Y+21.8,Z,17,.4,21,'#54595f');K.solid(X,Z,w/2,d/2,Y-1,Y+13);}
  await rest();
  // new blocks on a grid of streets
  const B=[[-1392,-18,34,24,24,'#d8d2c4'],[-1340,-12,40,26,31,'#b9b2a6'],[-1310,-90,26,40,24,'#8f8a80'],[-1452,-14,36,22,28,'#e0dccf'],[-1500,-12,38,24,21,'#a9583f','brick'],[-1536,-90,14,56,28,'#c7c3b9'],[-1384,86,40,26,24.5,'#c9b99a'],[-1330,88,44,24,21,'#d8d2c4'],[-1460,88,44,26,28,'#9aa0a3'],[-1512,92,36,24,17.5,'#a9583f','brick'],[-1390,16,30,16,17.5,'#a3a8a6'],[-1475,-215,60,24,28,'#c4beb2'],[-1395,-216,50,22,24.5,'#d8d2c4'],[-1326,-214,46,24,35,'#7f8a8c'],[-1405,-120,28,26,21,'#b0653f','brick']];
  for(const [x,z,w,d,h,c,k] of B)block(F,{x,z,y:Y,w,d,h,wall:c,k:k||'wall',fh:3.5,pier:2.8+D()*2,sp:.9+D()*.7});F.b('coat-n',-1420,Y+.06,-13,3,.06,40,'#c94f3a');
  // the long road bridge, up and down again, over the parked trains
  const lite=GFX.lite;for(let i=0;i<4;i++){const c=new THREE.Group();for(let k=0;k<3;k++)coach(c,18,2.8,3.4,i%2?'#e4e2dc':'#1f5aa0',{z:(k-1)*18.6,low:i%2?'#b81f2c':'#eceae3',ends:k===1?0:1});c.rotation.y=Math.PI/2;c.position.set(-1370+i*26-40,Y+.1,-196+i*4.6);if(i<2||!lite){g.add(bake(c));K.solid(c.position.x,c.position.z,28,1.4,Y,Y+3.4);}F.b('dry-n',-1420,Y+.05,-196+i*4.6,210,.1,2.6,'#6e675e');}
  {const Z=-160,hw=5.2,top=8.6,f=x=>top*ss(-1558,-1490,x)*ss(-1288,-1356,x),N=46,x0=-1562,x1=-1284,dx=(x1-x0)/N;for(let i=0;i<N;i++){const a=x0+i*dx,b=a+dx,ya=Y+f(a),yb=Y+f(b),r=Math.atan2(yb-ya,dx),m=(ya+yb)/2;F.b('conc',(a+b)/2,m-.35,Z,dx/Math.cos(r)+.06,.9,hw*2,'#a8a49b',0,0,r);F.b('dry-n',(a+b)/2,m+.12,Z,dx/Math.cos(r)+.04,.06,hw*2-1.8,'#55565a',0,0,r);for(const e of [-1,1]){F.b('conc',(a+b)/2,m+.55,Z+e*(hw-.2),dx/Math.cos(r)+.06,1,.32,'#c2beb4',0,0,r);K.solid((a+b)/2,Z+e*(hw-.2),dx/2,.2,m-.6,m+1.05);}if(m>Y+3.4&&i%4===1)for(const e of [-1,1]){F.b('conc',a,(Y+m)/2-.4,Z+e*2.6,1.1,m-Y-.4,1.3,'#9d998f');K.solid(a,Z+e*2.6,.55,.65,Y-1,m-1);}if(m>Y+3)K.solid((a+b)/2,Z,dx/2,hw,m-.8,m-.05);if(i%6===3)F.b('metal',a,m+3.6,Z+hw-.3,.14,6.4,.14,'#5d6469');}
    ctx.plat.push({seg:[x0,Z,x1,Z],w:hw*2-.8,yf:x=>Y+f(x)+.15,road:true});}
  K.flush(M);(ctx.park).push(['taxi',-1436,-34.4,1.57,'#f2c84b'],['super',-1368,-76,0,'#2f6b5a'],['moto',-1450,-70,.6,'#1d2230'],['bike',-1456,-70,.3,'#e2b13c']);await rest();}

export async function farBuild(scene,ctx,map,curves){ctx.hulls??=[];await campus(scene,ctx,map);await rest();await west(scene,ctx,map);await rest();}
