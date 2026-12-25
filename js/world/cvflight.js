import * as THREE from 'three';
import {Player} from './player.js?v=11';
import {loadPeople,staff} from './human.js?v=11';
import {fbm,ridge,ss,mix,hash,rnd,reseed,pick,inst,setInst,std,sway,groundMaterial,houses,lin,paint,paint2,alpine,bunting,WIND} from './common.js?v=11';
// The CV as a flight: scrolling moves the wing forward along a valley. Each entry is a turnpoint cylinder;
// the landscape changes with the chapter and the day runs from morning to a sunset landing.

const BIOMES=['Education','Research','Teaching','Honours','Publications','Tools'];
const GRASS=['#7cab4a','#86ad55','#9dbb5e','#a9b45a','#80a955','#8fb25a'];
const AMP=[230,130,280,110,160,140];
const FIELDW=[.95,1,.35,1,.55,.6];
const TREES=[['#3f8a3d','#56a044','#2f7a37','#4a9440'],['#2f5a3e','#3c6a47','#4c7a55','#6a9850'],['#2f5a3e','#3c6a47','#2b4f38'],['#d9963a','#c2663f','#e0b84a','#a8742f','#7da557','#b5552f'],['#5f8f45','#6a9850','#4c7a55'],['#6a9850','#7da557','#5f8f45']];
const KEYS=[[-6,'#26335f','#b07a78'],[0,'#5b78b4','#f0a070'],[10,'#7395cc','#f6cfa3'],[25,'#6f9fd8','#f1e3cf'],[90,'#5e93d6','#eef0ec']].map(([e,a,b])=>[e,new THREE.Color(a),new THREE.Color(b)]);

