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
export function ellipse(x,z,cx,cz,a,b,rot){const c=Math.cos(rot),s=Math.sin(rot),dx=x-cx,dz=z-cz,u=(dx*c+dz*s)/a,v=(-dx*s+dz*c)/b;return Math.sqrt(u*u+v*v);}
export const nearAny=(x,z,list)=>list.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<r);
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler();
export function setInst(m,i,o){E.set(o.rx||0,o.ry||0,o.rz||0);Q.setFromEuler(E);P.set(o.x,o.y,o.z);S.set(o.sx||o.s||1,o.sy||o.s||1,o.sz||o.s||1);M.compose(P,Q,S);m.setMatrixAt(i,M);}
export function inst(geo,mat,list,shadow=true){
  const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));m.count=list.length;
  list.forEach((o,i)=>{setInst(m,i,o);if(o.c)m.setColorAt(i,C(o.c));});
  m.castShadow=shadow;m.receiveShadow=true;return m;
}
export function add(g,geo,mat,x,y,z,ry=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m;}

export function terrainMesh(map){
  const N=map.res||300,geo=new THREE.PlaneGeometry(map.size,map.size,N,N);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,col=new Float32Array(pos.count*3),tmp=[0,0,0];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=map.height(x,z);pos.setY(i,h);
    const sl=Math.hypot(map.height(x+1.5,z)-h,map.height(x,z+1.5)-h)/1.5;map.color(x,z,h,sl,tmp);col.set(tmp,i*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));m.receiveShadow=true;return m;
}
export function waterMesh(scene,size,color,upd){
  const wg=new THREE.PlaneGeometry(size,size,96,96);wg.rotateX(-Math.PI/2);
  const water=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({color,roughness:.22,metalness:.08,transparent:true,opacity:.88,flatShading:true}));
  water.receiveShadow=true;scene.add(water);
  const base=Float32Array.from(wg.attributes.position.array);
  upd.push(t=>{const a=wg.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=base[i],z=base[i+2];a[i+1]=Math.sin(x*.09+t*1.1)*.16+Math.cos(z*.11+t*.9)*.14;}wg.attributes.position.needsUpdate=true;wg.computeVertexNormals();});
  return water;
}
export function trees(scene,map,n,pick){
  const pines=[],round=[],trunks=[];
  for(let k=0;k<n*5&&pines.length+round.length<n;k++){
    const x=(rnd()-.5)*map.size*.94,z=(rnd()-.5)*map.size*.94,h=map.height(x,z);
    const sl=Math.hypot(map.height(x+2,z)-h,map.height(x,z+2)-h)/2;
    const r=pick(x,z,h,sl);if(!r)continue;const s=.8+rnd()*.9;
    if(r.pine)pines.push({x,y:h+s*2.2,z,s,c:r.c});else round.push({x,y:h+s*2.6,z,s,c:r.c});
    trunks.push({x,y:h+s*.8,z,s});
  }
  const white=std('#ffffff');
  scene.add(inst(new THREE.ConeGeometry(1.5,4.6,6),white,pines));
  scene.add(inst(new THREE.IcosahedronGeometry(1.7,0),white,round));
  scene.add(inst(new THREE.CylinderGeometry(.18,.25,1.8,5),std('#7a5b43'),trunks));
}
export function clouds(scene,upd,size){
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true,transparent:true,opacity:.95});
  const list=[];for(let i=0;i<18;i++){const g=new THREE.Group(),n=3+rnd()*4|0;for(let k=0;k<n;k++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(5+rnd()*7,0),mat);m.position.set(k*7-n*3,rnd()*3,(rnd()-.5)*8);m.scale.y=.6;g.add(m);}g.position.set((rnd()-.5)*size*1.4,110+rnd()*70,(rnd()-.5)*size*1.4);scene.add(g);list.push(g);}
  upd.push((t,dt)=>{list.forEach((g,i)=>{g.position.x+=dt*(2+i%3);if(g.position.x>size*.75)g.position.x=-size*.75;});});
}
export function stars(scene,night){
  const sp=new Float32Array(1800*3);for(let i=0;i<1800;i++){const u=rnd()*Math.PI*2,v=Math.acos(rnd()*.95);sp.set([Math.sin(v)*Math.cos(u)*1500,Math.cos(v)*1500,Math.sin(v)*Math.sin(u)*1500],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(p);
  night.push(k=>{p.material.opacity=k;});return p;
}
// simple house: box body + pitched roof (instanced). list items {x,z,w,d,h,ry,body,roof,flat}
export function houses(scene,map,list,night){
  const bodies=[],roofs=[];
  for(const o of list){const y=map.height(o.x,o.z);bodies.push({x:o.x,y:y+o.h/2-.4,z:o.z,sx:o.w,sy:o.h,sz:o.d,ry:o.ry,c:o.body});
    if(!o.flat)roofs.push({x:o.x,y:y+o.h-.4+o.w*.32,z:o.z,sx:o.w*.74,sy:o.w*.64,sz:o.d*.74,ry:o.ry+Math.PI/4,c:o.roof});}
  const mat=std('#ffffff');scene.add(inst(new THREE.BoxGeometry(1,1,1),mat,bodies));
  const rg=new THREE.ConeGeometry(1,1,4);rg.scale(1.414,1,1.414);scene.add(inst(rg,std('#ffffff'),roofs));
  night.push(k=>{mat.emissive.setRGB(.32*k,.2*k,.07*k);});
}
// a line of little flags (prayer flags / bunting)
export function bunting(scene,a,b,sag,colors){
  const n=Math.max(6,Math.round(a.distanceTo(b)/1.2)),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=Math.sin(Math.PI*t)*sag;pts.push(p);}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4a4a4a})));
  const flags=pts.slice(1,-1).map((p,i)=>({x:p.x,y:p.y-.45,z:p.z,ry:Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2,c:colors[i%colors.length]}));
  const m=inst(new THREE.PlaneGeometry(.8,.9),new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1}),flags,false);scene.add(m);return m;
}
