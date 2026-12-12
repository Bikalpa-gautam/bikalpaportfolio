import * as THREE from 'three';
import {C,std,rnd,reseed,ss,mix,fbm,ellipse,nearAny,inst,setInst,add,terrainMesh,waterMesh,trees,clouds,stars,houses,bunting} from './common.js';

/* =====================================================================
   ZÜRICH — lake, Limmat, old town, ETH on the hill, Uetliberg, Alps
   ===================================================================== */
const zRiver=z=>-3+(z-25)*.35+Math.sin(z*.03)*6;
const zLake=(x,z)=>ellipse(x,z,110,190,52,205,-.6);
export const ZURICH={
  id:'zurich',name:'Zürich',sub:'47.37° N · 8.54° E',size:900,res:290,bound:330,
  spawn:[52,-40],yaw:-.62,
  sky:{top:'#7fa9d6',hor:'#f1dcc4',sun:[.55,.62,.4]},
  height(x,z){
    let h=3+fbm(x*.01,z*.01)*6;
    h+=ss(10,230,x)*34*(.7+fbm(x*.02+3,z*.02)*.6);
    h+=58*Math.exp(-((x+215+Math.sin(z*.01)*12)**2)/1500)*(.75+fbm(x*.03,z*.03)*.5);
    h=mix(h,3+fbm(x*.05,z*.05),ss(80,40,Math.hypot(x+5,z+40)));
    h=mix(h,12.5,ss(40,27,Math.hypot(x-62,(z+44)*.55)));
    if(z>250){const r=1-Math.abs(fbm(x*.012,z*.012,5)*2-1);h+=ss(250,380,z)*(55+r*120+fbm(x*.04,z*.04)*25);}
    if(z<330)h=mix(h,-5,ss(1.1,.82,zLake(x,z)));
    if(z<32){const dr=Math.abs(x-zRiver(z));h=mix(h,Math.min(h,-3.5),ss(10,5,dr)*ss(32,22,z));}
    return h;
  },
  color(x,z,h,sl,o){
    const n=fbm(x*.08,z*.08);let r=.5+n*.12,g=.66+n*.1,b=.36;
    if(h<1.3){r=.72;g=.7;b=.65;}
    const forest=ss(.5,.62,fbm(x*.02+7,z*.02))*ss(8,16,h);r=mix(r,.3,forest*.6);g=mix(g,.47,forest*.5);b=mix(b,.3,forest*.4);
    if(sl>.8||h>70){const k=ss(.8,1.4,sl)*.8+ss(70,95,h);r=mix(r,.6,k);g=mix(g,.58,k);b=mix(b,.55,k);}
    if(h>110){const k=ss(110,140,h+n*20);r=mix(r,.97,k);g=mix(g,.97,k);b=mix(b,.98,k);}
    o[0]=r;o[1]=g;o[2]=b;
  },
  places:[
    {id:'eth',name:'ETH Zürich',sub:'Where I study',pos:[72,-44],r:22,text:'MSc in Civil Engineering, structural engineering. I also teach sustainable development in the built environment.',links:[['CV','cv.html'],['Selected work','#work']]},
    {id:'frame',name:'Three-storey frame',sub:'Run into it',pos:[44,-62],r:9,text:'Three floors, three ways to sway. Bump it and it rings in its modes, which is what vibration sensors listen for.',links:[['Pluck it in the lab','lab.html#frame-lab']]},
    {id:'beam',name:'Walk the beam',sub:'Abaqus → Unity',pos:[44,-44],r:9,text:'Step on the beam. The colour is the bending moment under your weight, a small version of how I take FE results out of Abaqus and into Unity.',links:[]},
    {id:'qubits',name:'Qubits',sub:'Quantum modal analysis',pos:[44,-26],r:8,text:'Can a quantum computer find a structure’s natural frequencies? My manuscript looks at where that stops working.',links:[['Code','https://github.com/Akil003/QubitsAreNotEnough']]},
    {id:'gross',name:'Grossmünster',pos:[22,-22],r:0},
    {id:'utli',name:'Uetliberg',pos:[-213,-40],r:0},
    {id:'lake',name:'Zürichsee',pos:[70,130],r:0}
  ],
  build(scene,ctx){
    reseed(21);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this.size,0x6aa7c4,upd);
    trees(scene,this,1300,(x,z,h,sl)=>{
      if(h<1.6||h>95||sl>1.1)return null;if(Math.hypot(x+5,z+40)<85&&rnd()<.9)return null;if(Math.hypot(x-66,z+44)<40)return null;
      const forest=fbm(x*.02+7,z*.02);if(forest<.5&&rnd()<.8)return null;
      return forest>.55||h>40?{pine:rnd()<.6,c:['#3f6a4d','#4c7a55','#5a8a52'][rnd()*3|0]}:{c:['#7da557','#6a9850','#8cb262'][rnd()*3|0]};
    });
    // old town + residential
    const list=[];
    for(let k=0;k<3000&&list.length<190;k++){
      const town=k<1800,x=town?(rnd()-.5)*150-5:(rnd()-.5)*560,z=town?(rnd()-.5)*190-50:(rnd()-.5)*520-30,h=this.height(x,z);
      if(h<1.4||h>45||z>30&&zLake(x,z)<1.3)continue;if(z<35&&Math.abs(x-zRiver(z))<12)continue;
      if(nearAny(x,z,[[66,-44,38],[22,-22,13],[zRiver(-6)-16,-6,10],[-40,-60,0]]))continue;
      if(list.some(b=>Math.hypot(b.x-x,b.z-z)<(town?6.2:9)))continue;
      if(!town&&rnd()<.5)continue;
      const w=3.4+rnd()*1.8,ry=Math.atan2(1,.35)+(rnd()<.5?0:Math.PI/2)+(rnd()-.5)*.1;
      list.push({x,z,w,d:w*(1.1+rnd()*.5),h:town?5+rnd()*4.5:3.6+rnd()*2.4,ry,body:['#efe7d8','#e8dcc6','#f3eee4','#dfd3bd','#e9d9c0','#d7e0e3'][rnd()*6|0],roof:['#a8513b','#94493a','#b35f43','#7f4a3d'][rnd()*4|0]});
      col.push([x,z,w*.75]);
    }
    houses(scene,this,list,night);
    // ETH main building (long side facing the old town) + dome
    const eth=new THREE.Group();eth.position.set(72,12.4,-44);eth.rotation.y=Math.PI/2;
    const sand=std('#efe6d3'),copper=std('#7fa497',{roughness:.6}),dark=std('#4a5160');
    add(eth,new THREE.BoxGeometry(56,12,13),sand,0,5.8,0);add(eth,new THREE.BoxGeometry(20,15,16),sand,0,7.5,-1);
    add(eth,new THREE.CylinderGeometry(7.5,8,4,18),sand,0,17,-1);add(eth,new THREE.SphereGeometry(7.5,18,9,0,Math.PI*2,0,Math.PI/2),copper,0,19,-1);
    add(eth,new THREE.CylinderGeometry(1.3,1.3,2.4,8),sand,0,27.5,-1);
    for(let i=-6;i<=6;i++)add(eth,new THREE.BoxGeometry(1.3,6.5,.4),dark,i*4.1,5.4,-6.7);
    add(eth,new THREE.BoxGeometry(58,.8,14),std('#c9bda6'),0,12.2,0);
    scene.add(eth);col.push([72,-44,10],[72,-30,10],[72,-58,10],[72,-18,8],[72,-70,8]);
    const terr=add(scene,new THREE.BoxGeometry(18,1,62),std('#d8d0c2'),46,12.1,-44);terr.castShadow=false;
    plat.push({x0:37,x1:55,z0:-75,z1:-13,y:12.6});
    // Grossmünster
    const gm=new THREE.Group();gm.position.set(22,this.height(22,-22),-22);gm.rotation.y=-.35;const stone=std('#ddd2bf');
    add(gm,new THREE.BoxGeometry(10,9,20),stone,0,4.5,3);const rf=add(gm,new THREE.ConeGeometry(7.2,4,4),std('#8f6e5a'),0,11,3,Math.PI/4);rf.scale.set(.75,1,1.45);
    for(const x of [-3.2,3.2]){add(gm,new THREE.BoxGeometry(4,22,4),stone,x,11,-7);add(gm,new THREE.CylinderGeometry(1.9,2.2,3,8),stone,x,23.5,-7);add(gm,new THREE.SphereGeometry(1.9,8,6,0,Math.PI*2,0,Math.PI/2),std('#53545a'),x,25,-7);add(gm,new THREE.ConeGeometry(.3,2,6),std('#c8a64b'),x,27.5,-7);}
    scene.add(gm);col.push([22,-22,9]);
    // Fraumünster
    const fx=zRiver(-6)-16,fm=new THREE.Group();fm.position.set(fx,this.height(fx,-6),-6);
    add(fm,new THREE.BoxGeometry(8,8,18),stone,0,4,2);add(fm,new THREE.BoxGeometry(3.6,16,3.6),stone,0,8,-8);add(fm,new THREE.ConeGeometry(2.4,12,8),std('#6f9c8d'),0,22,-8);
    scene.add(fm);col.push([fx,-6,8]);
    // quay walls along the Limmat
    const quay=[];for(let z=-300;z<26;z+=4)for(const s of [-1,1]){const x=zRiver(z)+s*6.2;quay.push({x,y:.6,z,sx:1,sy:2.2,sz:4.2,ry:Math.atan(.35),c:'#b9b2a4'});}
    scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),quay,false));
    // bridges over the Limmat
    for(const z of [-70,-20]){const x=zRiver(z),b=add(scene,new THREE.BoxGeometry(18,1,6),std('#b7ae9e'),x,2.6,z,-Math.atan(.35));plat.push({x0:x-9,x1:x+9,z0:z-3,z1:z+3,y:3.1});}
    // tram along the west bank
    const tz0=-150,tz1=10,tx=z=>zRiver(z)-24;
    const rails=[];for(const s of [-.7,.7]){const pts=[];for(let z=tz0;z<=tz1;z+=4)pts.push(new THREE.Vector3(tx(z)+s,this.height(tx(z),z)+.15,z));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x5a5f68})));}
    const tram=new THREE.Group();for(let i=0;i<3;i++){add(tram,new THREE.BoxGeometry(2.4,2.6,6.6),std('#2f6fb3'),0,1.6,i*7);add(tram,new THREE.BoxGeometry(2.45,.9,6.65),std('#f4f2ec'),0,2.3,i*7);}scene.add(tram);
    upd.push(t=>{const u=(Math.sin(t*.06)+1)/2,z=mix(tz0,tz1-14,u),x=tx(z);tram.position.set(x,this.height(x,z),z);tram.rotation.y=Math.atan(.35);});
    // lake boats
    const boats=[];for(let i=0;i<9;i++){const g=new THREE.Group();add(g,new THREE.BoxGeometry(1.6,.7,5),std('#f4f2ec'),0,.3,0);const sail=add(g,new THREE.ConeGeometry(1.6,6,3),std(i%3?'#f7f3ea':'#d9633b'),0,3.6,.4);sail.scale.z=.12;scene.add(g);boats.push(g);}
    upd.push(t=>boats.forEach((g,i)=>{const a=t*.02*(i%2?1:-1)+i*.7,u=Math.cos(a)*.6,v=Math.sin(a*1.3)*.7;g.position.set(110+u*42*.83+v*150*.56,.2+Math.sin(t*1.5+i)*.12,190-u*42*.56+v*150*.83);g.rotation.y=a+i;}));
    // Uetliberg tower
    const ux=-213,uz=-40,uy=this.height(ux,uz),ut=new THREE.Group();ut.position.set(ux,uy,uz);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,m=add(ut,new THREE.CylinderGeometry(.25,.35,32,5),std('#5b616c'),Math.cos(a)*2.2,16,Math.sin(a)*2.2);m.rotation.z=Math.cos(a)*.06;m.rotation.x=-Math.sin(a)*.06;}
    for(let y=4;y<32;y+=4)add(ut,new THREE.BoxGeometry(4.6,.25,4.6),std('#5b616c'),0,y,0);add(ut,new THREE.BoxGeometry(5.2,1.2,5.2),std('#d9633b'),0,31,0);
    scene.add(ut);
    // Swiss flags
    for(const [x,z] of [[46,-76],[46,-12],[8,-36]]){const y=this.height(x,z)>12?12.6:this.height(x,z);add(scene,new THREE.CylinderGeometry(.08,.08,7,5),std('#cfcfcf'),x,y+3.5,z);const f=add(scene,new THREE.BoxGeometry(.05,1.6,1.6),std('#d52b1e'),x,y+6.1,z+.85);const w=add(scene,new THREE.BoxGeometry(.07,.36,1.1),std('#ffffff'),x,y+6.1,z+.85);add(scene,new THREE.BoxGeometry(.07,1.1,.36),std('#ffffff'),x,y+6.1,z+.85);upd.push(t=>{f.rotation.y=Math.sin(t*2+x)*.25;});}
    installations(scene,ctx);
    clouds(scene,upd,this.size);stars(scene,night);
  }
};

