import {rest} from './slice.js?v=23';
import {lamplit} from './lamp.js?v=23';
import * as THREE from 'three';
import {GFX,SKY,std as std0,rbox,noise} from './common.js?v=23';
// Car bodies are pulled over smooth outlines like the clay model of a studio: an outline seen from above, a profile for the sides, the
// nose and the tail, and a cabin on top. Windows, lamps, grille, wheel arches and shut lines are then cut out of that skin.
// The same shapes serve the cars to drive, the traffic and what is parked at the kerb. All designs are our own.

/* ---------- a skin of triangles that can be cut ---------- */
// a corner of the skin: place 0-2, normal 3-5, way round from the middle of the nose 6 and of the tail 7, share of the height 8, and where
// it lies on the outline from above: z 9, x 10
const FA=6,FB=7,FV=8,FZ=9,FX=10;
// smooth curve through [place, value] points; beyond the ends it stays level
export const curve=T=>{if(typeof T==='number')return ()=>T;if(T[0][0]>T[T.length-1][0])T=T.slice().reverse();const n=T.length;if(n===1)return ()=>T[0][1];const a=[],b=[],r=[],M=new Array(n).fill(0),h=i=>T[i+1][0]-T[i][0],s=i=>(T[i+1][1]-T[i][1])/h(i);
  for(let i=1;i<n-1;i++){a[i]=h(i-1);b[i]=2*(h(i-1)+h(i));r[i]=6*(s(i)-s(i-1));if(i>1){const w=a[i]/b[i-1];b[i]-=w*h(i-1);r[i]-=w*r[i-1];}}for(let i=n-2;i>0;i--)M[i]=(r[i]-h(i)*M[i+1])/b[i];
  return x=>{if(x<=T[0][0])return T[0][1];if(x>=T[n-1][0])return T[n-1][1];let i=0;while(x>T[i+1][0])i++;const H=h(i),u=T[i+1][0]-x,v=x-T[i][0];return (M[i]*u*u*u+M[i+1]*v*v*v)/(6*H)+(T[i][1]/H-M[i]*H/6)*u+(T[i+1][1]/H-M[i+1]*H/6)*v;};};
const mixV=(a,b,t)=>{const o=new Array(a.length);for(let i=0;i<o.length;i++)o[i]=a[i]+(b[i]-a[i])*t;return o;},same=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<1e-6;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const tri=(T,a,b,c)=>{if(!same(a,b)&&!same(b,c)&&!same(a,c))T.push(a,b,c);};
// P[i][j]: points along the car and up its side. Normals come from the neighbours; on the middle line they may not lean sideways
export function skin(P){const n=P.length,m=P[0].length,T=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P[Math.min(n-1,i+1)][j],b=P[Math.max(0,i-1)][j],c=P[i][Math.min(m-1,j+1)],d=P[i][Math.max(0,j-1)],v=P[i][j];const ax=a[0]-b[0],ay=a[1]-b[1],az=a[2]-b[2],bx=c[0]-d[0],by=c[1]-d[1],bz=c[2]-d[2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;if(Math.abs(v[0])<1e-5)x=0;const l=Math.hypot(x,y,z);v[3]=x;v[4]=y;v[5]=z;v.l=l;}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const v=P[i][j];if(v.l<1e-9){const w=P[i===0?1:i===n-1?n-2:i][Math.min(j,m-2)];v[3]=Math.abs(v[0])<1e-5?0:w[3];v[4]=w[4];v[5]=w[5];}const l=Math.hypot(v[3],v[4],v[5])||1;v[3]/=l;v[4]/=l;v[5]/=l;}
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=P[i][j],b=P[i+1][j],c=P[i+1][j+1],d=P[i][j+1];tri(T,a,b,c);tri(T,a,c,d);}return T;}
// where f changes its sign between two corners
const root=(a,b,fa,fb,f)=>{let lo=0,hi=1,t=fa/(fa-fb),v=mixV(a,b,t);for(let k=0;k<3;k++){const q=f(v);if(Math.abs(q)<2e-5)break;if(q<0===fa<0){lo=t;fa=q;}else{hi=t;fb=q;}t=lo+(hi-lo)*Math.min(.95,Math.max(.05,fa/(fa-fb)));v=mixV(a,b,t);}return v;};
// cut along f=0: inside (f<0), outside, and the rim as pairs of corners with a point inside
export function cut(T,f){const I=[],O=[],E=[];for(let k=0;k<T.length;k+=3){const V=[T[k],T[k+1],T[k+2]],F=V.map(v=>{const q=f(v);return Math.abs(q)<1e-5?1e-5:q;}),n=(F[0]<0)+(F[1]<0)+(F[2]<0);if(n===3){I.push(...V);continue;}if(!n){O.push(...V);continue;}
    const s=n===1?F.findIndex(q=>q<0):F.findIndex(q=>q>=0),a=V[s],b=V[(s+1)%3],c=V[(s+2)%3],fa=F[s],fb=F[(s+1)%3],fc=F[(s+2)%3],p=fa<0?root(a,b,fa,fb,f):root(b,a,fb,fa,f),q=fa<0?root(a,c,fa,fc,f):root(c,a,fc,fa,f),A=n===1?I:O,B=n===1?O:I;
    tri(A,a,p,q);tri(B,p,b,c);tri(B,p,c,q);if(!same(p,q))E.push([p,q,n===1?a:mixV(b,c,.5)]);}return {I,O,E};}
// what lies between f=a and f=b, and the rest
export const band=(T,f,a,b)=>{const p=cut(T,v=>f(v)-b),q=cut(p.I,v=>a-f(v));return {I:q.I,O:[...p.O,...q.O]};};
// what lies inside an outline without dents, s metres in from its edge: one straight cut after the other. null if it has dents
const clip=(T,at,P,s=0)=>{const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1];}const d=A>0?1:-1;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],c=P[(i+2)%n];if(((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))*d<-1e-6)return null;}for(let i=0;i<n&&T.length;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l*d,ny=-(b[0]-a[0])/l*d;T=cut(T,v=>{const p=at(v);return (p[0]-a[0])*nx+(p[1]-a[1])*ny+s;}).I;}return T;};
// smaller triangles where f is near zero, so that small shapes are not missed
export function refine(T,f,size,reach=1,passes=4){for(let k=0;k<passes;k++){const O=[];let any=0;for(let i=0;i<T.length;i+=3){const V=[T[i],T[i+1],T[i+2]];let l=0,e=0;for(let j=0;j<3;j++){const a=V[j],b=V[(j+1)%3],d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(d>l+1e-9){l=d;e=j;}}
      if(l>size&&Math.min(...V.map(v=>Math.abs(f(v))))<l*reach){const a=V[e],b=V[(e+1)%3],c=V[(e+2)%3],m=mixV(a,b,.5);O.push(a,m,c,m,b,c);any=1;}else O.push(...V);}T=O;if(!any)break;}return T;}
export const push=(T,d)=>T.map(v=>{const o=v.slice();o[0]+=v[3]*d;o[1]+=v[4]*d;o[2]+=v[5]*d;return o;});
export const turned=T=>{const O=[];for(let i=0;i<T.length;i+=3)for(const k of [0,2,1]){const v=T[i+k].slice();v[3]*=-1;v[4]*=-1;v[5]*=-1;O.push(v);}return O;};
// the rim of an opening as a line with the opening on its right
export const rims=E=>E.map(([p,q,c])=>{const e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=[p[3]+q[3],p[4]+q[4],p[5]+q[5]],w=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];return (c[0]-p[0])*w[0]+(c[1]-p[1])*w[1]+(c[2]-p[2])*w[2]>0?[q,p]:[p,q];});
// the side walls of an opening, d deep; out: seen from the other side
export function walls(E,d,out=false){const T=[];for(const [p,q,c] of E){const a=push([p,q],-d),e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=[p[3]+q[3],p[4]+q[4],p[5]+q[5]];let w=[e[1]*n[2]-e[2]*n[1],e[2]*n[0]-e[0]*n[2],e[0]*n[1]-e[1]*n[0]];const l=Math.hypot(...w)||1,s=((c[0]-p[0])*w[0]+(c[1]-p[1])*w[1]+(c[2]-p[2])*w[2]>0?1:-1)*(out?-1:1);w=w.map(x=>x*s/l);const N=v=>{const o=v.slice();o[3]=w[0];o[4]=w[1];o[5]=w[2];return o;},[A,B,C,D]=[p,q,a[1],a[0]].map(N);s>0?T.push(A,C,B,A,D,C):T.push(A,B,C,A,C,D);}return T;}
// a rim whose walls go straight down
export const plumb=E=>E.map(([p,q,c])=>[p,q].map(v=>{const o=v.slice();o[3]=o[5]=0;o[4]=1;return o;}).concat([c]));
/* outlines: signed distance, inside is negative */
const seg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return [Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t),dx*(y-a[1])-dy*(x-a[0]),t];};
// corners of an outline rounded off
export const soft=(P,r,open=false)=>{const O=[],n=P.length;P.forEach((p,i)=>{if(open&&(i===0||i===n-1)){O.push(p);return;}const a=P[(i+n-1)%n],b=P[(i+1)%n],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),q=Math.min(p[2]??r,la*.48,lb*.48),A=[p[0]+(a[0]-p[0])*q/la,p[1]+(a[1]-p[1])*q/la],B=[p[0]+(b[0]-p[0])*q/lb,p[1]+(b[1]-p[1])*q/lb];for(let k=0;k<=4;k++){const t=k/4,u=1-t;O.push([A[0]*u*u+p[0]*2*u*t+B[0]*t*t,A[1]*u*u+p[1]*2*u*t+B[1]*t*t]);}});return O;};
export const poly=(P,r=0)=>{if(r)P=soft(P,r);return (x,y)=>{let d=1e9,s=1;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];d=Math.min(d,seg(x,y,a,b)[0]);if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])s=-s;}return d*s;};};
const zy=f=>v=>f(v[2],v[1]),ay=f=>v=>f(v[FA],v[1]),by=f=>v=>f(v[FB],v[1]),xz=f=>v=>f(Math.abs(v[0]),v[2]),pair=(x,y)=>[x,y],ZY=zy(pair),AY=ay(pair),BY=by(pair),XZ=xz(pair),shut=P=>[...P,P[0]];
// a drawn line laid onto the skin: for every triangle it crosses the piece inside it. at: where a corner lies in the drawing
export function trace(T,at,P,where=null){const E=[];for(let i=0;i<T.length;i+=3){const V=[T[i],T[i+1],T[i+2]];if(where&&!(where(V[0])&&where(V[1])&&where(V[2])))continue;const [A,B,C]=V.map(at),D=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(D)<1e-9)continue;const x0=Math.min(A[0],B[0],C[0]),x1=Math.max(A[0],B[0],C[0]),y0=Math.min(A[1],B[1],C[1]),y1=Math.max(A[1],B[1],C[1]),bc=p=>{const a=((B[1]-C[1])*(p[0]-C[0])+(C[0]-B[0])*(p[1]-C[1]))/D,b=((C[1]-A[1])*(p[0]-C[0])+(A[0]-C[0])*(p[1]-C[1]))/D;return [a,b,1-a-b];};
    for(let k=1;k<P.length;k++){const p=P[k-1],q=P[k];if(Math.max(p[0],q[0])<x0||Math.min(p[0],q[0])>x1||Math.max(p[1],q[1])<y0||Math.min(p[1],q[1])>y1)continue;const u=bc(p),v=bc(q);let t0=0,t1=1;for(let c=0;c<3;c++){const a=u[c],d=v[c]-a;if(Math.abs(d)<1e-12){if(a<0)t1=-1;}else if(d>0)t0=Math.max(t0,-a/d);else t1=Math.min(t1,-a/d);}if(t1-t0<1e-4)continue;
      const w=t=>{const m=[0,1,2].map(c=>u[c]+(v[c]-u[c])*t);return V[0].map((q0,c)=>q0*m[0]+V[1][c]*m[1]+V[2][c]*m[2]);};E.push([w(t0),w(t1)]);}}return E;}
// bands beside such a line, from a to b metres to its left, `up` above the skin; na, nb: how far their edges lean to the left
export function ribbon(E,a,b,up=.001,na=0,nb=0){const M=new Map(),key=p=>Math.round(p[0]*4e3)+','+Math.round(p[1]*4e3)+','+Math.round(p[2]*4e3),U=E.map(([p,q])=>{const t=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=[p[3]+q[3],p[4]+q[4],p[5]+q[5]],s=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],l=Math.hypot(...s)||1;for(const v of [p,q]){const k=key(v),m=M.get(k)||[0,0,0];for(let i=0;i<3;i++)m[i]+=s[i]/l;M.set(k,m);}return 0;});void U;for(const m of M.values()){const l=Math.hypot(...m)||1;for(let i=0;i<3;i++)m[i]/=l;}
  const T=[];for(const [p,q] of E){const f=(v,d,k)=>{const s=M.get(key(v)),o=v.slice(),l=Math.hypot(v[3],v[4],v[5])||1;for(let i=0;i<3;i++){const n=v[3+i]/l;o[i]=v[i]+s[i]*d+n*up;o[3+i]=n+s[i]*k;}return o;};const A=f(p,a,na),B=f(q,a,na),C=f(q,b,nb),D=f(p,b,nb);T.push(A,B,C,A,C,D);}return T;}
/* ---------- from skins and simple bodies to geometry ---------- */
const LIN=new Map(),lin=h=>{let c=LIN.get(h);if(!c)LIN.set(h,c=new THREE.Color(h));return c;};
// a heap of parts of one material; colours are kept per corner
export class Heap{constructor(){this.p=[];this.n=[];this.c=[];}
  v(x,y,z,a,b,c,k){this.p.push(x,y,z);this.n.push(a,b,c);this.c.push(k.r,k.g,k.b);}
  // both halves of the car
  two(T,c='#ffffff'){this.one(T,c,1);this.one(T,c,-1);return this;}
  one(T,c='#ffffff',s=1){const k=lin(c);for(let i=0;i<T.length;i+=3)for(const j of s>0?[0,1,2]:[0,2,1]){const v=T[i+j],l=Math.hypot(v[3],v[4],v[5])||1;this.v(v[0]*s,v[1],v[2],v[3]*s/l,v[4]/l,v[5]/l,k);}return this;}
  geo(g,c='#ffffff',both=false){const q=g.index?g.toNonIndexed():g,P=q.attributes.position,N=q.attributes.normal,k=lin(c);for(let i=0;i<P.count;i++)this.v(P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),k);if(both)for(let i=0;i<P.count;i+=3)for(const j of [0,2,1])this.v(-P.getX(i+j),P.getY(i+j),P.getZ(i+j),-N.getX(i+j),N.getY(i+j),N.getZ(i+j),k);return this;}
  get n3(){return this.p.length/9;}
  out(colour=true){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));if(colour)g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g;}}
