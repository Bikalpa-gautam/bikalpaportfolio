import * as THREE from 'three';
import {Solids,meshH} from './common.js?v=24';
import {piste} from './maps.js?v=24';
import {roofY} from './house.js?v=24';
// Real walls for the towns: every house is as solid as it looks, roof included, and the big buildings get their
// shape from their own geometry: cut at body height, whatever cannot be reached from outside is wall.
const HIP=(rh,a,b)=>(u,v)=>Math.max(0,rh*Math.min(1-Math.abs(u)/a,(1-Math.abs(v)/b)/.8));
function house(S,map,o){const y=map.height(o.x,o.z),t=o.type||'hip',cs=Math.cos(o.ry),sn=Math.sin(o.ry),at=(u,v)=>[o.x+cs*u+sn*v,o.z-sn*u+cs*v],roof={};
  if(t==='gable'||t==='chalet'||t==='mansard'){roof.rise=o.rise;roof.rf=u=>roofY(o,u);}else if(t!=='flat'){roof.rise=o.rise;roof.rf=HIP(roof.rise,o.w*.56,o.d*.56);}
  S.add(o.x,o.z,o.w/2,o.d/2,o.ry,y-5,y+o.h,roof);
  if(t==='flat'){if(o.top){const [x,z]=at(o.w*.2,0);S.add(x,z,o.w*.25,o.d*.25,o.ry,y+o.h-.2,y+o.h+2.55);}if(o.tank){const [x,z]=at(-o.w*.22,o.d*.18);S.add(x,z,.5,.5,o.ry,y+o.h-.2,y+o.h+1.35);}}}
