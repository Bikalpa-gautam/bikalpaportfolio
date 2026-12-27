import {meshH} from './common.js?v=23';
// What lies between two points: trunks, walls and the ground, worked out along the line instead of step by step. Bullets and eyes use it.
let stamp=1;
export class Rays{
  constructor(ctx,map){this.W=ctx.wood;this.S=ctx.solids;this.map=map;this.o={t:0,k:'',b:null,nx:0,nz:0};}
  // first thing hit from o along d (length 1) within max; pad makes it thicker
  cast(ox,oy,oz,dx,dy,dz,max,pad=0){const o=this.o;o.t=max;o.k='';o.b=null;const hh=dx*dx+dz*dz,N=++stamp;if(hh>1e-7){const hl=Math.sqrt(hh),st=6/Math.max(hl,.05);for(let s=0;s<=o.t+st;s+=st){const x=ox+dx*s,z=oz+dz*s;
        this.W.near(x,z,3.3,t=>{const px=t.x-ox,pz=t.z-oz,al=(px*dx+pz*dz)/hh,r=t.r*.94+pad,q=px*px+pz*pz-al*al*hh;if(q>r*r)return;const e=al-Math.sqrt((r*r-q)/hh);if(e<.02||e>=o.t)return;const y=oy+dy*e;if(y>t.y+t.H||y<t.y-2)return;o.t=e;o.k='wood';o.b=t;o.nx=ox+dx*e-t.x;o.nz=oz+dz*e-t.z;});}
      if(this.S)for(let s=0;s<=o.t+st;s+=st)for(const b of this.S.near(ox+dx*s,oz+dz*s)){if(b.q===N||b.off)continue;b.q=N;this.slab(b,ox,oy,oz,dx,dy,dz,pad,o);}}
    else if(this.S)for(const b of this.S.near(ox,oz)){if(!b.off)this.slab(b,ox,oy,oz,dx,dy,dz,pad,o);}
    // the ground, as it is drawn
    const m=this.map;let p=0;for(let s=.8;s<o.t;s+=s<30?1.2:2.4){const y=oy+dy*s;if(y>60&&dy>=0)break;const h=meshH(m,ox+dx*s,oz+dz*s);if(y<h||y<-.02&&h<0){let a=p,b=s;for(let i=0;i<5;i++){const c=(a+b)/2,yy=oy+dy*c,hc=meshH(m,ox+dx*c,oz+dz*c);if(yy<hc||yy<0&&hc<0)b=c;else a=c;}o.t=b;o.k=h<0?'water':'ground';o.b=null;break;}p=s;}
    return o;}
  slab(b,ox,oy,oz,dx,dy,dz,pad,o){const ax=ox-b.x,az=oz-b.z,u=ax*b.c-az*b.s,v=ax*b.s+az*b.c,du=dx*b.c-dz*b.s,dv=dx*b.s+dz*b.c,rf=b.rf,y1=b.y1+(rf?2.4:0);let a=0,c=o.t,f=0;const S=(p,d,h,k)=>{if(Math.abs(d)<1e-6)return Math.abs(p)<=h;let q=(-h-p)/d,r=(h-p)/d;if(q>r)[q,r]=[r,q];if(q>a){a=q;f=k;}if(r<c)c=r;return a<=c;};
    if(!S(u,du,b.hw+pad,1)||!S(v,dv,b.hd+pad,2)||!S(oy-(b.y0+y1)/2,dy,(y1-b.y0)/2+pad,3)||a<=.01&&!rf)return;
    if(rf){let hit=-1;for(let i=0;i<=8;i++){const s=a+(c-a)*i/8;if(oy+dy*s<b.y1+rf(u+du*s,v+dv*s)&&s>.02){hit=s;break;}}if(hit<0)return;a=hit;}if(a>=o.t)return;o.t=a;o.k='solid';o.b=b;const g=f===1?-Math.sign(du):0,e=f===2?-Math.sign(dv):0;o.nx=g*b.c+e*b.s;o.nz=-g*b.s+e*b.c;}
  clear(ax,ay,az,bx,by,bz){const x=bx-ax,y=by-ay,z=bz-az,l=Math.hypot(x,y,z)||1;return this.cast(ax,ay,az,x/l,y/l,z/l,l-.4).k==='';}
}