export const put=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);return g.translate(x,y,z);};
let plain=false;// phones and far away: boxes with soft normals only
export const block=(w,h,d,x,y,z,r=.02,rx=0,ry=0,rz=0,n=1)=>put(rbox(w,h,d,r,plain?1:n+1),x,y,z,rx,ry,rz);
export const lathe=(P,n,axis='x')=>{const g=new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(p[0],p[1])),n);return axis==='x'?g.rotateZ(-Math.PI/2):axis==='z'?g.rotateX(Math.PI/2):g;};
// a bent tube through points
export const tube=(P,r,n=6,m=null,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p)),closed,'centripetal'),m||Math.max(2,(P.length-1)*3),r,n,closed);
export const rod=(a,b,r,n=6,r2=r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=d.length(),g=new THREE.CylinderGeometry(r2,r,l,n,1);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));return g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);};
/* ---------- a body: an outline from above, pulled up to a height, rounded over and closed on top ---------- */
// half an outline from the middle of the nose (k=0) round the corner (1), along the side (2) and round to the middle of the tail (3)
const outline=(z0,z1,L0,L1,n0,n1,hw)=>k=>{let z,E=1;if(k<1){const a=(1-k)*Math.PI/2;z=z1-L1+L1*Math.pow(Math.sin(a),2/n1);E=k<=0?0:Math.pow(Math.cos(a),2/n1);}else if(k<=2)z=mix(z1-L1,z0+L0,k-1);else{const a=(k-2)*Math.PI/2;z=z0+L0-L0*Math.pow(Math.sin(a),2/n0);E=k>=3?0:Math.pow(Math.cos(a),2/n0);}return [hw(z)*E,z];};
const facing=(f,k)=>{if(k<=1e-6)return [0,1];if(k>=3-1e-6)return [0,-1];const a=f(Math.max(0,k-.004)),b=f(Math.min(3,k+.004)),x=-(b[1]-a[1]),z=b[0]-a[0],l=Math.hypot(x,z)||1;return [x/l,z/l];};
const ways=f=>{const n=240,L=[0];let p=f(0);for(let i=1;i<=n;i++){const q=f(i*3/n);L.push(L[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1]));p=q;}return k=>{const u=k/3*n,i=Math.min(n-1,u|0);return [mix(L[i],L[i+1],u-i),L[n]-mix(L[i],L[i+1],u-i)];};};
const stops=(nc,ns,extra=[])=>{const s=new Set();for(let i=0;i<=nc;i++){s.add(+(i/nc).toFixed(4));s.add(+(2+i/nc).toFixed(4));}for(let i=0;i<=ns;i++)s.add(+(1+i/ns).toFixed(4));for(const e of extra)if(e>1&&e<2)s.add(+e.toFixed(4));return [...s].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.004||v===1||v===2||v===3);};
// the lower body. Returns the skin and a few measures for whatever is fixed to it
export function hull(K,fine){const f=outline(K.z[0],K.z[1],K.L[0],K.L[1],K.n[0],K.n[1],curve(K.hw)),W=ways(f),[lo,sh,rr,run,rise,yc,amp]=['lo','sh','r','run','rise','yc','amp'].map(k=>curve(K[k]??0)),[S,F,R]=[K.side,K.front,K.rear].map(curve),za=K.z[1]-K.L[1],zb=K.z[0]+K.L[0],kz=z=>1+(za-z)/(za-zb),Q=K.wr*(K.arch||1.1),fl=K.flare??.012;
  const off=(y,z,N)=>{const a=N[1]>0?N[1]*N[1]:0,b=N[1]<0?N[1]*N[1]:0,s=1-a-b;let o=s*S(y)+a*F(y)+b*R(y);for(const w of K.wz||[]){const d=Math.max(0,Math.hypot(z-w,y-K.wr)-Q);o+=fl*s*Math.exp(-(d*d)/.0064);}if(K.amp!==undefined){const d=yc(z)-y;if(d>0)o-=amp(z)*s*Math.exp(-d/(K.fade||.14));}return o;};
  const extra=[];for(const w of K.wz||[])for(const d of fine>1?[-1.2,-1,-.86,-.6,-.3,0,.3,.6,.86,1,1.2]:fine?[-1.15,-1,-.8,-.4,0,.4,.8,1,1.15]:[-1,-.88,-.5,0,.5,.88,1])extra.push(kz(w+Q*d));
  const ks=fine<0?stops(2,2):stops(fine>1?8:fine?6:4,fine>1?9:fine?5:4,extra),low=fine>1?[0,.12,.3,.5,.7,.88,1]:fine>0?[0,.2,.55,1]:fine<0?[0]:[0,.35,.75],up=fine>1?[0,.5,1]:fine>0?[0,1]:[1],bz=fine>1?[.33,.67,1]:[.5,1],cp=fine>0?(K.top?[.85,.6,.5,.3,0]:fine>1?[.75,.4,0]:[.6,0]):fine<0?[0]:[.5,0];
  const P=ks.map(k=>{const [x,z]=f(k),N=facing(f,k),[a,b]=W(k),y0=lo(z),y1=sh(z),r=rr(z),c=Math.min(y1-r-.02,Math.max(y0+.1,yc(z)||y1-r-.1)),at=(y,o)=>[x+N[0]*o,y,z+N[1]*o,0,0,0,a,b,0,z,x],O=[];if(x<1e-5&&k!==0&&k!==3)void 0;
    for(const t of low){const y=mix(y0,c-(fine?.004:0),t);O.push(at(y,off(y,z,N)));}for(const t of up){const y=mix(c+(fine?.004:0),y1-r,t);O.push(at(y,off(y,z,N)));}
    const o0=off(y1-r,z,N),o1=off(y1,z,N)-.004,P0=[o0,y1-r],P1=[o1,y1],P2=[o1-r,y1+r*.1];for(const t of bz){const u=1-t;O.push(at(P0[1]*u*u+P1[1]*2*u*t+P2[1]*t*t,P0[0]*u*u+P1[0]*2*u*t+P2[0]*t*t));}O.push(at(y1+r*.1+run(z)*.1,o1-r-run(z)));
    const B=O[O.length-1];if(k===0||k===3||B[0]<0)B[0]=0;const g=rise(z)*Math.min(1,(B[0]/.5)**2);for(const q of cp)O.push([B[0]*q,B[1]+g*(1-q*q)+(K.top?K.top(B[0]*q,B[2])*Math.min(1,(B[0]/.5)**2):0),B[2],0,0,0,a,b,2,z,x]);for(const v of O)if(k===0||k===3)v[0]=0;return O;});
  // how far out the skin is at a place on the side
  const outAt=(z,y)=>{const k=kz(z);if(k<1||k>2){const kk=k<1?Math.max(0,1-Math.sqrt(1-k)):Math.min(3,2+(k-2)),q=f(kk);return q[0];}const N=facing(f,k);return f(k)[0]+N[0]*off(y,z,N);};
  const nose=(a,y,s=1)=>{let k0=0,k1=3;for(let i=0;i<30;i++){const k=(k0+k1)/2;(W(k)[s>0?0:1]<a)===(s>0)?k0=k:k1=k;}const k=(k0+k1)/2,[x,z]=f(k),N=facing(f,k),o=off(y,z,N);return {x:x+N[0]*o,y,z:z+N[1]*o,nx:N[0],nz:N[1]};};
  return {T:skin(P),P,ks,lo,sh,off,outAt,nose,Q,deck:(x,z)=>{const k=kz(z),i=Math.max(1,ks.findIndex(q=>q>=k)),B=P[Math.min(P.length-1,i<0?P.length-1:i)];let y=B[B.length-1][1];for(let j=1;j<B.length;j++)if(B[j][0]<=x&&B[j-1][0]>x&&B[j][1]>.4){const t=(B[j-1][0]-x)/(B[j-1][0]-B[j][0]);y=mix(B[j-1][1],B[j][1],t);break;}return y;}};}
// the cabin: from an outline at the belt to a smaller one at the roof
export function dome(C,fine,open=false){const fb=outline(C.b.z[0],C.b.z[1],C.b.L[0],C.b.L[1],C.b.n[0],C.b.n[1],curve(C.b.hw)),ft=outline(C.t.z[0],C.t.z[1],C.t.L[0],C.t.L[1],C.t.n[0],C.t.n[1],curve(C.t.hw)),yb=curve(C.b.y),yt=curve(C.t.y),[r0,r1,r2]=C.r,ks=fine<0?stops(2,1):stops(fine>1?8:fine?5:4,fine>1?6:3),bz=fine>1?[.33,.67,1]:[.5,1],cp=fine>1?[.7,.35,0]:fine<0?[0]:[.5,0],vs=fine>1?[0,.2,.45,.7,1]:fine<0?[0,1]:[0,.4,1];
  const at=(k,v,d=0)=>{const a=fb(k),b=ft(k),A=[a[0],yb(a[1]),a[1]],B=[b[0],yt(b[1]),b[1]],N0=facing(fb,k),N1=facing(ft,k);let nx=N0[0]+N1[0],nz=N0[1]+N1[1];const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const s=nx*nx,o=(C.bulge||0)*4*v*(1-v)*(s+(1-s)*(C.bow??1.4))+d;return {p:[mix(A[0],B[0],v)+nx*o,mix(A[1],B[1],v),mix(A[2],B[2],v)+nz*o],n:[nx,nz],len:Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),m:[(A[0]+B[0])/2,(A[2]+B[2])/2]};};
  const P=ks.map(k=>{const e=at(k,1),n=e.n,r=n[1]>0?mix(r1,r0,n[1]**2):mix(r1,r2,n[1]**2),q=Math.min(.5,r/e.len),O=[],mk=(p,v)=>[p[0],p[1],p[2],0,0,0,k,0,v,e.m[1],e.m[0]];for(const t of vs)O.push(mk(at(k,(1-q)*t).p,(1-q)*t));const A=O[O.length-1],T1=e.p,T2=[T1[0]-n[0]*r,T1[1]+r*(C.lift??.12),T1[2]-n[1]*r];
    for(const t of bz){const u=1-t;O.push(mk([0,1,2].map(i=>A[i]*u*u+T1[i]*2*u*t+T2[i]*t*t),1-q+q*t));}const B=O[O.length-1];if(B[0]<0||k===0||k===3)B[0]=0;const g=C.crown*Math.min(1,(B[0]/.35)**2);for(const w of cp)O.push([B[0]*w,B[1]+g*(1-w*w),B[2],0,0,0,k,0,1.3,e.m[1],e.m[0]]);if(k===0||k===3)for(const v of O)v[0]=0;return O;});
  const mid=(E,front=1)=>{// place on the half-way outline where it has come in to the share E of its width
    const L=(C.b.L[front]+C.t.L[front])/2,n=(C.b.n[front]+C.t.n[front])/2,t=Math.pow(1-Math.pow(E,n),1/n),z0=(C.b.z[front]+C.t.z[front])/2,zz=front?z0-L+L*t:z0+L-L*t;return {z:zz,x:(curve(C.b.hw)(zz)+curve(C.t.hw)(zz))/2*E};};
  return {T:skin(P),at,mid,side:at(1.5,.5).len,front:at(0,.5).len,rear:at(3,.5).len,fb,yb,open};}
