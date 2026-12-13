import * as THREE from 'three';
import {std,rnd,reseed,ss,mix,fbm,ridge,ellipse,polyDist,nearAny,inst,setInst,add,terrainMesh,waterMesh,trees,clouds,stars,houses,bunting,smoke,herd,birds,sway,WIND} from './common.js';

const FLAGS=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
function church(scene,map,x,z,ry,spire){const g=new THREE.Group();g.position.set(x,map.height(x,z)-.4,z);g.rotation.y=ry;
  add(g,new THREE.BoxGeometry(6,6,12),std('#f2eee6'),0,3,0);const r=add(g,new THREE.ConeGeometry(4.4,3,4),std('#8f5a45'),0,7.4,0,Math.PI/4);r.scale.set(.75,1,1.45);
  add(g,new THREE.BoxGeometry(3,13,3),std('#f2eee6'),0,6.5,-6.5);add(g,new THREE.ConeGeometry(2.1,6,4),std(spire||'#4e7d6e'),0,16,-6.5,Math.PI/4);scene.add(g);return g;}
function village(map,list,cx,cz,n,R,style){
  for(let k=0;k<n*12&&n>0;k++){const a=rnd()*6.28,d=6+rnd()*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,h=map.height(x,z);
    if(h<1.5||map.water(x,z))continue;const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;if(sl>.6)continue;
    if(list.some(b=>Math.hypot(b.x-x,b.z-z)<7.5))continue;n--;list.push(style(x,z,3.4+rnd()*1.8));}
}
const chalet=(x,z,w)=>({x,z,w,d:w*1.25,h:4+rnd()*2.6,ry:rnd()*6.28,body:['#efe7d8','#e8dcc6','#d9c3a0','#f3eee4','#c9a77c'][rnd()*5|0],roof:['#a8513b','#94493a','#6b4a3a','#7d7f86'][rnd()*4|0]});
const nepali=(x,z,w)=>({x,z,w,d:w*1.05,h:3.6+rnd()*5,ry:rnd()*.6,flat:rnd()<.8,body:['#e8a0a0','#9cc4e4','#f1d27a','#f4efe6','#b6d7a8','#e6b17e','#f4efe6','#d6c1e8'][rnd()*8|0],roof:['#9e4a37','#4f6fa8'][rnd()*2|0]});

/* =====================================================================
   ZÜRICH and around: city, lake to Rapperswil, Uetliberg, Rhine Falls, Alps
   ===================================================================== */
