import {rest} from './slice.js?v=23';
import {lineDist} from './common.js?v=23';
import {dress} from './house.js?v=23';
// The old town of Zürich: closed rows of narrow houses that share their walls, along the quay, the lanes behind it and Bahnhofstrasse.
// Every row keeps its own list of what fits there: how wide, how many floors, which roofs and colours. Nothing here uses rnd().
const LANE=3.4,ALLEY=2.2;
export const dense=p=>{const o=[];for(let i=0;i<p.length-1;i++){const [ax,az]=p[i],[bx,bz]=p[i+1],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)));for(let k=0;k<n;k++)o.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);}o.push(p[p.length-1]);return o;};
// smooth out the corners, so that a row can turn with its street
export const soft=(p,n=6)=>{let q=dense(p);for(let k=0;k<n;k++)q=q.map((a,i)=>i&&i<q.length-1?[(q[i-1][0]+a[0]*2+q[i+1][0])/4,(q[i-1][1]+a[1]*2+q[i+1][1])/4]:a);return q;};
// a line beside another one; s>0 is to the right of it when z points down the page
export const beside=(p,s)=>p.map((a,i)=>{const b=p[Math.max(0,i-1)],c=p[Math.min(p.length-1,i+1)],x=c[0]-b[0],z=c[1]-b[1],l=Math.hypot(x,z)||1;return [a[0]-z/l*s,a[1]+x/l*s];});
export const run=p=>{const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return {L:s[s.length-1],at(u){let i=1;while(i<s.length-1&&s[i]<u)i++;const k=(u-s[i-1])/(s[i]-s[i-1]||1),a=p[i-1],b=p[i],w=p[Math.max(0,i-3)],v=p[Math.min(p.length-1,i+2)],x=v[0]-w[0],z=v[1]-w[1],l=Math.hypot(x,z)||1;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,x/l,z/l];}};};
const rect=(x,z,a,b,ux,uz,g=0)=>({x,z,a:a/2-g,b:b/2-g,ux,uz});
const cut=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z;for(const [r,o] of [[p,q],[q,p]])for(const [ax,az,h] of [[r.ux,r.uz,r.a],[-r.uz,r.ux,r.b]])if(Math.abs(dx*ax+dz*az)>h+o.a*Math.abs(o.ux*ax+o.uz*az)+o.b*Math.abs(-o.uz*ax+o.ux*az))return false;return true;};

// the streets of the town that are only for walking: [line, width]; they are laid before the roads are built
export function lanes(zr,ring){const up=(dx,z0,z1)=>{const p=[];for(let z=z0;z<=z1;z+=3)p.push([zr(z)+dx,z]);return p;},over=(z0,a,b)=>[[zr(z0)+a,z0],[zr(z0)+b,z0-(b-a)*.35]],R=soft(ring.slice(0,4),14);
  const north=(o,x0,x1)=>beside(R,-o).filter(([x])=>x>x0&&x<x1);
  return {nieder:up(30.8,-74,10),ober:up(46.1,-74,-36),hill:up(61.4,-74,-44),south:up(46.1,-8,18),east:up(61.4,-3,24),rim:up(76.7,-1,16),
    rennweg:up(-46.1,-94,24),west:up(-61.4,-6,40),far:up(-76.7,2,40),spital:north(18.4,-34,76),stamp:north(33,-16,72),
    a1:over(-55,14,61),a2:over(-33,14,47),a3:over(-6,14,76),a4:[[-26.5,-76.4],[24,-76.4]],a5:[[-23,-83.6],[14,-83.6]],b1:over(-62,-46,-27),b2:over(6,-76,-27),ring:R};}
const WIDE=['nieder','ober','hill','south','east','rim','rennweg','west','far','spital','stamp'],THIN=['a1','a2','a3','a4','a5','b1','b2'];
export const laneList=l=>[...WIDE.map(k=>[l[k],LANE]),...THIN.map(k=>[l[k],ALLEY])];