/* ---------- the designs ---------- */
// z: tail and nose; L, n: how long and how square the corners are; hw: half width; lo, sh: lower edge and shoulder; side, front, rear: how far the
// skin stands back at a height; yc, amp: the line along the flanks. nose and tail shapes lie in [way round from the middle, height]
const CAB=(o)=>({bulge:.022,bow:1.3,r:[.05,.05,.09],crown:.045,ws:.945,ae:.987,rs:.9,...o});
export const CARS={
  sedan:{wz:[1.42,-1.38],wr:.345,ww:.23,rims:5,z:[-2.33,2.37],L:[.6,.72],n:[2.7,2.45],hw:[[-2.32,.85],[-1.9,.892],[-1.38,.914],[-.4,.902],[.6,.902],[1.42,.914],[1.9,.89],[2.36,.83]],lo:[[-2.32,.31],[-1.85,.24],[-1.2,.185],[1.2,.185],[1.9,.2],[2.36,.19]],sh:[[-2.33,.95],[-1.9,.992],[-1.2,.985],[-.4,.962],[.5,.944],[1.1,.922],[1.5,.888],[2.0,.82],[2.36,.735]],r:[[-2.3,.045],[-1.6,.05],[-1.2,.03],[.8,.03],[1.3,.06],[2.0,.07],[2.36,.06]],run:[[-1.7,.06],[-1.3,.004],[.9,.004],[1.3,.06],[2.0,.06],[2.36,.03]],rise:[[-2.3,.02],[-1.7,.035],[1.2,.05],[1.9,.055],[2.36,.03]],
    side:[[.18,-.055],[.24,-.032],[.34,-.014],[.5,-.002],[.62,0],[.78,-.008],[.9,-.024],[1,-.05]],front:[[.18,-.13],[.26,-.04],[.4,0],[.54,-.006],[.66,-.045],[.76,-.11]],rear:[[.22,-.15],[.33,-.025],[.48,0],[.6,-.018],[.78,-.05],[.92,-.03],[1,-.03]],yc:[[-2.2,.868],[-1.2,.85],[.6,.805],[1.7,.745]],amp:[[-2.25,0],[-1.8,.013],[0,.015],[1.1,.012],[1.8,0]],
    cab:CAB({b:{z:[-1.76,1.24],L:[.5,.52],n:[2.4,2.5],hw:[[-1.7,.735],[-1.1,.797],[-.4,.822],[.4,.82],[1.2,.77]],y:[[-1.76,.985],[-.4,.955],[.5,.935],[1.24,.918]]},t:{z:[-.95,.27],L:[.36,.32],n:[2.6,2.6],hw:[[-.95,.55],[-.4,.597],[.27,.58]],y:[[-.95,1.335],[-.5,1.382],[-.1,1.39],[.27,1.36]]},rs:.80,side:a=>({dlo:[[a,.05],[a,.93],[-.80,.93],[-.93,.66],[-1.03,.25],[-1.0,.05]],cuts:[[-.36,.075],[-.86,.022]]})}),
    grille:[{p:[[-1,.475],[.34,.475],[.43,.57],[.40,.668],[-1,.676]],fill:'h',pitch:.032,bar:.01,frame:1},{p:[[-1,.265],[.5,.265],[.57,.35],[.44,.39],[-1,.39]],fill:'h',pitch:.045,bar:.014},{p:[[.68,.29],[.9,.3],[.93,.4],[.72,.375]],fill:'x',pitch:.05,bar:.01}],
    lamp:{p:[[.475,.595],[.80,.64],[1.08,.70],[1.18,.75],[.98,.752],[.72,.716],[.485,.67]],strip:1,eyes:[[.60,.648,.028],[.735,.676,.028]]},tail:[{p:[[.36,.80],[.66,.785],[.95,.812],[1.12,.865],[1.02,.912],[.66,.9],[.36,.88]],strip:.5}],plate:[.63,.62],plateF:.43,
    lines:{hood:[[.77,1.08],[.75,1.5],[.70,1.85],[.58,2.08],[.32,2.2],[0,2.225]],boot:[[.62,-1.72],[.61,-2.0],[.60,-2.3]],doors:[[[.72,1.02],[.70,.8],[.66,.55],[.63,.3],[.56,.275],[-.36,.275],[-.41,.31]],[[-.37,1.02],[-.385,.6],[-.41,.31],[-.46,.275],[-.78,.275],[-.86,.32],[-.95,.52],[-1.03,.74],[-1.12,.965]]],nose:[[[1.11,.71],[1.1,.63],[1.5,.60]]],tail:[[[-1,.53],[.5,.53],[.6,.6],[.61,.8]],[[1.0,.80],[1.05,.67],[1.5,.635]],[[.6,.88],[.6,1.02]]]},handles:[[-.2,.835],[-.94,.858]],mirror:[.66,.075],exhaust:[.52,.36,.036]},
  suv:{wz:[1.45,-1.45],wr:.4,ww:.27,rims:6,clad:.055,flare:.02,z:[-2.31,2.33],L:[.5,.66],n:[3,2.7],hw:[[-2.3,.86],[-1.9,.915],[-1.45,.945],[-.4,.93],[.7,.93],[1.45,.945],[1.9,.915],[2.32,.85]],lo:[[-2.32,.4],[-1.9,.33],[-1.2,.28],[1.2,.28],[1.9,.31],[2.33,.32]],sh:[[-2.3,1.15],[-1.6,1.16],[-.4,1.13],[.7,1.105],[1.2,1.085],[1.6,1.06],[2.05,1.0],[2.33,.93]],r:[[-2.3,.04],[-1.2,.03],[.8,.03],[1.3,.07],[2.0,.08],[2.33,.07]],run:[[-1.3,.004],[.9,.004],[1.3,.07],[2.33,.04]],rise:[[-2.3,.0],[.9,.03],[1.3,.05],[1.9,.055],[2.33,.03]],
    side:[[.28,-.05],[.36,-.028],[.5,-.008],[.68,0],[.88,-.008],[1.02,-.024],[1.16,-.055]],front:[[.3,-.12],[.4,-.03],[.54,0],[.72,-.008],[.86,-.03],[.96,-.09]],rear:[[.36,-.12],[.46,-.015],[.6,0],[.72,-.02],[.9,-.03],[1.05,-.03],[1.16,-.05]],yc:[[-2.2,1.03],[-1,1.0],[.8,.97],[1.8,.9]],amp:[[-2.25,0],[-1.8,.014],[0,.016],[1.2,.012],[1.8,0]],
    cab:CAB({b:{z:[-2.24,1.22],L:[.42,.5],n:[3,2.5],hw:[[-2.2,.80],[-1.5,.845],[-.4,.853],[.5,.85],[1.2,.80]],y:[[-2.24,1.15],[-1.5,1.152],[-.4,1.122],[.5,1.1],[1.22,1.075]]},t:{z:[-2.02,.40],L:[.3,.34],n:[3.4,2.7],hw:[[-2.0,.64],[-1.2,.69],[-.2,.70],[.40,.67]],y:[[-2.0,1.64],[-1.2,1.70],[-.3,1.715],[.40,1.665]]},r:[.05,.045,.045],crown:.035,rs:.93,side:a=>({dlo:[[a,.05],[a,.93],[-1.72,.93],[-1.86,.12],[-1.8,.05]],cuts:[[-.36,.075],[-1.22,.075,1]]})}),rails:1,visor:1,
    grille:[{p:[[-1,.64],[.40,.64],[.47,.74],[.44,.865],[-1,.875]],fill:'x',pitch:.055,bar:.012,frame:1},{p:[[-1,.42],[.56,.42],[.6,.5],[.5,.55],[-1,.55]],fill:'h',pitch:.05,bar:.016}],lamp:{p:[[.52,.77],[.84,.79],[1.05,.83],[1.1,.88],[.94,.895],[.53,.872]],strip:1,eyes:[[.64,.82,.032],[.78,.832,.032]]},fog:[.76,.54],tail:[{p:[[.52,.98],[.70,.95],[.72,.72],[.80,.70],[.87,.76],[.93,1.0],[.90,1.07],[.52,1.06]],strip:.5}],plate:[.86,.82],plateF:.6,
    lines:{hood:[[.80,1.12],[.79,1.5],[.74,1.85],[.62,2.08],[.34,2.19],[0,2.21]],doors:[[[.68,1.16],[.67,.9],[.63,.62],[.6,.4],[.53,.37],[-.34,.37],[-.4,.41]],[[-.34,1.16],[-.37,.7],[-.4,.41],[-.46,.37],[-.72,.37],[-.82,.42],[-.94,.68],[-1.06,.94],[-1.2,1.18]]],nose:[[[1.03,.83],[1.04,.72],[1.4,.69]]],tail:[[[-1,.64],[.68,.64],[.70,.74]],[[.86,.76],[.88,.70],[1.3,.68]]]},handles:[[-.18,.965],[-1.0,.985]],mirror:[.66,.09],exhaust:[.55,.42,.04]},
  super:{wz:[1.38,-1.3],wr:.35,ww:.3,rims:10,rimr:.74,brake:'#a01c1c',arch:1.075,flare:.02,z:[-2.2,2.33],L:[.55,.95],n:[2.8,2.35],hw:[[-2.2,.92],[-1.7,.985],[-1.3,1.0],[-.7,.965],[.2,.925],[.9,.94],[1.38,.965],[1.8,.94],[2.33,.86]],lo:[[-2.2,.28],[-1.8,.19],[-1.1,.13],[1.0,.13],[1.8,.13],[2.33,.12]],sh:[[-2.2,.86],[-1.7,.885],[-1.3,.88],[-.8,.83],[-.2,.775],[.5,.755],[1.0,.765],[1.38,.765],[1.8,.69],[2.1,.59],[2.33,.475]],r:[[-2.2,.03],[-1.4,.09],[-.6,.05],[.4,.035],[1.1,.08],[1.9,.09],[2.33,.05]],run:[[-1.4,.05],[-.8,.004],[.6,.004],[1.2,.05],[2.33,.03]],rise:[[-2.2,.02],[-1.4,.03],[.9,.0],[1.4,-.04],[2.0,.03],[2.33,.02]],
    side:[[.13,-.03],[.2,-.012],[.3,-.02],[.45,-.03],[.6,-.008],[.7,0],[.8,-.012],[.9,-.05]],front:[[.12,-.02],[.17,0],[.27,-.035],[.38,-.07],[.5,-.15]],rear:[[.2,-.2],[.32,-.06],[.45,-.02],[.6,-.03],[.76,-.05],[.84,.0],[.9,.0]],yc:[[-1.9,.70],[-1.1,.64],[0,.60],[1.2,.56]],amp:[[-1.9,0],[-1.2,.05],[-.6,.035],[.3,.018],[.95,0]],fade:.12,
    cab:CAB({b:{z:[-1.72,1.26],L:[.9,.62],n:[1.9,2.3],hw:[[-1.7,.5],[-1.0,.70],[-.4,.80],[.3,.795],[1.2,.72]],y:[[-1.72,.875],[-1,.85],[-.4,.79],[.3,.755],[1.26,.735]]},t:{z:[-.86,.10],L:[.36,.3],n:[2.3,2.5],hw:[[-.9,.43],[-.3,.505],[.1,.49]],y:[[-.86,1.055],[-.45,1.103],[-.15,1.108],[.1,1.082]]},r:[.05,.06,.16],crown:.035,ae:.99,rs:.86,side:a=>({dlo:[[a,.06],[a,.92],[-.62,.92],[-.86,.62],[-1.0,.3],[-.95,.06]],cuts:[[-.55,.05]]})}),
    grille:[{p:[[-1,.17],[.36,.17],[.44,.225],[.36,.275],[-1,.275]],fill:'x',pitch:.05,bar:.009},{p:[[.55,.17],[1.0,.18],[1.1,.29],[.68,.29]],fill:'h',pitch:.045,bar:.012}],lamp:{p:[[.60,.385],[.95,.43],[1.28,.51],[1.36,.565],[1.1,.55],[.70,.475]],strip:1,eyes:[[.82,.452,.026],[.98,.483,.026]]},tail:[{p:[[-1,.735],[.8,.735],[1.05,.74],[1.04,.775],[.8,.768],[-1,.768]],strip:.5}],rgrille:{p:[[-1,.5],[.72,.5],[.86,.6],[.76,.69],[-1,.69]],fill:'x',pitch:.05,bar:.01},plate:[.42,.42],
    vent:{p:[[-.66,.42],[-.74,.66],[-.98,.70],[-.9,.42]]},lines:{hood:[[.74,1.06],[.74,1.5],[.66,1.8],[.44,2.0],[0,2.06]],boot:[[.62,-1.0],[.7,-1.5],[.66,-2.05],[0,-2.1]],doors:[[[.86,.84],[.84,.6],[.76,.36],[.68,.22],[-.4,.22],[-.52,.32],[-.62,.6],[-.68,.84]]],nose:[[[1.32,.5],[1.4,.34],[1.55,.3]]],tail:[[[.92,.71],[.96,.5],[1.05,.44],[1.5,.42]]]},handles:[[-.42,.70]],mirror:[.72,.1],exhaust:[.2,.4,.055],louvre:1},
  muscle:{wz:[1.5,-1.4],wr:.37,ww:.29,rims:5,rimr:.71,arch:1.085,flare:.016,z:[-2.38,2.43],L:[.45,.52],n:[3,2.9],hw:[[-2.38,.88],[-1.9,.945],[-1.4,.968],[-.6,.925],[.5,.922],[1.5,.952],[2.0,.93],[2.43,.87]],lo:[[-2.38,.3],[-1.9,.24],[-1.2,.18],[1.2,.18],[2.0,.2],[2.43,.19]],sh:[[-2.38,.95],[-1.9,1.0],[-1.4,1.0],[-.7,.955],[.3,.94],[1.0,.945],[1.6,.935],[2.1,.885],[2.43,.81]],r:[[-2.38,.035],[-1.5,.07],[-1.0,.035],[.7,.03],[1.2,.06],[2.43,.05]],run:[[-1.5,.05],[-1.0,.004],[.8,.004],[1.2,.05],[2.43,.03]],rise:[[-2.38,.01],[-1.6,.02],[1.0,.03],[1.8,.05],[2.43,.03]],top:(x,z)=>.032*ss(.5,.38,x)*ss(.95,1.3,z)*ss(2.3,1.9,z),
    side:[[.18,-.05],[.25,-.028],[.36,-.014],[.52,-.004],[.66,0],[.8,-.012],[.92,-.02],[1.0,-.05]],front:[[.18,-.09],[.27,-.02],[.42,0],[.56,-.035],[.68,-.045],[.76,-.015],[.82,-.05]],rear:[[.22,-.14],[.32,-.02],[.46,0],[.58,-.02],[.74,-.05],[.9,-.02],[1.0,.0]],yc:[[-2.2,.86],[-1.2,.83],[.4,.80],[1.8,.80]],amp:[[-2.3,0],[-1.8,.022],[-1,.024],[.2,.014],[1.2,.012],[2.1,0]],fade:.11,
    cab:CAB({b:{z:[-1.86,.96],L:[.62,.46],n:[2.2,2.7],hw:[[-1.8,.60],[-1.1,.755],[-.4,.832],[.3,.825],[.96,.78]],y:[[-1.86,.985],[-1.1,.965],[-.4,.945],[.4,.935],[.96,.935]]},t:{z:[-.82,.10],L:[.34,.3],n:[2.5,2.8],hw:[[-.85,.50],[-.3,.565],[.1,.55]],y:[[-.82,1.255],[-.4,1.293],[-.1,1.295],[.1,1.272]]},r:[.05,.05,.13],crown:.04,ae:.985,rs:.86,side:a=>({dlo:[[a,.06],[a,.92],[-.84,.92],[-1.04,.56],[-1.12,.12],[-1.02,.06]],cuts:[[-.66,.085]]})}),
    grille:[{p:[[-1,.57],[.76,.57],[.80,.62],[.78,.735],[-1,.735]],fill:'x',pitch:.05,bar:.009,d:.07,eyes:[[.62,.652,.062]],frame:.5},{p:[[-1,.27],[.6,.27],[.66,.35],[.52,.41],[-1,.41]],fill:'h',pitch:.05,bar:.014}],lamp:{p:[[.90,.635],[1.03,.66],[1.06,.70],[.90,.70]],strip:0},tail:[0,1,2].map(i=>({p:[[.40+i*.16,.76],[.52+i*.16,.76],[.52+i*.16,.90],[.40+i*.16,.90]],strip:.5})),plate:[.62,.6],plateF:.45,
    lines:{hood:[[.79,.98],[.79,1.5],[.76,1.95],[.70,2.25],[.3,2.34],[0,2.345]],boot:[[.70,-1.72],[.72,-2.0],[.72,-2.34]],doors:[[[.62,1.0],[.61,.7],[.58,.32],[.5,.275],[-.66,.275],[-.74,.34],[-.76,.7],[-.74,1.02]]],nose:[[[.98,.62],[1.0,.56],[1.3,.54]]],tail:[[[-1,.53],[.74,.53],[.76,.60],[.76,.76]],[[.9,.80],[.93,.66],[1.4,.63]]]},handles:[[-.56,.83]],mirror:[.56,.08],exhaust:[.55,.29,.05],lip:1,scoop:1},
  cabrio:{wz:[1.42,-1.36],wr:.345,ww:.25,rims:10,open:1,arch:1.085,flare:.014,z:[-2.2,2.29],L:[.62,.76],n:[2.4,2.3],hw:[[-2.2,.83],[-1.8,.89],[-1.36,.925],[-.6,.905],[.4,.895],[1.42,.92],[1.85,.89],[2.29,.81]],lo:[[-2.2,.32],[-1.8,.24],[-1.2,.175],[1.2,.175],[1.8,.19],[2.29,.18]],sh:[[-2.2,.86],[-1.75,.945],[-1.36,.965],[-.8,.93],[0,.885],[.6,.885],[1.1,.885],[1.5,.855],[1.95,.76],[2.29,.64]],r:[[-2.2,.05],[-1.5,.09],[-.9,.05],[.5,.045],[1.2,.08],[2.29,.06]],run:[[-1.5,.05],[-.9,.02],[.6,.02],[1.2,.05],[2.29,.03]],rise:[[-2.2,.02],[-1.5,.02],[.8,.03],[1.4,.055],[2.29,.03]],
    side:[[.17,-.055],[.24,-.03],[.35,-.012],[.5,0],[.62,0],[.76,-.012],[.88,-.03],[.97,-.055]],front:[[.18,-.12],[.26,-.04],[.38,0],[.5,-.012],[.6,-.05],[.68,-.1]],rear:[[.22,-.15],[.34,-.02],[.48,0],[.62,-.03],[.8,-.06],[.9,-.05],[1,-.06]],yc:[[-2,.80],[-1.2,.80],[.2,.72],[1.4,.68]],amp:[[-2.1,0],[-1.6,.016],[-.6,.018],[.5,.012],[1.3,0]],
    cab:CAB({b:{z:[-1.6,1.12],L:[.5,.52],n:[2.4,2.3],hw:[[-1.6,.7],[0,.79],[1.1,.75]],y:[[-1.6,.9],[0,.87],[1.12,.89]]},t:{z:[-.7,.36],L:[.3,.42],n:[2.4,2.3],hw:[[-.7,.6],[.36,.665]],y:[[-.7,1.2],[.36,1.285]]},r:[.03,.03,.03],crown:0,ws:.93}),pit:[[-.70,.60],[-.70,-.86],[-.46,-1.02],[.46,-1.02],[.70,-.86],[.70,.60]],
    grille:[{p:[[-1,.35],[.42,.35],[.52,.43],[.42,.53],[-1,.545]],fill:'x',pitch:.045,bar:.009,frame:1},{p:[[-1,.215],[.56,.215],[.6,.26],[.5,.29],[-1,.29]],fill:'h',pitch:.04,bar:.012}],lamp:{p:[[.62,.555],[.80,.55],[.98,.585],[1.1,.65],[1.06,.71],[.9,.705],[.70,.64]],strip:1,eyes:[[.80,.605,.03],[.94,.64,.03]]},tail:[{p:[[.5,.70],[.78,.69],[1.0,.73],[1.06,.78],[.78,.785],[.5,.77]],strip:.5}],plate:[.55,.54],plateF:.32,
    lines:{hood:[[.72,1.02],[.72,1.45],[.66,1.8],[.5,2.02],[.28,2.12],[0,2.14]],boot:[[.58,-1.3],[.6,-1.7],[.56,-2.14]],doors:[[[.62,.95],[.61,.7],[.57,.32],[.5,.265],[-.60,.265],[-.68,.33],[-.72,.62],[-.70,.98]]],nose:[[[1.08,.6],[1.1,.5],[1.5,.48]]],tail:[[[-1,.48],[.5,.48],[.56,.56],[.57,.7]],[[1.0,.72],[1.05,.6],[1.45,.56]]]},handles:[[-.52,.765]],mirror:[.6,.06],exhaust:[.5,.29,.045]},
  van:{wz:[1.6,-1.5],wr:.36,ww:.24,rims:6,flare:.012,z:[-2.6,2.42],L:[.34,.66],n:[3.6,2.6],hw:[[-2.6,.92],[-1.5,.945],[.6,.945],[1.6,.94],[2.42,.83]],lo:[[-2.6,.38],[-2,.31],[-1.2,.26],[1.2,.26],[2.42,.28]],sh:[[-2.6,1.2],[-1.4,1.21],[.6,1.175],[1.3,1.13],[1.8,1.06],[2.2,.98],[2.42,.90]],r:[[-2.6,.025],[1.2,.03],[1.6,.07],[2.42,.08]],run:[[-2.6,.004],[1.2,.004],[1.7,.05],[2.42,.04]],rise:[[-2.6,0],[1.4,.02],[1.8,.05],[2.42,.03]],
    side:[[.26,-.045],[.34,-.022],[.5,-.006],[.7,0],[.95,-.004],[1.2,-.022]],front:[[.28,-.1],[.38,-.02],[.52,0],[.7,-.012],[.84,-.05],[.95,-.11]],rear:[[.36,-.08],[.44,0],[.6,0],[.66,-.02],[1.2,-.03]],yc:[[-2.5,.92],[.9,.9],[1.8,.84]],amp:[[-2.55,0],[-2.2,.012],[.6,.012],[1.6,0]],
    cab:CAB({b:{z:[-2.57,1.9],L:[.3,.5],n:[3.6,2.6],hw:[[-2.55,.88],[-1,.905],[.8,.90],[1.9,.82]],y:[[-2.57,1.19],[-1.4,1.2],[.6,1.165],[1.4,1.1],[1.9,1.03]]},t:{z:[-2.5,.98],L:[.26,.4],n:[3.6,2.8],hw:[[-2.5,.80],[-1,.82],[.5,.815],[.98,.78]],y:[[-2.5,2.02],[-1.5,2.07],[.2,2.07],[.98,1.98]]},r:[.07,.07,.05],crown:.045,rs:.9,side:a=>({dlo:[[a,.05],[a,.80],[a-.1,.86],[-2.2,.86],[-2.24,.8],[-2.24,.12],[-2.18,.05]],cuts:[[.34,.1,1],[-.92,.1,1]]})}),
    grille:[{p:[[-1,.70],[.42,.70],[.47,.76],[.44,.83],[-1,.84]],fill:'h',pitch:.04,bar:.014,frame:1},{p:[[-1,.38],[.6,.38],[.64,.46],[.56,.53],[-1,.53]],fill:'h',pitch:.05,bar:.016}],lamp:{p:[[.52,.70],[.78,.71],[.98,.78],[1.12,.92],[1.0,.95],[.80,.88],[.53,.83]],strip:1,eyes:[[.66,.77,.036],[.82,.81,.034]]},tail:[{p:[[.80,.78],[.95,.78],[.97,1.12],[.80,1.12]],strip:.5}],plate:[.80,.78],plateF:.62,
    lines:{hood:[[.80,1.62],[.76,1.95],[.62,2.16],[.34,2.26],[0,2.28]],doors:[[[1.18,1.16],[1.17,.9],[1.13,.66],[1.12,.38],[1.05,.345],[.40,.345],[.34,.4],[.33,1.22]],[[.33,.4],[.27,.345],[-.88,.345],[-.92,.4],[-.92,1.24]],[[.3,1.0],[-2.2,1.0]]],nose:[[[1.0,.76],[1.02,.66],[1.3,.62]]],tail:[[[-1,.62],[.78,.62],[.79,.8]],[[0,.62],[0,1.3]],[[.9,.76],[.92,.66],[1.3,.62]]]},handles:[[.56,.97],[-.66,.99]],mirror:[1.24,.1]}
};
// whites, greys, black, silver, dark blue, deep red and a few warm ones: what one sees in a street
export const COLOURS=['#e6e5e1','#15171b','#8d9298','#e6e5e1','#4b4f55','#1c2c4a','#a9adb0','#6b1417','#24272c','#cfcac0','#2f3d38','#7d6f5e','#5d6f82','#b8b4aa','#8a3a1f'];
/* ---------- wheels ---------- */
const wc=new Map();
// tyre with grooves and a rounded side, a deep rim, a brake disc; the outer side looks towards +x. White parts take the rim colour
export function wheelGeo(r,w,style=5,o={}){const lo=o.lo,key=[r,w,style,o.rimr,lo?1:0].join();if(wc.has(key))return wc.get(key);const H=new Heap(),q=r*(o.rimr||.69),h=w/2,n=lo?12:GFX.lite?15:22,X=p=>p.map(([a,b])=>[a,b]);
  if(lo)H.geo(lathe(X([[q*.96,h*.9],[r*.93,h*1.0],[r,h*.7],[r,-h*.8]]).reverse(),n),'#17181a');
  else{H.geo(lathe(X([[q*.985,h*.84],[q*1.03,h*.96],[r*.86,h*1.05],[r*.94,h*.99],[r*.994,h*.76]]).reverse(),n),'#19191b');H.geo(lathe(X([[r*.994,h*.76],[r,h*.38],[r-.008,h*.32],[r,h*.26],[r,-h*.26],[r-.008,-h*.32],[r,-h*.38],[r*.985,-h*.86],[r*.88,-h*1.02],[q,-h*.84]]).reverse(),n),'#141416');
  }
  // the rim: outer lip, well, back
  H.geo(lathe(X(lo?[[q*1.01,h*.93],[q*.9,h*.8]]:[[q*.985,h*.84],[q*.99,h*.95],[q*.95,h*.92],[q*.93,h*.6],[q*.92,-h*.24]]),n),'#ffffff');
  const hub=h*(style>8?.34:.42),lip=h*.86;if(lo)H.geo(put(new THREE.CircleGeometry(q*.93,n),h*.22,0,0,0,Math.PI/2),'#1c1d20');
  // spokes: a bevelled blade from the hub out to the lip
  const blade=(a,w0,w1,dk)=>{const f=(x,rr,ww)=>[[x-.012,rr,-ww],[x,rr,-ww*.62],[x,rr,ww*.62],[x-.012,rr,ww],[x-.045,rr,ww*.8],[x-.045,rr,-ww*.8]],A=f(hub+.004,q*.16,w0),B=f(mix(hub,lip,.42)+.006,q*.56,mix(w0,w1,.5)),C=f(lip-.004,q*.965,w1),g=[];const quad=(p,s,u,v)=>g.push(...p,...s,...u,...p,...u,...v);const L=lo?[A,C]:[A,B,C];for(let i=0;i<L.length-1;i++)for(let j=lo?1:0;j<(lo?2:6);j++){const k=(j+1)%6;if(j===4)continue;quad(L[i][j],L[i+1][j],L[i+1][k],L[i][k]);}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g,3));G.computeVertexNormals();H.geo(G.rotateX(a),dk||'#ffffff');};
  const twin=style===5&&!o.plain||style===6;for(let i=0;i<style;i++){const a=i/style*6.2832;if(twin){for(const s of [-1,1])blade(a+s*.17,.026,.03);}else blade(a,style>8?.021:.036,style>8?.017:.05);}
  if(!lo){H.geo(lathe([[q*.3,hub-.035],[q*.27,hub-.002],[q*.15,hub+.004],[q*.13,hub+.012],[.001,hub+.014]],14),'#ffffff');H.geo(lathe([[q*.115,hub+.01],[q*.105,hub+.015],[.001,hub+.017]],10),'#2b2d31');for(let i=0;i<5;i++){const a=i*1.2566+.6;H.geo(put(new THREE.CylinderGeometry(.0095,.0095,.02,5),0,0,0,0,0,Math.PI/2).translate(hub+.002,Math.cos(a)*q*.205,Math.sin(a)*q*.205),'#8a8d92');}
    H.geo(lathe([[q*.8,-h*.12],[q*.8,h*.02],[q*.38,h*.02],[q*.34,h*.12],[q*.3,h*.12]],20),'#6f7174');H.geo(lathe([[q*.93,-h*.22],[q*.2,-h*.2]],12),'#101113');}
  else H.geo(lathe([[q*.26,hub],[.001,hub+.008]],6),'#ffffff');
  const g=H.out();wc.set(key,g);return g;}