const zRiver=z=>-3+(z-25)*.35+Math.sin(z*.03)*6;
const LAKE=[[-3,25],[110,190],[250,420],[400,625],[430,665],[560,840],[700,1010],[820,1180]],LW=[8,55,62,48,12,42,38,36];
const rhineZ=x=>-860+Math.sin(x*.004)*45,FALLS=-120;
export const ZURICH={
  id:'zurich',name:'Zürich',size:2600,res:440,bound:1220,
  spawn:[52,-40],yaw:-.62,lat:47.4,windDir:.15,windBase:4.5,
  goto:[['ETH',[52,-40]],['Uetliberg',[-198,-34]],['Rapperswil',[425,592]],['Rhine Falls',[-172,-832]],['Glärnisch',[176,872]]],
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
    h+=14*Math.exp(-((x-458)**2+(z-618)**2)/500);
    if(z>600){h+=ss(600,920,z)*(70+ridge(x*.005,z*.005)*230+fbm(x*.03,z*.03)*30);const d=Math.hypot(x-250,z-960);h+=120*Math.exp(-d*d/5000);}
    const L=polyDist(x,z,LAKE,LW);if(L.e<1.3)h=mix(h,-5,ss(1.1,.82,L.e));
    if(z<32){const dr=Math.abs(x-zRiver(z));h=mix(h,Math.min(h,-3.5),ss(10,5,dr)*ss(32,22,z));}
    if(z<-680&&z>-1040){const zr=rhineZ(x),d=Math.abs(z-zr);
      if(x>FALLS)h=mix(h,Math.min(h,15),ss(22,10,d));else h=mix(h,Math.min(h,-4),ss(26,12,d));
      h=mix(h,Math.min(h,-4),ss(34,18,Math.hypot(x-FALLS+22,z-zr)));}
    return h;
  },
  color(x,z,h,sl,o){
    const n=fbm(x*.08,z*.08);let r=.5+n*.12,g=.66+n*.1,b=.36;
    if(h<1.3){r=.72;g=.7;b=.65;}
    const forest=ss(.5,.62,fbm(x*.012+7,z*.012))*ss(8,16,h);r=mix(r,.3,forest*.6);g=mix(g,.47,forest*.5);b=mix(b,.3,forest*.4);
    if(sl>.8||h>110){const k=ss(.8,1.4,sl)*.8+ss(110,150,h);r=mix(r,.6,k);g=mix(g,.58,k);b=mix(b,.55,k);}
    if(h>170){const k=ss(170,205,h+n*25)*(1-ss(1,1.7,sl)*.8);r=mix(r,.97,k);g=mix(g,.97,k);b=mix(b,.98,k);}
    o[0]=r;o[1]=g;o[2]=b;
  },
  places:[
    {id:'eth',name:'ETH Zürich',pos:[72,-44],r:24,text:'Where I study structural engineering and teach sustainable development in the built environment.',links:[['CV','cv.html'],['Work','#work']]},
    {id:'frame',name:'Three-storey frame',pos:[44,-62],r:9,text:'Three floors, three ways to sway.',links:[['Lab','lab.html#frame-lab']]},
    {id:'beam',name:'Walk the beam',pos:[44,-46],r:9,text:'The colour is the bending moment under your feet.',links:[]},
    {id:'qubits',name:'Qubits',pos:[44,-33],r:8,text:'Finding a structure’s natural frequencies on a quantum computer.',links:[['Code','https://github.com/Akil003/QubitsAreNotEnough']]},
    {id:'gross',name:'Grossmünster',pos:[22,-22]},
    {id:'utli',name:'Uetliberg',pos:[-213,-40]},
    {id:'rap',name:'Rapperswil',pos:[458,618]},
    {id:'rhine',name:'Rhine Falls',pos:[FALLS,-860]},
    {id:'glar',name:'Glärnisch',pos:[250,960],far:true}
  ],
  thermals:[[-180,-60],[-230,200],[140,-120],[320,40],[-420,-300],[200,700],[500,760],[-500,500],[700,-300],[0,-600],[-60,380],[380,-560]],
  build(scene,ctx){
    reseed(21);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this.size,0x6aa7c4,upd);
    trees(scene,this,3400,(x,z,h,sl)=>{
      if(h<1.6||h>150||sl>1.15)return null;if(Math.hypot(x+5,z+40)<90&&rnd()<.92)return null;if(Math.hypot(x-62,z+44)<44)return null;
      const forest=fbm(x*.012+7,z*.012);if(forest<.5&&rnd()<.86)return null;
      return forest>.55||h>60?{pine:rnd()<.7,c:['#3f6a4d','#4c7a55','#5a8a52'][rnd()*3|0],s:1.15}:{c:['#7da557','#6a9850','#8cb262'][rnd()*3|0]};
    });
    const list=[];
    for(let k=0;k<2200&&list.length<170;k++){
      const x=(rnd()-.5)*150-5,z=(rnd()-.5)*190-50,h=this.height(x,z);
      if(h<1.4||h>14||this.water(x,z))continue;if(z<35&&Math.abs(x-zRiver(z))<12)continue;
      if(nearAny(x,z,[[66,-44,40],[22,-22,13],[zRiver(-6)-16,-6,10]]))continue;
      if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6.2))continue;
      const w=3.4+rnd()*1.8,ry=Math.atan2(1,.35)+(rnd()<.5?0:Math.PI/2)+(rnd()-.5)*.1;
      list.push({x,z,w,d:w*(1.1+rnd()*.5),h:5+rnd()*4.5,ry,body:['#efe7d8','#e8dcc6','#f3eee4','#dfd3bd','#e9d9c0','#d7e0e3'][rnd()*6|0],roof:['#a8513b','#94493a','#b35f43','#7f4a3d'][rnd()*4|0]});
    }
    const V=[[-480,220],[330,-360],[-360,-420],[680,260],[170,560],[-640,-120],[520,-700],[-330,640],[60,-740],[-700,380],[860,-120]];
    const chim=[];V.forEach(([x,z])=>{village(this,list,x,z,14,48,chalet);if(!this.water(x,z)){church(scene,this,x+8,z+8,rnd()*6,['#4e7d6e','#8f5a45'][rnd()*2|0]);col.push([x+8,z+8,7]);chim.push([x,this.height(x,z)+9,z]);}});
    village(this,list,435,595,26,40,chalet);
    houses(scene,this,list,night,col);smoke(scene,upd,chim);
    herd(scene,upd,this,V.map(([x,z])=>[x+45,z-30,26]),44,['#f4f2ec','#3b3330','#8a5a3c','#f4f2ec']);
    /* ETH, churches, quay, bridges */
    const eth=new THREE.Group();eth.position.set(72,12.4,-44);eth.rotation.y=Math.PI/2;
    const sand=std('#efe6d3'),copper=std('#7fa497',{roughness:.6}),dark=std('#4a5160');
    add(eth,new THREE.BoxGeometry(56,12,13),sand,0,5.8,0);add(eth,new THREE.BoxGeometry(20,15,16),sand,0,7.5,-1);
    add(eth,new THREE.CylinderGeometry(7.5,8,4,18),sand,0,17,-1);add(eth,new THREE.SphereGeometry(7.5,18,9,0,Math.PI*2,0,Math.PI/2),copper,0,19,-1);
    add(eth,new THREE.CylinderGeometry(1.3,1.3,2.4,8),sand,0,27.5,-1);
    for(let i=-6;i<=6;i++)add(eth,new THREE.BoxGeometry(1.3,6.5,.4),dark,i*4.1,5.4,-6.7);
    add(eth,new THREE.BoxGeometry(58,.8,14),std('#c9bda6'),0,12.2,0);scene.add(eth);
    col.push([72,-44,10],[72,-30,10],[72,-58,10],[72,-18,8],[72,-70,8]);
    const terr=add(scene,new THREE.BoxGeometry(18,1,62),std('#d8d0c2'),46,12.1,-44);terr.castShadow=false;
    const gm=new THREE.Group();gm.position.set(22,this.height(22,-22),-22);gm.rotation.y=-.35;const stone=std('#ddd2bf');
    add(gm,new THREE.BoxGeometry(10,9,20),stone,0,4.5,3);const rf=add(gm,new THREE.ConeGeometry(7.2,4,4),std('#8f6e5a'),0,11,3,Math.PI/4);rf.scale.set(.75,1,1.45);
    for(const x of [-3.2,3.2]){add(gm,new THREE.BoxGeometry(4,22,4),stone,x,11,-7);add(gm,new THREE.CylinderGeometry(1.9,2.2,3,8),stone,x,23.5,-7);add(gm,new THREE.SphereGeometry(1.9,8,6,0,Math.PI*2,0,Math.PI/2),std('#53545a'),x,25,-7);add(gm,new THREE.ConeGeometry(.3,2,6),std('#c8a64b'),x,27.5,-7);}
    scene.add(gm);col.push([22,-22,9]);
    const fx=zRiver(-6)-16,fm=new THREE.Group();fm.position.set(fx,this.height(fx,-6),-6);
    add(fm,new THREE.BoxGeometry(8,8,18),stone,0,4,2);add(fm,new THREE.BoxGeometry(3.6,16,3.6),stone,0,8,-8);add(fm,new THREE.ConeGeometry(2.4,12,8),std('#6f9c8d'),0,22,-8);
    scene.add(fm);col.push([fx,-6,8]);
    const quay=[];for(let z=-560;z<26;z+=4)for(const s of [-1,1]){const x=zRiver(z)+s*6.2;quay.push({x,y:.6,z,sx:1,sy:2.2,sz:4.2,ry:Math.atan(.35),c:'#b9b2a4'});}
    scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),quay,false));
    for(const z of [-70,-20]){const x=zRiver(z);add(scene,new THREE.BoxGeometry(18,1,6),std('#b7ae9e'),x,2.6,z,-Math.atan(.35));plat.push({seg:[x-8.5*.94,z+8.5*.33,x+8.5*.94,z-8.5*.33],w:5.5,y:3.1});}
    /* tram */
    const tz0=-150,tz1=10,tx=z=>zRiver(z)-24;
    for(const s of [-.7,.7]){const pts=[];for(let z=tz0;z<=tz1;z+=4)pts.push(new THREE.Vector3(tx(z)+s,this.height(tx(z),z)+.15,z));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x5a5f68})));}
    const tram=new THREE.Group();for(let i=0;i<3;i++){add(tram,new THREE.BoxGeometry(2.4,2.6,6.6),std('#2f6fb3'),0,1.6,i*7);add(tram,new THREE.BoxGeometry(2.45,.9,6.65),std('#f4f2ec'),0,2.3,i*7);}scene.add(tram);
    upd.push(t=>{const u=(Math.sin(t*.06)+1)/2,z=mix(tz0,tz1-14,u),x=tx(z);tram.position.set(x,this.height(x,z),z);tram.rotation.y=Math.atan(.35);});
    /* S-Bahn along the lake */
    const track=[];for(let i=0;i<LAKE.length-1;i++){const [ax,az]=LAKE[i],[bx,bz]=LAKE[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l;
      for(let s=0;s<1;s+=6/l){const w=mix(LW[i],LW[i+1],s)+16;track.push([ax+(bx-ax)*s+nx*w,az+(bz-az)*s+nz*w]);}}
    const tp=track.map(([x,z])=>new THREE.Vector3(x,Math.max(1.6,this.height(x,z))+.3,z));
    for(const off of [-.7,.7])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(tp.map(p=>p.clone().add(new THREE.Vector3(off,0,0)))),new THREE.LineBasicMaterial({color:0x5a5f68})));
    const cars=[];for(let i=0;i<5;i++){const g=new THREE.Group();add(g,new THREE.BoxGeometry(2.8,3,8),std(i===0?'#c8102e':'#d7263d'),0,1.8,0);add(g,new THREE.BoxGeometry(2.85,.7,8.05),std('#f4f2ec'),0,2.6,0);scene.add(g);cars.push(g);}
    const curve=new THREE.CatmullRomCurve3(tp),CL=curve.getLength();
    upd.push(t=>{const u=(Math.sin(t*22/CL*1.6)+1)/2*(1-50/CL);cars.forEach((g,i)=>{const s=Math.min(1,u+i*9/CL),p=curve.getPointAt(s),q=curve.getPointAt(Math.min(1,s+.001));g.position.copy(p);g.lookAt(q.x,p.y,q.z);});});
    /* sailing boats, heading set by the wind */
    const boats=[];for(let i=0;i<14;i++){const g=new THREE.Group();add(g,new THREE.BoxGeometry(1.6,.7,5),std('#f4f2ec'),0,.3,0);const sail=add(g,new THREE.ConeGeometry(1.6,6,3),std(i%3?'#f7f3ea':'#d9633b'),0,3.6,.4);sail.scale.z=.12;scene.add(g);boats.push({g,seg:i%6,s:rnd(),off:(rnd()-.5)*.8,dir:i%2?1:-1});}
    upd.push((t,dt)=>boats.forEach((b,i)=>{b.s+=dt*.004*b.dir;if(b.s>1||b.s<0){b.dir*=-1;b.s=Math.min(1,Math.max(0,b.s));}const [ax,az]=LAKE[b.seg+1],[bx,bz]=LAKE[b.seg+2],w=LW[b.seg+1]*b.off;
      b.g.position.set(mix(ax,bx,b.s)+w*.8,.2+Math.sin(t*1.5+i)*.12,mix(az,bz,b.s)-w*.6);b.g.rotation.y=Math.atan2(WIND.x,WIND.z)+.6;b.g.rotation.z=Math.min(.25,WIND.speed*.03);}));
    /* Rapperswil castle and the wooden footbridge across the narrows */
    const cx=458,cz=618,cy=this.height(cx,cz),cs=new THREE.Group();cs.position.set(cx,cy-.5,cz);
    const st2=std('#cbbfa9');add(cs,new THREE.BoxGeometry(22,7,14),st2,0,3.5,0);
    for(const [x,z,hh] of [[-11,-7,14],[11,-7,11],[11,7,12]]){add(cs,new THREE.CylinderGeometry(2.6,2.8,hh,10),st2,x,hh/2,z);add(cs,new THREE.ConeGeometry(3.2,4,10),std('#7c4a3a'),x,hh+2,z);}
    add(cs,new THREE.BoxGeometry(7,18,7),st2,-11,9,7);add(cs,new THREE.ConeGeometry(5.2,5,4),std('#7c4a3a'),-11,20.5,7,Math.PI/4);
    scene.add(cs);col.push([cx,cz,13]);
    const nx0=415-.7*26,nz0=645+.7*26,nx1=415+.7*26,nz1=645-.7*26,bl=Math.hypot(nx1-nx0,nz1-nz0),ba=Math.atan2(nx1-nx0,nz1-nz0);
    add(scene,new THREE.BoxGeometry(3,.5,bl),std('#9b7653'),(nx0+nx1)/2,1.5,(nz0+nz1)/2,ba);
    for(let i=0;i<=12;i++){const u=i/12;add(scene,new THREE.CylinderGeometry(.18,.18,5,5),std('#6b5440'),mix(nx0,nx1,u),-.8,mix(nz0,nz1,u));}
    plat.push({seg:[nx0,nz0,nx1,nz1],w:3,y:1.75});
    /* Uetliberg tower */
    const ux=-213,uz=-40,uy=this.height(ux,uz),ut=new THREE.Group();ut.position.set(ux,uy,uz);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,m=add(ut,new THREE.CylinderGeometry(.25,.35,32,5),std('#5b616c'),Math.cos(a)*2.2,16,Math.sin(a)*2.2);m.rotation.z=Math.cos(a)*.06;m.rotation.x=-Math.sin(a)*.06;}
    for(let y=4;y<32;y+=4)add(ut,new THREE.BoxGeometry(4.6,.25,4.6),std('#5b616c'),0,y,0);add(ut,new THREE.BoxGeometry(5.2,1.2,5.2),std('#d9633b'),0,31,0);
    scene.add(ut);col.push([ux,uz,3.4]);
    /* Rhine: upstream water, the falls with spray, Laufen castle */
    const rs=[];for(let x=FALLS-2;x<=1300;x+=8){const z=rhineZ(x);rs.push(x,0,z-16,x,0,z+16);}
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(rs),3));
    const idx=[];for(let i=0;i<rs.length/6-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}rg.setIndex(idx);rg.computeVertexNormals();
    waterMesh(scene,0,0x5f9fb8,upd,17.4,rg);
    const zf=rhineZ(FALLS),foam=[],fmat=new THREE.MeshStandardMaterial({color:0xf4f8fb,transparent:true,opacity:.85,roughness:.4});
    for(let i=0;i<14;i++){const m=add(scene,new THREE.BoxGeometry(1.4+rnd(),17.6,1.9),fmat,FALLS-1.5-rnd()*2,8.8,zf-14+i*2);m.castShadow=false;foam.push(m);}
    for(const [dz,s] of [[-3,4],[4,3.4]])add(scene,new THREE.IcosahedronGeometry(s,0),std('#6f6a62'),FALLS-4,9+s,zf+dz);
    upd.push(t=>foam.forEach((m,i)=>{m.scale.x=1+Math.sin(t*9+i*1.7)*.3;}));
    const SP=260,sp=new Float32Array(SP*3),sa=new Float32Array(SP).map(()=>Math.random()*3);
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.4,transparent:true,opacity:.6,depthWrite:false})));
    upd.push((t,dt)=>{for(let i=0;i<SP;i++){sa[i]+=dt;if(sa[i]>3)sa[i]=0;const a=sa[i],r=(i*7.31)%1;sp[i*3]=FALLS-6-a*4+WIND.x*a*2;sp[i*3+1]=.5+a*5-a*a*.9;sp[i*3+2]=zf-14+r*28+WIND.z*a*2;}sg.attributes.position.needsUpdate=true;});
    const lx=FALLS-30,lz=zf+46,lc=new THREE.Group();lc.position.set(lx,this.height(lx,lz)-.3,lz);
    add(lc,new THREE.BoxGeometry(18,8,9),std('#efe6d3'),0,4,0);add(lc,new THREE.ConeGeometry(9,5,4),std('#8f4a3a'),0,10.5,0,Math.PI/4).scale.set(1.4,1,.72);
    add(lc,new THREE.BoxGeometry(4,15,4),std('#efe6d3'),-8,7.5,0);add(lc,new THREE.ConeGeometry(3.2,6,4),std('#8f4a3a'),-8,18,0,Math.PI/4);
    scene.add(lc);col.push([lx,lz,10]);
    /* mountain hut and cable car */
    const hx=176,hz=884,hy=this.height(hx,hz),hut=new THREE.Group();hut.position.set(hx,hy-.4,hz);
    add(hut,new THREE.BoxGeometry(9,5,6),std('#c9a77c'),0,2.5,0);add(hut,new THREE.ConeGeometry(6.4,3,4),std('#5a5f68'),0,6.5,0,Math.PI/4).scale.set(1,1,.72);scene.add(hut);col.push([hx,hz,6]);
    const A=new THREE.Vector3(92,this.height(92,700)+8,700),B=new THREE.Vector3(hx-10,hy+10,hz-10);
    for(const off of [-1.2,1.2])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([A.clone().add(new THREE.Vector3(off,0,0)),B.clone().add(new THREE.Vector3(off,0,0))]),new THREE.LineBasicMaterial({color:0x30343c})));
    for(const p of [A,B,A.clone().lerp(B,.5)]){const gh=this.height(p.x,p.z);add(scene,new THREE.BoxGeometry(1.2,Math.max(1,p.y-gh+1),1.2),std('#8b8f98'),p.x,(p.y+gh)/2,p.z);}
    const gond=[0,1].map(i=>add(scene,new THREE.BoxGeometry(3,2.6,2.4),std(i?'#d9633b':'#f2c84b'),0,0,0));
    upd.push(t=>gond.forEach((g,i)=>{const u=(Math.sin(t*.03+i*Math.PI)+1)/2;g.position.copy(A).lerp(B,u);g.position.y-=2.4;g.position.x+=i?1.2:-1.2;g.rotation.z=Math.sin(t*1.3)*.02*WIND.speed;}));
    /* Swiss flags that follow the wind */
    for(const [x,z] of [[46,-76],[46,-12],[8,-36],[hx+6,hz+4],[cx,cz-14]]){const y=Math.hypot(x-46,z+44)<40?12.6:this.height(x,z);
      add(scene,new THREE.CylinderGeometry(.08,.08,7,5),std('#cfcfcf'),x,y+3.5,z);const f=new THREE.Group();f.position.set(x,y+6.1,z);scene.add(f);
      add(f,new THREE.BoxGeometry(.05,1.6,1.6),std('#d52b1e'),0,0,.85);add(f,new THREE.BoxGeometry(.07,.36,1.1),std('#ffffff'),0,0,.85);add(f,new THREE.BoxGeometry(.07,1.1,.36),std('#ffffff'),0,0,.85);
      upd.push(t=>{f.rotation.y=Math.atan2(WIND.x,WIND.z)+Math.sin(t*(2+WIND.speed*.4)+x)*.08*WIND.speed;});}
    installations(scene,ctx);
    birds(scene,upd,ctx.thermals);clouds(scene,upd,this.size);stars(scene,night);
  }
};

