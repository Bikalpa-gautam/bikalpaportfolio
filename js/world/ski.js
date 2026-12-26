import * as THREE from 'three';
import {meshH,rbox,mergeSoft,ss} from './common.js?v=18';
import {paint as coat} from './landmarks.js?v=18';
import {RUNS,run} from './zermatt.js?v=18';
// Skis and snowboard, carried along: put on wherever there is snow, kept on in the lift; tricks and falls.
const P=new THREE.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class Skiing{
  constructor(h){this.h=h;this.kind='ski';this.ride=null;this.first=true;}
  attach(ctx,map){this.ctx=ctx;this.map=map;this.ride=null;this.sum=0;const L=ctx.lifts;if(map.cold){this.want=map.id==='alps';}else this.want=false;
    if(L){this.gear=new THREE.Group();const m=coat('#d9633b');for(const s of [-1,1])this.gear.add(new THREE.Mesh(rbox(.085,.035,1.7,.012,1,s*.13,0,.32),m));this.gear.visible=false;
      ctx.near=p=>this.near(p);ctx.bumpSki=k=>{if(!this.t2||performance.now()-this.t2>1500){this.t2=performance.now();const v=this.h.fleet.cur;if(v&&v.k.ski&&v.sp>9)this.h.fleet.tumble(v);}};}}
  get board(){const v=this.h.fleet.cur;return v&&v.k.ski?v:null;}
  snow(){const p=this.h.player.pos;return this.h.fleet.h.snow(p.y,p.x,p.z)>.35;}
  // K, or the button: skis on, then board and skis in turn; E takes them off
  toggle(){const {player:p,fleet:F}=this.h,v=this.board;if(v){if(!v.M.own)return;this.kind=v.name==='ski'?'board':'ski';this.on(this.kind,v);return;}if(F.cur||F.ride||F.zip||p.mode!=='walk'||p.room||!p.onGround||!this.snow())return;this.on(this.kind);}
  on(kind,old,o={}){const {player:p,fleet:F,sfx}=this.h,q=old||{x:o.x??p.pos.x,z:o.z??p.pos.z,yaw:o.yaw??p.yaw,vx:0,vz:0,vy:0,y:p.pos.y};if(old)this.off(old);const v=F.spawn(kind,q.x,q.z,q.yaw,kind==='ski'?'#d9633b':'#2f8fe0',{own:1,y:o.x!==undefined?undefined:q.y});if(v.y===undefined||o.x!==undefined)v.y=F.gh(q.x,q.z,1e9);
    v.vx=q.vx+Math.sin(q.yaw)*(o.go||0);v.vz=q.vz+Math.cos(q.yaw)*(o.go||0);v.vy=q.vy||0;v.grounded=old?old.grounded:true;F.enter(v);p.camYaw=old||o.keep?p.camYaw:q.yaw;sfx.block&&sfx.block('wood');return v;}
  off(v){const F=this.h.fleet,p=this.h.player;if(F.cur===v){F.cur=null;p.veh=null;p.mode='walk';p.group.visible=true;p.group.scale.setScalar(1);p.body.rotation.set(0,0,0);if(F.hat){p.wear(F.hat);F.hat=null;}F.board=null;}F.remove(v);}
  /* ---------- lifts ---------- */
  near(p){if(this.h.fleet.ride)return null;let best=null,bd=8.5;for(const l of this.ctx.lifts)for(const [up,q] of [[true,l.low],[false,l.high]]){if(!up&&l.o.id==='chair')continue;const d=Math.hypot(q[0]-p.pos.x,q[1]-p.pos.z);if(d<bd){bd=d;best={x:q[0],y:meshH(this.map,q[0],q[1])+3.1,z:q[1],go:()=>this.take(l,up)};}}return best;}
  take(l,up){const {player:p,fleet:F,sfx}=this.h,v=this.board;this.had=v?v.name:null;if(v)this.off(v);l.on=l.next(up);const g=l.o.id==='gondola';this.ride={k:'lift',o:l.seat,seat:g?[.35,-3.55,.1]:[0,-3.2,.12],r:0,out:0,l,up};l.seat.add(this.gear);this.gear.position.set(0,g?-3.5:-3.16,g?.1:.34);this.gear.visible=!!v&&!g;F.hop(this.ride);p.pose(g?'stand':'bench');p.camYaw=l.ry+(up?0:Math.PI);F.dragT=0;sfx.chime&&sfx.chime(2);}
  land(){const {player:p,fleet:F}=this.h,{l,up}=this.ride,e=up?l.end.up:l.end.down;this.gear.visible=false;l.on=-1;this.ride=null;F.ride=null;p.mode='walk';p.group.visible=true;const yaw=this.face(e[0],e[1],l.ry+(up?0:Math.PI));p.teleport(e[0],e[1],yaw);F.h.onExit();if(this.had)this.on(this.had,null,{x:e[0],z:e[1],yaw,go:4.5});}
  // down the hill, along the nearest run
  face(x,z,d){let b=60,y=d;for(const r of RUNS){const q=r.P[0],t=r.P[8],k=Math.hypot(q[0]-x,q[1]-z);if(k<b){b=k;y=Math.atan2(t[0]-x,t[1]-z);}}return y;}
  update(dt,I,env){const {player:p,fleet:F}=this.h;
    if(this.want&&p.mode==='walk'&&p.onGround){this.want=false;p.yaw=p.camYaw=this.face(p.pos.x,p.pos.z,p.yaw);this.on(this.kind,null,{x:p.pos.x,z:p.pos.z,yaw:p.yaw});}
    if(this.ride){if(F.ride!==this.ride){this.gear.visible=false;this.ride.l.on=-1;this.ride=null;}else{const {l,up}=this.ride,s=l.at(l.on);if(up?s>=l.L-4&&s<l.L*1.5:s>=2*l.L-4||s<l.L*.5)this.land();}}
    if((this.tk=(this.tk||0)-dt)<0){this.tk=.3;const s=p.mode==='walk'&&!p.room&&this.snow()||!!this.board;if(s!==this.sh){this.sh=s;document.body.classList.toggle('snowy',s);}}}
  // what happened between take-off and landing
  trick(v,e){const {toast,sfx,money}=this.h;if(e.fall)return;const n=[];const f=Math.round(e.flip/6.2832),s=Math.round(Math.abs(e.spin)/3.1416)*180;if(f)n.push((Math.abs(f)>1?['','','Double ','Triple '][Math.min(3,Math.abs(f))]:'')+(f<0?'backflip':'frontflip'));if(s>=180)n.push(String(s));if(e.grab>.3)n.push('grab');if(e.air<.55&&!n.length)return;
    const pts=Math.round((Math.abs(f)*450+Math.pow(s/180,1.3)*110+(e.grab>.3?120:0)+e.air*e.air*70)/10)*10;if(!n.length&&e.air<.9)return;const t=n.length?n.join(' + '):e.air.toFixed(1)+' s';toast(t[0].toUpperCase()+t.slice(1)+'   +'+pts);if(pts>=300){sfx.chime(Math.min(9,2+pts/250|0));money(Math.round(pts/20),'');}}
}