const caliper=(r,w,o,c)=>{const q=r*(o.rimr||.69),g=[];const a0=-.42,a1=.42,L=[];for(let i=0;i<=5;i++){const a=mix(a0,a1,i/5);L.push([[w*.17,Math.cos(a)*q*.56,Math.sin(a)*q*.56],[w*.21,Math.cos(a)*q*.62,Math.sin(a)*q*.62],[w*.2,Math.cos(a)*q*.86,Math.sin(a)*q*.86],[-w*.1,Math.cos(a)*q*.88,Math.sin(a)*q*.88]]);}for(let i=0;i<5;i++)for(let j=0;j<3;j++){const A=L[i][j],B=L[i][j+1],C=L[i+1][j+1],D=L[i+1][j];g.push(...A,...C,...B,...A,...D,...C);}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g,3));G.computeVertexNormals();return new Heap().geo(G.rotateX(-1.1),c||'#3a3c40').out();};
/* ---------- a whole car as geometry ---------- */
const kits=new Map();
// bars laid across a piece of skin: along f, every `pitch`, `w` wide
const bars=(T,f,pitch,w)=>{let a=1e9,b=-1e9;for(const v of T){const q=f(v);a=Math.min(a,q);b=Math.max(b,q);}const O=[];for(let c=Math.ceil(a/pitch)*pitch;c<=b;c+=pitch){const N=[];for(let i=0;i<T.length;i+=3){const q=[f(T[i]),f(T[i+1]),f(T[i+2])];if(Math.min(...q)<c+w/2&&Math.max(...q)>c-w/2)N.push(T[i],T[i+1],T[i+2]);}O.push(...cut(cut(N,v=>f(v)-c-w/2).I,v=>c-w/2-f(v)).I);}return O;};
const BLACK='#070809',TRIM='#1b1c1f';
// fine: 2 for a car close by, 1 the same with less work, 0 for traffic
export function carKit(type,fine=GFX.lite?1:2){fine=+fine;const hi=fine>1,key=type+fine;if(kits.has(key))return kits.get(key);plain=!hi;const K=CARS[type],B=hull(K,fine),J={};for(const k of ['paint','glass','matte','gloss','metal','lens','lf','lr'])J[k]=new Heap();
  let T=B.T;const {paint,glass,matte,gloss,metal,lens,lf,lr}=J,wx=w=>curve(K.hw)(w)-K.ww/2-.004,add=(h,t,c)=>h.two(t,c);
  const top=v=>v[4]>.42,flank=v=>v[4]<.6;
  /* wheel arches */
  for(const w of K.wz){const f=v=>v[8]>1?1:Math.hypot(v[2]-w,v[1]-K.wr)-B.Q,c=cut(T,f);T=c.O;if(fine)add(matte,walls(c.E.filter(e=>e[0][1]>B.lo(w)+.005),.03),'#0c0d0e');const R=B.Q+(fine?.004:.014),x0=B.outAt(w,K.wr+B.Q)+(fine?-.03:.025),x1=x0-K.ww-.09,P=[],m=hi?14:9;for(let i=0;i<=m;i++){const a=i/m*(Math.PI+.5)-.25,y=Math.sin(a),z=Math.cos(a);P.push([[Math.min(x0,B.outAt(w+R*z,Math.max(K.wr+R*y,B.lo(w)+.05))+(fine?-.012:.004)),K.wr+R*y,w+R*z,0,-y,-z],[x1,K.wr+R*y,w+R*z,0,-y,-z]]);}
    const W=[];for(let i=0;i<m;i++){const [a,b]=P[i],[d,e]=P[i+1];W.push(a,b,d,d,b,e);const s=v=>[v[0],v[1],v[2],1,0,0];W.push([x1,K.wr,w,1,0,0],s(e),s(b));}add(matte,W,'#08090a');}
  /* the floor, narrow between the wheels */
  if(!fine)add(matte,[[0,.3,K.z[0]+.4,0,-1,0],[.62,.3,K.z[0]+.4,0,-1,0],[.62,.3,K.z[1]-.4,0,-1,0],[0,.3,K.z[0]+.4,0,-1,0],[.62,.3,K.z[1]-.4,0,-1,0],[0,.3,K.z[1]-.4,0,-1,0]],'#0a0a0b');else{const F=[],lim=z=>K.wz.some(w=>Math.abs(z-w)<B.Q+.03)?B.outAt(K.wz[0],K.wr)-K.ww-.12:9,row=B.P.map(p=>p[0]);for(let i=0;i<row.length-1;i++){const a=row[i],b=row[i+1],m=v=>Math.min(v[0],lim(v[2])),p=(x,v)=>[x,v[1]+.004,v[2],0,-1,0];tri(F,p(m(a),a),p(0,a),p(0,b));tri(F,p(m(a),a),p(0,b),p(m(b),b));}add(matte,F,'#0a0a0b');}
  /* what lies under the cabin or between the seats is open */
  let C=null;if(K.cab)C=dome(K.cab,fine);
  if(K.open){const f=xz(poly(K.pit,.16)),t=[],r=[];for(let i=0;i<T.length;i+=3)(T[i][4]>.3&&T[i+1][4]>.3&&T[i+2][4]>.3?t:r).push(T[i],T[i+1],T[i+2]);const c=cut(refine(t,f,.12),f);T=[...r,...c.O];const lip=cut(c.O,v=>f(v)-.02);T=[...r,...lip.O];add(gloss,push(lip.I,.004),TRIM);add(matte,walls(plumb(c.E),.42),'#26221f');}
  else{const L=[];for(let k=0;k<=3;k+=fine?.05:.15){const p=C.fb(k),n=facing(C.fb,k);L.push([Math.max(0,p[0]-n[0]*.02),p[1]-n[1]*.02]);}const f=poly([...L,...L.slice(1,-1).reverse().map(p=>[-p[0],p[1]])]),c=cut(T,v=>v[8]>1&&v[4]>.3?f(v[0],v[2]):1);T=c.O;
    // black strip in front of the windscreen, where the wipers are
    if(fine){const d=cut(T,v=>top(v)&&v[2]>.3?f(v[0],v[2])-.075:1);T=d.O;add(matte,d.I,'#101114');}}
  /* black plastic along the bottom */
  {const h=K.clad?.1:.05,f=v=>{let d=v[1]-B.lo(v[2])-h;if(K.clad)for(const w of K.wz)d=Math.min(d,Math.max(Math.hypot(v[2]-w,v[1]-K.wr)-B.Q-K.clad,v[1]-K.sh[2][1]+.12));return d;},c=cut(T,f);T=c.O;add(matte,c.I,TRIM);if(fine&&K.clad)add(paint,walls(c.E,.008,true));}
  /* the back below the bumper */
  {const f=v=>Math.max(v[1]-(K.lo[0][1]+.085),v[FB]-(K.hw[0][1]+.16)),c=cut(T,v=>v[2]<K.z[0]+.75?f(v):1);T=c.O;add(matte,c.I,TRIM);}
  /* lamps, grilles, openings */
  const patch=(f,s=0,q=.19,at=null,O=null)=>{const N=[];for(let i=0;i<T.length;i+=3)if(Math.min(f(T[i]),f(T[i+1]),f(T[i+2]))<.4)N.push(T[i],T[i+1],T[i+2]);return O&&clip(N,at,O,s)||cut(refine(N,f,q,.7),v=>f(v)+s).I;};
  const hole=(f,q,at,O)=>{if(!fine)return {I:push(patch(f,0,q,at,O),.004),E:[]};T=refine(T,f,hi?.13:.19,.7);const c=cut(T,f);T=c.O;return c;};// traffic wears its lamps as patches on an uncut skin
  const grille=(g,w)=>{const f=w(poly(g.p,.022)),c=hole(f,.34,w===by?BY:AY,g.p),d=g.d||.045;if(!fine){add(matte,c.I,'#0b0c0d');if(g.frame===1)add(metal,push(bars(c.I,v=>v[1],.09,.014),.004),'#6d7074');}else{add(matte,push(c.I,-d),'#040405');add(gloss,walls(c.E,d),'#0e0f11');const H=v=>v[1],X=s=>v=>(w===by?v[FB]:v[FA])*.62+s*v[1],S=g.fill==='x'&&hi?[...bars(c.I,X(1),g.pitch,g.bar),...bars(c.I,X(-1),g.pitch,g.bar)]:bars(c.I,H,hi?g.pitch:g.pitch*1.8,hi?g.bar:g.bar*1.5);add(gloss,push(S,-.012),'#1a1b1e');
      if(g.frame){const R=ribbon(trace(T,w===by?BY:AY,shut(soft(g.p,.022))),-.013,.001,.003,.5,-.5);add(g.frame===1?metal:gloss,R,g.frame===1?'#c3c7cc':'#0c0d0f');}}
    for(const [a,y,r] of g.eyes||[])eye(a,y,r,.03);};
  // a round lamp: ring, bowl and lens
  const eye=(a,y,r,deep=.035)=>{const s=B.nose(a,y),nx=s.nx*.35,nz=1,l=Math.hypot(nx,nz),ry=Math.atan2(nx/l,nz/l),x=s.x-s.nx*deep,z=s.z-s.nz*deep;if(!fine){lf.geo(put(new THREE.CircleGeometry(r*.9,8),0,0,0,0,ry).translate(s.x+s.nx*.006,y,s.z+s.nz*.006),'#ffffff',true);return;}
    metal.geo(put(lathe([[r*1.08,-.02],[r*1.06,.01],[r*.98,.012],[r*.86,.0]],16,'z'),0,0,0,0,ry).translate(x,y,z),'#b9bdc3',true);gloss.geo(put(lathe([[r*.86,.0],[r*.5,-.02],[.001,-.026]],14,'z'),0,0,0,0,ry).translate(x,y,z),'#0d0f12',true);lf.geo(put(new THREE.SphereGeometry(r*.62,10,4,0,6.2832,0,1.3).rotateX(Math.PI/2).scale(1,1,.6),0,0,0,0,ry).translate(x,y,z-.02*nz),'#ffffff',true);};
  for(const g of K.grille)grille(g,ay);if(K.rgrille)grille(K.rgrille,by);
  {const L=K.lamp,f=ay(poly(L.p,.018)),c=hole(f,.19,AY,L.p);if(fine){add(lens,c.I);add(gloss,push(c.I,-.055),'#16181b');add(gloss,walls(c.E,.055),'#3d4147');if(L.strip){const ys=L.p.map(p=>p[1]),low=v=>{let b=-1e9;for(let i=0;i<L.p.length;i++){const p=L.p[i],q=L.p[(i+1)%L.p.length],a=v[FA];if((p[0]-a)*(q[0]-a)<0)b=Math.max(b,p[1]+(q[1]-p[1])*(a-p[0])/(q[0]-p[0]));}return b;};void ys;const s=cut(cut(refine(c.I,v=>f(v)+.012,hi?.05:.11),v=>f(v)+.009).I,v=>-f(v)-.02).I.slice();const S=[];for(let i=0;i<s.length;i+=3){const m=mixV(mixV(s[i],s[i+1],.5),s[i+2],.333);if(low(m)-m[1]<.022&&low(m)>-1e8)S.push(s[i],s[i+1],s[i+2]);}add(lf,push(S,-.012));}else add(gloss,push(c.I,-.006),'#b3560f');}
    else{add(gloss,c.I,'#25282d');if(L.strip)add(lf,push(patch(f,.018,.12,AY,L.p),.007));else add(gloss,push(c.I,.002),'#b3560f');}
    for(const [a,y,r] of L.eyes||[])eye(a,y,r);}
  for(const L of K.tail){const f=by(poly(L.p,.016)),c=hole(f,.19,BY,L.p);if(fine)add(gloss,walls(c.E,.012),BLACK);add(gloss,push(c.I,fine?-.006:0),'#4d0608');add(lr,push(fine?cut(cut(refine(c.I,v=>f(v)+.014,hi?.05:.11),v=>f(v)+.012).I,v=>-f(v)-.026).I:patch(f,.013,.12,BY,L.p),fine?.003:.007));if(hi){const m=cut(c.I,v=>f(v)+.034).I;add(gloss,push(bars(m,v=>v[FB],.045,.024),-.001),'#7a1013');}}
  if(K.fog){const [a,y]=K.fog,f=ay(poly([[a-.1,y-.05],[a+.1,y-.05],[a+.13,y+.045],[a-.08,y+.045]],.03)),c=hole(f);add(matte,push(c.I,-.03),'#0a0b0c');if(fine){add(matte,walls(c.E,.03),TRIM);eye(a+.01,y,.034,.02);}}
  if(K.vent){const f=zy(poly(K.vent.p,.05)),c=hole(v=>v[8]>1?1:f(v),.19,ZY,K.vent.p);if(fine){add(gloss,walls(c.E,.09),'#0c0d0f');add(matte,push(c.I,-.09),'#030304');add(gloss,push(bars(c.I,v=>v[1],.06,.01),-.03),'#141518');}else add(matte,c.I,'#050506');}
  /* place for the number plate */
  if(K.plate){const [yt,y]=K.plate;void yt;const f=by(poly([[-1,y-.075],[.285,y-.075],[.30,y+.06],[-1,y+.06]],.02));if(fine&&!K.rgrille){const c=hole(f);add(gloss,push(c.I,-.018),'#0f1012');add(paint,walls(c.E,.018));}
    const s=B.nose(0,y,-1),zz=s.z+(K.rgrille?-.02:fine?.004:-.012);gloss.geo(block(.53,.115,.012,0,y-.005,zz-.004,.004),'#1a1b1d');gloss.geo(block(.50,.095,.012,0,y-.005,zz-.008,.003),'#b4b3aa');if(K.plateF){const q=B.nose(0,K.plateF);gloss.geo(block(.53,.115,.014,0,K.plateF,q.z+.004,.004),'#1a1b1d');gloss.geo(block(.50,.095,.014,0,K.plateF,q.z+.008,.003),'#b4b3aa');}}
  /* shut lines */
  const G=[],W=fine?.0034:.006,L=K.lines,g=(at,P,q,wh,lip=1)=>{const E=trace(T,at,fine?soft(P,q,true):P,wh);G.push(...ribbon(E,-W,W,.0009));if(hi&&lip){add(paint,ribbon(E,W,W+.007,.0006,-.75,0));add(paint,ribbon(E,-W-.007,-W,.0006,0,.75));}};
  g(XZ,L.hood,.06,top);if(L.boot)g(XZ,L.boot,.05,v=>top(v)&&v[2]<0);for(const l of L.doors)g(ZY,l,.07,v=>v[8]<1.5&&v[3]>.4&&v[2]<K.z[1]-K.L[1]);if(fine){for(const l of hi?L.nose:[])g(AY,l,.03,v=>v[2]>0&&!top(v),0);for(const l of L.tail)g(BY,l,.04,v=>v[2]<0&&v[8]<1.5,0);}
  add(matte,G,'#020202');add(paint,T);
  /* cabin */
  const see=[];if(C&&!K.open){let S=C.T;const S0=S,ce=K.cab,la=C.side,M=v=>[v[FZ],v[8]*la],A=C.mid(ce.ae),wq=C.mid(ce.ws),rq=C.mid(ce.rs,0),sd=ce.side(A.z),zy2=p=>p.map(q=>[q[0],q[1]*la,...q.slice(2)]),isSide=v=>v[10]>.1&&v[6]>.12&&v[6]<2.95,f=(fn=>v=>isSide(v)?fn(...M(v)):1)(poly(zy2(sd.dlo),.04));
    const front=v=>v[6]<1,Lf=C.front,Lr=C.rear,fw=(fn=>v=>front(v)&&v[2]>0-.6?fn(v[10],v[8]*Lf):1)(poly([[-1,.04*Lf],[wq.x*1.0,.04*Lf],[wq.x*1.0,.94*Lf],[-1,.94*Lf]],.05)),fr=(fn=>v=>v[6]>2?fn(v[10],v[8]*Lr):1)(poly([[-1,.07*Lr],[rq.x,.07*Lr],[rq.x,.9*Lr],[-1,.9*Lr]],.06));
    // black frames first, the panes inside them
    const panes=(F,rim,col)=>{if(!fine)return push(cut(refine(S,F,.45,.5),F).I,.004);S=refine(S,F,hi?.16:.24,.8);const i=cut(S,F);S=i.O;if(fine)add(gloss,ribbon(rims(i.E),-.004,rim,.0015),col||BLACK);return i.I;};
    let s1=panes(f,.012);if(fine)for(const [z,w,up] of sd.cuts){const X=up?2:FZ,c=cut(cut(s1,v=>v[X]-z-w/2).I,v=>z-w/2-v[X]).I,r=[...cut(s1,v=>-(v[X]-z-w/2)).I,...cut(s1,v=>v[X]-z+w/2).I];add(gloss,push(c,.001),BLACK);s1=r;}
    const s2=panes(fw,.02),s3=type==='super'?panes(fr,.03):panes(fr,.022);add(glass,s1,'#ffffff');add(glass,s2,'#fffffe');add(glass,s3,'#ffffff');see.push(s1,s2,s3);
    // rubber where the cabin meets the body
    if(fine){const b=cut(S,v=>v[8]*la-.012);S=b.O;add(gloss,push(b.I,.002),BLACK);}
    if(fine){const R=v=>v[8]>.92;if(type!=='van'&&type!=='super'&&type!=='muscle'){const hr=xz(poly([[-1,ce.t.z[0]+.18],[.40,ce.t.z[0]+.18],[.40,ce.t.z[1]-.12],[-1,ce.t.z[1]-.12]],.06)),c=cut(S,v=>v[8]>1.2?hr(v):1);S=c.O;const i=cut(c.I,v=>hr(v)+.008);add(gloss,i.I,'#0d1114');add(matte,i.O,BLACK);}void R;}
    add(paint,S);
    /* inside */
    if(fine){const low=dome(ce,0),Q=v=>v[8]<=1.01;void Q;const In=turned(push(cut(refine(cut(refine(cut(refine(low.T,f,.35,.6),f).O,fw,.35,.6),fw).O,fr,.35,.6),fr).O,-.022));add(matte,In,'#4a4a49');}}
  if(fine)inside(type,K,B,C,J);
  if(C&&K.open){// only the frame of the windscreen stands on an open car
    const S=dome(K.cab,fine).T,wq=C.mid(K.cab.ws),Lf=C.front,fn=poly([[-1,.0],[wq.x,.0],[wq.x,.9*Lf],[-1,.9*Lf]],.05),f=v=>v[6]<1&&v[8]<1.05?fn(v[10],v[8]*Lf):1,c=cut(refine(S.filter((v,i)=>S[i-i%3][6]<=1.0001&&S[i-i%3+1][6]<=1.0001&&S[i-i%3+2][6]<=1.0001),f,.12),f),r=cut(c.O,v=>v[6]<1.01&&v[8]<1.05?fn(v[10],v[8]*Lf)-.034:1);add(glass,c.I,'#fffffe');add(gloss,push(r.I,.006),'#15161a');add(gloss,turned(push(r.I,-.012)),'#15161a');add(gloss,walls(r.E,.02,true),'#15161a');}
  /* mirrors, handles, exhausts, small things */
  {const [z,up]=K.mirror,x=B.outAt(z,B.sh(z)-.04),y=B.sh(z)+up;if(fine){const s=new THREE.SphereGeometry(1,hi?14:10,hi?10:6),p=s.attributes.position,m=type==='super'?.8:1;for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),c=p.getZ(i);const e=(q,n)=>Math.sign(q)*Math.pow(Math.abs(q),n);a=e(a,.72);b=e(b,.74);if(c<0)c=-Math.pow(-c,1)*.32;p.setXYZ(i,a*.118*m*(1-.12*b),b*.07*m+(a*.006),c*.098-.012*a);}s.computeVertexNormals();paint.geo(s.clone().translate(x+.135,y,z),'#ffffff',true);matte.geo(block(.19,.028,.075,x+.045,y-.055,z+.01,.012,0,.1,.22),TRIM,true);gloss.geo(put(new THREE.CircleGeometry(1,18).scale(.1*m,.056*m,1),0,0,0,0,Math.PI+.12).translate(x+.135,y,z-.036),'#5b646c',true);}
    else{paint.geo(block(.21,.12,.11,x+.10,y,z,.05),'#ffffff',true);}}
  if(fine){for(const [z,y] of K.handles){const x=B.outAt(z,y),f=zy(poly([[z-.075,y-.03],[z+.085,y-.03],[z+.085,y+.026],[z-.075,y+.026]],.026));void f;gloss.geo(put(new THREE.SphereGeometry(1,10,4).scale(.004,.03,.078),x-.001,y-.004,z+.012),'#0a0b0c',true);paint.geo(block(.018,.022,.19,x+.022,y+.006,z,.009),'#ffffff',true);for(const e of [-.08,.08])paint.geo(new THREE.BoxGeometry(.03,.016,.02).translate(x+.008,y+.006,z+e),'#ffffff',true);}
    if(K.exhaust){const [ex,ey,er]=K.exhaust,ez=B.nose(Math.min(ex,.6),Math.max(ey,B.lo(K.z[0])+.02),-1).z+.035;metal.geo(lathe([[er*.86,-.02],[er*.86,-.12],[er,-.125],[er*1.04,-.11],[er*1.04,.1]].map(p=>[p[0],-p[1]]),16,'z').rotateY(Math.PI).translate(ex,ey,ez+.09),'#8d9094',true);matte.geo(put(new THREE.CircleGeometry(er*.86,12),0,0,0,0,Math.PI).translate(ex,ey,ez+.05),'#020202',true);}
    if(C&&!K.open&&hi){const f=(k,v,d)=>C.at(k,v,d).p;for(const [k0,k1,v1,sx] of [[.30,.02,.10,1],[.16,.42,.13,-1]]){const P=[];for(let i=0;i<=6;i++){const t=i/6,p=f(mix(k0,k1,t),mix(.035,v1,t),.014);P.push([p[0]*sx,p[1],p[2]]);}matte.geo(tube(P,.0055,4,8),'#0a0a0b');const p=P[3];matte.geo(rod([mix(P[0][0],P[3][0],.2),P[0][1]-.03,P[0][2]+.03],[p[0],p[1]+.008,p[2]+.004],.006,4),'#0a0a0b');}
      if(type!=='super'&&type!=='muscle'){const z=K.cab.t.z[0]+.1,y=curve(K.cab.t.y)(z)+K.cab.crown*.9;const q=new THREE.SphereGeometry(1,10,6,0,6.2832,0,1.6),p=q.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*.018*(1.2-p.getY(i)),p.getY(i)*.045,p.getZ(i)*.075-p.getY(i)*.035);q.computeVertexNormals();paint.geo(q.translate(0,y,z+.05),'#ffffff');}}
    if(K.rails){const t=K.cab.t,P=[];for(let i=0;i<=8;i++){const z=mix(t.z[0]+.2,t.z[1]-.18,i/8);P.push([curve(t.hw)(z)-.075,curve(t.y)(z)+(i===0||i===8?.012:.058),z]);}metal.geo(tube(P,.0135,6,18),'#5a5e63',true);}
    if(K.visor){const z=K.cab.t.z[0],y=curve(K.cab.t.y)(z);paint.geo(block(1.16,.035,.22,0,y+.012,z-.055,.015,.16),'#ffffff');lr.geo(block(.3,.012,.02,0,y-.004,z-.165,.005,.12),'#ffffff');}
    if(K.lip)paint.geo(block(1.5,.024,.17,0,B.deck(0,-2.2)+.05,K.z[0]+.14,.011,.16,0,0,2),'#ffffff'),paint.geo(block(.05,.05,.1,.5,B.deck(0,-2.2)+.02,K.z[0]+.15,.02),'#ffffff',true);
    if(K.scoop){matte.geo(block(.30,.012,.03,0,B.deck(0,1.62)+.034,1.78,.005),'#050506');paint.geo(block(.42,.05,.62,0,B.deck(0,1.5)+.018,1.47,.024,.03,0,0,2),'#ffffff');}
    if(K.louvre)for(let i=0;i<5;i++){const z=-1.0-.1*i,q=C.at(3,.5),y=curve(K.cab.b.y)(z);void q;void y;}
    // rear bumper reflectors
    if(type!=='super'){const r=B.nose(.66,K.lo[0][1]+.13,-1);gloss.geo(put(rbox(.15,.022,.012,.005,1),0,0,0,0,Math.atan2(r.nx,r.nz)+Math.PI).translate(r.x+r.nx*.002,r.y,r.z+r.nz*.002),'#8a0f12',true);}}
  const f=z=>curve(K.hw)(z),o={K,B,C,wheels:K.wz.flatMap((z,i)=>[-1,1].map(s=>[s*wx(z),K.wr,z,K.wr,K.ww,i===0,s])),top:C&&!K.open?Math.max(...K.cab.t.y.map(p=>p[1]))+K.cab.crown:1.3,z0:K.z[0],z1:K.z[1],f,yTop:z=>B.deck(0,z)};
  for(const k in J){o[k]=J[k].out(k!=='paint'&&k!=='lens'&&k!=='lf'&&k!=='lr');o.n=(o.n||0)+J[k].n3;}plain=false;kits.set(key,o);return o;}