/* ETH terrace: a three-storey frame, a walkable beam, Bloch spheres */
function installations(scene,{upd,night,col,plat}){
  const Y=12.6;
  const fr={x:44,z:-62,u:[0,0,0],v:[0,0,0]},fg=new THREE.Group();fg.position.set(fr.x,Y,fr.z);scene.add(fg);
  const slabs=[0,1,2].map(i=>add(fg,new THREE.BoxGeometry(6,.45,5),std(i===2?'#d9633b':'#30353f'),0,(i+1)*3.4,0));
  const cols=[];for(let s=0;s<3;s++)for(const [cx,cz] of [[-2.6,-2.1],[2.6,-2.1],[-2.6,2.1],[2.6,2.1]])cols.push({m:add(fg,new THREE.BoxGeometry(.3,3.4,.3),std('#30353f'),cx,s*3.4+1.7,cz),s,cx});
  const kf=46,K=[[2*kf,-kf,0],[-kf,2*kf,-kf],[0,-kf,kf]];col.push([fr.x,fr.z,3.6]);
  upd.push((t,dt,pl)=>{
    if(pl){const d=Math.hypot(pl.pos.x-fr.x,pl.pos.z-fr.z);if(d<5.2&&pl.speed>1.5&&!fr.cool){const a=Math.min(9,pl.speed*.9)*(pl.vel.x>=0?1:-1);fr.v=fr.v.map((v,i)=>v+a*(i+1)/3);fr.cool=1;}if(d>7)fr.cool=0;}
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
    st.amp+=((on?1:0)-st.amp)*Math.min(1,dt*5);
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
export const POKHARA={
  id:'pokhara',name:'Pokhara',size:2600,res:440,bound:1220,
  spawn:[172,52],yaw:-2.5,lat:28.2,windDir:-1.57,windBase:3.5,
  goto:[['Lakeside',[172,52]],['Sarangkot',[-55,-118]],['Peace Pagoda',[-28,122]],['Begnas Tal',[640,-10]],['Annapurna Base Camp',[-30,-866]]],
  water(x,z){return this.height(x,z)<-.5;},
  height(x,z){
    let h=4+fbm(x*.008,z*.008)*9;
    h+=ss(350,900,Math.hypot(x-150,z))*40*fbm(x*.003+2,z*.003);
    h+=ss(-30,-120,z)*58*(.75+fbm(x*.02,z*.02)*.5)*(.25+.75*ss(70,-40,x));
    if(z<-250)h+=ss(-250,-650,z)*(40+ridge(x*.006,z*.006)*130);
    if(z<-640){h+=ss(-640,-960,z)*(90+ridge(x*.005+3,z*.005)*240);
      h+=pk(x,z,150,-860,250,1500)+pk(x,z,163,-868,215,650)+pk(x,z,-280,-960,220,6000)+pk(x,z,-60,-1110,280,9000)+pk(x,z,-380,-880,160,3500);}
    h=mix(h,180+fbm(x*.05,z*.05)*4,ss(75,32,Math.hypot(x+40,z+880)));
    h=mix(h,96,ss(42,20,Math.hypot(x+250,z+420)));
    h+=46*Math.exp(-((z-140+Math.sin(x*.012)*14)**2)/1300)*ss(170,40,x)*ss(-560,-420,x)*(.8+fbm(x*.03+2,z*.03)*.4);
    h=mix(h,72,ss(18,8,Math.hypot(x+60,z+125)));
    h=mix(h,50,ss(14,7,Math.hypot(x+40,z-134)));
    const tz=ss(230,290,z)*ss(-520,-450,x)*ss(-80,-150,x);
    if(tz>0){const hh=h+ss(230,480,z)*50*fbm(x*.01,z*.01);h=mix(h,Math.floor(hh/2.4)*2.4+.3,tz);}
    h=mix(h,7+fbm(x*.04,z*.04),ss(270,180,Math.hypot((x-340)*.75,z-40)));
    h=mix(h,3.4+fbm(x*.05,z*.05)*.6,ss(80,45,Math.hypot((x-185)*.8,z-50)));
    if(Math.abs(z+70)<34&&x>350&&x<580)h=mix(h,7.2,ss(32,12,Math.abs(z+70))*ss(350,375,x)*ss(580,555,x));
    if(z>-700){const d=Math.abs(x-seti(z));h=mix(h,Math.min(h,-4),ss(13,6,d)*ss(-700,-640,z));}
    h=mix(h,-5,ss(1.12,.84,pLake(x,z)));h=mix(h,2.2,ss(9,5,Math.hypot(x+30,z-30)));
    h=mix(h,-5,ss(1.12,.84,bLake(x,z)));h=mix(h,-5,ss(1.12,.84,rLake(x,z)));
    return h;
  },
  color(x,z,h,sl,o){
    const n=fbm(x*.08,z*.08);let r=.42+n*.1,g=.66+n*.1,b=.3;
    if(h<1.3){r=.78;g=.72;b=.56;}
    const tz=ss(230,290,z)*ss(-520,-450,x)*ss(-80,-150,x);r=mix(r,.72,tz*(.4+n*.3));g=mix(g,.8,tz*.4);b=mix(b,.32,tz*.3);
    const forest=ss(.48,.6,fbm(x*.012+3,z*.012))*ss(10,20,h);r=mix(r,.26,forest*.6);g=mix(g,.46,forest*.5);b=mix(b,.28,forest*.4);
    if(sl>.85||h>130){const k=ss(.85,1.5,sl)*.8+ss(130,170,h);r=mix(r,.58,k);g=mix(g,.56,k);b=mix(b,.54,k);}
    const abc=ss(80,50,Math.hypot(x+40,z+880));
    if(h>200){const k=ss(200,240,h+n*25)*(1-ss(1,1.7,sl)*.8)*(1-abc);r=mix(r,.98,k);g=mix(g,.98,k);b=mix(b,1,k);}
    if(abc>0){r=mix(r,.55,abc*.7);g=mix(g,.6,abc*.7);b=mix(b,.42,abc*.7);}
    o[0]=r;o[1]=g;o[2]=b;
  },
  places:[
    {id:'home',name:'Home',pos:[160,40],r:16,text:'Where I grew up.',links:[]},
    {id:'sarangkot',name:'Sarangkot',pos:[-60,-125]},
    {id:'pagoda',name:'Peace Pagoda',pos:[-40,134]},
    {id:'barahi',name:'Tal Barahi',pos:[-30,30]},
    {id:'begnas',name:'Begnas Tal',pos:[760,-60]},
    {id:'abc',name:'Annapurna Base Camp',pos:[-40,-880]},
    {id:'dhampus',name:'Dhampus',pos:[-250,-420]},
    {id:'fishtail',name:'Machhapuchhre',pos:[150,-860],far:true},
    {id:'south',name:'Annapurna South',pos:[-280,-960],far:true},
    {id:'anna',name:'Annapurna I',pos:[-60,-1110],far:true}
  ],
  thermals:[[-60,-90],[-150,-200],[-250,-360],[100,-300],[250,-450],[-40,-700],[450,200],[-300,300],[600,-200],[150,-600],[-420,-120],[40,-480]],
  build(scene,ctx){
    reseed(7);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this.size,0x5fa3b8,upd);
    trees(scene,this,3600,(x,z,h,sl)=>{
      if(h<1.6||h>190||sl>1.25)return null;if(Math.hypot((x-185)*.8,z-50)<60&&rnd()<.55)return null;if(Math.hypot((x-340)*.75,z-40)<190&&rnd()<.85)return null;
      const tz=ss(230,290,z)*ss(-520,-450,x)*ss(-80,-150,x);if(tz>.3&&rnd()<.92)return null;
      const forest=fbm(x*.012+3,z*.012);if(forest<.46&&rnd()<.8)return null;
      return h>90?{pine:true,c:['#3f6a4d','#4c7a55'][rnd()*2|0],s:1.1}:{c:['#4f8f45','#3f7d3d','#66a04c','#5c9a44'][rnd()*4|0],s:1.1};
    });
    const list=[];
    for(let k=0;k<2400&&list.length<130;k++){const x=140+rnd()*100,z=-40+rnd()*170,h=this.height(x,z);
      if(h<1.5||pLake(x,z)<1.32||Math.hypot(x-172,z-52)<16||Math.hypot(x-160,z-40)<9)continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<5.6))continue;list.push(nepali(x,z,3+rnd()*2));}
    for(let k=0;k<5000&&list.length<420;k++){const x=360+rnd()*240,z=-200+rnd()*420,h=this.height(x,z);
      if(h<3||Math.abs(x-seti(z))<20||(Math.abs(z+70)<22&&x>340&&x<590))continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<6))continue;list.push(nepali(x,z,3+rnd()*2));}
    const V=[[-40,-170],[-250,-420],[680,30],[-300,330],[-150,-300],[520,-380],[100,260],[880,-200]],chim=[];
    V.forEach(([x,z])=>{village(this,list,x,z,12,40,nepali);chim.push([x,this.height(x,z)+6,z]);});
    village(this,list,-40,-880,7,22,(x,z,w)=>({x,z,w,d:w*1.3,h:3,ry:rnd()*6,body:'#e9e2d6',roof:'#3f6fb5'}));
    houses(scene,this,list,night,col);smoke(scene,upd,chim);
    herd(scene,upd,this,[[-320,300,40],[60,250,30],[640,20,30]],24,['#3b3330','#8a5a3c','#f4f2ec']);
    const home=new THREE.Group();home.position.set(160,this.height(160,40),40);home.rotation.y=-.4;
    add(home,new THREE.BoxGeometry(6,5,5),std('#b5523b'),0,2.5,0);add(home,new THREE.BoxGeometry(6.2,.4,5.2),std('#f4efe6'),0,5.1,0);add(home,new THREE.BoxGeometry(4,2.6,4),std('#b5523b'),-.6,6.5,0);add(home,new THREE.BoxGeometry(4.2,.3,4.2),std('#f4efe6'),-.6,7.9,0);
    for(const x of [-1.8,0,1.8])add(home,new THREE.BoxGeometry(.9,1.2,.1),std('#5a3b28'),x,2.8,2.55);add(home,new THREE.BoxGeometry(1.1,2,.1),std('#5a3b28'),0,1,2.55);
    scene.add(home);home.updateMatrixWorld();col.push([160,40,4.2]);
    bunting(scene,upd,home.localToWorld(new THREE.Vector3(-2.6,8,0)),new THREE.Vector3(166,this.height(166,46)+5,46),.8,FLAGS);
    const shore=[];for(let k=0;k<200&&shore.length<60;k++){const a=-.9+rnd()*1.6,x=Math.cos(a)*145*1.12,z=40+Math.sin(a)*58*1.12+rnd()*6;const h=this.height(x,z);if(h<1.4)continue;const s=.9+rnd()*.6;shore.push({x,y:h+s*2.6,z,s,c:['#4f8f45','#5c9a44','#66a04c'][rnd()*3|0]});}
    scene.add(inst(new THREE.IcosahedronGeometry(1.7,0),sway(std('#ffffff'),.22),shore));
    const st=new THREE.Group();st.position.set(-40,50,134);const wh=std('#f7f5ef');
    add(st,new THREE.CylinderGeometry(10,11,2.4,24),wh,0,1.2,0);add(st,new THREE.CylinderGeometry(7.6,8,2.4,24),wh,0,3.6,0);
    add(st,new THREE.SphereGeometry(5.6,22,11,0,Math.PI*2,0,Math.PI/2),wh,0,4.8,0);
    add(st,new THREE.BoxGeometry(2.6,1.8,2.6),std('#c9a447'),0,11,0);add(st,new THREE.ConeGeometry(1.2,6.5,12),std('#d8b04f',{metalness:.4,roughness:.4}),0,14.8,0);
    scene.add(st);col.push([-40,134,11]);
    const tb=new THREE.Group();tb.position.set(-30,2.2,30);
    add(tb,new THREE.BoxGeometry(4,3,4),std('#f2e6d0'),0,1.5,0);add(tb,new THREE.ConeGeometry(4.2,2,4),std('#b8442f'),0,3.8,0,Math.PI/4);
    add(tb,new THREE.BoxGeometry(2.4,1.6,2.4),std('#f2e6d0'),0,5,0);add(tb,new THREE.ConeGeometry(2.6,1.6,4),std('#b8442f'),0,6.4,0,Math.PI/4);add(tb,new THREE.ConeGeometry(.3,1.6,6),std('#d8b04f',{metalness:.4}),0,7.8,0);
    scene.add(tb);
    const boats=[];for(let i=0;i<22;i++){const L=i<16?[0,40,145,58]:[760,-60,110,40],a=rnd()*Math.PI*2,r=.25+rnd()*.55;boats.push({L,x:L[0]+Math.cos(a)*L[2]*r,y:.25,z:L[1]+Math.sin(a)*L[3]*r,ry:rnd()*6,c:['#d9453a','#2f6fb3','#f2c84b','#3a9a6a','#e07a3a'][i%5]});}
    const bm=inst(new THREE.BoxGeometry(1.2,.55,4.4),std('#ffffff'),boats);scene.add(bm);
    upd.push((t,dt)=>{boats.forEach((b,i)=>{b.x+=Math.sin(b.ry)*.6*dt+WIND.x*WIND.speed*.02*dt;b.z+=Math.cos(b.ry)*.6*dt+WIND.z*WIND.speed*.02*dt;
      if(ellipse(b.x,b.z,b.L[0],b.L[1],b.L[2],b.L[3],0)>.8)b.ry=Math.atan2(b.L[0]-b.x,b.L[1]-b.z);b.y=.2+Math.sin(t*1.4+i)*.12;b.rx=Math.sin(t+i)*.05*(1+WIND.speed*.1);setInst(bm,i,b);});bm.instanceMatrix.needsUpdate=true;});
    const pad=add(scene,new THREE.CylinderGeometry(9,10,1,16),std('#c9b89a'),-60,71.7,-125);pad.castShadow=false;
    const pole=(x,z,h)=>{const y=this.height(x,z);add(scene,new THREE.CylinderGeometry(.1,.12,h,5),std('#6b5440'),x,y+h/2,z);return new THREE.Vector3(x,y+h,z);};
    bunting(scene,upd,pole(-68,-118,7),pole(-50,-132,7),1.2,FLAGS);bunting(scene,upd,pole(-68,-118,7),pole(-58,-112,5),.6,FLAGS);
    bunting(scene,upd,pole(-46,128,6),pole(-34,140,6),.8,FLAGS);
    bunting(scene,upd,pole(-52,-872,6),pole(-28,-890,6),1,FLAGS);bunting(scene,upd,pole(-52,-872,6),pole(-30,-866,5),.8,FLAGS);bunting(scene,upd,pole(-246,-414,6),pole(-232,-428,6),.8,FLAGS);
    for(const z of [0,140]){const x=seti(z);add(scene,new THREE.BoxGeometry(34,.6,4),std('#8a8f98'),x,7.6,z);plat.push({x0:x-17,x1:x+17,z0:z-2,z1:z+2,y:7.9});
      for(const s of [-1,1]){const pts=[];for(let i=0;i<=12;i++){const u=i/12;pts.push(new THREE.Vector3(x-17+34*u,9.2-Math.sin(Math.PI*u),z+s*2));}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x30343c})));}}
    add(scene,new THREE.BoxGeometry(190,.2,12),std('#5d6168'),465,7.25,-70).castShadow=false;
    for(let i=0;i<12;i++)add(scene,new THREE.BoxGeometry(8,.05,.6),std('#f4efe6'),380+i*16,7.4,-70).castShadow=false;
    const plane=new THREE.Group();add(plane,new THREE.BoxGeometry(1.8,1.8,11),std('#f4f2ec'),0,0,0);add(plane,new THREE.BoxGeometry(15,.25,2.2),std('#f4f2ec'),0,.6,.6);
    add(plane,new THREE.BoxGeometry(5,.2,1.4),std('#f4f2ec'),0,.4,-4.8);add(plane,new THREE.BoxGeometry(.2,2.4,1.8),std('#2f6fb3'),0,1.6,-4.9);add(plane,new THREE.BoxGeometry(1.85,.4,11.05),std('#2f6fb3'),0,-.3,0);
    for(const s of [-1,1])add(plane,new THREE.CylinderGeometry(.45,.45,1.6,8),std('#30353f'),s*3,.3,2.2).rotation.x=Math.PI/2;
    scene.add(plane);
    const route=new THREE.CatmullRomCurve3([[375,8.6,-70],[470,8.6,-70],[560,18,-70],[700,90,-60],[820,170,-250],[600,220,-480],[250,200,-420],[60,150,-250],[150,70,-110],[290,30,-75]].map(p=>new THREE.Vector3(...p)),true);
    let pu=0;upd.push((t,dt)=>{pu=(pu+dt*.0042)%1;const p=route.getPointAt(pu),q=route.getPointAt((pu+.002)%1);plane.position.copy(p);plane.lookAt(q);});
    const gliders=[];for(let i=0;i<10;i++){const g=new THREE.Group(),arc=Math.PI*.62,tg=new THREE.TorusGeometry(4,.42,6,22,arc);tg.rotateZ((Math.PI-arc)/2);tg.scale(1,1,3.2);
      const can=new THREE.Mesh(tg,std(['#d9633b','#f2c84b','#2f6fb3','#3a9a6a','#e8a0a0'][i%5]));can.position.y=2.4;g.add(can);g.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.5),std('#30353f')));
      scene.add(g);const th=ctx.thermals[i%ctx.thermals.length];gliders.push({g,th,r:25+rnd()*35,y:th.y+60+rnd()*80,s:.08+rnd()*.06,p:rnd()*6});}
    upd.push((t,dt,pl,env)=>gliders.forEach(o=>{const a=t*o.s+o.p;o.g.position.set(o.th.x+Math.cos(a)*o.r+WIND.x*8,o.y+Math.sin(t*.2+o.p)*6+(env?env.sun:1)*20,o.th.z+Math.sin(a)*o.r+WIND.z*8);o.g.rotation.y=-a;o.g.rotation.z=.25;}));
    birds(scene,upd,ctx.thermals);clouds(scene,upd,this.size);stars(scene,night);
  }
};
export const MAPS={zurich:ZURICH,pokhara:POKHARA};