/* Polyterrasse installations: a three-storey frame, a walkable FE beam, Bloch spheres */
function installations(scene,{upd,night,col,plat}){
  const Y=12.6;
  // frame
  const fr={x:44,z:-62,u:[0,0,0],v:[0,0,0]},fg=new THREE.Group();fg.position.set(fr.x,Y,fr.z);scene.add(fg);
  const slabs=[0,1,2].map(i=>add(fg,new THREE.BoxGeometry(6,.45,5),std(i===2?'#d9633b':'#30353f'),0,(i+1)*3.4,0));
  const cols=[];for(let s=0;s<3;s++)for(const [cx,cz] of [[-2.6,-2.1],[2.6,-2.1],[-2.6,2.1],[2.6,2.1]])cols.push({m:add(fg,new THREE.BoxGeometry(.3,3.4,.3),std('#30353f'),cx,s*3.4+1.7,cz),s,cx});
  const kf=46,K=[[2*kf,-kf,0],[-kf,2*kf,-kf],[0,-kf,kf]];col.push([fr.x,fr.z,3.6]);
  ctx_kick=a=>{fr.v=fr.v.map((v,i)=>v+a*(i+1)/3);};
  upd.push((t,dt,pl)=>{
    if(pl){const d=Math.hypot(pl.pos.x-fr.x,pl.pos.z-fr.z);if(d<5.2&&pl.speed>1.5&&!fr.cool){ctx_kick(Math.min(9,pl.speed*.9)*(pl.vel.x>=0?1:-1));fr.cool=1;}if(d>7)fr.cool=0;}
    const n=6,h=Math.min(dt,.05)/n;for(let s=0;s<n;s++){for(let i=0;i<3;i++){let f=0;for(let j=0;j<3;j++)f-=K[i][j]*fr.u[j]+.035*K[i][j]*fr.v[j];fr.v[i]+=(f-.1*fr.v[i])*h;}for(let i=0;i<3;i++)fr.u[i]=Math.max(-2.2,Math.min(2.2,fr.u[i]+fr.v[i]*h));}
    slabs.forEach((m,i)=>{m.position.x=fr.u[i];});
    cols.forEach(c=>{const lo=c.s?fr.u[c.s-1]:0,hi=fr.u[c.s];c.m.position.x=c.cx+(lo+hi)/2;c.m.rotation.z=-Math.atan2(hi-lo,3.4);});
  });
  // walkable beam, coloured by bending moment under the walker
  const bx=44,bz=-44,L=16,bg=new THREE.BoxGeometry(2.2,.6,L,1,1,48),base=Float32Array.from(bg.attributes.position.array);
  bg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(bg.attributes.position.count*3),3));
  add(scene,bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:true}),bx,Y+1.3,bz);
  for(const z of [-L/2,L/2])add(scene,new THREE.BoxGeometry(2.6,1.2,1),std('#30353f'),bx,Y+.6,bz+z);
  const st={a:.5,amp:0},defl=(s,a)=>{const b=1-a;return s<=a?s*b*(1-s*s-b*b):a*(1-s)*(1-(1-s)**2-a*a);};
  const cc=new THREE.Color();
  upd.push((t,dt,pl)=>{
    const on=pl&&pl.onPlat&&pl.onPlat.beam;if(on)st.a=Math.min(.98,Math.max(.02,(pl.pos.z-(bz-L/2))/L));
    st.amp+=((on?1:0)-st.amp)*Math.min(1,dt*5);
    const a=bg.attributes.position.array,c=bg.attributes.color.array;
    for(let i=0;i<a.length;i+=3){const s=(base[i+2]+L/2)/L,m=s<=st.a?s*(1-st.a):st.a*(1-s);a[i+1]=base[i+1]-defl(s,st.a)*6*st.amp;
      cc.setHSL(.6-.6*Math.min(1,m*4*st.amp),.72,.52);c[i]=cc.r;c[i+1]=cc.g;c[i+2]=cc.b;}
    bg.attributes.position.needsUpdate=bg.attributes.color.needsUpdate=true;bg.computeVertexNormals();
  });
  plat.push({x0:bx-1.1,x1:bx+1.1,z0:bz-L/2,z1:bz+L/2,y:Y+1.6,beam:true,dy:z=>-defl((z-(bz-L/2))/L,st.a)*6*st.amp});
  // Bloch spheres
  const qb=[];for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(44,Y+3,-30+i*-3.2);
    const sph=new THREE.Mesh(new THREE.SphereGeometry(1.2,20,14),new THREE.MeshStandardMaterial({color:0xbfd8ea,transparent:true,opacity:.3,roughness:.1,emissive:0x2a6fb0,emissiveIntensity:0}));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.2,.03,6,40),std('#30353f'));ring.rotation.x=Math.PI/2;
    const ar=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.2,6),std('#d9633b',{emissive:0xd9633b,emissiveIntensity:.3}));ar.geometry.translate(0,.6,0);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),std('#d9633b',{emissive:0xd9633b,emissiveIntensity:.5}));tip.position.y=1.2;ar.add(tip);
    g.add(sph,ring,ar);scene.add(g);qb.push({g,ar,sph});add(scene,new THREE.CylinderGeometry(.35,.5,1.4,8),std('#30353f'),44,Y+.7,-30+i*-3.2);}
  upd.push(t=>qb.forEach((q,i)=>{q.ar.rotation.set(.7+Math.sin(t*.6+i)*.5,t*(1+i*.4),0);q.g.position.y=Y+3+Math.sin(t*1.3+i)*.2;}));
  night.push(k=>qb.forEach(q=>{q.sph.material.emissiveIntensity=.9*k;}));
}
let ctx_kick=()=>{};