// what can be seen through the glass: dashboard, steering wheel, seats, doors from inside
// where the driver's hands and seat are (height and place of the steering wheel, top of the cushion), taken from the pose of the people
const PLACE={sedan:[.737,.36,.33],suv:[1.04,.45,.60],super:[.55,.32,.25],muscle:[.67,.37,.27],cabrio:[1.0,.22,.52],van:[1.26,1.05,.80]};
function inside(type,K,B,C,J){const [wy,wz,cush]=PLACE[type];const {matte,gloss,metal}=J,open=K.open,h=type==='van'?.55:type==='suv'?-.05:open?-.32:type==='super'?-.16:-.12,sx=type==='van'?.42:type==='suv'||open?.4:.375,floor=B.lo(0)+.05,belt=B.sh(.2),seatC=open?'#6b4630':type==='super'?'#1f2023':type==='suv'?'#5b5046':'#34363a',seatH=cush+.03;
  const zb=type==='van'?-2.3:open?-1.02:K.cab.b.z[0]+.45,zf=K.wz[0]-B.Q-.02,W=B.outAt(0,.6)-.085;
  matte.geo(block(W*2,.03,zf-zb,0,floor,(zf+zb)/2,.01),'#161618');{const w=(B.outAt(K.wz[0],K.wr)-K.ww-.13)*2,d=.42;matte.geo(block(w,.03,d,0,floor,zf+d/2,.01),'#121314');matte.geo(block(W*2,belt-floor-.1,.03,0,(belt+floor)/2-.05,zf+d-.06,.01),'#0d0e0f');}
  // doors from inside
  if(!open){const T=[];for(let i=0;i<8;i++){const z0=mix(zb,zf-.05,i/8),z1=mix(zb,zf-.05,(i+1)/8);const p=(z,y,d)=>[B.outAt(z,Math.min(y,B.sh(z)-.05))-d,y,z,-1,0,0];for(const [y0,y1,d0,d1] of [[floor,B.sh(0)*.72,.10,.10],[B.sh(0)*.72,B.sh(0)-.012,.10,.07]]){const a=p(z0,y0,d0),b=p(z1,y0,d0),c=p(z1,y1,d1),e=p(z0,y1,d1);T.push(a,b,c,a,c,e);}}matte.two(T,'#2b2c2f');}
  const zd=C&&!open?K.cab.b.z[1]-.36:.62,yd=type==='van'?1.02:belt-.02;
  // dashboard: a rounded shelf, a dark face, a screen
  matte.geo(block(W*2-.02,.17,.52,0,yd-.105,zd+.02,.07,.10,0,0,2),'#1c1d20');matte.geo(block(W*2-.04,.22,.30,0,yd-.24,zd-.02,.06,0,0,0,1),'#26272a');matte.geo(block(.36,.07,.2,-sx,yd-.012,zd-.14,.03,.15,0,0,1),'#141517');gloss.geo(block(.25,.13,.012,0,yd-.02,zd-.24,.008,-.22),'#07090b');gloss.geo(block(.22,.06,.01,-sx,yd-.035,zd-.25,.008,-.3),'#0a0c10');for(const x of [-.72*W,.72*W])gloss.geo(put(new THREE.CylinderGeometry(.035,.035,.02,12),x,yd-.13,zd-.24,Math.PI/2),'#0a0b0c');
  // steering wheel
  {const g=[new THREE.TorusGeometry(.178,.0145,6,20),block(.05,.15,.022,0,-.08,0,.01),block(.3,.034,.022,0,0,0,.01),put(new THREE.SphereGeometry(.062,8,6).scale(1,1,.45))];for(const q of g){q.rotateX(.42);matte.geo(q.translate(-sx,wy,wz),'#121315');}matte.geo(rod([-sx,wy,wz+.02],[-sx,wy-.1,Math.max(wz+.24,zd-.2)],.03,8),'#121315');}
  const seat=(x,z,w=1,rest=true,hd=true)=>{const c=seatC,y=seatH-.04;matte.geo(block(.5*w,.14,.5,x,y-.06,z+.12,.055,-.09,0,0,1),c);if(rest){matte.geo(block(.48*w,.60,.13,x,y+.27,z-.2,.055,-.24,0,0,1),c);for(const s of [-1,1])if(w<1.2)matte.geo(block(.075,.46,.17,x+s*.215,y+.22,z-.155,.035,-.24,0,0,1),c);}if(hd)for(const e of w>1.2?[-.42,.42]:[0]){matte.geo(block(.25,.165,.095,x+e,y+.655,z-.30,.04,-.16,0,0,1),c);for(const s of [-.05,.05])metal.geo(rod([x+e+s,y+.5,z-.275],[x+e+s,y+.62,z-.295],.006,4),'#8b8e92');}};
  seat(-sx,h);seat(sx,h);matte.geo(block(.2,.2,.8,0,seatH-.04,h+.1,.04,0,0,0,1),'#202124');metal.geo(rod([.02,seatH+.05,h+.32],[.02,seatH+.15,h+.30],.008,5),'#8b8e92');matte.geo(new THREE.SphereGeometry(.022,8,6).translate(.02,seatH+.16,h+.3),'#111');
  if(type==='sedan'||type==='suv'||type==='muscle'){const z=type==='suv'?-.98:-.86;seat(0,z,2.55,type!=='muscle',type!=='muscle');if(type!=='suv')matte.geo(block(1.3,.03,.5,0,belt-.0,z-.55,.01),'#1a1b1d');else matte.geo(block(1.5,.03,.75,0,belt-.04,z-.72,.01),'#1a1b1d');}
  if(type==='van'){seat(0,-.7,2.9);}
  if(open){for(const x of [-sx,sx])metal.geo(tube([[x-.17,.93,-.86],[x-.17,1.1,-.88],[x-.1,1.18,-.89],[x+.1,1.18,-.89],[x+.17,1.1,-.88],[x+.17,.93,-.86]],.016,6,18),'#b9bdc2');gloss.geo(block(1.5,.03,.2,0,.955,-.98,.012),'#17181b');}
  if(C&&!open){const p=C.at(0,.90,-.03).p;gloss.geo(block(.19,.05,.026,0,p[1]-.035,p[2]-.03,.012,-.2),'#0c0d0f');}}
