import * as THREE from 'three';
import {mat,LAYER} from './stage.js?v=15';
import {natural} from '../world/surface.js?v=15';
// A diorama block: a top surface z=h(x,z) cut out of the ground, with earth layers on its sides.
// colorAt(x,z,h,slope) returns an sRGB hex for the top. Returns a Group.
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
const rgb=h=>{const n=parseInt(h.slice(1),16),c=natural(new THREE.Color().setRGB(lin((n>>16&255)/255),lin((n>>8&255)/255),lin((n&255)/255)));return [c.r*1.1,c.g*1.1,c.b*1.1];};
export function block({w,d,nx,nz,h,colorAt,bottom=-1.4,layers=['#7d5e43','#9a7350','#b89068','#a97c52']}){
  const g=new THREE.Group();
  const top=new THREE.PlaneGeometry(w,d,nx,nz);top.rotateX(-Math.PI/2);
  const p=top.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)p.setY(i,h(p.getX(i),p.getZ(i)));
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),e=.5,sl=Math.hypot(h(x+e,z)-h(x-e,z),h(x,z+e)-h(x,z-e))/(2*e);col.set(rgb(colorAt(x,z,y,sl)),i*3);}
  top.setAttribute('color',new THREE.BufferAttribute(col,3));top.computeVertexNormals();
  const tm=new THREE.Mesh(top,mat('#ffffff',{vertexColors:true,flatShading:false,roughness:1,surf:LAYER.grass,span:2.2,grain:1,bump:1.4}));tm.receiveShadow=tm.castShadow=true;g.add(tm);
  // sides: one strip per edge, banded like soil layers
  const pos=[],cl=[],L=layers.map(rgb);
  // soil layers follow the surface: each band is a fixed share of the depth below it
  const F=[0,.34,.58,.8,1];
  const edge=(pts)=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],t0=h(x0,z0),t1=h(x1,z1);
      for(let k=0;k<4;k++){const a0=bottom+(t0-bottom)*F[k],a1=bottom+(t1-bottom)*F[k],b0=bottom+(t0-bottom)*F[k+1],b1=bottom+(t1-bottom)*F[k+1],c=L[k%L.length];
        pos.push(x0,a0,z0,x1,a1,z1,x1,b1,z1,x0,a0,z0,x1,b1,z1,x0,b0,z0);for(let q=0;q<6;q++)cl.push(...c);}}};
  const sx=w/nx,sz=d/nz,X=w/2,Z=d/2,line=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
  edge(line(-X,X,nx,x=>[x,Z]));edge(line(X,-X,nx,x=>[x,-Z]));edge(line(Z,-Z,nz,z=>[X,z]));edge(line(-Z,Z,nz,z=>[-X,z]));
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));sg.computeVertexNormals();
  const sm=new THREE.Mesh(sg,mat('#ffffff',{vertexColors:true,roughness:1,surf:LAYER.rock,span:1.9,grain:1,bump:1.6}));sm.castShadow=sm.receiveShadow=true;g.add(sm);
  const bm=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat('#6e5440'));bm.rotation.x=Math.PI/2;bm.position.y=bottom;g.add(bm);
  g.userData.top=tm;return g;
}
