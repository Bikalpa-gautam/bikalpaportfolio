import * as THREE from 'three';
import {GFX,meshH,ss,mix} from './common.js?v=22';
import {GUNS,GK,THINGS} from './guns.js?v=22';
import {VEST,HELM,PLATE} from './arms.js?v=22';
import {CAMPS,FIELD} from './camps.js?v=22';
import {crew,stranger,boneNow} from './human.js?v=22';
// Computer opponents. One browser thinks for all of them and tells the others where they are; every browser draws them.
// They land at the camps, pick up what lies there, keep inside the circle, look and listen, take cover behind trunks, and miss as people do.
const D_=m=>m.hard===HARD[0]?2:m.hard===HARD[2]?.7:1;
const R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),V=new THREE.Vector3(),M=new THREE.Matrix4(),M2=new THREE.Matrix4();
const NAMES='Açaí Tamarin Kapok Paca Ocelote Mango Quetzal Cacau Ibis Coati Liana Pirarucu Tucumã Guará Cupuaçu Jacana Sumaúma Agouti Curare Bacaba Manatee Papaya Hoatzin Tayra Buriti Cotinga Pacu Urucum Potoo Caju'.split(' ');
// how far each likes to be from the other when it shoots
const LIKE={toucan:16,wasp:20,howler:8,jaguar:42,harpy:80,tapir:45,anaconda:120},CLIPS=['idle','walk','run','crouch','sneak','fall','hang','swim','ground','jump','float'];
export const HARD=[{n:'Easy',aim:.55,dmg:.55,see:.75,wait:1.5},{n:'Normal',aim:.85,dmg:.8,see:1,wait:1},{n:'Hard',aim:1.15,dmg:1,see:1.2,wait:.65}];
export class Rivals{
  constructor(match,n,rnd){this.m=match;this.n=n;this.L=[];this.cT=0;const names=[...NAMES];for(let i=0;i<n;i++){const nm=names.splice(rnd()*names.length|0,1)[0]||'Rio '+i,look=stranger(700+i*13+(rnd()*900|0),{skin:['#e2b592','#c99a74','#b07a55','#a06a45','#8a5a3c','#6b432c'],shirts:['#5a6b45','#7a6a4a','#8a5a3a','#3f5a5f','#a8763a','#4a4f58','#6d3f35','#8f8a6a','#5f7f6a','#b5614a']});look.wear=look.wear.filter(w=>w!=='skirt');look.long=true;look.sleeve=rnd()<.6;look.pants=['#3b3f35','#4a4436','#2b3340','#5a5442','#33373d'][rnd()*5|0];if(rnd()<.75&&!look.wear.includes('pack'))look.wear.push('pack');
      this.L.push({i,code:100+i,name:nm,look,team:match.team?20+(i/3|0):100+i,x:0,y:400,z:0,yaw:rnd()*6.28,v:0,vx:0,vz:0,hp:100,vest:0,vhp:0,helm:0,hhp:0,gun:'',mag:0,skill:.55+rnd()*.75,st:'plane',on:true,out:false,duck:false,clip:'fall',sT:rnd()*.3,cd:0,goal:null,gT:0,stuck:0,seen:-9,react:0,burst:0,rest:0,warm:0,kills:0,care:.3+rnd()*.7,look0:0,k:'foe',K:{r:.42,bad:1},hc:1.25,dm:999});}}
  live(){let n=0;for(const b of this.L)if(!b.out)n++;return n;}
  by(c){return this.L[c-100];}
  // when each leaves the plane and where it comes down
  plan(line,finds,rnd){const open=finds.map((f,i)=>({f,i})).filter(({f})=>f[1]<meshH(this.m.map,f[0],f[2])+1.2),W=new Map();const near=p=>{let b=null,d=1e9;for(const c of CAMPS){const q=Math.hypot(c.x-p[0],c.z-p[2]);if(q<d){d=q;b=c;}}return d<45?b.id:'x';};for(const o of open){const k=near(o.f);if(!W.has(k))W.set(k,[]);W.get(k).push(o.f);}const K=[...W.keys()];let hot=K[rnd()*K.length|0];for(const b of this.L){const k=rnd()<.22?hot:K[rnd()*K.length|0],l=W.get(k),f=l[rnd()*l.length|0];b.lx=f[0]+(rnd()-.5)*9;b.lz=f[2]+(rnd()-.5)*9;if(meshH(this.m.map,b.lx,b.lz)<.4){b.lx=f[0];b.lz=f[2];}const t=clamp(((b.lx-line.x)*line.dx+(b.lz-line.z)*line.dz)/line.v,3,line.T-1);b.jT=clamp(t-2+rnd()*2,2.5,line.T-1);b.fT=19+rnd()*6;b.st='plane';}}
  /* ---------- thinking (only in one browser) ---------- */
  think(dt,T){const m=this.m,H=m.people();this.H=H;for(const b of this.L){if(b.out)continue;
      if(b.st==='plane'){if(T>=b.jT){b.st='air';b.t0=b.jT;const p=m.plane(b.jT);b.sx=p.x;b.sy=p.y;b.sz=p.z;}else{const p=m.plane(T);b.x=p.x;b.y=p.y;b.z=p.z;}continue;}
      if(b.st==='air'){this.fall(b,T);if(b.st==='air')continue;}
      b.cd=Math.max(0,b.cd-dt);if((b.sT-=dt)<0){b.sT=.24+R()*.16;this.sense(b,T);}this.act(b,dt,T);this.move(b,dt);
      // the storm
      const z=m.zone,o=Math.hypot(b.x-z.x,b.z-z.z)>z.r;if(o&&T>m.zoneT0){b.hp-=z.dmg*dt*.8;if(b.hp<=0)this.down(b,-1,'storm');}}
    this.direct(dt,T,H);}
  // free fall, then the parachute: a curve from the plane to the place, so that no two browsers disagree
  fall(b,T){const u=clamp((T-b.t0)/b.fT,0,1),e=u<.42?u/.42*.55:mix(.55,1,(u-.42)/.58);b.x=mix(b.sx,b.lx,e);b.z=mix(b.sz,b.lz,e);const g=this.ground(b.lx,b.lz,900);b.y=u<.42?mix(b.sy,g+95,Math.pow(u/.42,1.25)):mix(g+95,g,(u-.42)/.58);b.yaw=Math.atan2(b.lx-b.sx,b.lz-b.sz);b.open=u>=.42;b.clip=b.open?'hang':'fall';if(u>=1){b.st='loot';b.clip='idle';b.y=g;b.open=false;b.land=T;}}
  sense(b,T){const m=this.m,D=m.hard;let best=null,bs=1e9;const try_=(e,vis,kind)=>{const dx=e.x-b.x,dz=e.z-b.z,d=Math.hypot(dx,dz),far=(kind?62:12+78*clamp(vis,.05,1.15))*D.see*(m.dark?.7:1);if(d>far)return;const a=Math.abs(wrap(Math.atan2(dx,dz)-b.yaw)),known=b.tgt&&b.tgt.code===e.code;if(a>1.2&&d>7&&!known&&T-(b.hurtT||-9)>2)return;const s=d*(known?.65:1)*(a>.7?1.3:1)*(kind?1.15:1);if(s<bs){bs=s;best=e;}};
    for(const h of this.H)if(h.up&&h.team!==b.team)try_(h,h.vis,0);for(const o of this.L)if(o!==b&&!o.out&&o.team!==b.team&&o.st!=='air'&&o.st!=='plane'&&Math.abs(o.x-b.x)<62&&Math.abs(o.z-b.z)<62)try_(o,1,1);
    if(best){const ey=b.y+(b.duck?1:1.5),ty=best.y+(best.duck?.75:1.2);if(m.arms.misty(b.x,b.z,best.x,best.z)||!m.arms.rays.clear(b.x,ey,b.z,best.x,ty,best.z))best=null;}
    if(best){if(!b.tgt||b.tgt.code!==best.code){b.react=(.34+R()*.5+Math.hypot(best.x-b.x,best.z-b.z)/170)*D.wait/(.6+b.skill*.5)*(T-(b.hurtT||-9)<2?.6:1);b.warm=0;}b.tgt=best;b.seen=T;b.tx=best.x;b.tz=best.z;b.ty=best.y;}
    else if(b.tgt&&T-b.seen>2.6){b.hunt=b.care<.62&&b.hp>45?{x:b.tx,z:b.tz,t:T+7}:null;b.tgt=null;}
    // something better on the ground close by
    if(!b.tgt&&(!b.item||!m.has(b.item))){b.item=null;let q=null,qs=b.gun?16:46;for(const it of m.items.values()){const d=Math.hypot(it.x-b.x,it.z-b.z);if(d>qs||Math.abs(it.y-b.y)>2.4||it.ban===b.code)continue;const w=this.worth(b,it.k);if(w<=0)continue;const s=d/w;if(s<qs){qs=s;q=it;}}if(q){b.item=q;b.iT=T+9;}}}
  worth(b,k){const t=THINGS[k];if(t.gun){const v=g=>g?[1,2,2,4,3.4,4,4.2][GK.indexOf(g)]:0;return v(k)>v(b.gun)?(b.gun?.8:2.5):0;}if(t.vest)return t.vest>b.vest?1:0;if(t.helm)return t.helm>b.helm?1:0;return 0;}
  take(b,it){const t=THINGS[it.k];if(t.gun){b.gun=it.k;b.mag=GUNS[it.k].mag;}else if(t.vest){b.vest=t.vest;b.vhp=PLATE[t.vest];}else if(t.helm){b.helm=t.helm;b.hhp=PLATE[t.helm];this.wear(b);}this.m.took(it.id);}
  act(b,dt,T){const m=this.m,z=m.zone,nz=m.next,dist=(x,q)=>Math.hypot(x-b.x,q-b.z);b.run=1;b.duck=false;b.face=null;
    if(!b.gun&&T-b.land>26+b.i%9*4){b.gun=GK[R()<.4?0:R()<.6?1:R()<.7?2:3];b.mag=GUNS[b.gun].mag;}
    // out of the storm first
    const oz=Math.hypot(b.x-z.x,b.z-z.z),out=oz>z.r-6;
    if(b.tgt&&b.gun){this.fight(b,dt,T,out);if(!out)return;}
    if(out||oz>nz.r+Math.hypot(z.x-nz.x,z.z-nz.z)&&m.left<14){if(!b.goal||b.goal.w!==1||Math.hypot(b.goal.x-nz.x,b.goal.z-nz.z)>nz.r){const a=R()*6.28,r=nz.r*Math.sqrt(R())*.75;b.goal={x:nz.x+Math.cos(a)*r,z:nz.z+Math.sin(a)*r,w:1,t:T+60};}return;}
    // wounds
    if(b.hp<58&&!b.tgt&&T-(b.hurtT||-9)>2.5){b.heal=(b.heal||0)+dt;b.duck=true;b.goal=null;b.run=0;if(b.heal>4.2){b.hp=Math.min(100,b.hp+55);b.heal=0;}return;}b.heal=0;
    if(b.item){const it=b.item;if(!m.has(it)||T>b.iT){if(T>b.iT)it.ban=b.code;b.item=null;}else{b.goal={x:it.x,z:it.z,w:2,t:T+9};if(dist(it.x,it.z)<1.1){this.take(b,it);b.item=null;b.goal=null;}}return;}
    if(b.hunt){if(T>b.hunt.t||dist(b.hunt.x,b.hunt.z)<4){b.hunt=null;b.goal=null;}else{b.goal={x:b.hunt.x,z:b.hunt.z,w:3,t:T+8};b.run=dist(b.hunt.x,b.hunt.z)>22?1:0;return;}}
    // on to the next place, or a quiet spot to wait in
    if(b.wait>0){b.wait-=dt;b.duck=true;b.run=0;b.goal=null;if((b.lT=(b.lT||0)-dt)<0){b.lT=1.2+R()*2;b.yaw+=(R()-.5)*1.6;}return;}
    if(!b.goal||T>b.goal.t||dist(b.goal.x,b.goal.z)<2.4){if(b.goal&&b.goal.w===4&&R()<b.care*.8){b.wait=3+R()*(6+14*b.care);b.goal=null;return;}const C=CAMPS.filter(c=>Math.hypot(c.x-nz.x,c.z-nz.z)<nz.r-6&&Math.hypot(c.x-b.x,c.z-b.z)>30&&Math.hypot(c.x-b.x,c.z-b.z)<330);if(T-b.land<150&&C.length&&R()<.7){const c=C[R()*C.length|0],a=R()*6.28,r=c.r*Math.sqrt(R());b.goal={x:c.x+Math.cos(a)*r,z:c.z+Math.sin(a)*r,w:4,t:T+70};}else{const a=R()*6.28,r=nz.r*(.25+.7*R());let x=nz.x+Math.cos(a)*r,q=nz.z+Math.sin(a)*r;if(Math.hypot(x-b.x,q-b.z)>140){const k=110/Math.hypot(x-b.x,q-b.z);x=b.x+(x-b.x)*k;q=b.z+(q-b.z)*k;}if(meshH(m.map,x,q)<.3){x=nz.x;q=nz.z;}b.goal={x,z:q,w:4,t:T+45};}}
    b.run=b.goal&&dist(b.goal.x,b.goal.z)>12&&b.i%4||T-b.land<40?1:0;}
  fight(b,dt,T,out){const m=this.m,e=b.tgt,g=GUNS[b.gun],vis=T-b.seen<.6,ex=vis?e.x:b.tx,ez=vis?e.z:b.tz,dx=ex-b.x,dz=ez-b.z,d=Math.hypot(dx,dz)||1;b.face=Math.atan2(dx,dz);b.react-=dt;b.warm=Math.min(1,b.warm+dt*.45);
    // a trunk between us while loading or badly hurt; otherwise to and fro at the distance the gun likes
    if((b.fT2=(b.fT2||0)-dt)<0){b.fT2=.9+R()*1.3;const like=LIKE[b.gun],want=b.hp<38||b.reload>0;let c=null;if(want||R()<.35){let bs=1e9;this.m.ctx.wood.near(b.x,b.z,8,t=>{if(t.r<.22)return;const l=Math.hypot(t.x-ex,t.z-ez)||1,x=t.x+(t.x-ex)/l*(t.r+.55),z=t.z+(t.z-ez)/l*(t.r+.55),s=Math.hypot(x-b.x,z-b.z);if(s<bs){bs=s;c={x,z};}});}
      if(c){b.goal={...c,w:5,t:T+3};b.hide=want;}else{const s=R()<.5?-1:1,f=d>like*1.35?.8:d<like*.45?-.8:0,q=3+R()*4;b.goal={x:b.x+(-dz/d*s+dx/d*f)*q,z:b.z+(dx/d*s+dz/d*f)*q,w:5,t:T+2};b.hide=false;}b.kneel=d>26&&R()<.45||b.hide;}
    b.run=out?1:b.hide?1:0;b.duck=!!b.kneel&&(!b.goal||Math.hypot(b.goal.x-b.x,b.goal.z-b.z)<1)&&!out;if(b.goal&&b.goal.w===5&&Math.hypot(b.goal.x-b.x,b.goal.z-b.z)<.7)b.goal=null;
    if(b.reload>0){b.reload-=dt;if(b.reload<=0)b.mag=g.mag;return;}if(b.mag<=0){b.reload=g.load*1.25;b.fT2=0;return;}
    if(!vis||b.react>0||Math.abs(wrap(b.face-b.yaw))>.35||b.cd>0)return;if(b.rest>0){b.rest-=dt;return;}
    if(b.burst<=0)b.burst=g.auto?3+R()*(d<18?9:5)|0:g.pel||g.rate>1?1:1+R()*3|0;b.burst--;b.mag--;b.cd=g.auto?g.rate*1.15:Math.max(g.rate,.24)*(1+R()*.4);if(b.burst<=0)b.rest=(.35+R()*.8)*(d>50?1.4:1)*m.hard.wait;this.shoot(b,e,g,d);}
  shoot(b,e,g,d){const m=this.m,hu=e.code<100,D=m.hard,mv=e.v||0;let q=clamp(1.08-d/(g.far*1.15+18),.06,.95)*(.34+.34*b.skill)*(hu?D.aim:.8)*mix(.45,1,b.warm)*(mv>5.5?.55:mv>2?.78:1)*(e.duck?.8:1)*(1-.5*(e.cov||0))*(b.v>2?.7:1);const head=R()<.13,ox=b.x+Math.sin(b.yaw)*.7,oy=b.y+(b.duck?.95:1.4),oz=b.z+Math.cos(b.yaw)*.7,hit=R()<q,ms=hit?0:.45+R()*1.5+d*.02,a=R()*6.28,tx=e.x+Math.cos(a)*ms,ty=e.y+(head?1.6:e.duck?.75:1.15)+(hit?0:Math.sin(a)*ms*.7),tz=e.z+Math.sin(a+1.7)*ms;let x=tx-ox,y=ty-oy,z=tz-oz;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const c=m.arms.rays.cast(ox,oy,oz,x,y,z,hit?l:l+60),free=c.t>=l-.5,n=c.t;m.shotBy(b.code,b.gun,ox,oy,oz,ox+x*n,oy+y*n,oz+z*n,hit&&free?'':c.k);
    if(hit&&free){const k=g.pel?Math.max(2,Math.round(g.pel*clamp(1.15-d/26,.2,.9))):1,dmg=g.dmg*k*(d>g.far?Math.max(.4,1-(d-g.far)/g.far):1)*(head?1.6:1)*(hu?D.dmg*.82:1);if(hu)m.hurt(e.code,dmg,head,b.code,b.gun,b.x,b.z);else this.hurt(this.by(e.code),dmg,head,b.code,b.gun);}m.noise(b.x,b.z,g.far>200?170:120,b.code);}
  // a hit on one of them; tells who did it
  hurt(b,n,head,by,gun){if(!b||b.out||b.st==='plane')return;const l=head?b.helm:b.vest;if(l&&(head?b.hhp:b.vhp)>0){const s=n*(head?HELM:VEST)[l];if(head){b.hhp-=n*.9;if(b.hhp<=0){b.helm=0;this.wear(b);}}else{b.vhp-=n*.9;if(b.vhp<=0)b.vest=0;}n-=s;}b.hp-=n;b.hurtT=this.m.T;b.wait=0;b.heal=0;const s=this.m.where(by);if(s&&!b.tgt){b.yaw=Math.atan2(s.x-b.x,s.z-b.z)+(R()-.5)*.5;b.tx=s.x;b.tz=s.z;b.sT=.12;b.hunt=b.care<.7&&b.hp>50?{x:s.x,z:s.z,t:this.m.T+6}:null;b.fT2=0;if(b.hp<50&&!b.hunt){const d=Math.hypot(b.x-s.x,b.z-s.z)||1;b.goal={x:b.x+(b.x-s.x)/d*14,z:b.z+(b.z-s.z)/d*14,w:3,t:this.m.T+3};}}if(b.hp<=0)this.down(b,by,gun,head);}
  down(b,by,gun,head){if(b.out)return;b.out=true;b.outT=this.m.T;const k=this.by(by);if(k)k.kills++;const L=[];if(b.gun){L.push([b.gun,Math.max(1,b.mag)]);const a=GUNS[b.gun].ammo;L.push([a,a==='shell'||a==='long'?6+R()*8|0:24+R()*50|0]);}if(b.vest)L.push(['vest'+b.vest,Math.round(b.vhp)]);if(b.helm)L.push(['helm'+b.helm,Math.round(b.hhp)]);if(R()<.55)L.push(['band',2]);if(R()<.2)L.push([R()<.5?'can':'kit',1]);if(R()<.22)L.push([['bang','fog','cane'][R()*3|0],1]);this.m.fell(b.code,by,gun,head,b.x,b.y,b.z,L);}
  // the number of opponents falls evenly over the match: those far from everybody settle it among themselves
  direct(dt,T,H){if((this.dT=(this.dT||0)-dt)>0)return;this.dT=1.5;const m=this.m,n=this.live();
    // nobody is left alone for long: after a quiet while somebody comes looking, and the last few look for each other
    for(const h of H)if(h.up){let b=null,d=1e9;for(const o of this.L)if(!o.out&&o.team!==h.team&&o.st!=='plane'&&o.st!=='air'){const q=Math.hypot(o.x-h.x,o.z-h.z);if(q<d&&o.gun){d=q;b=o;}}const k=h.code;this.lone??={};this.lone[k]=d<70?T:Math.min(T,this.lone[k]??T);if(b&&!b.tgt&&!b.hunt&&T-this.lone[k]>(n<=4?6:30*D_(m))&&d<260){b.hunt={x:h.x+(R()-.5)*26,z:h.z+(R()-.5)*26,t:T+45};b.wait=0;b.item=null;this.lone[k]=T-8;}}
    if(n<=4)for(const b of this.L)if(!b.out&&!b.tgt&&!b.hunt&&b.gun&&R()<.3){const o=this.L.find(q=>!q.out&&q!==b&&q.team!==b.team);if(o)b.hunt={x:o.x+(R()-.5)*18,z:o.z+(R()-.5)*18,t:T+25};}
    const t=(T-m.zoneT0)/(m.end-m.zoneT0),want=mix(this.n*.94,Math.min(3.5,this.n*.3),Math.pow(clamp(t,0,1),.62));if(n<=want+1)return;const far=this.L.filter(b=>!b.out&&b.st!=='plane'&&b.st!=='air'&&H.every(h=>Math.hypot(h.x-b.x,h.z-b.z)>115));if(far.length<2)return;const a=far[R()*far.length|0];let k=null,d=1e9;for(const o of far)if(o!==a&&o.team!==a.team&&o.gun){const q=Math.hypot(o.x-a.x,o.z-a.z);if(q<d){d=q;k=o;}}if(!k||R()<.35)return;this.down(a,k.code,k.gun,R()<.3);}
  hear(x,z,r,code){for(const b of this.L){if(b.out||b.code===code||b.st==='plane'||b.st==='air'||b.tgt)continue;const d=Math.hypot(b.x-x,b.z-z);if(d>r)continue;b.yaw+=wrap(Math.atan2(x-b.x,z-b.z)+(R()-.5)*.7-b.yaw)*(d<60?.9:.35);if(d<70&&R()<.10*(1.2-b.care)&&!b.hunt&&b.gun)b.hunt={x:x+(R()-.5)*14,z:z+(R()-.5)*14,t:this.m.T+12};}}
  /* ---------- walking ---------- */
  ground(x,z,y){let g=meshH(this.m.map,x,z);const c=this.near(x,z);if(c){const t=this.m.ctx.solids.top(x,z,y+.6);if(t!==null&&t>g)g=t;const P=this.m.player;for(const p of c.P){const q=P.platY(p,x,z);if(q!==null&&q<=y+1&&q>g)g=q;}}return g;}
  // floors and steps that belong to a camp, looked up once
  near(x,z){for(const c of CAMPS)if(Math.abs(x-c.x)<c.r+8&&Math.abs(z-c.z)<c.r+8){if(!c.P||c.Pm!==this.m.ctx){c.Pm=this.m.ctx;c.P=[];const P=this.m.player;for(const p of this.m.ctx.plat){if(p.seg){if(Math.hypot(p.seg[0]-c.x,p.seg[1]-c.z)<c.r+14)c.P.push(p);continue;}let on=false;for(let i=-c.r-6;i<=c.r+6&&!on;i+=1.6)for(let j=-c.r-6;j<=c.r+6;j+=1.6)if(P.platY(p,c.x+i,c.z+j)!==null){on=true;break;}if(on)c.P.push(p);}}return c;}return null;}
  move(b,dt){const m=this.m;let wx=0,wz=0;const g=b.goal;if(g){wx=g.x-b.x;wz=g.z-b.z;const l=Math.hypot(wx,wz);if(l>.5){wx/=l;wz/=l;}else{wx=wz=0;}}
    if(b.side>0){b.side-=dt;const c=Math.cos(b.sa),s=Math.sin(b.sa);[wx,wz]=[wx*c+wz*s,-wx*s+wz*c];}
    // trunks ahead push to the side on which they are not
    if(wx||wz){const ax=b.x+wx*1.7,az=b.z+wz*1.7;m.ctx.wood.near(ax,az,.95,t=>{const s=(t.x-b.x)*wz-(t.z-b.z)*wx,k=s>0?-1:1;wx+=wz*k*.85;wz-=wx*k*.85;return true;});const l=Math.hypot(wx,wz)||1;wx/=l;wz/=l;}
    const wet=b.y<-.4,sp=(wx||wz)?(wet?2.6:b.duck?1.5:b.run?6.2:b.tgt?3:3.4):0;const k=Math.min(1,dt*7);b.vx+=(wx*sp-b.vx)*k;b.vz+=(wz*sp-b.vz)*k;const ox=b.x,oz=b.z;V.set(b.x+b.vx*dt,b.y,b.z+b.vz*dt);m.ctx.solids.push(V,.4,1.7,.5);m.ctx.wood.push(V,.34);b.x=V.x;b.z=V.z;const real=Math.hypot(b.x-ox,b.z-oz)/Math.max(dt,.001);b.v+=(real-b.v)*Math.min(1,dt*8);
    if(sp>1&&real<sp*.35){b.stuck+=dt;if(b.stuck>.45){b.stuck=0;b.side=.7+R()*1.3;b.sa=(R()<.5?-1:1)*(1+R()*.9);if(++b.jam>5){b.jam=0;b.goal=null;b.item=null;b.hunt=null;}}}else{b.stuck=Math.max(0,b.stuck-dt);if(real>sp*.7)b.jam=0;}
    let gy=this.ground(b.x,b.z,b.y);if(gy<-1.2)gy=-1.25;b.y+=gy>b.y?Math.min(gy-b.y,dt*7):-Math.min(b.y-gy,dt*(b.fv=Math.min(18,(b.y-gy>.4?(b.fv||2)+dt*22:4))));
    const f=b.face??(b.v>.6?Math.atan2(b.vx,b.vz):b.yaw),w=wrap(f-b.yaw);b.yaw+=clamp(w,-dt*7.5,dt*7.5);b.clip=b.y<-.6?'swim':b.duck?(b.v>.4?'sneak':'crouch'):b.v<.4?'idle':b.v<4?'walk':'run';}
  /* ---------- telling the others and hearing from them ---------- */
  pack(all){const o=[Math.round(this.m.T*1000),this.m.term];for(const b of this.L){if(b.out&&!all||!all&&(b.st==='plane'))continue;o.push(b.i,Math.round(b.x*10),Math.round(b.y*10),Math.round(b.z*10),Math.round(wrap(b.yaw)*100),CLIPS.indexOf(b.clip)+16*(GK.indexOf(b.gun)+1)+256*(b.tgt?1:0)+512*(b.open?1:0)+1024*b.helm+4096*b.vest,Math.max(0,Math.round(b.hp))+(b.out?1000:0));}return o;}
  got(L){const t=L[0]/1000,now=performance.now();if(this.lt!==undefined&&t<this.lt-3)return;this.lt=t;for(let i=2;i+6<L.length;i+=7){const b=this.L[L[i]];if(!b)continue;const s={x:L[i+1]/10,y:L[i+2]/10,z:L[i+3]/10,w:L[i+4]/100,t:now},f=L[i+5],hp=L[i+6];b.a=b.b||s;b.b=s;if(Math.hypot(s.x-b.a.x,s.z-b.a.z)>40)b.a=s;b.clip=CLIPS[f%16]||'idle';b.gun=GK[Math.floor(f/16)%16-1]||'';b.aims=!!(f&256);b.open=!!(f&512);const h=Math.floor(f/1024)%4;if(h!==b.helm){b.helm=h;this.wear(b);}b.vest=Math.floor(f/4096)%4;b.hp=hp%1000;if(hp>=1000)b.out=true;b.st=b.open||b.clip==='fall'?'air':'loot';}}
  // from now on this browser thinks for them: they go on from where they were last seen
  adopt(T){for(const b of this.L){if(b.out)continue;b.goal=b.tgt=b.item=b.hunt=null;b.wait=0;b.cd=0;b.rest=0;b.reload=0;b.vx=b.vz=0;if(b.gun)b.mag=GUNS[b.gun].mag;b.vhp=PLATE[b.vest]*.7;b.hhp=PLATE[b.helm]*.7;if(T<b.jT)b.st='plane';else if(T<b.jT+b.fT){const p=this.m.plane(b.jT);b.st='air';b.t0=b.jT;b.sx=p.x;b.sy=p.y;b.sz=p.z;}else{b.st='loot';b.land=b.jT+b.fT;b.open=false;if(!b.b){b.x=b.lx;b.z=b.lz;b.y=this.ground(b.x,b.z,900);}}}}
  // in the other browsers: between the last two places
  glide(dt,T){const now=performance.now();for(const b of this.L){if(b.out)continue;if(!b.b){if(T<b.jT){const p=this.m.plane(T);b.x=p.x;b.y=p.y;b.z=p.z;}continue;}const gap=Math.max(60,b.b.t-b.a.t),u=clamp((now-b.b.t)/gap,0,1.6),ox=b.x,oz=b.z;b.x=mix(b.a.x,b.b.x,u);b.y=mix(b.a.y,b.b.y,Math.min(1,u));b.z=mix(b.a.z,b.b.z,u);b.yaw=b.a.w+wrap(b.b.w-b.a.w)*Math.min(1,u);b.vx=(b.b.x-b.a.x)/gap*1000;b.vz=(b.b.z-b.a.z)/gap*1000;b.v=Math.hypot(b.vx,b.vz);b.duck=/crouch|sneak/.test(b.clip);b.tgt=b.aims?b:null;void ox;void oz;}}
  /* ---------- drawing ---------- */
  wear(b){if(b.p){b.p.wear('helmet',b.helm>0);if(b.helm)b.p.c[5]=[0,0x6b7a56,0x3f6a8a,0x3a3d44][b.helm];}}
  show(dt,T,cam,chutes){const c=cam.position,me=this.m.player.pos;chutes.start();for(const b of this.L){const vis=!b.out?b.st!=='plane':T-b.outT<9;b.dm=Math.hypot(b.x-me.x,b.z-me.z);b.hc=b.duck?.78:1.22;b.sp=b.v;if(!vis){if(b.p)b.p.on=false;continue;}if(!b.p){if(!crew)continue;b.p=crew.add(b.look,{s:1.04});this.wear(b);}const p=b.p;p.on=true;p.x=b.x;p.y=b.y;p.z=b.z;p.ry=b.yaw;p.M=null;
      if(b.out){// falls over and lies there for a while, then only the things are left
        const u=clamp((T-b.outT)/.55,0,1);p.play('fall',.2);p.up=null;p.upk=0;const M4=b.M4??=new THREE.Matrix4();M4.makeRotationY(b.yaw).multiply(M.makeRotationX(-1.5*ss(0,1,u))).scale(V.setScalar(1.04*(T-b.outT>8?Math.max(.01,9-(T-b.outT)):1)));M4.setPosition(b.x,b.y+.12*u,b.z);p.M=M4;continue;}
      if(b.st==='air'){p.up=null;p.upk=0;if(b.open){p.play('hang',.3);if(Math.hypot(b.x-c.x,b.z-c.z)<700){M.makeRotationY(b.yaw);M.setPosition(b.x,b.y,b.z);chutes.put(M,b.look.shirt);}}else{p.play('fall',.3);const M4=b.M4??=new THREE.Matrix4();M4.makeRotationY(b.yaw).multiply(M.makeRotationX(1.25)).scale(V.setScalar(1.04));M4.setPosition(b.x,b.y,b.z);p.M=M4;}continue;}
      const n=b.clip;p.play(n,.2,n==='walk'?Math.max(.5,b.v/1.5):n==='run'?.52+b.v*.085:n==='sneak'?Math.max(.5,b.v/1.7):1);const arm=b.gun&&n!=='swim';if(arm){p.up=b.tgt||b.aims?'aim':'ready';p.upk=Math.min(1,p.upk+dt*6);const tg=b.tgt&&b.tgt!==b?b.tgt:null;p.tilt+=((tg?clamp(-Math.atan2(tg.y-b.y,Math.hypot(tg.x-b.x,tg.z-b.z)),-.5,.5):0)-p.tilt)*Math.min(1,dt*6);}else{p.up=null;p.upk=0;}}chutes.end();}
  // the guns in their hands, once the people have been posed
  hands(rack,grip,cam){const far=GFX.lite?70:150;for(const b of this.L){const p=b.p;if(b.out||!p||!p.on||!b.gun||p.M||!p.up)continue;const d=Math.hypot(b.x-cam.position.x,b.z-cam.position.z);if(d>far*(cam.fov<30?2:1))continue;const q=boneNow(p,'PalmR');if(!q)continue;M.set(q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],q[8],q[9],q[10],q[11],0,0,0,1);M2.makeRotationY(p.ry).scale(V.setScalar(p.s));M2.setPosition(p.x,p.y,p.z);M2.multiply(M).multiply(grip);rack.put(b.gun,M2);}}
  off(){for(const b of this.L)if(b.p&&crew)crew.remove(b.p);this.L=[];}
}
void FIELD;
