import * as THREE from 'three';
// Shared building blocks for both places.
export const C=h=>new THREE.Color(h);
export const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.9,flatShading:true,...o});
let seed=11;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;export const reseed=s=>{seed=s;};
export const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,z){const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fbm(x,z,o=4){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,z*f);n+=a;a*=.5;f*=2.03;}return s/n;}
export const ridge=(x,z,o=5)=>1-Math.abs(fbm(x,z,o)*2-1);
export function ellipse(x,z,cx,cz,a,b,rot){const c=Math.cos(rot),s=Math.sin(rot),dx=x-cx,dz=z-cz,u=(dx*c+dz*s)/a,v=(-dx*s+dz*c)/b;return Math.sqrt(u*u+v*v);}
export const nearAny=(x,z,list)=>list.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<r);
// distance to a polyline with varying width → normalised distance (1 = edge)
export function polyDist(x,z,pts,w){let best=1e9,bt=0,bi=0;
  for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
    const d=Math.hypot(x-ax-dx*t,z-az-dz*t)/mix(w[i],w[i+1],t);if(d<best){best=d;bt=t;bi=i;}}
  return {e:best,i:bi,t:bt};}
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler();
export function setInst(m,i,o){E.set(o.rx||0,o.ry||0,o.rz||0,o.order||'XYZ');Q.setFromEuler(E);P.set(o.x,o.y,o.z);S.set(o.sx||o.s||1,o.sy||o.s||1,o.sz||o.s||1);M.compose(P,Q,S);m.setMatrixAt(i,M);}
export function inst(geo,mat,list,shadow=true){
  const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));m.count=list.length;
  list.forEach((o,i)=>{setInst(m,i,o);if(o.c)m.setColorAt(i,C(o.c));});
  m.castShadow=shadow;m.receiveShadow=true;return m;
}
export function add(g,geo,mat,x,y,z,ry=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m;}