/* ---------- paint, glass, lamps ---------- */
const S=(c,o={})=>std0(c,{dry:true,flatShading:false,...o});
// What a car mirrors is mostly the street it stands in: rows of houses with sky above. The sky comes from the surroundings, the houses are
// worked out here. kind: paint has dust along the sills and a clear coat, glass is dark inside, lamps come on by themselves at night.
const SEE=`uniform sampler2D uNz;varying vec3 vCp,vCw;
float hS(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nS(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
// how much of the sky a mirrored ray misses, and how light the wall is that it meets
vec2 row(vec3 r){float d=16./max(length(r.xz),.08);vec3 h=vCw+r*d;vec2 c=floor(h.xz*.075);float k=hS(c),H=4.5+9.*k*k+1.5*hS(c+7.),y=h.y-vCw.y;float w=step(.42,fract(y*.31))*step(.4,fract((h.x+h.z)*.33));return vec2((1.-smoothstep(H-.35,H+.35,y))*smoothstep(-1.5,.2,y),.32+.34*hS(c+3.)-.05*w);}`;
const look=(kind,lite)=>function(s){s.uniforms.uNz={value:noise()};if(kind==='lamp'){s.uniforms.uSn=SKY.sun;}if(lite)Object.assign(s.uniforms,{uSt:SKY.top,uSh:SKY.hor});
  s.vertexShader='varying vec3 vCp,vCw;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    {vec4 q=vec4(transformed,1.);vCp=transformed;
    #ifdef USE_INSTANCING
    q=instanceMatrix*q;
    #endif
    vCw=(modelMatrix*q).xyz;}`);
  if(kind==='mix'){s.vertexShader='attribute vec3 aM;varying vec2 vM;\n'+s.vertexShader.replace('#include <color_vertex>',`vColor=color;vM=aM.xy;
    #ifdef USE_INSTANCING_COLOR
    vColor.xyz=mix(color.xyz,color.xyz*instanceColor.xyz,aM.z);
    #endif`);}
  let f=s.fragmentShader;const mixed=kind==='mix',coat=kind==='paint'||mixed;if(mixed)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vM.y;');const E=`vec3 rW=normalize((vec4(reflect(-geometryViewDir,normal),0.)*viewMatrix).xyz);vec2 rR=row(rW);`;
  if(kind==='lamp'){s.fragmentShader='uniform vec3 uSn;\n'+f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=smoothstep(.07,-.139,uSn.y);');return;}
  if(coat)f=f.replace('#include <color_fragment>',`#include <color_fragment>
    // no factory mixes sweets: strong colours are deepened a little
    {vec3 c=diffuseColor.rgb;float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),t=(a-b)/max(a,1e-3),L=dot(c,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(L),c,mix(1.,.86,t*smoothstep(.05,.4,L)))*mix(1.,.70,t*smoothstep(.12,.6,a));}
    float dU=smoothstep(.62,.16,vCp.y+.10*nS(vCp.zx*3.)-.05)*(.35+.65*nS(vCp.zy*vec2(9.,14.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.135),dU*.34);`)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=min(1.,roughnessFactor+dU*.3);')
    .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
    #ifdef USE_CLEARCOAT
    {vec2 p=vec2(vCp.z,vCp.y+vCp.x);float k=.0045*(1.-smoothstep(4.,22.,length(vViewPosition)));clearcoatNormal=normalize(clearcoatNormal+k*vec3(nS(p*34.)-.5,nS(p*34.+19.)-.5,0.)*2.);}
    #endif`).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    #ifdef USE_CLEARCOAT
    material.clearcoat*=1.-.75*dU;material.clearcoatRoughness=min(1.,material.clearcoatRoughness+dU*.25);
    #endif`);
  s.fragmentShader=(mixed?'varying vec2 vM;\n':'')+(lite?"uniform vec3 uSt,uSh;\n":"")+SEE+"\n"+f.replace('#include <lights_fragment_maps>',lite?`#include <lights_fragment_maps>
    {${E}float F=.045+.955*pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),5.);vec3 sk=mix(uSh,uSt,sqrt(clamp(rW.y,0.,1.)));sk=mix(sk,uSh*rR.y,rR.x);if(rW.y<0.)sk=mix(sk,uSh*.28,smoothstep(0.,-.12,rW.y));reflectedLight.indirectSpecular+=sk*mix(F,1.,${kind==='glass'?'.10':'.05'})${mixed?'*(1.-smoothstep(.45,.7,vM.x))':''};}`:`#include <lights_fragment_maps>
    #ifdef USE_ENVMAP
    {${E}float g=dot(radiance,vec3(.3333));vec3 wl=vec3(1.03,1.,.95)*rR.y;radiance=mix(radiance,(g*.6+iblIrradiance*.13)*wl*1.5,rR.x*.9);
    #ifdef USE_CLEARCOAT
    g=dot(clearcoatRadiance,vec3(.3333));clearcoatRadiance=mix(clearcoatRadiance,(g*.6+iblIrradiance*.13)*wl*1.5,rR.x);
    #elif ${coat?1:0}
    // a thin clear coat for the cars that are drawn in many copies
    {float F=.04+.96*pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),5.);vec3 cc=getIBLRadiance(geometryViewDir,normal,.04);cc=mix(cc,(dot(cc,vec3(.2))+iblIrradiance*.13)*wl*1.5,rR.x)*F*(1.-.75*dU)${mixed?'*(1.-smoothstep(.45,.7,vM.x))':''};reflectedLight.indirectSpecular+=cc;}
    #endif
    }
    #endif`);};
