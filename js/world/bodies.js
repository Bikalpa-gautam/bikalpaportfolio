import {Solids} from './common.js?v=21';
// Everything that moves is solid too: traffic, buses, trams, trains, parked vehicles, animals and people. Only what is close to the
// player is looked at, once per frame after all of it has moved. Who stands on a roof is carried along.
const SIZE={bus:[1.32,4.35,3.2],van:[1.04,2.5,2.1],suv:[1,2.28,1.74],jeep:[1,2.15,1.5],roadster:[.98,2.2,1.1],super:[1,2.24,1.06],muscle:[1,2.36,1.26],moto:[.3,1.15,.95],bike:[.24,.9,.95],boat:[1.05,3.2,.95],jetski:[.5,1.5,.8],heli:[1.1,2.3,2.7],plane:[.62,3.2,1.5],balloon:[.78,.78,1.25],cow:[.4,1.1,1.4]},CAR=[.96,2.26,1.42],COACH=[1.22,4.02,3.02];
class Near extends Solids{near(){return this.list;}}
export class Bodies extends Near{
  constructor(h){super();this.h=h;this.rail=new Near();this.was=new Map();}
  put(L,id,x,y,z,ry,s,o){const b={id,x,z,hw:s[0],hd:s[1],c:Math.cos(ry),s:Math.sin(ry),ry,y,y0:y-.4,y1:y+s[2],big:s[2]>2.5,...o};L.push(b);return b;}
  update(ctx){const {player:p,fleet:F}=this.h,L=this.list=[],R=this.rail.list=[],v=F.cur,X=v?v.x:p.pos.x,Y=v?v.y:p.pos.y,Z=v?v.z:p.pos.z,far=(x,y,z,r)=>Math.abs(x-X)>r||Math.abs(z-Z)>r||Math.abs(y-Y)>9;
    for(const c of ctx.cars)if(!c.parked)for(const a of c.list)if(!a.off&&a.x!==undefined&&!far(a.x,a.y,a.z,16))this.put(L,a,a.x,a.y,a.z,a.ry,c.k==='bus'?COACH:CAR);
    for(const q of F.list)if(q!==v&&q.name!=='ski'&&!far(q.x,q.y,q.z,16))this.put(L,q,q.x,q.y,q.z,q.yaw,SIZE[q.name]||CAR);
    for(const f of this.h.hosts()){const q=f.v;if(q!==p.host&&q.name!=='ski'&&!far(q.x,q.y,q.z,16))this.put(L,q,q.x,q.y,q.z,q.yaw,SIZE[q.name]||CAR);}
    for(const q of ctx.hulls||[]){const e=q.o.matrixWorld.elements;q.o.updateMatrixWorld();const ry=Math.atan2(e[8],e[10]),x=e[12]+Math.sin(ry)*(q.oz||0),z=e[14]+Math.cos(ry)*(q.oz||0);if(far(x,e[13],z,q.s[1]+14))continue;const b=this.put(L,q,x,e[13]+(q.oy||0),z,ry,q.s);R.push(b);}
    const w=this.was,n=new Map();for(const b of L)n.set(b.id,b);this.was=n;if(p.mode!=='walk')return;
    // carried along by whatever one stands on
    if(p.onPlat===this&&p.onGround){let t=null;for(const b of w.values()){const dx=p.pos.x-b.x,dz=p.pos.z-b.z;if(Math.abs(dx*b.c-dz*b.s)<=b.hw+.05&&Math.abs(dx*b.s+dz*b.c)<=b.hd+.05&&Math.abs(b.y1-p.pos.y)<.6)t=b;}const q=t&&n.get(t.id);
      if(q){let d=q.ry-t.ry;d=Math.atan2(Math.sin(d),Math.cos(d));const dx=p.pos.x-t.x,dz=p.pos.z-t.z,c=Math.cos(d),s=Math.sin(d),x=q.x+dx*c+dz*s,z=q.z-dx*s+dz*c;if(Math.hypot(x-p.pos.x,z-p.pos.z)<4){p.pos.x=x;p.pos.z=z;p.pos.y+=q.y1-t.y1;p.yaw+=d;p.camYaw+=d;}}}
    this.press(p);this.crowd(ctx,p);}
  press(p){for(let k=0;k<2;k++)if(!this.push(p.pos,.4,1.7,.45))break;}
  // people and animals: soft and round; people step aside a little
  crowd(ctx,p){const P=p.pos,friends=new Set();for(const f of this.h.friends())if(f.p)friends.add(f.p);
    const round=(x,y,z,r,k)=>{const dx=P.x-x,dz=P.z-z;if(Math.abs(dx)>r+.4||Math.abs(dz)>r+.4||Math.abs(P.y-y)>1.7)return 0;const d=Math.hypot(dx,dz),m=r+.32;if(d>=m)return 0;const q=(m-d)*k,s=d>.02?1/d:0;P.x+=(s?dx*s:1)*q;P.z+=dz*s*q;return m-d;};
    if(ctx.crew)for(const q of ctx.crew.list)if(q.on&&!q.hero&&!q.M&&!friends.has(q))round(q.x,q.y,q.z,.27,.7);
    for(const w of ctx.people||[]){if(w.x===undefined||w.off)continue;const dx=w.x-P.x,dz=w.z-P.z,d=Math.hypot(dx,dz);if(d<.7&&d>.02&&Math.abs(w.y-P.y)<1.6){w.ox=(w.ox||0)+dx/d*(.7-d)*.6;w.oz=(w.oz||0)+dz/d*(.7-d)*.6;}}
    for(const h of ctx.herds)for(const a of h.list)if(!a.off)round(a.x,a.y||0,a.z,.75*h.scale,.9);
    if(ctx.fauna)for(const a of ctx.fauna.all())if(!a.sn&&!a.held&&a.dm<6&&!/fly|cruise/.test(a.st)&&a.K.r>.25)round(a.x,a.y,a.z,Math.min(.8,a.K.r),.8);}
}