/* =====================================================================
   POKHARA — Phewa, Lakeside, Tal Barahi, Peace Pagoda, Sarangkot,
   rice terraces, Machhapuchhre and the Annapurnas
   ===================================================================== */
const pLake=(x,z)=>ellipse(x,z,0,40,145,58,.12);
export const POKHARA={
  id:'pokhara',name:'Pokhara',sub:'28.21° N · 83.99° E',size:900,res:290,bound:330,
  spawn:[172,52],yaw:-2.5,
  sky:{top:'#6f9fd8',hor:'#f6dcc0',sun:[-.45,.55,-.5]},
  height(x,z){
    let h=4+fbm(x*.012,z*.012)*7;
    // Sarangkot ridge (north) and the pagoda ridge (south)
    h+=ss(-30,-120,z)*58*(.75+fbm(x*.02,z*.02)*.5)*(.25+.75*ss(70,-40,x));
    h+=46*Math.exp(-((z-140+Math.sin(x*.012)*14)**2)/1300)*ss(170,40,x)*(.8+fbm(x*.03+2,z*.03)*.4);
    h=mix(h,72,ss(18,8,Math.hypot(x+60,z+125)));
    h=mix(h,50,ss(14,7,Math.hypot(x+40,z-134)));
    // terraces on the south-east hills
    const tz=ss(60,120,z)*ss(80,160,x)*ss(330,260,x);
    if(tz>0){const hh=h+ss(60,250,z)*40*fbm(x*.01,z*.01);h=mix(h,Math.floor(hh/2.4)*2.4+.3,tz);}
    // Lakeside flats
    h=mix(h,3.4+fbm(x*.05,z*.05)*.6,ss(80,45,Math.hypot((x-185)*.8,z-50)));
    // Himalaya
    if(z<-200){const r=1-Math.abs(fbm(x*.01,z*.01,5)*2-1);h+=ss(-200,-330,z)*(45+r*110+fbm(x*.04,z*.04)*25);
      const p=(px,pz,H,R)=>{const d=Math.hypot(x-px,z-pz);return H*Math.exp(-d*d/R);};
      h+=p(60,-395,150,900)+p(72,-401,128,420)+p(-210,-420,120,3000)+p(250,-415,110,2600);}
    // Phewa lake + Tal Barahi island
    h=mix(h,-5,ss(1.12,.84,pLake(x,z)));
    h=mix(h,2.2,ss(9,5,Math.hypot(x+30,z-30)));
    return h;
  },
  color(x,z,h,sl,o){
    const n=fbm(x*.08,z*.08);let r=.42+n*.1,g=.66+n*.1,b=.3;
    if(h<1.3){r=.78;g=.72;b=.56;}
    const tz=ss(60,120,z)*ss(80,160,x)*ss(330,260,x);r=mix(r,.72,tz*(.4+n*.3));g=mix(g,.78,tz*.4);b=mix(b,.32,tz*.3);
    const forest=ss(.48,.6,fbm(x*.02+3,z*.02))*ss(10,20,h);r=mix(r,.26,forest*.6);g=mix(g,.46,forest*.5);b=mix(b,.28,forest*.4);
    if(sl>.85||h>90){const k=ss(.85,1.5,sl)*.8+ss(90,130,h);r=mix(r,.58,k);g=mix(g,.56,k);b=mix(b,.54,k);}
    if(h>120){const k=ss(120,150,h+n*25);r=mix(r,.98,k);g=mix(g,.98,k);b=mix(b,1,k);}
    o[0]=r;o[1]=g;o[2]=b;
  },
  places:[
    {id:'home',name:'Home',sub:'Lakeside, Pokhara',pos:[160,40],r:18,text:'Where I grew up. The fishtail peak behind you is Machhapuchhre. Walk to Sarangkot and press F to paraglide.',links:[]},
    {id:'sarangkot',name:'Sarangkot',sub:'Press F to fly',pos:[-60,-125],r:14,text:'The launch site. Press F (or the wing button) to take off and ride the air over Phewa.',links:[]},
    {id:'pagoda',name:'World Peace Pagoda',pos:[-40,134],r:0},
    {id:'barahi',name:'Tal Barahi',pos:[-30,30],r:0},
    {id:'fishtail',name:'Machhapuchhre',pos:[60,-395],r:0,far:true},
    {id:'annapurna',name:'Annapurna',pos:[-210,-420],r:0,far:true}
  ],
  build(scene,ctx){
    reseed(7);const {upd,night,col,plat}=ctx;
    scene.add(terrainMesh(this));waterMesh(scene,this.size,0x5fa3b8,upd);
    trees(scene,this,1500,(x,z,h,sl)=>{
      if(h<1.6||h>120||sl>1.2)return null;if(Math.hypot((x-185)*.8,z-50)<60&&rnd()<.55)return null;
      const tz=ss(60,120,z)*ss(80,160,x)*ss(330,260,x);if(tz>.3&&rnd()<.9)return null;
      const forest=fbm(x*.02+3,z*.02);if(forest<.46&&rnd()<.75)return null;
      return h>60?{pine:true,c:['#3f6a4d','#4c7a55'][rnd()*2|0]}:{c:['#4f8f45','#3f7d3d','#66a04c','#5c9a44'][rnd()*4|0]};
    });
    const list=[];
    for(let k=0;k<3000&&list.length<170;k++){
      const lake=k<1700,x=lake?140+rnd()*100:(rnd()-.5)*600,z=lake?-40+rnd()*170:(rnd()-.5)*420-20,h=this.height(x,z);
      if(h<1.5||h>80||pLake(x,z)<1.32||Math.hypot(x-172,z-52)<16)continue;if(list.some(b=>Math.hypot(b.x-x,b.z-z)<(lake?5.6:12)))continue;if(!lake&&rnd()<.4)continue;
      const w=3+rnd()*2,flat=rnd()<.75;
      list.push({x,z,w,d:w*(1+rnd()*.3),h:lake?3.6+rnd()*5.5:3.2+rnd()*2.2,ry:rnd()*.5,flat,body:['#e8a0a0','#9cc4e4','#f1d27a','#f4efe6','#b6d7a8','#e6b17e','#f4efe6','#d6c1e8'][rnd()*8|0],roof:['#9e4a37','#6d7684'][rnd()*2|0]});
      col.push([x,z,w*.7]);
    }
    houses(scene,this,list,night);
    scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),list.filter(o=>o.flat).map(o=>({x:o.x,y:this.height(o.x,o.z)+o.h-.3,z:o.z,sx:o.w*1.08,sy:.35,sz:o.d*1.08,ry:o.ry,c:'#8c8478'}))));
    const home=new THREE.Group();home.position.set(160,this.height(160,40),40);home.rotation.y=-.4;
    add(home,new THREE.BoxGeometry(6,5,5),std('#b5523b'),0,2.5,0);add(home,new THREE.BoxGeometry(6.2,.4,5.2),std('#f4efe6'),0,5.1,0);add(home,new THREE.BoxGeometry(4,2.6,4),std('#b5523b'),-.6,6.5,0);add(home,new THREE.BoxGeometry(4.2,.3,4.2),std('#f4efe6'),-.6,7.9,0);
    for(const x of [-1.8,0,1.8])add(home,new THREE.BoxGeometry(.9,1.2,.1),std('#5a3b28'),x,2.8,2.55);add(home,new THREE.BoxGeometry(1.1,2,.1),std('#5a3b28'),0,1,2.55);
    scene.add(home);col.push([160,40,4.2]);
    { const a=home.localToWorld(new THREE.Vector3(-2.6,8,0)),b=new THREE.Vector3(166,this.height(166,46)+5,46);bunting(scene,a,b,.8,['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b']);}
    const shore=[];for(let k=0;k<160&&shore.length<46;k++){const a=-.9+rnd()*1.6,x=Math.cos(a)*145*1.12,z=40+Math.sin(a)*58*1.12+rnd()*6;const h=this.height(x,z);if(h<1.4)continue;const s=.9+rnd()*.6;shore.push({x,y:h+s*2.6,z,s,c:['#4f8f45','#5c9a44','#66a04c'][rnd()*3|0]});}
    scene.add(inst(new THREE.IcosahedronGeometry(1.7,0),std('#ffffff'),shore));
    // World Peace Pagoda
    const st=new THREE.Group();st.position.set(-40,50,134);const wh=std('#f7f5ef');
    add(st,new THREE.CylinderGeometry(10,11,2.4,24),wh,0,1.2,0);add(st,new THREE.CylinderGeometry(7.6,8,2.4,24),wh,0,3.6,0);
    add(st,new THREE.SphereGeometry(5.6,22,11,0,Math.PI*2,0,Math.PI/2),wh,0,4.8,0);
    add(st,new THREE.BoxGeometry(2.6,1.8,2.6),std('#c9a447'),0,11,0);add(st,new THREE.ConeGeometry(1.2,6.5,12),std('#d8b04f',{metalness:.4,roughness:.4}),0,14.8,0);
    scene.add(st);col.push([-40,134,11]);
    // Tal Barahi temple on its island
    const tb=new THREE.Group();tb.position.set(-30,2.2,30);
    add(tb,new THREE.BoxGeometry(4,3,4),std('#f2e6d0'),0,1.5,0);add(tb,new THREE.ConeGeometry(4.2,2,4),std('#b8442f'),0,3.8,0,Math.PI/4);
    add(tb,new THREE.BoxGeometry(2.4,1.6,2.4),std('#f2e6d0'),0,5,0);add(tb,new THREE.ConeGeometry(2.6,1.6,4),std('#b8442f'),0,6.4,0,Math.PI/4);add(tb,new THREE.ConeGeometry(.3,1.6,6),std('#d8b04f',{metalness:.4}),0,7.8,0);
    scene.add(tb);
    // boats
    const boats=[];for(let i=0;i<16;i++){const a=rnd()*Math.PI*2,r=.25+rnd()*.6;boats.push({x:Math.cos(a)*145*r,y:.25,z:40+Math.sin(a)*58*r,ry:rnd()*6,c:['#d9453a','#2f6fb3','#f2c84b','#3a9a6a','#e07a3a'][i%5]});}
    const bm=inst(new THREE.BoxGeometry(1.2,.55,4.4),std('#ffffff'),boats);scene.add(bm);
    upd.push(t=>{boats.forEach((b,i)=>{b.x+=Math.sin(b.ry)*.01;b.z+=Math.cos(b.ry)*.01;if(pLake(b.x,b.z)>.85)b.ry+=Math.PI;b.y=.2+Math.sin(t*1.4+i)*.12;b.rx=Math.sin(t+i)*.05;setInst(bm,i,b);});bm.instanceMatrix.needsUpdate=true;});
    // Sarangkot launch: platform, poles and prayer flags
    const ly=72;const pad=add(scene,new THREE.CylinderGeometry(9,10,1,16),std('#c9b89a'),-60,ly-.3,-125);pad.castShadow=false;
    const fl=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
    const pole=(x,z,h)=>{const y=this.height(x,z);add(scene,new THREE.CylinderGeometry(.1,.12,h,5),std('#6b5440'),x,y+h/2,z);return new THREE.Vector3(x,y+h,z);};
    bunting(scene,pole(-68,-118,7),pole(-50,-132,7),1.2,fl);bunting(scene,pole(-68,-118,7),pole(-58,-112,5),.6,fl);
    bunting(scene,pole(-46,128,6),pole(-34,140,6),.8,fl);
    // paragliders circling over the lake
    const gliders=[];for(let i=0;i<9;i++){const g=new THREE.Group();const can=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,1.4,12,1,true,-1.2,2.4),std(['#d9633b','#f2c84b','#2f6fb3','#3a9a6a','#e8a0a0'][i%5],{side:THREE.DoubleSide}));can.rotation.z=Math.PI/2;can.rotation.y=Math.PI/2;can.position.y=4;g.add(can);
      const pil=new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.5),std('#30353f'));g.add(pil);
      const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.3,0),new THREE.Vector3(-3,3.6,0),new THREE.Vector3(0,.3,0),new THREE.Vector3(3,3.6,0)]),new THREE.LineBasicMaterial({color:0x444444}));g.add(lines);
      scene.add(g);gliders.push({g,cx:-80+rnd()*140,cz:-60+rnd()*90,r:25+rnd()*35,y:70+rnd()*50,s:.08+rnd()*.06,p:rnd()*6});}
    upd.push(t=>gliders.forEach(o=>{const a=t*o.s+o.p;o.g.position.set(o.cx+Math.cos(a)*o.r,o.y+Math.sin(t*.2+o.p)*6,o.cz+Math.sin(a)*o.r);o.g.rotation.y=-a;o.g.rotation.z=.25;}));
    clouds(scene,upd,this.size);stars(scene,night);
  }
};
export const MAPS={zurich:ZURICH,pokhara:POKHARA};