// puts houses into list; free says where one may stand, dressing how wide, high and deep it is and what it looks like
export function rows({R,free,dressing,list,boxes}){
  // houses side by side along one side of a street; off: from its middle to the fronts
  return (line,s,off,o)=>{const q=run(beside(line,s*off)),opt={top:o.top||9.5,...o};let u=o.from||0,prev=null,last=[];const L=q.L-(o.to||0);
    while(u<L-2.8){const h=dressing({},R,o.zone,opt,last);let w=Math.min(h.front,L-u);const dp=h.deep,j=(R()-.5)*.16;if(L-u-w<2.8&&L-u<h.front*1.5)w=L-u;let b=null,nx,nz;
      // where the lot is too short for this one a narrow house may still fit
      for(const f of [w,w*.75,3.1]){if(f>w)continue;const [x,z,tx,tz]=q.at(u+f/2);nx=-tz*s;nz=tx*s;b=rect(x+nx*(dp/2+j),z+nz*(dp/2+j),f,dp,tx,tz,.05);if(free(b,opt)&&!boxes.some(p=>p!==prev&&Math.abs(p.x-b.x)<14&&Math.abs(p.z-b.z)<14&&cut(p,b))){if(h.gableFront)h.rise*=f/h.front;if(f<3.8)h.oriel=null;w=f;break;}b=null;}
      if(!b){u+=.5;prev=null;continue;}
      const g=h.gableFront,e={...h,x:b.x,z:b.z,w:g?w:dp,d:g?dp:w,ry:g?Math.atan2(-nx,-nz):Math.atan2(nz,-nx),face:g?0:2,zone:o.zone,rowed:1,blank:0},side=(k,next)=>k.face===2?(s>0)===next?0:1:(s>0)===next?3:2;delete e.front;delete e.deep;
      // where two houses touch there is no window; above a lower neighbour one sees a plain fire wall
      if(prev){e.blank|=1<<side(e,false);prev.o.blank|=1<<side(prev.o,true);}
      list.push(e);b.o=e;boxes.push(b);prev=b;last=[e.body,...last].slice(0,3);u+=w+.01;if(o.gap&&R()<o.gap){u+=2.4+R()*5;prev=null;}}};}
export async function oldTown(map,{zr,roads,l,bhf,lq,poly,uet,avoid,quays}){let sd=90125;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const list=[],boxes=[],thin=laneList(l);
  await rest();const free=(q,row)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=q.x+q.ux*q.a*i-q.uz*q.b*j,z=q.z+q.uz*q.a*i+q.ux*q.b*j,h=map.height(x,z);if(h<1.5||h>row.top||z<35&&Math.abs(x-zr(z))<12.4)return false;if(avoid.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||!roads.clear(x,z,.4,3.45)||thin.some(([p,w])=>lineDist(x,z,p)<w/2+.12)||quays.some(p=>lineDist(x,z,p)<2.6)||lineDist(x,z,poly)<4)return false;}
    // no street lamp may end up inside
    return !(map.lampPos||[]).some(p=>{const dx=p.x-q.x,dz=p.z-q.z;return Math.abs(dx*q.ux+dz*q.uz)<q.a+.3&&Math.abs(dz*q.ux-dx*q.uz)<q.b+.3;});};
  await rest();const row=rows({R,free,dressing:dress,list,boxes});
  await rest();const both=(k,o,p={})=>{const c=LANE/2+.36;row(l[k],1,c,{...o,...p});row(l[k],-1,c,{...o,...p});};
  await rest();const S=dense(lq),B=dense(bhf),P=dense(poly),U=soft(uet.slice(0,3),4);
  await rest();row(S,1,4.35,{zone:'quay',nf:[4,6]});
  await rest();row(B,-1,6.3,{zone:'grand',nf:[5,6],deep:[6.2,6.8]});row(B,1,6.3,{zone:'quay',nf:[3,5],deep:[4.4,5]});
  await rest();row(l.ring,1,4.5,{zone:'quay',nf:[4,5],top:13});row(l.ring,-1,4.5,{zone:'grand',nf:[4,6],top:14});
  await rest();row(P,-1,5.2,{zone:'lane',nf:[3,5]});row(P,1,5.2,{zone:'lane',nf:[3,5]});
  await rest();both('nieder',{zone:'lane',nf:[4,5],shops:.85});both('ober',{zone:'lane',nf:[3,4],shops:.45});both('hill',{zone:'lane',nf:[2,3],shops:.15});
  await rest();both('south',{zone:'lane',nf:[3,5],shops:.5});both('east',{zone:'lane',nf:[3,4],shops:.3,top:13});both('rim',{zone:'lane',nf:[3,4],shops:.2,top:14});
  await rest();both('rennweg',{zone:'lane',nf:[4,5],shops:.8});both('west',{zone:'lane',nf:[3,5],shops:.4});both('far',{zone:'lane',nf:[3,4],shops:.2});
  await rest();row(U,1,3.7,{zone:'lane',nf:[3,4],shops:.4});row(U,-1,3.7,{zone:'lane',nf:[3,4],shops:.4});
  await rest();both('spital',{zone:'lane',nf:[3,5],shops:.45,top:15});both('stamp',{zone:'lane',nf:[3,5],shops:.3,top:15});
  await rest();return list;}
