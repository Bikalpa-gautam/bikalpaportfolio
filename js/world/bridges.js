import * as THREE from 'three';
import {GFX,meshH,add,rbox} from './common.js?v=21';
import {ashlar} from './landmarks.js?v=21';
// Wherever a road meets a river it goes over it on a stone arch, from the top of one bank to the top of the other.
const P=new THREE.Vector3(),T=new THREE.Vector3();
// the stretches of a road that need a bridge: [{a,b,ya,yb,rise}] with a, b in metres along the curve; ua, ub: the dry part of a road that ends in the water
export function spans(map,curve,L,w){
  const n=Math.ceil(L),H=[],E=[];for(let i=0;i<=n;i++){curve.getPointAt(i/n,P);curve.getTangentAt(i/n,T);const h=meshH(map,P.x,P.z),q=w/2+1.9;H.push(h);E.push(Math.min(h,meshH(map,P.x-T.z*q,P.z+T.x*q),meshH(map,P.x+T.z*q,P.z-T.x*q)));}
  const out={list:[],ua:0,ub:1},edge=(i,d)=>{for(let k=0;k<9;k++){if(E[i]===undefined||E[i]>=H[i]-.45||i+d<1||i+d>n-1)break;i+=d;}return i;},bank=(i,d,shallow)=>{for(let k=0;k<11;k++){const j=i+d;if(j<1||j>n-1)break;if(H[i]>=2&&(shallow||H[Math.max(0,Math.min(n,i+2*d))]-H[i]<.35))break;i=j;}return i;};
  for(let i=0;i<=n;i++){if(H[i]>=.3)continue;let j=i,bed=9;while(j<=n&&H[j]<.3)bed=Math.min(bed,H[j++]);
    if(i===0)out.ua=bank(j,1,false)/n;else if(j>n)out.ub=bank(i,-1,false)/n;
    else if(j-i<40&&bed<-1.2){const a=edge(bank(i,-1,false),-1),b=edge(bank(j,1,false),1);out.list.push({a:a/n,b:b/n,ya:H[a],yb:H[b],len:(b-a)*L/n,rise:Math.min(1.1,.03*(b-a)),w});}
    i=j;}
  return out;}