export function shape(S,root,map,{cell=.25,step=1.2}={}){
  root.updateMatrixWorld(true);const m=root.matrixWorld.elements,ry=Math.atan2(-m[2],m[0]),c=Math.cos(ry),s=Math.sin(ry),ox=m[12],oz=m[14],T=[],V=new THREE.Vector3(),X=new THREE.Matrix4(),I=new THREE.Matrix4();
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  const tri=(g,M)=>{const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;for(let i=0;i<n;i++){V.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);const dx=V.x-ox,dz=V.z-oz,u=dx*c-dz*s,v=dx*s+dz*c;T.push(u,V.y,v);if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;}};
  root.traverse(o=>{if(!o.isMesh||!o.visible||o.userData.soft)return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,I);tri(o.geometry,X.multiplyMatrices(o.matrixWorld,I));}}else tri(o.geometry,o.matrixWorld);});
  if(!T.length)return null;u0-=cell*2;v0-=cell*2;const W=Math.ceil((u1-u0)/cell)+3,D=Math.ceil((v1-v0)/cell)+3;if(W*D>1.2e6)return null;
  const N=W*D,wall=new Uint8Array(N),top=new Float32Array(N).fill(-1e4),und=new Float32Array(N).fill(1e4),flo=new Float32Array(N).fill(-1e4),G=new Float32Array(N).fill(NaN);
  const g=i=>{if(G[i]===G[i])return G[i];const u=u0+(i%W+.5)*cell,v=v0+((i/W|0)+.5)*cell;return G[i]=meshH(map,ox+u*c+v*s,oz-u*s+v*c);};
  const id=(u,v)=>((v-v0)/cell|0)*W+((u-u0)/cell|0),hit=(u,y,v)=>{const i=id(u,v);if(y>top[i])top[i]=y;const h=y-g(i);if(h>2.1){if(y<und[i])und[i]=y;}else if(y>flo[i])flo[i]=y;if(h>.55&&h<1.75)wall[i]=1;};
  const line=(a,b,f)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/(cell*.7)));for(let k=0;k<=n;k++){const t=k/n;f(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);}};
  for(let i=0;i<T.length;i+=9){const a=[T[i],T[i+1],T[i+2]],b=[T[i+3],T[i+4],T[i+5]],d=[T[i+6],T[i+7],T[i+8]],lo=Math.min(a[1],b[1],d[1]),hi=Math.max(a[1],b[1],d[1]);
    const E=[[a,b],[b,d],[d,a]];for(const [p,q] of E)line(p,q,hit);
    // level cuts: this is what stands in the way
    if(hi-lo>.03)for(let y=Math.ceil(lo/.3)*.3;y<=hi;y+=.3){const Q=[];for(const [p,q] of E){if((p[1]-y)*(q[1]-y)<0){const t=(y-p[1])/(q[1]-p[1]);Q.push([p[0]+(q[0]-p[0])*t,y,p[2]+(q[2]-p[2])*t]);}}if(Q.length===2)line(Q[0],Q[1],hit);}
    // seen from above: roofs and floors
    const ar=(b[0]-a[0])*(d[2]-a[2])-(b[2]-a[2])*(d[0]-a[0]);if(Math.abs(ar)<1e-4)continue;
    const iu=q=>(q-u0)/cell|0,iv=q=>(q-v0)/cell|0,a0=iu(Math.min(a[0],b[0],d[0])),a1=iu(Math.max(a[0],b[0],d[0])),b0=iv(Math.min(a[2],b[2],d[2])),b1=iv(Math.max(a[2],b[2],d[2]));
    for(let j=b0;j<=b1;j++)for(let k=a0;k<=a1;k++){const u=u0+(k+.5)*cell,v=v0+(j+.5)*cell,w1=((u-a[0])*(d[2]-a[2])-(v-a[2])*(d[0]-a[0]))/ar,w2=((b[0]-a[0])*(v-a[2])-(b[2]-a[2])*(u-a[0]))/ar;if(w1<0||w2<0||w1+w2>1)continue;hit(u,a[1]+(b[1]-a[1])*w1+(d[1]-a[1])*w2,v);}}
  // the outside: everything that can be reached from the edge
  const out=new Uint8Array(N),q=[];for(let i=0;i<W;i++)q.push(i,(D-1)*W+i);for(let j=0;j<D;j++)q.push(j*W,j*W+W-1);for(const i of q)out[i]=1;
  while(q.length){const i=q.pop(),x=i%W;for(const k of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(k>=0&&k<N&&!out[k]&&!wall[k]){out[k]=1;q.push(k);}}
  // cells of the same kind and height become boxes
  const key=new Int32Array(N);for(let i=0;i<N;i++)key[i]=!out[i]?1+(top[i]<g(i)+3?1e5+Math.round((top[i]+500)/step):Math.round((top[i]+500)/1.2)):und[i]<1e4&&top[i]>und[i]-.01?-(1+Math.round((und[i]+500)/1.2)*4096-Math.round((top[i]+500)/1.2)):0;
  // low steps and floors that can be reached: something to stand on
  for(let i=0;i<N;i++)if(out[i]&&flo[i]>g(i)+.1){if(!key[i])key[i]=5e8+Math.round((flo[i]+500)/.12);}
  let boxes=0;for(let j=0;j<D;j++)for(let i=0;i<W;i++){const k=key[j*W+i];if(!k)continue;let w=1;while(i+w<W&&key[j*W+i+w]===k)w++;let d=1;for(;j+d<D;d++){let ok=true;for(let e=0;e<w;e++)if(key[(j+d)*W+i+e]!==k){ok=false;break;}if(!ok)break;}
    let hi=0,lo=1e9,gr=1e9;for(let b=0;b<d;b++)for(let e=0;e<w;e++){const n=(j+b)*W+i+e;hi+=k>=5e8?flo[n]:top[n];lo=Math.min(lo,und[n]);gr=Math.min(gr,g(n));key[n]=0;}hi/=w*d;
    const u=u0+(i+w/2)*cell,v=v0+(j+d/2)*cell;S.add(ox+u*c+v*s,oz-u*s+v*c,w*cell/2,d*cell/2,ry,k>0?gr-2:lo,k>=5e8?hi:Math.max(hi,k>0?gr+.6:lo+.3));boxes++;}
  return {boxes,within:(x,z,r)=>{const dx=x-ox,dz=z-oz,u=dx*c-dz*s,v=dx*s+dz*c;if(u<u0-r||u>u1+r||v<v0-r||v>v1+r)return false;return u>u0&&u<u1&&v>v0&&v<v1;}};}
