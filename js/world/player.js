import * as THREE from 'three';
import {meshH,surfH,std,rbox,mergeSoft,bake} from './common.js?v=24';
// Third-person walker and swimmer with a paramotor wing; in vehicles (mode 'seat') vehicles.js moves the figure. The wing: glide, turn by banking, ride thermals and ridge lift, drift with the wind.
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});
const FS=new THREE.Matrix4().makeScale(1.05,1.05,1.05);
export class Player{
  constructor(){
    const g=this.group=new THREE.Group(),body=new THREE.Group();this.body=body;g.add(body);
    const soft=c=>std(c,{dry:true,flatShading:false,roughness:.82}),part=(geo,c,x,y,z,parent=body)=>{const m=new THREE.Mesh(geo,soft(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
    const leg=()=>{const p=new THREE.Group();part(rbox(.25,.5,.28,.11),'#2f3a4c',0,-.2,0,p);part(rbox(.22,.46,.24,.1),'#2b3546',0,-.56,0,p);part(rbox(.25,.2,.4,.08),'#5a3b28',0,-.8,.06,p);part(rbox(.27,.07,.43,.03),'#1d1f24',0,-.9,.06,p);return p;};
    this.legL=leg();this.legR=leg();this.legL.position.set(-.15,.94,0);this.legR.position.set(.15,.94,0);body.add(this.legL,this.legR);
    // jacket with collar, zip and pockets, a small backpack
    part(rbox(.62,.76,.4,.16,5),'#d9633b',0,1.29,0);part(rbox(.6,.13,.41,.06),'#b34f2f',0,.97,0);part(new THREE.TorusGeometry(.14,.055,8,18),'#b34f2f',0,1.67,0).rotation.x=Math.PI/2;part(rbox(.022,.6,.02,.008,1),'#f4efe6',0,1.3,.2);
    for(const x of [-.17,.17]){part(rbox(.17,.035,.02,.012,1),'#b34f2f',x,1.17,.197);part(rbox(.06,.56,.04,.018,2),'#3b4252',x*1.05,1.4,.19);}
    part(rbox(.46,.56,.25,.1,4),'#3f6a8a',0,1.32,-.28);part(rbox(.42,.2,.27,.08,3),'#335873',0,1.52,-.285);part(rbox(.3,.22,.09,.04,3),'#4d7d9f',0,1.18,-.42);part(rbox(.5,.13,.14,.06,3),'#e2b13c',0,1.05,-.33);
    part(new THREE.CylinderGeometry(.085,.1,.14,12),'#c08e68',0,1.7,0);const head=part(new THREE.SphereGeometry(.215,22,16),'#c99a74',0,1.88,0);head.scale.set(.96,1.06,.98);part(new THREE.SphereGeometry(.035,10,8),'#bd8d67',0,1.865,.215);
    for(const x of [-1,1]){part(new THREE.SphereGeometry(.045,8,6),'#c08e68',x*.205,1.87,-.005).scale.x=.5;part(new THREE.SphereGeometry(.03,10,8),'#f7f4ee',x*.078,1.9,.186).scale.z=.6;part(new THREE.SphereGeometry(.019,8,6),'#1d1d1f',x*.078,1.9,.205);part(rbox(.075,.016,.02,.007,1),'#2a1f1b',x*.08,1.955,.2).rotation.z=-x*.08;}
    part(new THREE.TorusGeometry(.045,.009,5,10,Math.PI),'#8a4f3c',0,1.805,.2).rotation.z=Math.PI;
    const hg=[new THREE.SphereGeometry(.235,18,10,0,Math.PI*2,0,Math.PI/1.95).translate(0,.0,-.015),rbox(.33,.1,.12,.05,3,0,.1,.15),rbox(.4,.2,.2,.09,3,0,-.04,-.13)],hair=part(mergeSoft(hg),'#1d1a1a',0,1.9,0);hair.userData.keep=true;
    // a dhaka topi at home, a beanie for the Swiss winter, a helmet for anything with an engine
    const hat=fn=>{const g=new THREE.Group();fn(g);g.visible=false;body.add(g);return g;};
    this.hats={hair,
      topi:hat(g=>{const t=part(new THREE.CylinderGeometry(.19,.24,.2,12),'#b8352c',0,2.04,-.01,g);t.rotation.x=-.08;for(let i=0;i<7;i++){const a=i/7*6.28;part(new THREE.BoxGeometry(.06,.06,.02),i%2?'#f4efe6':'#1d2230',Math.sin(a)*.215,2.03,Math.cos(a)*.215-.01,g).rotation.y=a;}}),
      beanie:hat(g=>{part(new THREE.SphereGeometry(.25,12,8,0,Math.PI*2,0,Math.PI/2),'#2f6fb3',0,1.93,-.01,g);part(new THREE.CylinderGeometry(.255,.255,.09,12),'#f4efe6',0,1.95,-.01,g);part(new THREE.IcosahedronGeometry(.075,0),'#f4efe6',0,2.21,-.01,g);}),
      helmet:hat(g=>{part(new THREE.SphereGeometry(.27,14,10),'#f4efe6',0,1.92,-.02,g);part(new THREE.BoxGeometry(.4,.13,.12),'#1d2230',0,1.9,.19,g);})};
    this.scarf=part(new THREE.TorusGeometry(.17,.06,6,12),'#f4efe6',0,1.68,0);this.scarf.userData.keep=true;this.scarf.rotation.x=Math.PI/2;this.scarf.visible=false;
    const arm=s=>{const p=new THREE.Group();part(rbox(.18,.62,.2,.09,4),'#d9633b',0,-.27,0,p);part(rbox(.185,.07,.205,.03),'#b34f2f',0,-.56,0,p);part(new THREE.SphereGeometry(.085,10,8),'#c99a74',0,-.65,.01,p);part(new THREE.SphereGeometry(.035,8,6),'#c99a74',-s*.07,-.63,.04,p);p.position.set(s*.39,1.6,0);body.add(p);return p;};
    this.armL=arm(-1);this.armR=arm(1);
    bake(body,false);
    const wing=this.wing=new THREE.Group();
    const arc=Math.PI*.62,tg=new THREE.TorusGeometry(4,.42,6,22,arc);tg.rotateZ((Math.PI-arc)/2);tg.scale(1,1,3.2);
    const can=new THREE.Mesh(tg,mat('#d9633b'));can.position.y=2.4;can.castShadow=true;wing.add(can);
    const sg=new THREE.TorusGeometry(4.02,.43,6,22,arc*.3);sg.rotateZ((Math.PI-arc*.3)/2);sg.scale(1,1,3.25);const stripe=new THREE.Mesh(sg,mat('#f4efe6'));stripe.position.y=2.4;wing.add(stripe);
    wing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([0,1,2,3].flatMap(i=>[new THREE.Vector3(0,1.6,0),new THREE.Vector3([-3.5,3.5,-2,2][i],[4.2,4.2,5.8,5.8][i],0)])),new THREE.LineBasicMaterial({color:0x333333})));
    const cage=new THREE.Mesh(new THREE.TorusGeometry(.75,.04,6,20),mat('#30353f'));cage.position.set(0,1.35,-.55);wing.add(cage);
    this.prop=new THREE.Mesh(new THREE.BoxGeometry(1.35,.1,.04),mat('#1d2230'));this.prop.position.set(0,1.35,-.55);wing.add(this.prop);
    wing.visible=false;g.add(wing);
    this.light=new THREE.PointLight(0xffc98a,0,28,1.6);this.light.position.set(0,2.6,0);
    this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.yaw=0;this.camYaw=0;this.camPitch=.2;this.camDist=8.5;
    this.mode='walk';this.phase=0;this.speed=0;this.onGround=true;this.onPlat=null;this.onStep=null;this.bank=0;this.air=11.5;this.boost=0;this.throttle=0;this.vario=0;this.swim=0;this.moon=false;this.veh=null;this.host=null;this.walkin=false;this.flow=[0,0];this.hatName='hair';
  }
  // the finer body from human.js, once it has loaded; the simple figure above stays as a fallback
  embody(crew,look){if(!crew)return;this.body.visible=false;this.fig=crew.add(look,{hero:true,M:new THREE.Matrix4()});this.fig.on=false;this.wear(this.hatName);}
  restyle(look){this.looks=look;if(this.fig){this.fig.dress(look);this.wear(this.hatName);}}
  show(dt){const f=this.fig;if(!f)return;f.on=this.group.visible&&!!this.group.parent;if(!f.on)return;this.group.updateWorldMatrix(true,false);f.M.copy(this.group.matrixWorld).multiply(FS);const v=this.speed;
    if(this.mode==='seat')f.play(this.walkin?'run':this.posed||'sit',.2,this.posed==='climb'?this.poseRate??0:1);else if(this.mode==='air')f.play(this.chuted?'hang':'fall',.3);else if(this.mode==='fly')f.play('hang',.3);else if(this.swim>.5)f.play(v>.7?'swim':'float',.35,v>.7?.7+v*.13:1);else if(this.climb)f.play('climb',.2,Math.abs(this.vel.y)>.5?Math.sign(this.vel.y):0);
    else if(!this.onGround){this.fell=(this.fell||0)+dt;if(this.fell>.12)f.play(this.vel.y<-9?'fall':'jump',.14);}else if(this.crouch){this.emote=null;f.play(v>.35?'sneak':'crouch',.25,v>.35?Math.max(.5,v/1.7):1);}else if(v>.5){this.emote=null;f.play(v<2.7?'walk':'run',.2,v<2.7?Math.max(.5,v/1.5):.52+v*.085);}else if(this.emote)f.play(this.emote,.25);else f.play('idle',.28);if(this.onGround)this.fell=0;}
  wear(n){this.hatName=n;if(this.fig){const f=this.fig,l=this.looks||f.look,w=l.wear||['hair'],own=w.find(q=>['hair','long','bun','cap','beanie','topi'].includes(q))||'hair',long=own==='long'||own==='bun';for(const q of ['hair','long','bun','cap','beanie','topi','helmet'])f.wear(q,false);f.wear(n==='hair'?own:n,true);if(long||n==='hair')f.wear(n==='helmet'&&own==='bun'?'long':own,true);f.wear('scarf',this.scarf.visible);}for(const k in this.hats)this.hats[k].visible=k===n||(k==='hair'&&n!=='helmet'&&n!=='beanie');}
  // sitting, astride, standing or on skis
  pose(p){this.posed=p==='bench'||p==='sit'||p==='astride'||p==='stand'||p==='ski'||p==='surf'||p==='hang'||p==='climb'?p:'sit';const L=this.legL.rotation,R=this.legR.rotation,A=this.armL.rotation,B=this.armR.rotation;L.set(0,0,0);R.set(0,0,0);A.set(0,0,0);B.set(0,0,0);this.body.position.y=0;this.body.rotation.set(0,0,0);
    if(p==='sit'){L.x=R.x=-1.42;A.x=B.x=-1.05;}else if(p==='astride'){L.x=R.x=-.95;L.z=-.42;R.z=.42;A.x=B.x=-1.1;this.body.rotation.x=.16;}else if(p==='stand'){A.x=B.x=-.75;}else if(p==='ski'){L.x=R.x=-.38;A.x=B.x=-.6;A.z=-.35;B.z=.35;this.body.rotation.x=.34;}else if(p==='hang'){A.x=B.x=-2.95;L.x=.25;R.x=.1;}}
  setMap(map,ctx){this.map=map;this.solids=ctx.solids||null;this.col=ctx.col;this.plat=ctx.plat;this.teleport(map.spawn[0],map.spawn[1],map.yaw);this.camPitch=.2;}
  teleport(x,z,yaw){this.pos.set(x,0,z);this.pos.y=this.ground(x,z,1e9)+.1;this.vel.set(0,0,0);if(yaw!==undefined)this.yaw=this.camYaw=yaw;this.mode='walk';this.wing.visible=false;}
  platY(p,x,z){if(p.at)return p.at(x,z);
    if(p.seg){const [ax,az,bx,bz]=p.seg,dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-dx*t,z-az-dz*t)<p.w/2?(p.yf?p.yf(x,z):p.y):null;}
    return x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1?p.yf?p.yf(x,z):p.y+(p.dy?p.dy(z):0):null;
  }
  ground(x,z,maxY){
    this.onPlat=null;let g=meshH(this.map,x,z);if(this.vox){const v=this.vox.floor(x,z,Math.min(maxY,600));if(v!==null)g=v;}if(this.map.road){const r=this.map.road(x,z);if(r>g&&r<=maxY+1.3)g=r;}
    if(this.solids){const t=this.solids.top(x,z,maxY+.75);if(t!==null&&t>g){g=t;this.onPlat=this.solids;}}
    if(this.bodies){const t=this.bodies.top(x,z,maxY+.5);if(t!==null&&t>g){g=t;this.onPlat=this.bodies;}}
    for(const p of this.plat){const y=this.platY(p,x,z);if(y!==null&&y<=maxY+(this.room?.75:1.3)&&y>g){g=y;this.onPlat=p;}}
    return g;
  }
  toggleFly(){
    if(this.mode==='walk'){this.mode='fly';this.wing.visible=true;this.air=11.5;this.boost=2.6;this.bank=0;this.vel.y=4;}
    else{this.mode='walk';this.wing.visible=false;}
  }
  update(dt,inp,env){
    if(this.mode==='seat')return;if(this.mode==='air'){this.onGround=false;this.airborne&&this.airborne(dt,inp,env);return;}
    const prev=this.pos.clone();
    if(this.mode==='walk'){
      const fwd=new THREE.Vector3(Math.sin(this.camYaw),0,Math.cos(this.camYaw)),right=new THREE.Vector3(-fwd.z,0,fwd.x);
      const want=new THREE.Vector3().addScaledVector(fwd,inp.y).addScaledVector(right,inp.x);
      const n=Math.min(1,want.length());if(n>0)want.normalize();
      const ahead=this.map.height(this.pos.x+want.x*2,this.pos.z+want.z*2)-this.map.height(this.pos.x,this.pos.z),slope=Math.max(.55,Math.min(1.15,1-ahead*.18));
      const sw=this.swim>.5,sp=(sw?(inp.run?5.4:3.4):this.crouch?1.9:this.aimK>.4?3.2:(inp.run?12:5.6)*slope)*n*(this.pace||1);
      if(sw&&this.map.current){this.map.current(this.pos.x,this.pos.z,this.flow);this.pos.x+=this.flow[0]*dt;this.pos.z+=this.flow[1]*dt;}
      this.vel.x+=(want.x*sp-this.vel.x)*Math.min(1,dt*10);this.vel.z+=(want.z*sp-this.vel.z)*Math.min(1,dt*10);
      if(this.face){let d=this.camYaw-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*16);}else if(n>.05){const target=Math.atan2(want.x,want.z);let d=target-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*12);}
      if(inp.jump&&this.onGround&&!sw){this.vel.y=10.5;this.onGround=false;}
      this.vel.y-=(this.moon?4.6:28)*dt;
    }else{
      const target=inp.y>0?15.5:inp.y<0?8.5:11.5;this.air+=(target-this.air)*Math.min(1,dt*1.2);
      // right on the keys or the stick banks the wing right and turns right (screen right is -x when looking along +z)
      this.bank+=((inp.x*.62)-this.bank)*Math.min(1,dt*2.4);
      this.yaw-=9.81*Math.tan(this.bank)/this.air*dt*1.6;
      let d=this.yaw-this.camYaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.camYaw+=d*Math.min(1,dt*1.4);
      const sink=(1+.022*(this.air-10.5)**2)/Math.pow(Math.cos(this.bank),1.6)+(inp.run?6:0);
      this.throttle+=((inp.jump?1:0)-this.throttle)*Math.min(1,dt*3);
      this.boost=Math.max(0,this.boost-dt);
      const lift=env.lift(this.pos.x,this.pos.y,this.pos.z)+this.throttle*3.6+(this.boost>0?4.5:0);
      this.vario+=((lift-sink)-this.vario)*Math.min(1,dt*1.5);
      this.vel.x=Math.sin(this.yaw)*this.air+env.wind.x*env.wind.speed;this.vel.z=Math.cos(this.yaw)*this.air+env.wind.z*env.wind.speed;this.vel.y=this.vario;
      this.prop.rotation.z+=dt*(8+this.throttle*50);
    }
    this.pos.addScaledVector(this.vel,dt);
    const b=this.map.bound,r=Math.hypot(this.pos.x,this.pos.z);if(r>b){this.pos.x*=b/r;this.pos.z*=b/r;if(this.mode==='fly')this.yaw+=dt*1.2;}
    if(this.pos.y>520)this.pos.y=520;
    if(this.mode==='walk'){
            for(const [cx,cz,cr] of this.col){const dx=this.pos.x-cx,dz=this.pos.z-cz;if(Math.abs(dx)>cr+1||Math.abs(dz)>cr+1)continue;const d=Math.hypot(dx,dz),m=cr+.45;if(d<m&&d>1e-4){this.pos.x=cx+dx/d*m;this.pos.z=cz+dz/d*m;}}
            if(this.solids)this.solids.push(this.pos,.42,1.7,this.plat.some(p=>p.stair&&this.platY(p,this.pos.x,this.pos.z)!==null)?1.2:.45);
            if(this.wood)this.wood.push(this.pos,.36);if(this.bodies)this.bodies.press(this);
            if(this.walls)this.hitWall=this.walls(this.pos,prev);if(this.vox){this.vox.walls(this.pos,this.vel);const c=this.vox.ceiling(this.pos.x,this.pos.y,this.pos.z);if(c!==null&&this.vel.y>0){this.pos.y=Math.min(this.pos.y,c);this.vel.y=0;}
              if(this.vox.ladderAt(this.pos.x,this.pos.y,this.pos.z)){this.vel.y=inp.jump||inp.y>0?3.4:inp.run||inp.y<0?-3.2:0;this.pos.y=prev.y+this.vel.y*dt;this.climb=true;}else{if(this.climb&&this.vel.y>0&&inp.y>0)this.vel.y=4.6;this.climb=false;}}
            // a ladder holds whoever walks up to it until the top, then it is a step forward; back or a jump lets go
            if(this.map.ladders){let on=null;for(const l of this.map.ladders){const dx=l.x-this.pos.x,dz=l.z-this.pos.z,d=Math.hypot(dx,dz);if(d>.85||this.pos.y<l.y0||this.pos.y>l.y1)continue;if(this.rung!==l&&!(inp.y>.2&&!(this.over>0)&&(d<.3||(this.vel.x*dx+this.vel.z*dz)/d>.6)&&this.pos.y<l.y1-.6||!this.onGround&&this.vel.y<-1&&inp.y>.2))continue;on=l;break;}
              if(on){if(this.rung!==on)this.rd=this.pos.y<on.y0+1.2||Math.sin(this.camYaw)*on.dx+Math.cos(this.camYaw)*on.dz>0?1:-1;const up=(inp.y>.2?3.6:inp.y<-.2?-3.6:0)*this.rd;this.vel.set(0,up,0);this.pos.x=prev.x+(on.x-on.dx*.12-prev.x)*Math.min(1,dt*10);this.pos.z=prev.z+(on.z-on.dz*.12-prev.z)*Math.min(1,dt*10);this.pos.y=prev.y+up*dt;this.yaw=Math.atan2(on.dx,on.dz);this.climb=true;this.rung=on;if(inp.jump||up<0&&this.pos.y<on.y0+.35){this.rung=null;this.climb=false;this.vel.set(-on.dx*3,inp.jump?3:0,-on.dz*3);this.pos.x-=on.dx*.9;this.pos.z-=on.dz*.9;}}else if(this.rung){const l=this.rung;this.rung=null;this.climb=false;if(this.pos.y>l.y1-.4){this.over=.38;this.od=[l.dx,l.dz];this.vel.y=3.4;}}
              if(this.over>0){this.over-=dt;this.vel.x=this.od[0]*4;this.vel.z=this.od[1]*4;}}
    }
    if(this.mode==='fly'&&this.solids){const q=this.solids.push(this.pos,1.6,2.4,.9);if(q){const vn=this.vel.x*q[0]+this.vel.z*q[1];if(vn<-3){this.onBump&&this.onBump(-vn);this.yaw=Math.atan2(this.vel.x-1.9*vn*q[0],this.vel.z-1.9*vn*q[1]);this.air=8.5;}}}
    let g=this.ground(this.pos.x,this.pos.z,prev.y);
    // deep water: float, lie flat when moving
    const wl=this.map.pool?this.map.pool(this.pos.x,this.pos.z):0,deep=this.mode==='walk'&&!this.onPlat&&g<wl-1.15&&this.pos.y<wl+.4,was=this.swim>.5;this.swim+=((deep?1:0)-this.swim)*Math.min(1,dt*7);
    if(deep){g=Math.max(g,wl-.18-1.15*(1-this.lie()));if(!was&&this.swim>.5)this.onSplash&&this.onSplash();}
    if(this.pos.y<=g){if(this.mode==='fly'&&this.boost<=0){this.mode='walk';this.wing.visible=false;this.onLand&&this.onLand();}
      this.pos.y=g;this.vel.y=Math.max(0,this.vel.y);this.onGround=true;}
    else if(this.mode==='walk'&&this.onGround&&this.pos.y-g<.6&&this.vel.y<=0)this.pos.y=g;
    else this.onGround=false;
    this.speed=Math.hypot(this.vel.x,this.vel.z);this.body.rotation.set(1.42*this.lie()*this.swim,0,0);
    const k=this.mode==='walk'?Math.min(1,this.speed/6):0,ph=this.phase;this.phase+=dt*this.speed*1.25;
    if(this.mode==='walk'&&this.onGround&&Math.floor(ph/Math.PI)!==Math.floor(this.phase/Math.PI)&&this.speed>1)this.onStep&&this.onStep(this.speed);
    const s=Math.sin(this.phase);
    this.legL.rotation.x=s*.75*k;this.legR.rotation.x=-s*.75*k;this.armL.rotation.x=-s*.6*k;this.armR.rotation.x=s*.6*k;
    if(this.mode==='fly'){this.legL.rotation.x=this.legR.rotation.x=-1.1;this.armL.rotation.x=this.armR.rotation.x=-2.6;}
    if(this.swim>.5){const q=this.phase*1.5+env.t*1.6;this.armL.rotation.x=-q%6.283;this.armR.rotation.x=-(q+Math.PI)%6.283;this.legL.rotation.x=Math.sin(q*2)*.35;this.legR.rotation.x=-Math.sin(q*2)*.35;}
    this.legL.rotation.z=this.legR.rotation.z=this.armL.rotation.z=this.armR.rotation.z=0;
    this.body.position.y=Math.abs(Math.cos(this.phase))*.08*k;
    this.group.position.copy(this.pos);this.group.rotation.set(0,this.yaw,this.mode==='fly'?this.bank*.8:0,'YXZ');
  }
  lie(){return Math.min(1,this.speed/2.6);}
  // through one's own eyes, for building
  look(cam){const p=this.camPitch,c=Math.cos(p),b=this.onGround?Math.abs(Math.cos(this.phase))*.05*Math.min(1,this.speed/6):0,e=1.66+b;cam.position.set(this.pos.x,(this.ey=(this.ey===undefined||Math.abs(this.ey-this.pos.y)>2.5?this.pos.y:this.ey+(this.pos.y-this.ey)*.45))+e,this.pos.z);cam.lookAt(cam.position.x+Math.sin(this.camYaw)*c,cam.position.y-Math.sin(p),cam.position.z+Math.cos(this.camYaw)*c);}
  camera(cam,dt){
    if(this.eye){this.eye(cam,dt);return;}
    if(this.eyes){this.look(cam);return;}this.ey=undefined;
    const fly=this.mode==='fly',ak=fly?0:this.aimK||0,d=fly?22:this.camDist*(1-ak)+3.1*ak,p=fly?.2:this.camPitch;
    const target=this.pos.clone().add(new THREE.Vector3(-Math.cos(this.camYaw)*.72*ak,fly?3:1.45+.16*ak-(this.crouch?.45:0),Math.sin(this.camYaw)*.72*ak));
    const off=new THREE.Vector3(-Math.sin(this.camYaw)*Math.cos(p),Math.sin(p),-Math.cos(this.camYaw)*Math.cos(p)).multiplyScalar(d);
    const want=target.clone().add(off),q=new THREE.Vector3(),wet=(x,z)=>surfH(this.map,x,z);
    let free=1;
    const vb=!fly&&this.vox&&this.vox.any,room=this.room;if(vb||room)for(let i=1;i<=40;i++){const f=i/40;q.copy(target).lerp(want,f);if(vb&&this.vox.blocks(q.x,q.y,q.z)||room&&room(q)){free=Math.max(.07,(i-2.2)/40);break;}}
    const tight=free<1;
    // how far back the camera may go in this direction before a hill or a wall is in the way
    const deck=this.onPlat&&this.onPlat!==this.solids&&this.onPlat!==this.bodies?this.onPlat:null,out=this.map.id==='pokhara'&&this.pos.y<meshH(this.map,this.pos.x,this.pos.z)+3?.75:0,reach=w=>{const n=Math.max(8,Math.ceil(d/.55));for(let i=1;i<=n;i++){const f=i/n,far=.3+out*Math.min(1,f*d/4);q.copy(target).lerp(w,f);const h=meshH(this.map,q.x,q.z);if(deck){const y=this.platY(deck,q.x,q.z);if(y!==null&&q.y<y+.12)return Math.max(0,(i-1)/n);}if(h>0?q.y<h+.5:q.y<-9)return Math.max(0,(i-1)/n);if(this.solids&&this.solids.inside(q.x,q.y,q.z,far))return Math.max(0,(i-1.3)/n);
      for(const [cx,cz,cr] of this.col)if(cr>1.6&&q.y<h+13&&Math.abs(q.x-cx)<cr+1&&Math.abs(q.z-cz)<cr+1&&(q.x-cx)**2+(q.z-cz)**2<(cr+1)**2)return Math.max(.18,(i-1)/n);}return 1;};
    if(!fly&&!room&&!tight&&!(vb&&this.vox.edited(Math.floor(this.pos.x),Math.floor(this.pos.z)))){free=reach(want);
      // a slope or a wall right behind: look over it from further up instead of squeezing in
      if(free*d<2.6&&d>2.6&&ak<.3){let best=free;for(const a of [.3,.6,.9]){const pp=Math.min(1.35,p+a),w=new THREE.Vector3(-Math.sin(this.camYaw)*Math.cos(pp),Math.sin(pp),-Math.cos(this.camYaw)*Math.cos(pp)).multiplyScalar(d).add(target),f=reach(w);if(f>best+.02){best=f;free=f;want.copy(w);if(f*d>=2.6)break;}}}}
    if(free<1)want.lerpVectors(target,want,free);
    if(!(room||tight&&vb)){const h=wet(want.x,want.z),g=h+(h>meshH(this.map,want.x,want.z)?.7:1.1);if(want.y<g)want.y=g;if(!fly)for(const p2 of this.plat){const y=this.platY(p2,want.x,want.z);if(y!==null&&want.y<y+.5&&target.y>y+.4)want.y=y+.55;}const b=!fly&&this.bodies&&this.bodies.inside(want.x,want.y,want.z,.3);if(b&&b.big)want.y=b.y1+.6;}
    const near=want.distanceTo(target),mine=room||tight&&vb;if(!fly)this.group.visible=near>(mine?1.75:1.15);
    cam.position.lerp(want,Math.min(1,dt*(fly?3:tight||free<1?16:8)));if(!mine&&!fly){const g=wet(cam.position.x,cam.position.z)+.45;if(cam.position.y<g)cam.position.y=g;}
    // no room at all: through one's own eyes, straight ahead
    if(near<1.15&&!mine&&!fly){cam.lookAt(cam.position.x+Math.sin(this.camYaw)*Math.cos(p),cam.position.y-Math.sin(p)+.1,cam.position.z+Math.cos(this.camYaw)*Math.cos(p));return;}
    cam.lookAt(target.x,target.y+(mine?.25:fly?1.6:Math.min(1.6,.22+near*.085)*(1-ak)),target.z);
  }
}