const tag=(m,kind,lite=GFX.lite)=>{const f=look(kind,lite);m.onBeforeCompile=function(s,r){lamplit(s);f.call(this,s,r);};m.customProgramCacheKey=()=>'car'+kind+(lite?'l':'');return m;};
// solid colours and dark ones have little metal in them, greys have more
const flake=c=>{const q=new THREE.Color(c),a=Math.max(q.r,q.g,q.b),b=Math.min(q.r,q.g,q.b),s=(a-b)/Math.max(a,.01);return a>.7&&s<.2?.05:s<.35?.42:.22;};
export const PAINT=(c,o={})=>tag(GFX.lite?S(c,{roughness:.36,metalness:.12,emissive:new THREE.Color(0),...o}):new THREE.MeshPhysicalMaterial({color:c,roughness:.46,metalness:flake(c),clearcoat:1,clearcoatRoughness:.045,envMapIntensity:1.1,...o}),'paint');
const GLASS=(o={})=>{const m=tag(new THREE.MeshStandardMaterial({color:'#0b1013',roughness:.03,metalness:0,transparent:true,opacity:.5,envMapIntensity:1.5,...o}),'glass'),f=m.onBeforeCompile;
  // what is mirrored stays fully visible, however clear the pane is
  m.onBeforeCompile=function(s){f(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float r=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));diffuseColor.a=clamp(diffuseColor.a+r,0.,1.);}\n#include <opaque_fragment>');};m.userData.std=0;return m;};
// bright parts of the wheel take the rim colour, the tyre stays black
function rimMat(c){const m=S('#ffffff',{roughness:.36,metalness:.62,vertexColors:true,emissive:new THREE.Color(0),envMapIntensity:1.2});m.userData.rim={value:new THREE.Color(c||'#c9ced5')};m.onBeforeCompile=s=>{lamplit(s);s.uniforms.uRim=m.userData.rim;s.fragmentShader='uniform vec3 uRim;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat rim=step(.9,vColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,uRim*.82,rim);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(rim<.5&&vColor.r<.02)roughnessFactor=.82;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(rim<.5&&vColor.r<.02)metalnessFactor=0.;');};m.customProgramCacheKey=()=>'rim2';return m;}
export {rimMat,GLASS};
const heapMat=(k,o={})=>({matte:()=>S('#ffffff',{roughness:.86,vertexColors:true,emissive:new THREE.Color(0),...o}),gloss:()=>S('#ffffff',{roughness:.22,vertexColors:true,emissive:new THREE.Color(0),...o}),metal:()=>S('#ffffff',{roughness:.2,metalness:.85,vertexColors:true,emissive:new THREE.Color(0),envMapIntensity:1.2,...o})})[k]();
export {heapMat};
const LF=()=>S('#eef0ee',{emissive:new THREE.Color('#fff2d8'),emissiveIntensity:0,roughness:.12}),LR=()=>S('#a3151a',{emissive:new THREE.Color('#ff0f06'),emissiveIntensity:0,roughness:.16});
export const lampMats=()=>[LF(),LR()];
// a car to drive: returns a group with M.w wheels, M.l lamps (front, rear, front, rear), M.paint
export function buildCar(type,c,M={}){const g=new THREE.Group(),A=carKit(type),K=A.K,add=(geo,m,cast=true)=>{if(!geo)return null;const q=new THREE.Mesh(geo.clone(),m);q.castShadow=cast;q.receiveShadow=true;q.userData.keep=true;g.add(q);return q;};
  M.paint=PAINT(c);add(A.paint,M.paint);for(const k of ['matte','gloss','metal'])add(A[k],heapMat(k),k==='matte');
  M.glass=GLASS({opacity:type==='cabrio'?.10:.42});if(M.tint)M.glass.color.set(M.tint);{const q=add(A.glass,M.glass,false);if(q)q.renderOrder=2;}
  {const q=add(A.lens,M.lens=GLASS({color:'#cfd8dc',opacity:.07}),false);if(q)q.renderOrder=1;}
  const f=LF(),r=LR();add(A.lf,f,false);add(A.lr,r,false);M.l=[f,r];M.w=[];const cal=heapMat('metal',{metalness:.3,roughness:.4});
  for(const [x,y,z,R,w,front,s] of A.wheels){const o={rimr:K.rimr},W=wheelGeo(R,w,M.rims||K.rims,o),st=new THREE.Group(),sp=new THREE.Group(),q=new THREE.Mesh(W.clone(),M.rimM??=rimMat(M.rim)),b=new THREE.Mesh(caliper(R,w,o,K.brake),cal);st.position.set(x,y,z);st.add(sp);q.castShadow=q.receiveShadow=true;q.userData.keep=b.userData.keep=true;if(s<0){q.rotation.y=Math.PI;b.scale.x=-1;}sp.add(q);st.add(b);g.add(st);M.w.push({st,sp,front,r:R});}
  // the light under a tuned car
  if(M.neon!==undefined||M.tune){const n=M.neonM=new THREE.MeshBasicMaterial({color:M.neon||'#ff3fa4',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,map:under()}),q=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6.4).rotateX(-Math.PI/2),n);q.position.y=.09;q.userData.keep=true;q.renderOrder=2;g.add(q);M.neonQ=q;}
  if(M.police)police(g,M,A);if(M.spoiler)spoiler(g,M,A);if(M.taxi){const y=A.top,q=new THREE.Mesh(block(.5,.12,.17,0,y+.085,-.28,.05,0,0,0,2),S('#efe2b4',{emissive:new THREE.Color('#ffd35e'),emissiveIntensity:.35,roughness:.4})),b=new THREE.Mesh(block(.62,.025,.2,0,y+.015,-.28,.01),S('#17181b'));q.userData.keep=true;g.add(q,b);}
  return g;}
let uT=null;function under(){if(uT)return uT;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),l=x.createRadialGradient(64,64,10,64,64,64);l.addColorStop(0,'#fff');l.addColorStop(.45,'#aaa');l.addColorStop(1,'#000');x.fillStyle=l;x.fillRect(0,0,128,128);return uT=new THREE.CanvasTexture(c);}
function spoiler(g,M,A){const y=A.yTop(A.z0+.25),z=A.z0+.2,w=A.f(A.z0+.3)*2-.1,H=new Heap(),D=new Heap(),wing=new THREE.CylinderGeometry(.5,.5,w,16,1).rotateZ(Math.PI/2).scale(1,.035,.30);H.geo(wing.rotateX(-.12).translate(0,y+.27,z));for(const s of [-1,1]){H.geo(block(.014,.15,.36,s*w/2,y+.27,z,.006,-.05));D.geo(put(rbox(.018,.29,.13,.008,1),0,0,0,.22).translate(s*w*.27,y+.13,z+.03),'#15161a');}
  for(const [h,m] of [[H,M.paint],[D,heapMat('gloss')]]){const o=new THREE.Mesh(h.out(m!==M.paint),m);o.castShadow=true;o.userData.keep=true;g.add(o);}}
// police: white with a wide band of blue and yellow squares and lights on the roof
function police(g,M,A){const b=M.bar=[],y=A.top+.005,base=new THREE.Mesh(new Heap().geo(block(1.16,.035,.27,0,y+.02,-.28,.014),'#101114').geo(block(.14,.07,.25,0,y+.07,-.28,.02),'#15161a').out(),heapMat('gloss'));base.userData.keep=true;g.add(base);for(const s of [-1,1]){const m=S('#5d86d6',{emissive:new THREE.Color('#1f6bff'),emissiveIntensity:0,roughness:.1}),q=new THREE.Mesh(block(.49,.075,.25,s*.32,y+.075,-.28,.035,0,0,0,2),m);q.userData.keep=true;g.add(q);b.push(m);}
  const H=new Heap(),K=A.K,side=skinSide(K);for(let i=0;i<10;i++)for(let j=0;j<2;j++){const z=-1.72+i*.34,h=.545+j*.13,c=band(band(side,v=>v[2],z,z+.34).I,v=>v[1],h,h+.13).I;H.two(push(c,.0025),(i+j)%2?'#1c4796':'#d9bd2f');}
  const o=new THREE.Mesh(H.out(),heapMat('gloss',{roughness:.35}));o.userData.keep=true;o.receiveShadow=true;g.add(o);}