// boulders and haystacks, but none that lie on a road or a ski run
export const stones=(ctx,map)=>(map.rocks||[]).filter(([x,z,r])=>r>.45&&ctx.roads.clear(x,z,r+.3,1)&&!(map.id==='zurich'&&(piste(x,z)||[99])[0]<13));
// all of a town; returns what is left of the round shapes: poles, trunks, stalls, fountains
export function* solidify(ctx,map){const S=ctx.solids=new Solids(8),near=new Set(),big=[];for(const o of map.houses||[]){house(S,map,o);near.add(Math.round(o.x*8)+','+Math.round(o.z*8));yield;}
  // parked cars; the box goes when somebody drives off with one
  for(const q of ctx.cars)if(q.parked)for(const o of q.list)o.box=S.add(o.x,o.z,.88,2.1,o.ry,o.y-.5,o.y+1.4,{car:1});
  for(const g of ctx.mass||[]){const q=shape(S,g,map,g.userData.step?{step:g.userData.step}:{});if(q)big.push(q);yield;}for(const b of ctx.walls3||[])S.add(...b);for(const b of map.steps||[])S.add(...b,{car:1});map.steps=null;
  ctx.plan=ctx.col;ctx.col=[...ctx.col,...stones(ctx,map)].filter(([x,z,r])=>!(r>1.6&&(near.has(Math.round(x*8)+','+Math.round(z*8))||big.some(b=>b.within(x,z,0)))));return big;}