/* wind: shared uniforms, updated by the app every frame */
export const WIND={t:{value:0},w:{value:new THREE.Vector2(1,0)},x:1,z:0,speed:4};
export function sway(mat,amount){
  mat.onBeforeCompile=sh=>{sh.uniforms.uT=WIND.t;sh.uniforms.uW=WIND.w;
    sh.vertexShader='uniform float uT;uniform vec2 uW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
      #endif
      float k=clamp(position.y*.3+.55,0.,1.6)*${amount.toFixed(3)};
      float ph=uT*1.6+ip.x*.05+ip.z*.07;
      transformed.xz+=uW*k*(.55+.45*sin(ph))+vec2(sin(ph*2.3),cos(ph*1.7))*k*.15*length(uW);`);};
  mat.customProgramCacheKey=()=>'sway'+amount;return mat;
}

export function terrainMesh(map){
  const N=map.res,size=map.size,geo=new THREE.PlaneGeometry(size,size,N,N);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,H=new Float32Array(pos.count),col=new Float32Array(pos.count*3),tmp=[0,0,0],cell=size/N;
  for(let i=0;i<pos.count;i++){H[i]=map.height(pos.getX(i),pos.getZ(i));pos.setY(i,H[i]);}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=j*(N+1)+i,h=H[k],hx=H[j*(N+1)+Math.min(N,i+1)],hz=H[Math.min(N,j+1)*(N+1)+i];
    map.color(pos.getX(k),pos.getZ(k),h,Math.hypot(hx-h,hz-h)/cell,tmp);col.set(tmp,k*3);}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));m.receiveShadow=true;return m;
}
export function waterMesh(scene,size,color,upd,y=0,geoIn){
  const wg=geoIn||new THREE.PlaneGeometry(size,size,120,120);if(!geoIn)wg.rotateX(-Math.PI/2);
  const water=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({color,roughness:.2,metalness:.08,transparent:true,opacity:.88,flatShading:true}));
  water.position.y=y;water.receiveShadow=true;scene.add(water);
  const base=Float32Array.from(wg.attributes.position.array);
  upd.push(t=>{const a=wg.attributes.position.array,A=.06+WIND.speed*.035,wx=WIND.x,wz=WIND.z;
    for(let i=0;i<a.length;i+=3){const x=base[i],z=base[i+2],p=(x*wx+z*wz)*.08;a[i+1]=base[i+1]+Math.sin(p-t*1.6)*A+Math.cos(x*.11-z*.07+t*.9)*A*.6;}
    wg.attributes.position.needsUpdate=true;wg.computeVertexNormals();});
  return water;
}
export function trees(scene,map,n,pick){
  const pines=[],round=[],trunks=[];
  for(let k=0;k<n*6&&pines.length+round.length<n;k++){
    const x=(rnd()-.5)*map.size*.96,z=(rnd()-.5)*map.size*.96,h=map.height(x,z);
    const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;
    const r=pick(x,z,h,sl);if(!r)continue;const s=(.8+rnd()*1)*(r.s||1);
    if(r.pine)pines.push({x,y:h+s*2.2,z,s,c:r.c});else round.push({x,y:h+s*2.6,z,s,c:r.c});
    trunks.push({x,y:h+s*.8,z,s});
  }
  scene.add(inst(new THREE.ConeGeometry(1.5,4.6,6),sway(std('#ffffff'),.18),pines));
  scene.add(inst(new THREE.IcosahedronGeometry(1.7,0),sway(std('#ffffff'),.22),round));
  scene.add(inst(new THREE.CylinderGeometry(.18,.25,1.8,5),std('#7a5b43'),trunks));
}
export function clouds(scene,upd,size){
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,transparent:true,opacity:.94});
  const list=[];for(let i=0;i<34;i++){const g=new THREE.Group(),n=3+rnd()*5|0,s=1+rnd()*1.4;for(let k=0;k<n;k++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry((5+rnd()*8)*s,0),mat);m.position.set((k*7-n*3)*s,rnd()*3*s,(rnd()-.5)*8*s);m.scale.y=.6;g.add(m);}
    g.position.set((rnd()-.5)*size*1.3,200+rnd()*110,(rnd()-.5)*size*1.3);scene.add(g);list.push(g);}
  const L=size*.7;upd.push((t,dt)=>{list.forEach((g,i)=>{const k=.6+(i%3)*.25;g.position.x+=WIND.x*WIND.speed*dt*k;g.position.z+=WIND.z*WIND.speed*dt*k;
    if(g.position.x>L)g.position.x=-L;if(g.position.x<-L)g.position.x=L;if(g.position.z>L)g.position.z=-L;if(g.position.z<-L)g.position.z=L;});});
}
export function stars(scene,night){
  const sp=new Float32Array(2200*3);for(let i=0;i<2200;i++){const u=rnd()*Math.PI*2,v=Math.acos(rnd()*.95);sp.set([Math.sin(v)*Math.cos(u)*2800,Math.cos(v)*2800,Math.sin(v)*Math.sin(u)*2800],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(p);
  night.push(k=>{p.material.opacity=k;});return p;
}
// houses: box body + pitched or flat roof (instanced)
export function houses(scene,map,list,night,col){
  const bodies=[],roofs=[],slabs=[];
  for(const o of list){const y=map.height(o.x,o.z);bodies.push({x:o.x,y:y+o.h/2-.5,z:o.z,sx:o.w,sy:o.h,sz:o.d,ry:o.ry,c:o.body});
    if(o.flat)slabs.push({x:o.x,y:y+o.h-.4,z:o.z,sx:o.w*1.08,sy:.35,sz:o.d*1.08,ry:o.ry,c:'#8c8478'});
    else roofs.push({x:o.x,y:y+o.h-.5+o.w*.32,z:o.z,sx:o.w*.74,sy:o.w*.64,sz:o.d*.74,ry:o.ry+Math.PI/4,c:o.roof});
    col&&col.push([o.x,o.z,Math.max(o.w,o.d)*.62]);}
  const mat=std('#ffffff');scene.add(inst(new THREE.BoxGeometry(1,1,1),mat,bodies));
  const rg=new THREE.ConeGeometry(1,1,4);rg.scale(1.414,1,1.414);scene.add(inst(rg,std('#ffffff'),roofs));
  if(slabs.length)scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),slabs));
  night.push(k=>{mat.emissive.setRGB(.32*k,.2*k,.07*k);});
}
// a line of little flags that flutter in the wind
export function bunting(scene,upd,a,b,sag,colors){
  const n=Math.max(6,Math.round(a.distanceTo(b)/1.2)),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=Math.sin(Math.PI*t)*sag;pts.push(p);}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4a4a4a})));
  const ry=Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2,face=new THREE.Vector2(Math.sin(ry),Math.cos(ry));
  const flags=pts.slice(1,-1).map((p,i)=>({x:p.x,y:p.y,z:p.z,ry,order:'YXZ',c:colors[i%colors.length]}));
  const g=new THREE.PlaneGeometry(.8,.9);g.translate(0,-.45,0);
  const m=inst(g,new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1}),flags,false);scene.add(m);
  upd.push(t=>{const push=(face.x*WIND.x+face.y*WIND.z)*Math.min(1.2,WIND.speed*.16);flags.forEach((f,i)=>{f.rx=push+Math.sin(t*7+i*1.3)*.12*WIND.speed*.15;setInst(m,i,f);});m.instanceMatrix.needsUpdate=true;});
  return m;
}
// chimney smoke drifting with the wind
export function smoke(scene,upd,sources){
  const N=sources.length*22,pos=new Float32Array(N*3),age=new Float32Array(N);
  for(let i=0;i<N;i++)age[i]=Math.random()*6;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xe9e6e0,size:2.4,transparent:true,opacity:.42,depthWrite:false}));scene.add(p);
  upd.push((t,dt)=>{for(let i=0;i<N;i++){const s=sources[i%sources.length];age[i]+=dt;if(age[i]>6)age[i]=0;const a=age[i];
    pos[i*3]=s[0]+WIND.x*WIND.speed*a*.9+Math.sin(i+a)*.4;pos[i*3+1]=s[1]+a*1.6;pos[i*3+2]=s[2]+WIND.z*WIND.speed*a*.9+Math.cos(i+a)*.4;}
    g.attributes.position.needsUpdate=true;});
}
// grazing animals that wander inside a radius
export function herd(scene,upd,map,centres,n,colors){
  const list=[];for(let i=0;i<n;i++){const c=centres[i%centres.length],a=rnd()*6.28,r=rnd()*c[2];list.push({cx:c[0],cz:c[1],R:c[2],x:c[0]+Math.cos(a)*r,z:c[1]+Math.sin(a)*r,ry:rnd()*6.28,v:0,c:colors[i%colors.length]});}
  const body=inst(new THREE.BoxGeometry(1.1,1,2.1),std('#ffffff'),list.map(o=>({...o,y:0}))),head=inst(new THREE.BoxGeometry(.6,.6,.7),std('#ffffff'),list.map(o=>({...o,y:0})));
  scene.add(body,head);const T={x:0,y:0,z:0,ry:0};
  upd.push((t,dt)=>{list.forEach((o,i)=>{if(Math.random()<.004)o.v=o.v?0:.6+Math.random()*.6;if(Math.random()<.01)o.ry+=(Math.random()-.5);
      if(Math.hypot(o.x-o.cx,o.z-o.cz)>o.R)o.ry=Math.atan2(o.cx-o.x,o.cz-o.z);
      o.x+=Math.sin(o.ry)*o.v*dt;o.z+=Math.cos(o.ry)*o.v*dt;const h=map.height(o.x,o.z);
      T.x=o.x;T.y=h+.95;T.z=o.z;T.ry=o.ry;setInst(body,i,T);T.x=o.x+Math.sin(o.ry)*1.25;T.z=o.z+Math.cos(o.ry)*1.25;T.y=h+1.15+(o.v?0:-.35+Math.sin(t+i)*.1);setInst(head,i,T);});
    body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true;});
}
// birds circling over thermals (they show where the rising air is)
export function birds(scene,upd,thermals){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.4,-1.1,.15,-.2,0,0,-.1, 0,0,.4,1.1,.15,-.2,0,0,-.1]),3));g.computeVertexNormals();
  const list=[];thermals.forEach((th,k)=>{for(let i=0;i<3;i++)list.push({th,p:rnd()*6.28,r:8+rnd()*14,h:30+rnd()*70,s:.35+rnd()*.2});});
  const m=inst(g,new THREE.MeshBasicMaterial({color:0x2a2c33,side:THREE.DoubleSide}),list.map(()=>({x:0,y:0,z:0})),false);scene.add(m);
  upd.push((t,dt,pl,env)=>{const sun=env?env.sun:1;list.forEach((o,i)=>{const a=t*o.s+o.p,base=o.th.y;
    setInst(m,i,{x:o.th.x+Math.cos(a)*o.r,y:base+o.h+Math.sin(t*.3+i)*4+sun*20,z:o.th.z+Math.sin(a)*o.r,ry:-a,rz:.3,sy:1,sx:.8+Math.abs(Math.sin(t*6+i))*.4});});m.instanceMatrix.needsUpdate=true;});
}