const deck=(s,t)=>s.ya+(s.yb-s.ya)*t+4*s.rise*t*(1-t);
// height of the roadway at u, or null beside a bridge
export const over=(sp,u)=>{for(const s of sp.list)if(u>=s.a&&u<=s.b)return deck(s,(u-s.a)/(s.b-s.a));return null;};
export function bridges(scene,ctx,map,roads){
  const st=ashlar('#b9b09c',{span:2.1}),cp=ashlar('#cbc3b2',{span:1.6}),low=ashlar('#a39a87',{span:2.4}),G={st:[],cp:[],low:[]};
  const A=new THREE.Vector3(),B=new THREE.Vector3(),N=new THREE.Vector3();
  const quad=(l,a,b,c,d,o)=>{A.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);B.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);N.crossVectors(A,B);if(N.lengthSq()<1e-8){A.set(c[0]-b[0],c[1]-b[1],c[2]-b[2]);N.crossVectors(A,B);}if(N.dot(o)<0)l.push(...a,...c,...b,...a,...d,...c);else l.push(...a,...b,...c,...a,...c,...d);};
  for(const cv of roads.curves){const sp=cv.sp;if(!sp||!sp.list.length)continue;const parts=[];
    for(const s of sp.list){const hw=s.w/2+1.9,n=Math.max(8,Math.ceil(s.len/(GFX.lite?1.7:1))),R=[],crown=.75,E=.9;
      const mid=deck(s,.5),depth=Math.min(s.len*.44,Math.max(1.2,mid-crown-.9)),row=(t,open)=>{const u=s.a+(s.b-s.a)*t;cv.curve.getPointAt(u,P);cv.curve.getTangentAt(u,T);const nx=-T.z,nz=T.x,q=t*2-1,y=deck(s,t);let g=9e9;for(const k of [-1,0,1])g=Math.min(g,meshH(map,P.x+nx*hw*k,P.z+nz*hw*k));
        return {t,x:P.x,z:P.z,nx,nz,tx:T.x,tz:T.z,y,g,u:open?Math.min(y-crown,mid-crown-depth*(1-Math.sqrt(Math.max(0,1-(q/E)**2)))):Math.min(g-1.2,y-1.2)};};
      for(let i=0;i<=n;i++){const t=i/n,q=Math.abs(t*2-1);R.push(row(t,q<E));const t2=(i+1)/n;for(const e of [(1-E)/2,(1+E)/2])if(t<e&&t2>e){const f=e<.5;R.push(row(e,!f),row(e,f));}}
      const at=(r,k,y)=>[r.x+r.nx*k,y,r.z+r.nz*k],O=new THREE.Vector3(),lift=.1;
      for(let i=0;i<R.length-1;i++){const p=R[i],q=R[i+1],q0=(l,k0,f0,k1,f1,ox,oy)=>quad(l,at(p,k0,f0(p)),at(q,k0,f0(q)),at(q,k1,f1(q)),at(p,k1,f1(p)),O.set(p.nx*ox,oy,p.nz*ox)),Y=d=>r=>r.y+d,U=r=>r.u;
        if(Math.abs(p.t-q.t)>1e-6){q0(G.st,-hw,Y(lift),hw,Y(lift),0,1);
          for(const e of [-1,1]){q0(G.st,e*hw,U,e*hw,Y(1),e,0);q0(G.st,e*(hw-.3),Y(lift),e*(hw-.3),Y(1),-e,0);
            q0(G.cp,e*(hw-.38),Y(1),e*(hw+.08),Y(1),0,-1);q0(G.cp,e*(hw-.38),Y(1.13),e*(hw+.08),Y(1.13),0,1);q0(G.cp,e*(hw-.38),Y(1),e*(hw-.38),Y(1.13),-e,0);q0(G.cp,e*(hw+.08),Y(1),e*(hw+.08),Y(1.13),e,0);
            q0(G.cp,e*(hw+.12),Y(-.16),e*(hw+.12),Y(.04),e,0);q0(G.cp,e*hw,Y(.04),e*(hw+.12),Y(.04),0,1);q0(G.cp,e*hw,Y(-.16),e*(hw+.12),Y(-.16),0,-1);
            // the ring of cut stones round the arch
            if(p.u>p.g-1&&q.u>q.g-1&&p.t>=(1-E)/2&&q.t<=(1+E)/2){const h=r=>Math.min(r.y-.2,r.u+.42);q0(G.cp,e*(hw+.06),U,e*(hw+.06),h,e,0);q0(G.cp,e*hw,h,e*(hw+.06),h,0,1);}}
          q0(G.low,-hw,U,hw,U,0,-1);}
        else quad(G.low,at(p,-hw,p.u),at(p,hw,p.u),at(q,hw,q.u),at(q,-hw,q.u),O.set(p.tx*(p.t<.5?1:-1),0,p.tz*(p.t<.5?1:-1)));}
      // solid: the parapets and the body of the bridge
      const S=ctx.walls3??=[],m=Math.max(3,Math.round(s.len/2));for(let i=0;i<m;i++){const a=row(i/m,false),b=row((i+1)/m,false),c=row((i+.5)/m,Math.abs((i+.5)/m*2-1)<E),ry=Math.atan2(b.x-a.x,b.z-a.z),hl=Math.hypot(b.x-a.x,b.z-a.z)/2;
        for(const e of [-1,1])S.push([c.x+c.nx*(hw-.15)*e,c.z+c.nz*(hw-.15)*e,.16,hl+.08,ry,c.y-.6,Math.max(a.y,b.y)+1.12]);S.push([c.x,c.z,hw-.3,hl,ry,c.u,Math.min(a.y,b.y)-.02]);}
      // four posts where the parapets begin
      for(const r of [R[0],R[R.length-1]])for(const e of [-1,1]){const g=new THREE.Group();g.position.set(r.x+r.nx*(hw-.15)*e,r.y,r.z+r.nz*(hw-.15)*e);g.rotation.y=Math.atan2(r.tx,r.tz);add(g,rbox(.62,2.4,.62,.04,1),cp,0,0,0);add(g,rbox(.78,.16,.78,.05,1),cp,0,1.26,0);scene.add(g);S.push([g.position.x,g.position.z,.31,.31,g.rotation.y,r.y-1.2,r.y+1.3]);}
      const poly=R.filter((r,i)=>!i||r.t>R[i-1].t+1e-6),c=poly[poly.length>>1],rad=s.len/2+hw+2;
      const yAt=(x,z)=>{if(Math.abs(x-c.x)>rad||Math.abs(z-c.z)>rad)return null;let best=hw,y=null;const last=poly.length-2;for(let i=0;i<=last;i++){const a=poly[i],b=poly[i+1],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,f=((x-a.x)*dx+(z-a.z)*dz)/l;if(!i&&f<-.1||i===last&&f>1.1)continue;const k=Math.max(0,Math.min(1,f)),d=Math.hypot(x-a.x-dx*k,z-a.z-dz*k);if(d<best){best=d;y=a.y+(b.y-a.y)*k+lift;}}return y;};
      parts.push(yAt);ctx.plat.push({at:yAt,y:s.ya,road:true});
      // a street that ends beside the bridge: its traffic turns back a few metres before it
      const off=u=>{const q=cv2.curve.getPointAt(u,P);let d=99;for(const r of poly)d=Math.min(d,Math.hypot(r.x-q.x,r.z-q.z));return d;};let cv2;for(cv2 of roads.curves){if(cv2===cv||!cv2.sp)continue;const st=2/cv2.L;if(off(cv2.sp.ua)<hw+2){let u=cv2.sp.ua;while(u<.4&&off(u)<hw+7)u+=st;cv2.sp.ua=u;}if(off(cv2.sp.ub)<hw+2){let u=cv2.sp.ub;while(u>.6&&off(u)<hw+7)u-=st;cv2.sp.ub=u;}}}
    cv.yf=(x,z)=>{let y=meshH(map,x,z);for(const f of parts){const q=f(x,z);if(q!==null&&q>y)y=q;}return y;};}
  for(const [k,m] of [['st',st],['cp',cp],['low',low]]){if(!G[k].length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G[k],3));g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o);}
}
