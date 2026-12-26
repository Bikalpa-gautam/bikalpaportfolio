import {lineDist} from './common.js?v=19';
import {dressN} from './house.js?v=19';
import {dense,soft,beside,run,rows} from './town.js?v=19';
// The plan of Pokhara: houses wall to wall along Lakeside Road and the lanes behind it, and along the streets on the other side of the Seti.
// Like the old town of Zürich it is worked out from numbers of its own, so nothing else in the valley moves.
export const LANES=[[[180.8,19.4],[206,16],[233,11]],[[171,-12.3],[200,-17],[229,-22]],[[185.4,93.2],[208,95],[235,97]],[[185,46.6],[208,43],[236,38]],
  [[227,-32],[231,-10],[235,20],[237,58.6]],[[236,66.5],[234,92],[230,124.6]],[[206,17],[204,-16]],[[207,95],[209,70]]];
const W=3.4;
// the middle of a street exactly as it was built, a point every metre
export const middle=c=>Array.from({length:Math.ceil(c.L)+1},(_,i)=>{const p=c.curve.getPointAt(i/Math.ceil(c.L));return [p.x,p.z];});
export function pokhara(map,{roads,main,ways,streets,lake,seti,avoid}){let sd=77713;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,list=[],boxes=[];
  const free=(q,row)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const x=q.x+q.ux*q.a*i-q.uz*q.b*j,z=q.z+q.uz*q.a*i+q.ux*q.b*j;if(map.height(x,z)<(row.low||1.8)||lake(x,z)<1.24||Math.abs(x-seti(z))<19||avoid.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||Math.abs(z+68)<26&&x>345&&x<590||!roads.clear(x,z,.5,3.45)||LANES.some(p=>lineDist(x,z,p)<W/2+.2))return false;}
    return !(map.lampPos||[]).some(p=>{const dx=p.x-q.x,dz=p.z-q.z;return Math.abs(dx*q.ux+dz*q.uz)<q.a+.4&&Math.abs(dz*q.ux-dx*q.uz)<q.b+.4;});};
  const row=rows({R,free,dressing:dressN,list,boxes}),both=(l,c,o)=>{row(l,1,c,o);row(l,-1,c,o);};
  both(main,5.7,{zone:'main',nf:[3,5],deep:[7,8.6],top:60});
  for(const w of ways)both(w,5.1,{zone:'main',nf:[2,4],deep:[6.4,7.6],top:60,gap:.12});
  for(const l of LANES)both(soft(l,6),W/2+.7,{zone:'lane',nf:[2,4],deep:[5.4,6.6],top:60,gap:.14});
  for(const s of streets)both(s,4.5,{zone:'city',nf:[3,6],deep:[7,8.4],top:60,gap:.34});
  // single houses in their gardens behind the rows
  const loose=(n,x0,x1,z0,z1)=>{for(let k=0,m=0;k<n*30&&m<n;k++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0),h=dressN({},R,'lane',{nf:[1,3],shops:0}),a=R()*6.28,b={x,z,a:Math.min(h.front,7)/2+.9,b:h.deep/2+.9,ux:Math.cos(a),uz:Math.sin(a)};if(!free(b,{})||boxes.some(p=>Math.hypot(p.x-x,p.z-z)<Math.hypot(p.a,p.b)+Math.hypot(b.a,b.b)-1.4))continue;m++;const e={...h,x,z,w:h.deep,d:Math.min(h.front,7),ry:-a,blank:0,zone:'lane',tin:h.tin};delete e.front;delete e.deep;e.garden=1;boxes.push(b);list.push(e);}};
  loose(26,140,250,-46,132);loose(74,356,606,-200,220);
  return list;}
// what belongs to the street itself: pavements with black and white kerbs, trees in round walls of stone with a bench
export function pavements(map,roads,main,ways){const out={kerb:[],tree:[]};
  for(const [l,d,w,step] of [[main,3.95,2.75,15],...ways.map(q=>[q,3.6,2.45,19])])for(const s of [-1,1]){roads.add(beside(l,s*d).filter((_,i)=>i%2===0),w,'#a8a398',{flag:1,lift:.09});const e=run(beside(l,s*(d-w/2+.02)));
    out.edges??=[];out.edges.push({e,s});const t=run(beside(l,s*(d-w/2+.95)));for(let u=6+(s>0?0:step/2);u<t.L-4;u+=step){const [x,z]=t.at(u);out.tree.push([x,z]);}}
  return out;}
