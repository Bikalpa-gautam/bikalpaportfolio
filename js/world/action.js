import * as THREE from 'three';
import {ss,meshH,WIND,GFX,glow} from './common.js?v=18';
import {progress as S,save} from './play.js?v=18';
import {crew,Person} from './human.js?v=18';
// What makes a place an open world: money, a police force that takes its job seriously (nobody is ever hurt; the worst that happens is a fine),
// jumps and drifts that pay, near misses, a garage, and jobs that all have something to do with building things.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),R=Math.random;
export const JOBS=[
  {id:'load',name:'Load test',pay:380,veh:'van',c:'#f2b84b',map:'naya',icon:'job',from:[-150,-40],yaw:-Math.PI/2,stops:[[-556,40]],rule:'pace',lo:42,hi:62,zone:(x,z)=>Math.abs(z+40)<9&&x<-226&&x>-482,time:90},
  {id:'concrete',name:'Fresh concrete',pay:450,veh:'van',c:'#d9633b',map:'naya',icon:'car',from:[-556,150],yaw:Math.PI,stops:[[-75,-250],[65,170],[10,372]],rule:'soft',time:150},
  {id:'sensors',name:'Sensors on the roofs',pay:620,veh:'heli',c:'#2f6fb3',map:'naya',icon:'heli',from:[-606,86],stops:[[-354,-40,44],[-75,-145,190],[-145,-215,150],[-25,-474,70]],air:1,time:210},
  {id:'mail',name:'Air mail',pay:700,veh:'plane',c:'#ffb02e',map:'naya',icon:'plane',from:[-640,196],yaw:Math.PI,stops:[[62,-604,55],[470,420,40],[-372,500,95],[10,470,45]],air:1,pass:34,time:190},
  {id:'dive',name:'Pier inspection',pay:420,veh:'jetski',c:'#2ee6ff',map:'naya',icon:'boat',from:[262,-60],yaw:0,stops:[[300,108],[360,122],[300,134],[-262,60],[-354,-20]],pass:13,time:200},
  {id:'lose',name:'Lose them',pay:900,veh:'super',c:'#1d2230',map:'naya',icon:'star',from:[-110,-90],yaw:0,stops:[],rule:'lose',time:240},
  {id:'rescue',name:'Mountain rescue',pay:640,veh:'heli',c:'#d7332a',map:'alps',icon:'heli',from:[-6,-606],stops:[[-316,-262,4],[388,170,4],[-330,330,4],[96,716,4]],air:1,agl:1,time:230},
  {id:'med',name:'Medicine for the village',pay:520,veh:'boat',c:'#f4f2ec',map:'amazon',icon:'boat',from:[196,12],yaw:1.6,stops:[[112,752]],time:170},
  {id:'drop',name:'Supplies for the explorers',pay:680,veh:'heli',c:'#e2b13c',map:'amazon',icon:'heli',from:[214,-74],yaw:.6,stops:[[676,-634,4],[-775,-710,4],[46,742,4]],air:1,agl:1,time:230},
  {id:'zh',name:'Morning site visit',pay:300,veh:'roadster',c:'#d9633b',map:'zurich',icon:'job',from:null,places:['hb','china','lind','eth'],time:240},
  {id:'pk',name:'Tea for the crew',pay:260,veh:'moto',c:'#d9633b',map:'pokhara',icon:'moto',from:null,places:['lakeside','bindhya','sarangkot'],time:260}
];
export class Action{
  constructor(h){this.h=h;this.heat=0;this.stars=0;this.units=[];this.lost=0;this.seen=0;this.slow=1;this.job=null;this.drift=0;this.dT=0;this.near=new Map();S.n.cash??=250;this.shown=S.n.cash;this.crashes=[];this.heliOn=false;}
  get cash(){return S.n.cash;}
  pay(n,why='',big=false){n=Math.round(n);if(!n)return;S.n.cash=Math.max(0,S.n.cash+n);save();this.h.money(n,why,big);}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.units=[];this.heat=0;this.stars=0;this.job=null;this.drift=0;this.garage=ctx.garage||null;this.chop=null;this.h.stars(0);this.venue=false;if(this.garage){const g=new THREE.Group(),t=new THREE.Mesh(new THREE.TorusGeometry(2.4,.1,8,40).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff6fc0'}));g.add(t);g.position.set(this.garage[0],3.6,this.garage[1]);scene.add(g);this.gring=t;}}
  /* ---------- police ---------- */
  offence(n,why){if(this.h.busy()||this.map.wild||this.map.cold)return;const was=this.stars;this.heat=Math.min(5.4,this.heat+n);this.lost=0;const s=Math.min(5,Math.floor(this.heat));if(s>was){this.stars=s;this.h.stars(s);this.h.sfx.alarm(s);this.dispatch=0;}void why;}
  clearHeat(){this.heat=0;this.stars=0;this.h.stars(0);for(const u of this.units)u.done=true;}
  road(px,pz,lo,hi,front=null){const N=this.h.play.net(),c=[];for(const n of N){if(!n.e.length)continue;const d=Math.hypot(n.x-px,n.z-pz);if(d<lo||d>hi)continue;if(front!==null&&Math.cos(Math.atan2(n.x-px,n.z-pz)-front)<.2)continue;c.push(n);}return c.length?c[R()*c.length|0]:null;}
  unit(){const F=this.h.fleet,p=this.h.player,n=this.road(p.pos.x,p.pos.z,75,150,R()<.35?p.yaw:null)||this.road(p.pos.x,p.pos.z,75,260);if(!n)return;const e=this.h.play.net()[n.e[0]],yaw=Math.atan2(p.pos.x-n.x,p.pos.z-n.z),ry=e?Math.atan2(e.x-n.x,e.z-n.z):yaw,v=F.spawn('police',n.x,n.z,Math.cos(wrap(ry-yaw))<0?ry+Math.PI:ry,'#f7f7f5');const u={v,stuck:0,rev:0,t:R()*1.2,way:null,blink:R()};v.ai=dt=>this.drive(u,dt);v.cop=1;this.units.push(u);}
  // follow the streets while far away, straight for the car when it is in sight
  drive(u,dt){const v=u.v,p=this.h.player,I=u.I??={x:0,y:0,run:false,jump:false},T=p.pos,d=Math.hypot(T.x-v.x,T.z-v.z);let tx=T.x+p.vel.x*Math.min(1,d/45),tz=T.z+p.vel.z*Math.min(1,d/45);
    if(u.done){const n=u.way?.[0];if(!n||Math.hypot(n[0]-v.x,n[1]-v.z)<10){const q=this.road(v.x,v.z,40,120);u.way=q?[[q.x,q.z]]:null;}if(u.way){[tx,tz]=u.way[0];}}
    else if(d>34){if((u.t-=dt)<0){u.t=1.1+R()*.5;u.way=u.see&&d<70?null:this.h.play.path(v.x,v.z,T.x,T.z);u.i=0;}const w=u.way;if(w&&w.length>1){while(u.i<w.length-1&&Math.hypot(w[u.i][0]-v.x,w[u.i][1]-v.z)<11)u.i++;[tx,tz]=w[Math.min(w.length-1,u.i)];}}
    const err=wrap(Math.atan2(tx-v.x,tz-v.z)-v.yaw),sp=v.sp;I.x=Math.max(-1,Math.min(1,-err*1.7));const lim=Math.min(u.done?11:Math.abs(err)>.9?9:Math.abs(err)>.4?20:60,!u.done&&p.speed<4&&d<40?Math.max(0,(d-7)*1.1):99);I.y=u.man?(sp>1?-1:0):sp>lim?-.7:d<9&&p.speed<3?(sp>1?-1:0):1;I.jump=!u.done&&Math.abs(err)>1.2&&sp>13;
    if(u.rev>0){u.rev-=dt;I.y=-1;I.x=-I.x;}else if(!u.man&&Math.abs(sp)<1.2&&d>12&&(u.stuck+=dt)>1.3){u.stuck=0;u.rev=1.1;}else if(Math.abs(sp)>2)u.stuck=0;return I;}
  sight(u){const v=u.v,p=this.h.player.pos,d=Math.hypot(p.x-v.x,p.z-v.z);if(d>130)return false;const O=this.ctx.solids;if(O)for(let i=1;i<9;i++){const k=i/9;if(O.inside(v.x+(p.x-v.x)*k,v.y+1.4+(p.y-v.y)*k,v.z+(p.z-v.z)*k))return false;}return true;}
  police(dt,t){const F=this.h.fleet,p=this.h.player;const want=[0,1,2,3,4,GFX.lite?4:5][this.stars],live=this.units.filter(u=>!u.done);
    if(this.stars&&live.length<want&&(this.dispatch=(this.dispatch||0)-dt)<0){this.dispatch=2.4;this.unit();}
    let near=1e9,see=false,siren=0;for(const u of this.units){const v=u.v;if(!F.list.includes(v)){this.back(u);u.gone=1;continue;}const d=Math.hypot(v.x-p.pos.x,v.z-p.pos.z);if((u.ts=(u.ts||0)-dt)<0){u.ts=.3;u.see=!u.done&&this.sight(u);}if(!u.done){see=see||u.see;near=Math.min(near,d);siren=Math.max(siren,ss(190,14,d));}
      if(v.M.bar){u.blink+=dt*3.1;const on=!u.done;v.M.bar[0].emissiveIntensity=on&&u.blink%1<.5?4.5:0;v.M.bar[1].emissiveIntensity=on&&u.blink%1>=.5?4.5:0;}
      if(u.done&&d>130||d>420||u.done&&(u.dT=(u.dT||0)+dt)>40&&d>60){this.back(u);if(F.cur!==v)F.remove(v);u.gone=1;}else if(F.cur===v){v.ai=null;u.done=1;}}
    this.units=this.units.filter(u=>!u.gone);{const v=F.cur;if(v&&v.M.bar){const q=v.siren?t*3.1%1:2;v.M.bar[0].emissiveIntensity=q<.5?4.5:0;v.M.bar[1].emissiveIntensity=q>=.5&&q<1?4.5:0;if(v.siren)siren=.75;}}this.h.sfx.siren(siren);
    // from three stars on, somebody looks down with a lamp
    if(this.stars>=3&&!this.chop){const M=this.h.model('heli','#26303f'),g=M.g,q=new THREE.ConeGeometry(7,46,22,1,true);q.translate(0,-23,0);const c=new THREE.Mesh(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying float v;void main(){v=-position.y/46.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying float v;void main(){gl_FragColor=vec4(vec3(.8,.9,1.)*.2*k*(1.1-v),1.);}'})),d=new THREE.Mesh(new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow(),color:'#bcd8ff',transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}));this.scene.add(g,c,d);this.chop={g,M:M.M,c,d,x:p.pos.x+120,z:p.pos.z+120,y:p.pos.y+90};}
    if(this.chop){const C=this.chop,a=t*.35,away=this.stars<3,tx=p.pos.x+Math.cos(a)*24+(away?900:0),tz=p.pos.z+Math.sin(a)*24,k=Math.min(1,dt*.9),ty=Math.max(meshH(this.map,C.x,C.z),p.pos.y,0)+(this.ctx.solids?48:36)+(away?80:0);C.x+=(tx-C.x)*k;C.z+=(tz-C.z)*k;C.y+=(ty-C.y)*k;C.g.position.set(C.x,C.y,C.z);C.g.rotation.y=Math.atan2(p.pos.x-C.x,p.pos.z-C.z);C.M.rotor.rotation.y+=dt*28;C.M.tail.rotation.x+=dt*40;C.M.disc.material.opacity=.2;const sx=C.sx=(C.sx??p.pos.x)+(p.pos.x-(C.sx??p.pos.x))*Math.min(1,dt*2),sz=C.sz=(C.sz??p.pos.z)+(p.pos.z-(C.sz??p.pos.z))*Math.min(1,dt*2),gy=Math.max(this.h.gh(sx,sz,p.pos.y+3),0);C.c.position.set(C.x,C.y-1,C.z);C.c.lookAt(sx,gy,sz);C.c.rotateX(-Math.PI/2);C.c.scale.setScalar(Math.hypot(C.x-sx,C.y-gy,C.z-sz)/46);C.d.position.set(sx,gy+.35,sz);const n=.25+this.h.env.night*.9;C.c.material.uniforms.k.value=away?0:n;C.d.material.opacity=away?0:.2+.5*this.h.env.night;if(away&&Math.hypot(C.x-p.pos.x,C.z-p.pos.z)>420){this.scene.remove(C.g,C.c,C.d);this.chop=null;}else if(!away&&Math.hypot(sx-p.pos.x,sz-p.pos.z)<9&&(!this.ctx.solids||!this.ctx.solids.inside(p.pos.x,p.pos.y+4.5,p.pos.z)))see=true;}
    if(this.stars){// out of sight long enough and they give up, one star at a time
      if(see){this.lost=0;this.seen+=dt;}else this.lost+=dt;const hide=this.lost>4;this.h.hidden(hide);if(this.lost>9){this.lost=4.5;this.heat=Math.max(0,this.stars-1+.2);this.stars--;this.h.stars(this.stars);if(!this.stars){this.heat=0;for(const u of this.units)u.done=true;this.h.sfx.chime(4);if(this.seen>6)this.pay(60+this.seen*4|0,'Lost them',true);this.seen=0;}}
      let close=false;for(const u of live)close=this.officer(u,dt,p)||close;this.grab=close?(this.grab||0)+dt:Math.max(0,(this.grab||0)-dt*2);if(this.grab>.7)this.busted();}else for(const u of this.units)this.back(u);}
  // somebody gets out and comes over
  back(u){if(u.man&&crew)crew.remove(u.man);u.man=null;}
  officer(u,dt,p){const v=u.v,d=Math.hypot(v.x-p.pos.x,v.z-p.pos.z);if(!u.man){if(!crew||d>(p.veh?13:24)||Math.abs(v.sp)>4||p.speed>(p.veh?2.5:14)||p.mode==='fly'||Math.abs(v.y-p.pos.y)>3)return false;const c=Math.cos(v.yaw),s=Math.sin(v.yaw);u.man=crew.add({shirt:'#2f6fc4',pants:'#1d2230',shoe:'#1d1f25',extra:'#1d2230',skin:'#b07a55',hair:'#1d1713',fem:(u.blink*10|0)%2,wear:['cap'],long:true},{x:v.x+c*1.6,y:v.y,z:v.z-s*1.6,ry:v.yaw});}
    const m=u.man,dx=p.pos.x-m.x,dz=p.pos.z-m.z,l=Math.hypot(dx,dz),r=p.veh?2.5:1.3;if(l>34||p.veh&&p.speed>5){this.back(u);return false;}m.ry=Math.atan2(dx,dz);if(l>r){const k=Math.min(l-r,6.4*dt);m.x+=dx/l*k;m.z+=dz/l*k;m.play('run',.15,1.1);const q=this.ctx.solids;if(q)q.push(m,.35);}else m.play('point',.2);m.y=this.h.gh(m.x,m.z,m.y+1);return l<=r+.35&&p.speed<9;}
  busted(){const f=Math.min(this.cash,40+this.stars*60);this.grab=0;this.seen=0;this.clearHeat();if(this.job)this.quit(false);this.h.busted(f);this.pay(-f,'');}
  /* ---------- jumps, drifts, close calls ---------- */
  hit(v,p){if(p<7)return;const n=performance.now();this.crashes=this.crashes.filter(t=>n-t<16000);this.crashes.push(n);if(this.job&&this.job.j.rule==='soft'&&p>8){this.job.dmg=(this.job.dmg||0)+p*.028;if(this.job.dmg>=1)this.quit(false);}if(p>17||this.crashes.length>3){this.offence(this.stars?.15:p>17?1:.7);this.crashes.length=1;}}
  bump(p){if(p>5)this.offence((p>13?1:.45)*(this.stars?.5:1));}
  tricks(dt){const v=this.h.fleet.cur,p=this.h.player;let k=1;if(v&&v.k.type==='ground'&&v.k.engine){
      const f=Math.abs(v.sp);if(v.grounded&&v.slip>.42&&f>8&&v.onRoad){this.drift+=f*dt*(1+v.slip)*2.2;this.dT=.9;}else if(this.drift>0&&(this.dT-=dt)<0){if(this.drift>90)this.pay(this.drift/6,'Drift');this.drift=0;}this.h.drifting(this.drift>90?Math.round(this.drift):0);
      if(!v.grounded){const agl=v.y-this.h.gh(v.x,v.z,v.y);v.peak=Math.max(v.peak||0,agl);if(v.air>.28&&agl>2.6&&f>15&&(this.sl=(this.sl||0)+dt/Math.max(.35,this.slow))<1.5)k=.36;}
      else{if(v.peak>2.4&&this.lastAir>.7){const pay=this.lastAir*70+v.peak*14;this.pay(pay,this.lastAir.toFixed(1)+' s',this.lastAir>1.8);S.n.air=Math.max(S.n.air||0,+this.lastAir.toFixed(1));save();}v.peak=0;this.sl=0;}this.lastAir=v.grounded?0:v.air||0;
      if((v.wh||0)>.3&&v.grounded)this.wheel=(this.wheel||0)+f*dt;else if(this.wheel){if(this.wheel>22)this.pay(this.wheel*1.1,'Wheelie');this.wheel=0;}
      // close calls
      if(f>17)for(const c of this.ctx.cars)for(const a of c.list){if(a.off||a.x===undefined)continue;const dx=a.x-v.x,dz=a.z-v.z;if(Math.abs(dx)>6||Math.abs(dz)>6)continue;const s=Math.sin(v.yaw),co=Math.cos(v.yaw),l=Math.abs(dx*co-dz*s),q=Math.abs(dx*s+dz*co);if(q<2.4&&l>1.9&&l<3.1){const n=performance.now();if(n-(this.near.get(a)||0)>4000){this.near.set(a,n);this.pay(8+f*.5,'Close');v.nos=Math.min(1,(v.nos??1)+.14);this.h.sfx.pass();}}}
      // far too fast with a patrol car around
      if(!this.stars&&f>36&&this.h.patrol&&this.h.patrol(v))this.offence(1);
    }else{if(this.drift){this.drift=0;this.h.drifting(0);}this.sl=0;}
    if(this.h.still())k=1;this.slow+=(k-this.slow)*Math.min(1,dt*(k<this.slow?16:5));}
  /* ---------- jobs ---------- */
  start(j){const F=this.h.fleet,p=this.h.player;this.quit(false,true);let from=j.from,stops=j.stops;if(j.places){stops=j.places.map(id=>this.map.places.find(q=>q.id===id)).filter(Boolean).map(q=>{const N=this.h.play.net();let b=N[0],d=1e9;for(const n of N){const e=Math.hypot(n.x-q.pos[0],n.z-q.pos[1]);if(e<d&&n.e.length){d=e;b=n;}}return [b.x,b.z];});from=stops.shift();}if(j.agl)stops=stops.map(([x,z,a])=>[x,z,this.h.gh(x,z)+a]);
    const n=stops[0],yaw=j.yaw??(n?Math.atan2(n[0]-from[0],n[1]-from[1]):0),v=F.spawn(j.veh,from[0],from[1],yaw,j.c,{tune:1});F.enter(v);p.camYaw=yaw;this.job={j,v,stops,i:0,t:j.time,dmg:0,ok:1};this.h.play.quit();this.next();if(j.rule==='lose'){this.heat=0;setTimeout(()=>{if(this.job&&this.job.j===j){this.offence(3.3);this.job.run=1;}},1200);}this.h.task(true);this.h.toast(j.name);this.h.sfx.chime(0);}
  next(){const J=this.job,s=J.stops[J.i];if(s)this.h.play.aim(s[0],s[1]);else if(J.j.rule!=='lose')this.finish();}
  finish(){const J=this.job,left=J.t/J.j.time,b=Math.round(J.j.pay*(1+left*.6)*(1-(J.dmg||0)*.5));this.job=null;this.h.play.clear();this.h.task(false);S.n.jobs={...(S.n.jobs||{}),[J.j.id]:Math.max(b,(S.n.jobs||{})[J.j.id]||0)};this.pay(b,J.j.name,true);this.h.sfx.chime(7);const p=this.h.player.pos;for(let i=0;i<6;i++)this.h.play.shots.push([.3+i*.3,p.x+(R()-.5)*70,p.y+26+R()*18,p.z+(R()-.5)*70]);}
  quit(say=true,silent=false){if(!this.job)return;this.job=null;this.h.play.clear();this.h.task(false);if(!silent){this.h.sfx.block('no');void say;this.h.toast('Not today');}}
  work(dt){const J=this.job;if(!J)return;const j=J.j,p=this.h.player,F=this.h.fleet;if(F.cur!==J.v){if((J.out=(J.out||0)+dt)>9){this.quit();return;}}else J.out=0;J.t-=dt;if(J.t<=0){this.quit();return;}let em='';if(j.rule==='pace'){const k=p.speed*3.6;if(j.zone(p.pos.x,p.pos.z)){const ok=k>j.lo&&k<j.hi;J.bad=ok?0:(J.bad||0)+dt;if(J.bad>3.2){this.quit();return;}em=ok?'✓':k<j.lo?'↑':'↓';}else em=`${j.lo}–${j.hi}`;}else if(j.rule==='soft'&&J.dmg>0)em='−'+Math.round(J.dmg*100)+'%';
    this.h.clock(J.t,J.stops.length?J.i:-1,J.stops.length,em);if(j.rule==='lose'){if(J.run&&!this.stars)this.finish();return;}
    const s=J.stops[J.i];if(!s)return;const d=Math.hypot(s[0]-p.pos.x,s[1]-p.pos.z),r=j.pass||(j.air?16:9);if(d<r&&(s[2]===undefined||Math.abs(p.pos.y-s[2])<(j.pass?26:16))&&(j.pass||p.speed<3)){J.i++;this.h.sfx.chime(2);for(let k=0;k<20;k++)this.h.puffs().add(p.pos.x,p.pos.y+2,p.pos.z,(R()-.5)*9,R()*6,(R()-.5)*9,.8,.16,1,.8,.4,2,-.08,2,6);this.next();}}
  /* ---------- the garage ---------- */
  atGarage(){const g=this.garage,v=this.h.fleet.cur;return !!(g&&v&&v.k.car&&!this.stars&&Math.hypot(v.x-g[0],v.z-g[1])<5.5&&Math.abs(v.sp)<3);}
  // my own car: bought looks stay on it, and it can be called from anywhere
  keepCar(v){S.n.car={k:v.name,c:v.color,rim:v.M.rimM?'#'+v.M.rimM.userData.rim.value.getHexString():'#c9ced5',neon:v.M.neonOn||'',wing:v.M.spoiler?1:0,eng:v.eng||0};save();}
  dress(v,c){if(!v||!c)return;v.color=c.c;v.M.paint&&v.M.paint.color.set(c.c);if(v.M.rimM)v.M.rimM.userData.rim.value.set(c.rim);v.M.neonOn=c.neon;if(v.M.neonM&&c.neon)v.M.neonM.color.set(c.neon);v.eng=c.eng;if(c.eng)v.k={...v.k,max:v.k.max*(1+c.eng*.06),acc:v.k.acc*(1+c.eng*.09),grip:v.k.grip*(1+c.eng*.03)};}
  call(){const c=S.n.car||{k:'roadster',c:'#6fd0c4',rim:'#c9ced5',neon:'#2ee6ff',wing:0,eng:0},p=this.h.player,F=this.h.fleet;if(p.mode!=='walk'||p.room||this.map.wild)return false;const n=this.road(p.pos.x,p.pos.z,7,60)||this.road(p.pos.x,p.pos.z,0,160);if(!n)return false;if(this.mine&&F.list.includes(this.mine)&&F.cur!==this.mine)F.remove(this.mine);const e=this.h.play.net()[n.e[0]],v=this.mine=F.spawn(c.k,n.x,n.z,e?Math.atan2(e.x-n.x,e.z-n.z):0,c.c,{tune:1,spoiler:c.wing?1:0});this.dress(v,c);this.h.play.aim(n.x,n.z);this.h.sfx.honk('car',.6);return true;}
  /* ---------- the frame ---------- */
  update(dt,t){this.police(dt,t);this.tricks(dt);this.work(dt);const F=this.h.fleet,n=this.h.env.night;for(const v of F.list)if(v.M.neonM){const on=v.M.neonOn&&v.g.visible;v.M.neonM.opacity=on?.25+.65*n+(v===F.cur?.1*Math.sin(t*6):0):0;v.M.neonQ.visible=!!on;}
    if(this.gring){this.gring.rotation.y=t;this.gring.scale.setScalar(1+Math.sin(t*2)*.05);this.gring.material.color.setScalar(.7+Math.sin(t*3)*.3).multiply(PK);}
    // the stage plays for whoever is near, unless the radio is on
    const b=this.ctx.beat,X=this.h.sfx,st=this.ctx.stage;if(st&&X.on){const d=Math.hypot(this.h.player.pos.x-st[0],this.h.player.pos.z-st[2]);if(!X.station&&d<85&&!F.cur){X.tune(2);this.venue=true;}if(this.venue){if(d>100||F.cur){this.venue=false;if(!F.cur)X.radioOff();X.radio.loud(1);}else X.radio.loud(ss(95,14,d));}}
    if(b){const l=X.on&&X.radio?X.radio.level():0,w=l||.2+.45*Math.pow(Math.abs(Math.sin(t*3.1)),8);b.value+=(w-b.value)*Math.min(1,dt*14);}}
}
const PK=new THREE.Color('#ff6fc0');void WIND;void Person;
