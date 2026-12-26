import * as THREE from 'three';
import {inst,meshH,mix,ss,GFX} from './common.js?v=21';
import {ashlar,iron} from './landmarks.js?v=21';
// The embankments of the Limmat in the middle of the town: level ground from the houses to a wall of cut stone at the water, with an iron
// railing on it. The drawn terrain is too coarse for such an edge, so the embankment lies on top of it and carries whoever walks there.
const A0=5.75,A1=[15.6,14.2],REACH=[[-103,36],[-31,22]],SPAN=[[-70,3],[-20,3],[10,4]],
  // the bridges stand square to the river, so they meet the two walls a little up or down stream
  off=(z,s)=>Math.min(...SPAN.map(([c,w])=>Math.abs(z-c+s*2.1)-w));
export function quayLevel(map,zr){const slope=z=>(zr(z+1)-zr(z-1))/2,T=REACH.map(([a,b],i)=>{const s=i?-1:1,raw=[];for(let z=a-6;z<=b+6;z++)raw.push(map.height(zr(z)+s*15,z));return raw.map((_,k)=>{let q=0,n=0;for(let j=-5;j<=5;j++)if(raw[k+j]!==undefined){q+=raw[k+j];n++;}let y=q/n;const z=a-6+k;return mix(y,3.14,ss(6,.6,off(z,s)));});});
  const f=(x,z)=>{const dx=x-zr(z),i=dx>0?0:1,[a,b]=REACH[i];if(z<a||z>b)return null;const m=slope(z),d=Math.abs(dx)/Math.sqrt(1+m*m);if(d<A0||d>A1[i])return null;const k=z-a+6,j=Math.floor(k),y=mix(T[i][j],T[i][j+1]??T[i][j],k-j),e=Math.min(z-a,b-z);return e<5?mix(meshH(map,x,z),y,ss(0,5,e)):y;};
  f.on=(x,z)=>Math.max(meshH(map,x,z),f(x,z)??-99);f.slope=slope;
  // the line at a distance from the middle of the river, for laying the pavement
  f.line=(i,d,step=3)=>{const [a,b]=REACH[i],p=[];for(let z=a;z<=b;z+=step){const m=slope(z);p.push([zr(z)+(i?-1:1)*d*Math.sqrt(1+m*m),z]);}return p;};return f;}
export function quayWalls(scene,ctx,zr,f){const wall=[],cap=[],post=[],bar=[];
  for(const s of [-1,1]){const i=s>0?0:1,[r0,r1]=REACH[i];for(let z=-560;z<(s>0?32:26);){const inn=z>r0+2&&z<r1-2,st=inn?2:4,m=f.slope(z),q=Math.sqrt(1+m*m),a=Math.atan(m),x=zr(z)+s*(inn?6*q:6.2),y=inn?f(zr(z)+s*7*q,z):null,under=inn&&off(z,s)<.2,top=y===null?1.7:under?2.7:y+.1;
    wall.push({x,y:(top-1.4)/2,z,sx:1,sy:top+1.4,sz:(st*q+.4)/4,ry:a,c:'#aaa291'});if(!under)cap.push({x,y:top+.05,z,sx:1,sy:.75,sz:(st*q+.06)/4.25,ry:a,c:'#bfb7a5'});if(inn)ctx.walls3.push([x,z,.32,st*q/2+.06,a,-6,top]);z+=st;}}
  // where the wall ends at the opera a block of the same stone closes the corner, as high as the street behind it
  {const z=33.4,x=zr(z)+8.1,a=Math.PI/2-.2,y=f(zr(29)+7,29)+.6;wall.push({x,y:(y-1.4)/2,z,sx:3.7,sy:y+1.4,sz:1.2,ry:a,c:'#aaa291'});cap.push({x,y:y+.05,z,sx:3,sy:.75,sz:1.17,ry:a,c:'#bfb7a5'});ctx.walls3.push([x,z,1.85,2.4,a,-6,y+.1]);}
  // the railing: from one bridge to the next, a metre at a time
  const at=(z,s)=>{const q=Math.sqrt(1+f.slope(z)**2);return [zr(z)+s*6*q,f(zr(z)+s*7*q,z)+.1];};
  for(const s of [-1,1]){const [r0,r1]=REACH[s>0?0:1],on=z=>z>r0+3&&z<r1-(s>0?4.6:3)&&off(z,s)>-.45;for(let z=r0+3,k=0;z<r1-3;z++){if(!on(z)){k=0;continue;}const [x,y]=at(z,s),go=on(z+1);if(k++%2===0||!go)post.push({x,y:y+.5,z,sx:1,sy:1,sz:1});if(!go)continue;const [u,v]=at(z+1,s),L=Math.hypot(u-x,1,v-y),a=Math.atan2(u-x,1);
    ctx.walls3.push([(x+u)/2,z+.5,.1,.56,a,Math.min(y,v)-.3,(y+v)/2+.95]);for(const h of [.94,.52])bar.push({x:(x+u)/2,y:(y+v)/2+h,z:z+.5,sx:h>.9?1.5:1,sy:1,sz:L+.01,ry:a,rx:-Math.atan2(v-y,Math.hypot(u-x,1)),order:'YXZ'});}}
  scene.add(inst(new THREE.BoxGeometry(1,1,4),ashlar('#ffffff',{span:1.9}),wall,false),inst(new THREE.BoxGeometry(1.3,.16,4.25),ashlar('#ffffff',{span:1.3}),cap,false),inst(new THREE.CylinderGeometry(.028,.034,.96,GFX.lite?5:8),iron('#2c3033'),post,false),inst(new THREE.CylinderGeometry(.021,.021,1,6).rotateX(Math.PI/2),iron('#2c3033'),bar,false));}