// Where people walk: their line beside the road bends round walls, poles and water. For every metre of the way the
// cheapest free place is looked for, close to the usual one and without sudden steps; where there is none they turn back.
export function* dodge(ctx,map,lat){const S=ctx.solids,H=new Map(),done=new Map(),P=new THREE.Vector3(),T=new THREE.Vector3(),Q=.35;for(const c of ctx.col){const [x,z,r]=c;for(let i=Math.floor((x-r-1)/12);i<=Math.floor((x+r+1)/12);i++)for(let j=Math.floor((z-r-1)/12);j<=Math.floor((z+r+1)/12);j++){const k=i*8192+j;let a=H.get(k);if(!a)H.set(k,a=[]);a.push(c);}}
  const path=(cv,sd)=>{const n=Math.ceil(cv.L),base=cv.w/2+lat,lo=-7,hi=Math.ceil((2*base+3)/Q),K=hi-lo+1,X=new Float32Array((n+1)*4);for(let i=0;i<=n;i++){const u=Math.min(.998,i/n);cv.curve.getPointAt(u,P);cv.curve.getTangentAt(u,T);X.set([P.x,P.z,T.x,T.z],i*4);}
    const q=k=>sd*(base-k*Q),bad=(i,l)=>{const x=X[i*4]-X[i*4+3]*l,z=X[i*4+1]+X[i*4+2]*l,g=meshH(map,x,z),y=cv.yf?cv.yf(x,z):g;if(!cv.yf&&g<.5||cv.sp&&cv.yf&&y<.5)return 1;if(S&&(S.inside(x,y+1,z,.32)||S.inside(x,y+.4,z,.25)))return 1;for(const [a,b,r] of H.get(Math.floor(x/12)*8192+Math.floor(z/12))||[])if((a-x)**2+(b-z)**2<(r+.32)**2)return 1;return 0;};
    const pl=new Float32Array(n+1).fill(sd*base),stop=new Uint8Array(n+1);let any=false;const B=new Uint8Array(n+1);for(let i=0;i<=n;i++){B[i]=cv.sp&&(i/n<cv.sp.ua||i/n>cv.sp.ub)?0:bad(i,sd*base);any||=!!B[i];}
    if(any)for(let i=0;i<=n;i++){if(!B[i])continue;let a=Math.max(0,i-12),b=i;for(let j=i;j<=Math.min(n,b+24);j++)if(B[j])b=j;b=Math.min(n,b+12);const m=b-a+1,C=new Float32Array(m*K).fill(1e6),F=new Int16Array(m*K);
      for(let e=0;e<m;e++)for(let k=0;k<K;k++){const l=q(k+lo),c=(bad(a+e,l)?60:0)+Math.abs(k+lo)*.05+(Math.abs(l)<cv.w/2-.2?.1:0);if(!e){if(a===0||k===-lo)C[k]=c;continue;}for(let d=-2;d<=2;d++){const p=k+d;if(p<0||p>=K)continue;const w=C[(e-1)*K+p]+c+Math.abs(d)*.12;if(w<C[e*K+k]){C[e*K+k]=w;F[e*K+k]=p;}}}
      let k=-lo;if(b===n)for(let j=0;j<K;j++)if(C[(m-1)*K+j]<C[(m-1)*K+k])k=j;for(let e=m-1;e>=0;e--){pl[a+e]=q(k+lo);stop[a+e]=bad(a+e,pl[a+e]);k=F[e*K+k];}i=b;}
    return any?{pl,stop,n}:null;};
  for(const v of ctx.people||[]){let a=done.get(v.cv.curve);if(!a)done.set(v.cv.curve,a={});if(a[v.sd]===undefined){a[v.sd]=path(v.cv,v.sd);yield;}v.way=a[v.sd];if(v.way){let i=Math.round(v.u*v.way.n),k=0;while(v.way.stop[i]&&k<400){k++;i=(i+1)%(v.way.n+1);}v.u=i/v.way.n;}}
  // nobody stands inside a wall either
  if(S&&ctx.crew)for(const p of ctx.crew.list){if(p.hero||p.M||!S.inside(p.x,p.y+1,p.z,.1))continue;const q={x:p.x,y:p.y,z:p.z};S.push(q,.45);p.x=q.x;p.z=q.z;}
  return done;}
// low things of the new city that one would otherwise walk through: planters, walls, benches, pillars, sheds
export function low(ctx,map,B){const S=ctx.solids,add=[];for(const b of B||[]){const [x,z,hw,hd,ry,y0,y1]=b,g=Math.max(meshH(map,x,z),S.top(x,z,y0+.35)??-99);if(y0>g+1.2||y1<g+.35||S.inside(x,(Math.max(y0,g)+y1)/2,z))continue;if(ctx.plat.some(p=>p.seg||p.at?false:x>p.x0-.5&&x<p.x1+.5&&z>p.z0-.5&&z<p.z1+.5))continue;add.push([...b,y1<g+.8?{lo:1}:{}]);}for(const b of add)S.add(...b);
  // under the ramps, for whoever comes on foot from the side
  for(const p of ctx.plat){if(!p.seg||!p.yf)continue;const [ax,az,bx,bz]=p.seg,L=Math.hypot(bx-ax,bz-az),n=8,ry=Math.atan2(bx-ax,bz-az);if(L>40)continue;for(let i=0;i<n;i++){const at=t=>[ax+(bx-ax)*t,az+(bz-az)*t],[x,z]=at((i+.5)/n),g=meshH(map,x,z),lo=Math.min(p.yf(...at(i/n)),p.yf(...at((i+1)/n)));if(g>2&&lo>g+.6&&lo<g+7)S.add(x,z,p.w/2-.06,L/n/2,ry,g-1,lo-.12,{car:1});}}
  return add;}
