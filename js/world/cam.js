import * as THREE from 'three';
import {meshH,surfH,ss,mix} from './common.js?v=20';
// The eyes of whoever drives, sails, flies or rides along. Four views: behind, further behind, on the bonnet, and film,
// where the camera cuts by itself between the roadside, the wheels, the sky and the front.
const V=new THREE.Vector3(),T=new THREE.Vector3(),F=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),Q=new THREE.Quaternion();
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),R=Math.random,ease=(k,dt)=>1-Math.exp(-k*dt),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class Eye{
  constructor(fleet){this.f=fleet;this.D=9;this.y=0;this.up=0;this.free=1;this.roll=0;this.t=0;this.key=null;this.in=null;this.shot=null;this.q=new THREE.Quaternion();this.s={x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,ax:0,yr:0,sp:0,size:1};}
  // what is being looked at: my own vehicle, the one of a friend, or a tram, a train, a zipline
  subject(dt){const fl=this.f,p=fl.h.player,v=fl.cur||fl.ride&&fl.ride.f&&fl.ride.f.v,s=this.s;s.v=v||null;
    if(v){s.x=v.x;s.y=v.y;s.z=v.z;s.yaw=v.yaw;s.vx=v.vx;s.vy=v.vy;s.vz=v.vz;s.ax=v.ax||0;s.yr=v.yr||0;s.sp=v.sp;s.K=v.k;[s.D,s.H]=v.k.cam;s.ty=v.k.type==='balloon'?6:v.name==='bus'?2.6:v.k.car?1.05:1.5;}
    else{const o=this.o,q=p.pos;s.vx=o&&dt?clamp((q.x-o.x)/dt,-70,70):0;s.vy=0;s.vz=o&&dt?clamp((q.z-o.z)/dt,-70,70):0;(this.o??=new THREE.Vector3()).copy(q);s.x=q.x;s.y=q.y;s.z=q.z;s.yaw=p.yaw;s.ax=s.yr=0;s.sp=p.speed;s.K=null;s.ty=1.5;s.D=fl.ride?fl.ride.k==='plane'?24:fl.ride.k==='steamer'?28:fl.ride.k==='lift'?9.5:fl.ride.k==='tree'?6.5:18:9;s.H=fl.ride?fl.ride.k==='lift'?2.4:fl.ride.k==='tree'?1.6:5:2.5;}
    s.v3=Math.hypot(s.vx,s.vz);s.size=s.D/9;return s;}
  start(){this.key=null;this.L=null;}
  // walls: real boxes in Naya Bay, round footprints of the houses near by in the other two places
  near(s,dt){if(this.f.ctx.solids){this.L=null;return;}if((this.nT=(this.nT||0)-dt)<0||!this.L){this.nT=.35;this.L=this.f.ctx.col.filter(c=>c[2]>1.6&&Math.abs(c[0]-s.x)<60&&Math.abs(c[1]-s.z)<60&&Math.hypot(c[0]-s.x,c[1]-s.z)>c[2]*.7+2.4).map(c=>[c[0],c[1],(c[2]*.68)**2,meshH(this.f.map,c[0],c[1])+Math.min(13,5+c[2])]);}}
  wall(x,y,z,r){const S=this.f.ctx.solids;if(S)return S.inside(x,y,z,r);for(const c of this.L||[]){const dx=x-c[0],dz=z-c[1];if(dx*dx+dz*dz<c[2]&&y<c[3])return true;}return false;}
  frame(cam,dt,env){const fl=this.f,p=fl.h.player,s=this.subject(dt),v=s.v,key=v||fl.ride||fl.zip;this.t+=dt;this.near(s,dt);
    if(key!==this.key){// glide over from wherever the camera was
      const first=this.key===null;this.key=key;this.in={p:cam.position.clone().sub(V.set(s.x,s.y,s.z)),q:cam.quaternion.clone(),t:0};if(this.in.p.length()>60)this.in=null;this.D=s.D;this.y=s.y;this.up=0;this.free=1;this.roll=0;this.shot=null;this.rev=0;this.o=null;void first;}
    // fall in behind: where the nose points, a little toward where it slides to, and into the bend
    if(v?v.k.type!=='balloon':!!fl.zip){let to=s.yaw;if(v&&v.k.type==='ground'){this.rev=s.sp<-1.2?this.rev+dt:0;if(this.rev>.55)to+=Math.PI;else if(s.v3>5&&s.sp>0)to+=wrap(Math.atan2(s.vx,s.vz)-s.yaw)*.42;}to-=s.yr*.13;
      const k=mix(1.1,4.2,ss(1,22,s.v3))*ss(1,2,fl.dragT)*(s.v3>1.2?1:0);p.camYaw+=wrap(to-p.camYaw)*ease(k,dt);p.camPitch+=(.2-p.camPitch)*ease(1.5*ss(1,2,fl.dragT),dt);}
    const film=fl.camMode===3&&!fl.zip;if(film){this.film(cam,s,dt);this.in=null;return;}this.shot=null;
    if(v&&fl.camMode===2&&v.k.type!=='balloon')this.bonnet(cam,v,p,dt);else this.chase(cam,s,dt,p);
    if(this.in){const i=this.in;i.t+=dt/.9;if(i.t>=1)this.in=null;else{const u=ss(0,1,i.t);V.copy(i.p).multiplyScalar(1).add(T.set(s.x,s.y,s.z));Q.copy(cam.quaternion);cam.position.lerpVectors(V,F.copy(cam.position),u);cam.quaternion.slerpQuaternions(i.q,Q,u);}}
    {const g=surfH(fl.map,cam.position.x,cam.position.z)+.4;if(cam.position.y<g)cam.position.y=g;}this.tremble(cam,s);}
  chase(cam,s,dt,p){const fl=this.f,map=fl.map,want=s.D*(fl.camMode===1?1.75:1)*(1+.13*ss(8,46,s.v3))+clamp(s.ax*.045,-.8,.9)*s.size+(s.v&&s.v.bst||0)*.8;
    this.D+=(want-this.D)*ease(3,dt);const dy=s.y-this.y;this.y=Math.abs(dy)>4?s.y:this.y+dy*ease(s.v&&s.v.k.type==='ground'?10:7,dt);
    const cy=p.camYaw+(fl.behind?Math.PI:0),pt=p.camPitch*.95,c=Math.cos(pt),D=this.D;T.set(s.x,this.y+s.ty,s.z);V.set(-Math.sin(cy)*c*D,Math.sin(pt)*D+s.H*.35,-Math.cos(cy)*c*D);
    // over hills and out of walls, quickly in and slowly out again
    const g=Math.max(meshH(map,T.x+V.x,T.z+V.z),surfH(map,T.x+V.x,T.z+V.z)-.4)+1.1-(T.y+V.y),up=Math.max(0,g);this.up=up>this.up?this.up+(up-this.up)*ease(22,dt):this.up+(up-this.up)*ease(2.6,dt);V.y+=Math.max(this.up,Math.min(up,this.up+1));
    let f=1;for(let i=1;i<=16;i++){const k=i/16;if(this.wall(T.x+V.x*k,T.y+V.y*k,T.z+V.z*k,.3)){f=Math.max(this.f.ctx.solids?.16:.42,(i-1.5)/16);break;}}this.free+=(f-this.free)*ease(f<this.free?20:2.2,dt);
    cam.position.copy(T).addScaledVector(V,this.free);if(this.free<.98)cam.position.y+=.4*(1-this.free);
    cam.up.copy(UP);cam.lookAt(T.x,T.y+D*.055,T.z);const r=s.v&&s.v.k.type!=='heli'?clamp(s.yr*s.sp*.0011,-.03,.03):0;this.roll+=(r-this.roll)*ease(3,dt);cam.rotateZ(-this.roll);}
  bonnet(cam,v,p,dt){F.set(0,0,1).applyQuaternion(v.g.quaternion);const o=v.name==='bus'?[2.5,3.4]:v.k.type==='heli'?[2.3,2.4]:v.k.two||v.k.animal||v.k.ski?[1.75+(v.k.animal?.75:0),.5]:[1.42,.25];cam.position.set(v.x+F.x*o[1],v.y+o[0],v.z+F.z*o[1]);
    const off=wrap(p.camYaw-v.yaw)+(this.f.behind?Math.PI:0);V.copy(F).applyAxisAngle(UP,off);cam.up.copy(UP);cam.lookAt(cam.position.x+V.x*10,cam.position.y+V.y*10-.6,cam.position.z+V.z*10);
    if(this.in||this.bq===undefined){this.q.copy(cam.quaternion);this.bq=1;}this.q.slerp(cam.quaternion,ease(17,dt));if(this.q.angleTo(cam.quaternion)>.5)this.q.copy(cam.quaternion);cam.quaternion.copy(this.q);}
  // bumps are a tremble that runs out, not a jump from frame to frame
  tremble(cam,s){const fl=this.f,a=Math.min(.5,fl.shake)+(s.v&&s.v.k.type==='ground'&&s.v.grounded?ss(36,64,s.v3)*.022:0);if(a<.004)return;const t=this.t;cam.position.x+=(Math.sin(t*61)+Math.sin(t*37+1))*.25*a;cam.position.y+=(Math.sin(t*53+2)+Math.sin(t*41))*.3*a;cam.position.z+=(Math.sin(t*47+4)+Math.sin(t*67))*.25*a;}
  /* ---------- film ---------- */
  spot(s,o){// where this shot stands right now, and what it looks at
    const z=s.size,sn=Math.sin(o.yaw),cs=Math.cos(o.yaw),L=(x,y,q,out)=>out.set(s.x+cs*x+sn*q,s.y+y,s.z-sn*x+cs*q),u=o.t/o.T,sd=o.sd;
    if(o.k==='road'){V.copy(o.p);T.set(s.x,s.y+s.ty*.7,s.z);o.fov=clamp(114*Math.atan(4.4*z/Math.max(4,V.distanceTo(T))),15,58);}
    else if(o.k==='wheel'){L(sd*(1.55+.25*u),.62,-1.9,V);L(sd*.75,.62,4,T);o.fov=62;}
    else if(o.k==='front'){L(sd*mix(3.2,1.7,u)*z,1.05*z,(5.6+u*.8)*z,V);L(0,s.ty*.8,0,T);o.fov=42;}
    else if(o.k==='side'){L(sd*6.4*z,1.25*z,mix(-2.6,2.2,u)*z,V);L(0,s.ty*.75,mix(.8,-.2,u),T);o.fov=40;}
    else if(o.k==='low'){L(sd*.9*z,.7*z,-(5.6-u*.7)*z,V);L(0,s.ty,3,T);o.fov=58;}
    else{const a=o.a+o.t*.16*sd;V.set(s.x+Math.cos(a)*17*z,s.y+(15+u*5)*z,s.z+Math.sin(a)*17*z);T.set(s.x+s.vx*.25,s.y,s.z+s.vz*.25);o.fov=44;}}
  clear(){const m=this.f.map;if(V.y<surfH(m,V.x,V.z)+.35)return false;for(let i=0;i<=12;i++){const k=i/13;if(this.wall(V.x+(T.x-V.x)*k,V.y+(T.y-V.y)*k,V.z+(T.z-V.z)*k,i?.12:.5))return false;}return true;}
  cut(s){const was=this.shot&&this.shot.k,car=s.K&&s.K.car,air=s.K&&/heli|plane|balloon/.test(s.K.type),L=!s.K?['road','sky','road']:s.v3<2?['front','side','sky','front']:air?['side','front','low','sky','side']:car?['road','wheel','front','side','sky','road','low','road']:['road','front','side','low','sky','road'];
    for(let n=0;n<14;n++){const k=n>11?'sky':L[R()*L.length|0];if(k===was&&n<9)continue;const o={k,t:0,T:k==='wheel'?3.4:k==='road'?7:4.6+R()*1.8,sd:R()<.5?-1:1,yaw:s.yaw,a:R()*6.28,bad:0};
      if(k==='road'){const a=(9*s.size+s.v3*(1.3+R()*.7)),w=(3.8+R()*3.4)*s.size*o.sd,h=Math.atan2(s.vx,s.vz),x=s.x+Math.sin(h)*a+Math.cos(h)*w,z=s.z+Math.cos(h)*a-Math.sin(h)*w;o.p=new THREE.Vector3(x,Math.max(surfH(this.f.map,x,z),s.y-2)+.7+R()*1.7*s.size+(s.K?0:3+R()*4),z);}
      this.shot=o;this.spot(s,o);if(this.clear()||n===13)break;}}
  film(cam,s,dt){let o=this.shot;if(!o){this.cut(s);o=this.shot;}o.t+=dt;o.yaw+=wrap(s.yaw-o.yaw)*ease(o.k==='wheel'?14:5,dt);this.spot(s,o);
    if((o.chk=(o.chk||0)-dt)<0){o.chk=.2;o.bad=this.clear()?0:o.bad+1;}const gone=o.k==='road'&&o.t>1&&V.distanceTo(T)>34*s.size+s.v3*.7&&(T.x-V.x)*s.vx+(T.z-V.z)*s.vz>0;
    if(o.t>o.T||o.bad>2||gone||o.k==='road'&&s.v3<1&&o.t>3){this.cut(s);o=this.shot;}
    cam.position.copy(V);cam.up.copy(UP);cam.lookAt(T);const f=o.f0===undefined?o.fov:o.f0+(o.fov-o.f0)*ease(6,dt);o.f0=f;if(Math.abs(cam.fov-f)>.02){cam.fov=f;cam.updateProjectionMatrix();}}
}