const skinSide=K=>{const B=hull(K,GFX.lite?1:2);let T=[];for(let i=0;i<B.T.length;i+=3)if(B.T[i][3]>.75&&B.T[i][8]<1&&B.T[i][1]>.4)T.push(B.T[i],B.T[i+1],B.T[i+2]);for(const w of K.wz)T=cut(T,v=>Math.hypot(v[2]-w,v[1]-K.wr)-B.Q-.012).O;return T;};
/* ---------- traffic: the same bodies, drawn in many copies ---------- */
export const TRAFFIC=['sedan','suv','sedan','van','sedan','muscle'];
const none=new THREE.Color(0),P=(kind,o)=>({flatShading:false,surf:-1,emissive:none,...o,...(kind?{onBeforeCompile:look(kind,GFX.lite),customProgramCacheKey:()=>'car'+kind+(GFX.lite?'l':'')}:{})});
export const kitMats=()=>({paint:P('paint',{roughness:.4,metalness:.2,envMapIntensity:1.1}),glass:P('glass',{roughness:.05,metalness:.1,envMapIntensity:1.4}),matte:P('',{roughness:.88,vertexColors:true}),gloss:P('',{roughness:.24,metalness:.35,vertexColors:true}),lf:P('lamp',{roughness:.12,emissive:new THREE.Color('#fff0cf'),emissiveIntensity:2.4}),lr:P('lamp',{roughness:.2,emissive:new THREE.Color('#ff0a04'),emissiveIntensity:1})});
// six pieces per type: paint, glass, dull black with the tyres, shiny with the rims, front and rear lamps
export const slim=new Map();
export function slimKit(t){let A=slim.get(t);if(A)return A;const K=carKit(t,false),H=new Heap(),G=new Heap(),mrg=(h,g)=>{if(!g)return;const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array;for(let i=0;i<p.length;i++){h.p.push(p[i]);h.n.push(n[i]);h.c.push(c[i]);}};mrg(H,K.matte);mrg(G,K.gloss);mrg(G,K.metal);
  for(const [x,y,z,r,w,,s] of K.wheels){const W=wheelGeo(r,w,K.K.rims>8?5:K.K.rims,{rimr:K.K.rimr,lo:1,plain:1}).clone(),c=W.attributes.color.array,p=W.attributes.position.array,n=W.attributes.normal.array;for(let i=0;i<c.length;i+=9){const h=c[i]>.9?G:H;for(let k=0;k<9;k+=3){h.p.push(p[i+k]*s+x,p[i+k+1]+y,p[i+k+2]*s+z);h.n.push(n[i+k]*s,n[i+k+1],n[i+k+2]*s);const v=c[i+k]>.9?.56:c[i+k];h.c.push(v,v,v*1.03);}}}
  A={...K,matte:H.out(),gloss:G.out(),metal:null};A.n=['paint','glass','matte','gloss','lf','lr'].reduce((q,k)=>q+(A[k]?A[k].attributes.position.count/3:0),0);slim.set(t,A);return A;}
// the same in one piece, with or without its lamps, and the settings of its material
const ones=new Map(),pour=(H,M,q,ro,me,ti,c)=>{if(!q)return;const p=q.attributes.position.array,n=q.attributes.normal.array,a=q.attributes.color&&!c?q.attributes.color.array:null,l=c?lin(c):null;for(let i=0;i<p.length;i+=3){H.p.push(p[i],p[i+1],p[i+2]);H.n.push(n[i],n[i+1],n[i+2]);if(a)H.c.push(a[i],a[i+1],a[i+2]);else H.c.push(l.r,l.g,l.b);M.push(ro,me,ti);}},mixGeo=(H,M)=>{const g=H.out();g.setAttribute('aM',new THREE.Float32BufferAttribute(M,3));return g;};
export function onePiece(t,lamps=true){const k=t+lamps;let g=ones.get(k);if(g)return g;const A=slimKit(t),H=new Heap(),M=[];pour(H,M,A.paint,.38,.16,1,'#ffffff');pour(H,M,A.glass,.05,.1,0,'#0c1114');pour(H,M,A.matte,.88,0,0);pour(H,M,A.gloss,.26,.3,0);if(lamps){pour(H,M,A.lf,.14,.1,0,'#7d868b');pour(H,M,A.lr,.2,0,0,'#5a0b0e');}ones.set(k,g=mixGeo(H,M));return g;}
export const mixO=()=>P('mix',{vertexColors:true,roughness:1,metalness:1,envMapIntensity:1.15});
// the models of a place one after the other, before anything asks for them all at once
export async function carsSoon(types){for(const t of types){carKit(t,1);await rest();slimKit(t);await rest();onePiece(t);await rest();}}
export function trafficParts(types,C){const out=[],m=kitMats();[...new Set(types)].forEach(t=>{const A=slimKit(t),on=i=>types[i%types.length]===t;
    out.push({geo:onePiece(t,false),y:0,colors:C,on,o:mixO()},{geo:A.lf,y:0,colors:['#aab2b6'],on,flat:1,o:m.lf},{geo:A.lr,y:0,colors:['#8f1216'],on,flat:1,o:m.lr},{geo:mini(t),y:0,colors:C,on,flat:1,far:1,o:mixO()});});return out;}
// a car more than a block away: body, a dark band of glass, four dark wheels
export function mini(t){const k='mini'+t;let g=ones.get(k);if(g)return g;const K=CARS[t],B=hull(K,-1),C=dome(K.cab,-1),H=new Heap(),M=[],mark=(ro,me,ti)=>{while(M.length<H.p.length)M.push(ro,me,ti);},W=[],R=[],Q=[];
  for(let i=0;i<B.T.length;i+=3){const q=[B.T[i],B.T[i+1],B.T[i+2]];if(!q.every(v=>v[8]>1&&v[2]<K.cab.b.z[1]&&v[2]>K.cab.b.z[0]))Q.push(...q);}for(let i=0;i<C.T.length;i+=3){const q=[C.T[i],C.T[i+1],C.T[i+2]];(q.every(v=>v[8]<1)?W:R).push(...q);}
  H.two(Q);H.two(R);mark(.35,.15,1);H.two(W,'#0c1114');mark(.06,.1,0);for(const w of K.wz){const x=B.outAt(w,K.wr);H.geo(new THREE.CircleGeometry(K.wr*1.08,9).rotateY(Math.PI/2).translate(x+.012,K.wr,w),'#121213',true);H.geo(new THREE.CircleGeometry(K.wr*.62,7).rotateY(Math.PI/2).translate(x+.02,K.wr,w),'#74777b',true);}mark(.9,0,0);ones.set(k,g=mixGeo(H,M));return g;}
/* ---------- two wheels: also for whatever stands at the kerb ---------- */
// a tyre on a thin rim with wire spokes, axle along x
export function bikeWheel(r,w,o={}){const H=new Heap(),n=o.lo?14:28,q=r-w*1.5;H.geo(new THREE.TorusGeometry(r-w,w,o.lo?4:8,n).rotateY(Math.PI/2),'#141416');H.geo(lathe([[q,-w*.7],[q-w*.7,-w*.5],[q-w*.7,w*.5],[q,w*.7]].map(a=>[a[0],a[1]]),n),'#a9adb1');H.geo(lathe([[q,w*.7],[q-w*.72,w*.5],[q-w*.72,-w*.5],[q,-w*.7]],n),'#8f9397');
  const m=o.lo?7:o.spokes||18;for(let i=0;i<m;i++){const a=i/m*6.2832,b=a+(i%2?.5:-.5),s=i%2?1:-1;H.geo(rod([s*w*1.6,Math.cos(a)*r*.075,Math.sin(a)*r*.075],[0,Math.cos(b)*q,Math.sin(b)*q],o.lo?.003:.0022,3),'#b4b8bc');}H.geo(rod([-w*2.2,0,0],[w*2.2,0,0],r*.075,8),'#7d8185');return H;}
// a town bicycle in the frame of M.w: front axle z .56, rear -.58. Returns the paint and the rest; wheels only when asked for
export function bicycle(o={}){const F=new Heap(),R=new Heap(),lo=o.lo,n=lo?4:7,t=(a,b,q=.016,h=F,c='#ffffff')=>h.geo(rod(a,b,q,n),c),BB=[0,.33,-.1],ST=[0,.86,-.27],HD=[0,.88,.36],HB=[0,.70,.42],RA=.36;
  t(BB,ST,.017);t(ST,[HD[0],HD[1]-.02,HD[2]+.005],.0165);t(BB,HB,.02);t(HD,HB,.021);for(const s of [-1,1]){t([s*.02,BB[1],BB[2]],[s*.055,RA,-.58],.0105);t([s*.012,ST[1]-.06,ST[2]+.01],[s*.055,RA,-.58],.009);t([s*.045,.68,.435],[s*.05,RA,.56],.0125);}t([-.05,.685,.43],[.05,.685,.43],.017);
  // mudguards
  const guard=(z,a0,a1)=>{const g=[],m=lo?5:11,q=.375;for(let i=0;i<m;i++){const A=mix(a0,a1,i/m),B=mix(a0,a1,(i+1)/m),p=(a,x,d)=>[x,RA+Math.sin(a)*(q-d),z+Math.cos(a)*(q-d)];for(const [x0,x1,d0,d1] of [[-.026,0,.008,0],[0,.026,0,.008]]){const a=p(A,x0,d0),b=p(A,x1,d1),c=p(B,x1,d1),e=p(B,x0,d0);g.push(...a,...c,...b,...a,...e,...c, ...a,...b,...c,...a,...c,...e);}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g,3));G.computeVertexNormals();F.geo(G);};guard(-.58,.75,3.3);guard(.56,.35,2.1);
  t(ST,[0,.97,-.305],.0125,R,'#b9bdc1');const U=o.basket?.085:0,V=o.basket?.21:0;t([0,.88,.36],[0,1.07+U,.31+V*.5],.0125,R,'#b9bdc1');// upright bars for the one people ride
  R.geo(tube([[-.29,1.10,.12],[-.27,1.11,.2],[-.12,1.085,.32],[0,1.075,.325],[.12,1.085,.32],[.27,1.11,.2],[.29,1.10,.12]].map(([a,b,c],i)=>[a,b+U,c+V*(i===3?.5:i===2||i===4?.7:1)]),.0105,lo?4:6,lo?6:18),'#b9bdc1');for(const s of [-1,1])R.geo(rod([s*.285,1.103+U,.09+V],[s*.278,1.108+U,.19+V],.0165,lo?5:8),'#1a1a1c');
  {const g=new THREE.SphereGeometry(1,lo?8:14,lo?5:9),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=z>0?.42+.0*z:1;p.setXYZ(i,p.getX(i)*.085*(z>0?1-.62*z:1),p.getY(i)*(p.getY(i)>0?.032:.045)*(1-.3*Math.max(0,z)),z*.135);void k;}g.computeVertexNormals();R.geo(g.translate(0,.99,-.32),'#2a2320');}
  R.geo(lathe([[.088,-.004],[.092,0],[.088,.004],[.06,.004]],lo?10:20).translate(.05,BB[1],BB[2]),'#8e9296');R.geo(lathe([[.092,.004],[.05,-.002]],lo?10:20).translate(.05,BB[1],BB[2]),'#5d6165');R.geo(rod([-.06,BB[1],BB[2]],[.075,BB[1],BB[2]],.02,8),'#6d7175');
  for(const s of [-1,1]){const y=BB[1]-s*.15,z=BB[2]+s*.06;R.geo(rod([s*.075,BB[1],BB[2]],[s*.085,y,z],.009,5),'#9a9ea2');R.geo(new THREE.BoxGeometry(.085,.018,.06).translate(s*.135,y,z),'#19191b');}
  for(const y of [.028,-.03])R.geo(rod([.052,BB[1]+y*2.8,BB[2]],[.052,RA+y,-.58],.0035,3),'#2c2e31');
  // carrier at the back, basket in front
  if(!lo){for(const x of [-.05,0,.05])R.geo(rod([x,.755,-.40],[x,.755,-.80],.006,4),'#2a2c2f');for(const s of [-1,1])R.geo(rod([s*.055,.75,-.72],[s*.055,RA,-.58],.0055,4),'#2a2c2f');}
  if(o.basket){const c='#3a3027',y0=.88,y1=1.07,W=(k)=>[.13+.05*k,.09+.045*k];for(let i=0;i<=4;i++){const k=i/4,[a,b]=W(k),y=mix(y0,y1,k),z=.60;R.geo(tube([[-a,y,z-b],[a,y,z-b],[a,y,z+b],[-a,y,z+b]],i===4?.008:.0035,3,12,true),c);}for(let i=0;i<14;i++){const u=i/14*4,k=u|0,f=u-k,[a0,b0]=W(0),[a1,b1]=W(1),P=(a,b,y)=>{const Q=[[-a,-b],[a,-b],[a,b],[-a,b]],p=Q[k],q=Q[(k+1)%4];return [mix(p[0],q[0],f),y,.60+mix(p[1],q[1],f)];};R.geo(rod(P(a0,b0,y0),P(a1,b1,y1),.003,3),c);}R.geo(block(.25,.006,.17,0,y0,.60,.003),c);}
  if(o.wheels)for(const z of [.56,-.58]){const w=bikeWheel(.36,.019,{lo});for(let i=0;i<w.p.length;i+=3){R.p.push(w.p[i],w.p[i+1]+.36,w.p[i+2]+z);R.n.push(w.n[i],w.n[i+1],w.n[i+2]);R.c.push(w.c[i],w.c[i+1],w.c[i+2]);}}
  return {F,R};}
// the heaps of a model as meshes of one group, one mesh per material
export function meshes(g,J,c,M,o={}){const out={},put2=(k,m,cast)=>{const h=J[k],q=h&&h.out?h.out(!['paint','glass','lf','lr','lens'].includes(k)):h;if(!q)return;const x=new THREE.Mesh(q,m);x.castShadow=cast;x.receiveShadow=true;x.userData.keep=true;g.add(x);out[k]=x;};
  if(J.paint)put2('paint',M&&!M.paint?M.paint=PAINT(c):M?M.paint:PAINT(c),true);put2('matte',heapMat('matte',o.matte),true);put2('gloss',heapMat('gloss',o.gloss),true);put2('metal',heapMat('metal',o.metal),true);if(J.glass){const m=GLASS({opacity:.3,...(o.glass||{})});if(M)M.glass=m;put2('glass',m,false);if(out.glass)out.glass.renderOrder=2;}
  if(J.lf||J.lr){const [f,r]=lampMats();if(J.lf)put2('lf',f,false);if(J.lr)put2('lr',r,false);if(M)M.l=J.lr?[f,r]:[f];}return out;}