export function startFlight(canvas,o){
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){return false;}
  if(!renderer.getContext())return false;
  const small=matchMedia('(max-width:760px)').matches,coarse=matchMedia('(pointer:coarse)').matches;
  const PR_MAX=Math.min(devicePixelRatio,coarse?1.75:1.6);let pr=PR_MAX;renderer.setPixelRatio(pr);
  const perf={n:0,sum:0,last:0},ADAPT=!/[?&]debug/.test(location.search);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
  const {D,D0,SEG,n,chapters}=o;reseed(5);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(56,1,.5,6000);
  const fog=new THREE.Fog(0xffffff,500,2600);scene.fog=fog;

  /* ---------- where we are ---------- */
  const chapterAt=s=>{const i=Math.max(0,Math.min(n-1,Math.round((s-D0)/SEG)));return s>D0+(n-1)*SEG+SEG*.6?5:Math.max(0,BIOMES.indexOf(chapters[i]));};
  const W6=new Float32Array(6);
  const biome=s=>{W6.fill(0);for(const d of [-170,-85,0,85,170])W6[chapterAt(s+d)]+=.2;return W6;};
  const dot=a=>{let r=0;for(let i=0;i<6;i++)r+=W6[i]*a[i];return r;};
  const px=s=>140*Math.sin(s/900)+50*Math.sin(s/330+1.2);
  const LAND=D-70;

  function height(x,z){
    const s=-z,p=px(s),dv=Math.abs(x-p);biome(s);
    let h=7+fbm(x*.007+1,z*.007)*12;
    const wall=ss(80,470,dv);
    h+=wall*(40+Math.pow(ridge(x*.0045+2,z*.0045),1.35)*dot(AMP))*(.55+.45*fbm(x*.0018+4,z*.0018));
    h+=108*Math.exp(-((x-px(-30))**2)/2600-((s+30)**2)/5200);
    const lake=W6[4];if(lake>0)h=mix(h,-5,ss(1.15,.75,Math.hypot((x-p)/150,0))*lake*ss(.3,.9,lake));
    const land=ss(LAND-700,LAND-420,s);if(land>0)h=mix(h,4+fbm(x*.03,z*.03)*1.5,ss(170,90,dv)*land*(1-ss(LAND+260,LAND+420,s)));
    const rx=p+34*Math.sin(s/190),dr=Math.abs(x-rx),flood=(1-wall)*(1-land);h=mix(h,Math.min(h,2.2+dr*.04),ss(60,18,dr)*flood);h=mix(h,Math.min(h,-2.2),ss(15,7,dr)*flood);
    h+=ss(LAND+180,LAND+900,s)*(120+ridge(x*.004,z*.004)*280);
    return h;
  }
  function color(x,z,h,sl,c,gx,gz){
    const s=-z,n1=fbm(x*.08,z*.08),m=fbm(x*.02+3,z*.02);biome(s);
    paint(c,'#86ad55',1);for(let i=0;i<6;i++)if(W6[i]>0)paint(c,GRASS[i],W6[i]/(W6.slice(0,i+1).reduce((a,b)=>a+b,0)||1));
    paint(c,'#a3bd5f',m*.5);c[0]*=.9+n1*.18;c[1]*=.9+n1*.18;c[2]*=.9+n1*.18;
    const p=px(s),wall=ss(80,470,Math.abs(x-p)),forest=ss(.5,.6,fbm(x*.012+7,z*.012))*ss(10,18,h);
    const fw=dot(FIELDW),lw=ss(LAND-760,LAND-480,s)*ss(200,110,Math.abs(x-p));c[3]=ss(.3,.15,sl)*(1-wall*1.4)*fw*ss(1.6,2.6,h)*(1-forest)*(1-lw);paint(c,'#9cbf5c',lw*.7);
    c[4]=W6[0]*ss(.12,.2,sl)*(1-ss(.55,.75,sl))*ss(18,28,h)*(1-ss(90,110,h))*(1-forest);
    paint(c,W6[3]>.5?'#9c7a3c':'#3f6a3d',forest*.85);
    alpine(c,x,z,h,sl,gx,gz,{steep0:.8,steep1:1.35,rock0:120,rock1:160,snow0:175,snow1:210,snowSteep:1.15,minH:30,granite:'#a2a5aa'});
    if(h<1.6)paint(c,'#d6cba9',ss(1.6,.3,h));
  }

  /* ---------- terrain ---------- */
  const zFront=400,zBack=-(D+1500),L=zFront-zBack,WX=2200,cell=small?22:15,nx=Math.round(WX/cell),nz=Math.round(L/cell);
  const geo=new THREE.PlaneGeometry(WX,L,nx,nz);geo.rotateX(-Math.PI/2);geo.translate(0,0,(zFront+zBack)/2);
  const pos=geo.attributes.position,H=new Float32Array(pos.count),col=new Float32Array(pos.count*3),mask=new Float32Array(pos.count*2),tmp=[0,0,0,0,0];
  for(let i=0;i<pos.count;i++){H[i]=height(pos.getX(i),pos.getZ(i));pos.setY(i,H[i]);}
  const cx=WX/nx,cz=L/nz;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const k=j*(nx+1)+i,h=H[k];
    const gx=(H[j*(nx+1)+Math.min(nx,i+1)]-H[j*(nx+1)+Math.max(0,i-1)])/(cx*2),gz=(H[Math.min(nz,j+1)*(nx+1)+i]-H[Math.max(0,j-1)*(nx+1)+i])/(cz*2);
    tmp[3]=tmp[4]=0;color(pos.getX(k),pos.getZ(k),h,Math.hypot(gx,gz),tmp,gx,gz);col[k*3]=lin(tmp[0]);col[k*3+1]=lin(tmp[1]);col[k*3+2]=lin(tmp[2]);mask[k*2]=tmp[3];mask[k*2+1]=tmp[4];}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('aMask',new THREE.BufferAttribute(mask,2));geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,groundMaterial({fieldPal:['#a6cf5a','#dcc25e','#c99a4e','#9fc6c2*','#e9cf48','#7fb04a','#b3cc6e','#9a7a55','#d9bf63','#8fc04e'],fieldSize:[44,28],terrPal:['#a6cf5a','#9bc957','#b2d26a','#a1cb5e'],hedge:'#5c7f3e'}));scene.add(ground);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(WX,L),new THREE.MeshStandardMaterial({color:'#3f8fa3',roughness:.12,metalness:.15,transparent:true,opacity:.9}));water.rotation.x=-Math.PI/2;water.position.set(0,0,(zFront+zBack)/2);scene.add(water);
  const gy=(x,s)=>Math.max(0,height(x,-s));

  /* ---------- trees and villages ---------- */
  const pines=[],rounds=[],trunks=[];const T=small?1400:2800;
  for(let k=0;k<T*8&&pines.length+rounds.length<T;k++){
    const s=-60+rnd()*(D+500),x=px(s)+(rnd()-.5)*1300,z=-s,h=height(x,z);if(h<1.8||h>150)continue;
    const sl=Math.hypot(height(x+4,z)-h,height(x,z+4)-h)/4;if(sl>1.1)continue;
    const f=fbm(x*.012+7,z*.012);if(f<.5&&rnd()<.88)continue;biome(s);
    let bi=0,bw=0;for(let i=0;i<6;i++)if(W6[i]>bw){bw=W6[i];bi=i;}
    const c=pick(TREES[bi]),sc=.9+rnd()*.9,pine=(bi===1||bi===2)?rnd()<.75:h>70;
    (pine?pines:rounds).push({x,y:h+sc*(pine?2.2:2.6),z,s:sc*1.3,c});trunks.push({x,y:h+sc*.8,z,s:sc*1.3});}
  scene.add(inst(new THREE.ConeGeometry(1.5,4.6,6),sway(std('#ffffff'),.18),pines,false),inst(new THREE.IcosahedronGeometry(1.7,0),sway(std('#ffffff'),.22),rounds,false),inst(new THREE.CylinderGeometry(.18,.25,1.8,5),std('#6e5240'),trunks,false));
  const STY=[
    ()=>({type:rnd()<.8?'flat':'hip',body:pick(['#e98b8b','#f0b3c2','#7fb2e0','#f2cf63','#f5a65b','#9ccf88','#c8a6e0','#f4efe6','#7fd1c1']),roof:pick(['#4f6fa8','#a8473a']),tank:rnd()<.6?'#2a2d33':null,h:4+rnd()*4}),
    ()=>({type:rnd()<.6?'gable':'hip',body:pick(['#efe7d8','#e8dcc6','#e7d2b0','#c9d6d4','#e8c9a8']),roof:pick(['#a8513b','#94493a','#7d7f86']),h:4+rnd()*2.5}),
    ()=>({type:'chalet',body:pick(['#8a5a3c','#7a4f35','#9a6a48']),roof:pick(['#5a5f68','#6b5446']),h:3.6+rnd()*1.4}),
    ()=>({type:'gable',body:pick(['#e3d3b4','#d9c29a','#efe4cf','#e9d3ab']),roof:pick(['#9c4a33','#b0573b']),h:4+rnd()*3}),
    ()=>({type:rnd()<.5?'gable':'hip',body:pick(['#efe4cf','#a9bccb','#e2b8a8','#b9c7b0','#f2ece0']),roof:pick(['#9c4a33','#5f6670']),h:5+rnd()*3}),
    ()=>({type:'gable',body:pick(['#efe7d8','#d8c5a8']),roof:pick(['#a8513b','#6b4a3a']),h:4+rnd()*2})];
  const list=[],hmap={height:(x,z)=>height(x,z)};
  for(let v=0;v*430+260<D-300;v++){const s=260+v*430,side=v%2?1:-1,cxv=px(s)+side*(110+rnd()*80),czv=-s;biome(s);let bi=0,bw=0;for(let i=0;i<6;i++)if(W6[i]>bw){bw=W6[i];bi=i;}
    for(let k=0;k<160&&k>=0;k++){const a=rnd()*6.28,d=5+rnd()*46,x=cxv+Math.cos(a)*d,z=czv+Math.sin(a)*d,h=height(x,z);if(h<2)continue;const sl=Math.hypot(height(x+3,z)-h,height(x,z+3)-h)/3;if(sl>.5)continue;
      if(list.some(b=>Math.hypot(b.x-x,b.z-z)<8))continue;const w=3.4+rnd()*1.6;list.push({x,z,w,d:w*1.2,ry:rnd()*6.28,...STY[bi]()});if(list.filter(b=>Math.hypot(b.x-cxv,b.z-czv)<60).length>13)break;}}
  houses(scene,hmap,list,[],null);
  // prayer flags on the launch hill, a windsock on the landing meadow
  const upd=[];const hp=new THREE.Vector3(px(-30),height(px(-30),30),30);
  const pole=(x,z,hh)=>{const y=height(x,z);const m=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,hh,5),std('#6b5440'));m.position.set(x,y+hh/2,z);scene.add(m);return new THREE.Vector3(x,y+hh,z);};
  const FL=['#2f6fb3','#f4f2ec','#d9453a','#3a9a6a','#f2c84b'];
  bunting(scene,upd,pole(hp.x-14,40,7),pole(hp.x+12,22,7),1.2,FL);bunting(scene,upd,pole(hp.x-14,40,7),pole(hp.x-4,4,6),1,FL);
  const lx=px(LAND)+18,lz=-LAND-10,ly=height(lx,lz),sock=new THREE.Group();sock.position.set(lx,ly+6,lz);scene.add(sock);pole(lx,lz,6);
  for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.5-i*.08,.42-i*.08,.9,10,1,true),std(i%2?'#f4efe6':'#d9633b',{side:THREE.DoubleSide}));m.rotation.z=Math.PI/2;m.position.x=.45+i*.9;sock.add(m);}

  /* ---------- turnpoints ---------- */
  // a turnpoint: a faint column of light that fades away when the camera comes close
  const tpMat=(x,z)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uG:{value:.3},uC:{value:new THREE.Color('#d9633b')},uCtr:{value:new THREE.Vector2(x,z)}},
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uG;uniform vec3 uC;uniform vec2 uCtr;varying vec2 vU;void main(){float a=pow(1.-vU.y,2.4)*.3+smoothstep(.985,1.,1.-vU.y)*.45;float band=step(.5,fract(vU.x*24.))*.35+.65;float near=smoothstep(22.,90.,length(cameraPosition.xz-uCtr));gl_FragColor=vec4(uC*(1.+uG),a*uG*band*near);\n#include <colorspace_fragment>\n}'});
  const tps=[];for(let i=0;i<n;i++){const s=D0+i*SEG,x=px(s),y=gy(x,s),m=new THREE.Mesh(new THREE.CylinderGeometry(13,13,240,48,1,true),tpMat(x,-s));m.position.set(x,y+120,-s);m.renderOrder=2;scene.add(m);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(13,.55,6,48),std('#d9633b',{emissive:0xd9633b,emissiveIntensity:.5}));ring.rotation.x=Math.PI/2;ring.position.set(x,y+.6,-s);scene.add(ring);tps.push({m,s});}

  /* ---------- clouds and birds ---------- */
  const puffs=[];for(let k=0;k<(small?36:70);k++){const s=rnd()*(D+400),side=rnd()<.5?-1:1,x=px(s)+side*(45+rnd()*420),y=95+rnd()*130,sc=1+rnd()*1.8;
    for(let j=0;j<4+rnd()*4;j++)puffs.push({x:x+(j-3)*7*sc+(rnd()-.5)*5,y:y+rnd()*5*sc,z:-s+(rnd()-.5)*12*sc,s:(5+rnd()*7)*sc,sy:(3+rnd()*4)*sc,ry:rnd()*3});}
  const cloudMesh=inst(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,transparent:true,opacity:.94,emissive:0x5a6680,emissiveIntensity:.22}),puffs,false);scene.add(cloudMesh);
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.4,-1.1,.15,-.2,0,0,-.1,0,0,.4,1.1,.15,-.2,0,0,-.1]),3));
  const birds=[];for(let f=0;f<9;f++){const s=200+f*(D/9),x0=px(s)+(rnd()-.5)*300,y0=110+rnd()*80;for(let i=0;i<7;i++){const r=Math.ceil(i/2),sd=i%2?1:-1;birds.push({ox:x0+r*2.2*sd,oy:y0,oz:-s+r*2.4,p:rnd()*6,x:0,y:0,z:0,ry:0});}}
  const birdMesh=inst(bg,new THREE.MeshBasicMaterial({color:0x2a2c33,side:THREE.DoubleSide}),birds,false);birdMesh.frustumCulled=false;scene.add(birdMesh);

  /* ---------- the wing (same as in the world) and its shadow ---------- */
  const pilot=new Player();pilot.wing.visible=true;pilot.legL.rotation.x=pilot.legR.rotation.x=-1.1;pilot.armL.rotation.x=pilot.armR.rotation.x=-2.6;scene.add(pilot.group);let crew=null;
  loadPeople().then(()=>{crew=staff(scene);pilot.embody(crew,{skin:'#c08a62',hair:'#1d1713',shirt:'#d9633b',pants:'#2b3346',shoe:'#f4efe6',extra:'#3f6a8a',sleeve:true,wear:['hair','pack']});pilot.wear('helmet');if(o.still)frame(true);}).catch(()=>{});
  const sc=document.createElement('canvas');sc.width=sc.height=64;const g2=sc.getContext('2d'),gr=g2.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(20,24,34,.5)');gr.addColorStop(1,'rgba(20,24,34,0)');g2.fillStyle=gr;g2.fillRect(0,0,64,64);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);

  /* ---------- sky and light ---------- */
  const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 top,hor,sunCol,sunDir;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.5));vec3 sd=normalize(sunDir);float s=max(dot(vP,sd),0.);
    float low=1.-smoothstep(.0,.35,sd.y);c+=sunCol*(smoothstep(.9993,.9996,s)*3.+pow(s,10.)*.3+pow(s,3.)*.14*low*(1.-smoothstep(0.,.3,vP.y)));gl_FragColor=vec4(c,1.);}`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),skyMat);scene.add(sky);
  const hemi=new THREE.HemisphereLight(0xe6eef7,0x6b7a4f,1.05),sun=new THREE.DirectionalLight(0xfff0d8,2.5);scene.add(hemi,sun,sun.target);
  const cTop=new THREE.Color(),cHor=new THREE.Color(),sd=new THREE.Vector3();
  function light(s){const u=s/D,el=mix(16,40,ss(0,.42,u))-35*ss(.5,1,u)+2,az=mix(.2,-1.45,u);
    sd.set(Math.cos(az)*Math.cos(el*Math.PI/180),Math.sin(el*Math.PI/180),Math.sin(az)*Math.cos(el*Math.PI/180)).normalize();
    let i=0;while(i<KEYS.length-2&&el>KEYS[i+1][0])i++;const t=ss(KEYS[i][0],KEYS[i+1][0],el);cTop.copy(KEYS[i][1]).lerp(KEYS[i+1][1],t);cHor.copy(KEYS[i][2]).lerp(KEYS[i+1][2],t);
    skyMat.uniforms.top.value.copy(cTop);skyMat.uniforms.hor.value.copy(cHor);skyMat.uniforms.sunDir.value.copy(sd);skyMat.uniforms.sunCol.value.set(el<12?'#ffb070':'#fff1d6');fog.color.copy(cHor);
    sun.intensity=mix(.9,2.6,ss(0,22,el));sun.color.set(el<12?'#ffc38c':'#fff0d8');hemi.intensity=mix(.75,1.05,ss(0,20,el));}

  /* ---------- loop ---------- */
  let sNow=Math.max(0,o.progress()),last=performance.now(),raf=0;
  const P=new THREE.Vector3(),F=new THREE.Vector3(),camT=new THREE.Vector3(),look=new THREE.Vector3(),lookS=new THREE.Vector3();
  function alt(s){const cruise=mix(118,82,ss(0,1100,s))+16*Math.sin(s/720)+10*W6[3];const x=px(Math.min(s,LAND));const gl=gy(x,Math.min(s,LAND))+1.2;return mix(cruise,gl,ss(LAND-640,LAND,s));}
  function place(s,t,snap){
    biome(s);const sp=Math.min(s,LAND),x=px(sp),y=alt(s),dx=(px(sp+2)-px(sp-2))/4,dd=(px(sp+6)-2*px(sp)+px(sp-6))/36,landed=s>=LAND-2;
    const yaw=Math.atan2(dx,-1),bank=landed?0:Math.max(-.5,Math.min(.5,-dd*260));
    P.set(x,y+(landed?0:Math.sin(t*1.2)*.35),-sp);pilot.group.position.copy(P);pilot.group.rotation.set(landed?0:Math.sin(t*.9)*.03,yaw,bank*.8,'YXZ');
    pilot.prop.rotation.z+=.6;
    const gh=gy(x,sp);shadow.position.set(x,gh+.25,-sp);const hgt=Math.max(1,y-gh);shadow.scale.setScalar(6+hgt*.05);shadow.material.opacity=Math.max(0,1-hgt/140);
    F.set(Math.sin(yaw),0,Math.cos(yaw));
    const lk=ss(LAND-300,LAND,s),back=(small?30:26)+lk*10,up=(small?10:8)+lk*4;camT.copy(P).addScaledVector(F,-back);camT.y+=up;camT.x+=F.z*(small?0:-5);
    const cg=gy(camT.x,-camT.z)+4;if(camT.y<cg)camT.y=cg;
    look.copy(P).addScaledVector(F,30+lk*130);look.y+=-4+lk*26;
    if(snap){camera.position.copy(camT);lookS.copy(look);}else{camera.position.lerp(camT,.12);lookS.lerp(look,.15);}
    camera.lookAt(lookS);sky.position.copy(camera.position);
    sun.position.copy(P).addScaledVector(sd,300);sun.target.position.copy(P);
    for(const tp of tps){const g=Math.exp(-(((s-tp.s)/90)**2));tp.m.material.uniforms.uG.value=.34+g*.62;}
    birds.forEach((b,i)=>{const a=t*.4+b.p;b.x=b.ox+Math.sin(a*.3)*20;b.y=b.oy+Math.sin(a)*2;b.z=b.oz-t*6%600;b.ry=Math.PI;b.sx=.9+Math.abs(Math.sin(t*5+i))*.5;setInst(birdMesh,i,b);});birdMesh.instanceMatrix.needsUpdate=true;
    sock.rotation.y=Math.sin(t*.4)*.3+.6;
  }
  function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
    if(small)camera.setViewOffset(w,h,0,h*.17,w,h);else camera.setViewOffset(w,h,-w*.15,h*.04,w,h);camera.updateProjectionMatrix();}
  addEventListener('resize',()=>{resize();if(o.still)frame(true);});resize();
  function frame(once){
    const now=performance.now(),raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;const t=now/1000;
    if(ADAPT&&!once){perf.n++;perf.sum+=raw;if(now-perf.last>2500&&perf.n>40&&(perf.k=(perf.k||0)+1)<2){perf.n=perf.sum=0;perf.last=now;}else if(now-perf.last>2500&&perf.n>40){const avg=perf.sum/perf.n;perf.n=perf.sum=0;perf.last=now;const nx=avg>.036?Math.max(Math.min(coarse?1.25:1,PR_MAX),pr-.25):avg<.018?Math.min(PR_MAX,pr+.25):pr;if(nx!==pr){pr=nx;renderer.setPixelRatio(pr);resize();}}}
    const target=o.still?90:Math.max(0,Math.min(D,o.progress()));sNow+=(target-sNow)*(once?1:1-Math.exp(-dt*2.4));if(Math.abs(target-sNow)<.05)sNow=target;
    WIND.t.value=t;WIND.w.value.set(.18,.08);WIND.x=1;WIND.z=0;WIND.speed=3;for(const f of upd)f(t,dt);
    light(sNow);place(sNow,t,once);o.onWaypoint&&o.onWaypoint(sNow);
    if(crew){pilot.mode=sNow>=LAND-2?'walk':'fly';pilot.speed=0;pilot.onGround=true;pilot.show(.016);camera.updateMatrixWorld();crew.update(.016,camera);}
    renderer.render(scene,camera);
  }
  if(/[?&]debug/.test(location.search))window.__cv={scene,ground,camera};
  frame(true);
  if(!o.still){const loop=()=>{raf=requestAnimationFrame(loop);if(!document.hidden)frame(false);};loop();}
  return true;
}
