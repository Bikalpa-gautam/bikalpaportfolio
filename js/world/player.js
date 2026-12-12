import * as THREE from 'three';
// Third-person walker with an optional paraglider.
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});
export class Player{
  constructor(){
    const g=this.group=new THREE.Group(),body=new THREE.Group();this.body=body;g.add(body);
    const part=(geo,c,x,y,z,parent=body)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
    const leg=()=>{const p=new THREE.Group();part(new THREE.BoxGeometry(.24,.82,.26),'#2b3340',0,-.41,0,p);part(new THREE.BoxGeometry(.26,.16,.38),'#1d1f24',0,-.86,.06,p);return p;};
    this.legL=leg();this.legR=leg();this.legL.position.set(-.15,.92,0);this.legR.position.set(.15,.92,0);body.add(this.legL,this.legR);
    part(new THREE.BoxGeometry(.6,.72,.36),'#d9633b',0,1.28,0);part(new THREE.BoxGeometry(.44,.5,.2),'#b34f2f',0,1.3,-.27);
    part(new THREE.SphereGeometry(.22,12,10),'#c99a74',0,1.86,0);part(new THREE.SphereGeometry(.235,12,8,0,Math.PI*2,0,Math.PI/2.1),'#1d1d1f',0,1.9,-.02);
    const arm=s=>{const p=new THREE.Group();part(new THREE.BoxGeometry(.16,.62,.18),'#d9633b',0,-.3,0,p);part(new THREE.BoxGeometry(.14,.14,.14),'#c99a74',0,-.66,0,p);p.position.set(s*.39,1.6,0);body.add(p);return p;};
    this.armL=arm(-1);this.armR=arm(1);
    // paraglider (hidden on the ground)
    const wing=this.wing=new THREE.Group();
    const arc=Math.PI*.62,tg=new THREE.TorusGeometry(4,.42,6,22,arc);tg.rotateZ((Math.PI-arc)/2);tg.scale(1,1,3.2);
    const can=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({color:0xd9633b,roughness:.7,flatShading:true}));can.position.y=2.4;can.castShadow=true;wing.add(can);
    const sg=new THREE.TorusGeometry(4.02,.43,6,22,arc*.3);sg.rotateZ((Math.PI-arc*.3)/2);sg.scale(1,1,3.25);
    const stripe=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0xf4efe6,flatShading:true}));stripe.position.y=2.4;wing.add(stripe);
    wing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,1.6,0),new THREE.Vector3(-3.5,4.2,0),new THREE.Vector3(0,1.6,0),new THREE.Vector3(3.5,4.2,0),new THREE.Vector3(0,1.6,0),new THREE.Vector3(-2,5.8,0),new THREE.Vector3(0,1.6,0),new THREE.Vector3(2,5.8,0)]),new THREE.LineBasicMaterial({color:0x333333})));
    wing.visible=false;g.add(wing);
    this.light=new THREE.PointLight(0xffc98a,0,26,1.6);this.light.position.set(0,2.6,0);g.add(this.light);
    this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.yaw=0;this.camYaw=0;this.camPitch=.2;this.camDist=15;
    this.mode='walk';this.phase=0;this.speed=0;this.onGround=true;this.onPlat=null;this.onStep=null;
  }
  setMap(map,ctx){
    this.map=map;this.col=ctx.col;this.plat=ctx.plat;this.mode='walk';this.wing.visible=false;
    this.pos.set(map.spawn[0],0,map.spawn[1]);this.pos.y=this.ground(this.pos.x,this.pos.z,1e9);this.vel.set(0,0,0);
    this.yaw=this.camYaw=map.yaw;this.camPitch=.2;
  }
  teleport(x,z,yaw){this.pos.set(x,0,z);this.pos.y=this.ground(x,z,1e9)+.1;this.vel.set(0,0,0);if(yaw!==undefined)this.yaw=this.camYaw=yaw;this.mode='walk';this.wing.visible=false;}
  ground(x,z,maxY){
    let g=this.map.height(x,z);this.onPlat=null;
    for(const p of this.plat){if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1){const y=p.y+(p.dy?p.dy(z):0);if(y<=maxY+1.3&&y>g){g=y;this.onPlat=p;}}}
    return g;
  }
  toggleFly(){
    if(this.mode==='walk'){this.mode='fly';this.wing.visible=true;this.vel.y=7;this.flyV=14;}
    else{this.mode='walk';this.wing.visible=false;}
  }
  update(dt,inp){
    const fwd=new THREE.Vector3(Math.sin(this.camYaw),0,Math.cos(this.camYaw)),right=new THREE.Vector3(-fwd.z,0,fwd.x);
    const prev=this.pos.clone();
    if(this.mode==='walk'){
      const want=new THREE.Vector3().addScaledVector(fwd,inp.y).addScaledVector(right,inp.x);
      const n=Math.min(1,want.length());if(n>0)want.normalize();
      const sp=(inp.run?13:6.2)*n;
      this.vel.x+=(want.x*sp-this.vel.x)*Math.min(1,dt*10);this.vel.z+=(want.z*sp-this.vel.z)*Math.min(1,dt*10);
      if(n>.05){const target=Math.atan2(want.x,want.z);let d=target-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=d*Math.min(1,dt*12);}
      if(inp.jump&&this.onGround){this.vel.y=10.5;this.onGround=false;}
      this.vel.y-=28*dt;
    }else{
      // paraglider: steer with left/right, climb with jump (thermal), sink with run
      this.yaw-=inp.x*dt*1.4;this.camYaw+=(this.yaw-this.camYaw)*Math.min(1,dt*2.2);
      this.flyV+=((inp.y>0?20:inp.y<0?9:14)-this.flyV)*dt;
      const climb=inp.jump?6:inp.run?-9:-1.4;this.vel.y+=(climb-this.vel.y)*Math.min(1,dt*1.5);
      this.vel.x=Math.sin(this.yaw)*this.flyV;this.vel.z=Math.cos(this.yaw)*this.flyV;
    }
    this.pos.addScaledVector(this.vel,dt);
    // world limits, water and obstacles
    const b=this.map.bound,r=Math.hypot(this.pos.x,this.pos.z);if(r>b){this.pos.x*=b/r;this.pos.z*=b/r;}
    if(this.mode==='walk'){
      if(this.map.height(this.pos.x,this.pos.z)<-.9&&!this.platAt(this.pos.x,this.pos.z)){this.pos.x=prev.x;this.pos.z=prev.z;this.vel.x*=.2;this.vel.z*=.2;}
      for(const [cx,cz,cr] of this.col){const dx=this.pos.x-cx,dz=this.pos.z-cz,d=Math.hypot(dx,dz),m=cr+.45;if(d<m&&d>1e-4){this.pos.x=cx+dx/d*m;this.pos.z=cz+dz/d*m;}}
    }
    const g=this.ground(this.pos.x,this.pos.z,prev.y);
    if(this.pos.y<=g){
      if(this.mode==='fly'&&this.vel.y<0){this.mode='walk';this.wing.visible=false;}
      this.pos.y=g;this.vel.y=Math.max(0,this.vel.y);this.onGround=true;
    }else if(this.mode==='walk'&&this.onGround&&this.pos.y-g<.6&&this.vel.y<=0){this.pos.y=g;}
    else this.onGround=false;
    // animation
    this.speed=Math.hypot(this.vel.x,this.vel.z);
    const k=this.mode==='walk'?Math.min(1,this.speed/6):0,ph=this.phase;
    this.phase+=dt*this.speed*1.25;
    if(this.mode==='walk'&&this.onGround&&Math.floor(ph/Math.PI)!==Math.floor(this.phase/Math.PI)&&this.speed>1)this.onStep&&this.onStep(this.speed);
    const s=Math.sin(this.phase);
    this.legL.rotation.x=s*.75*k;this.legR.rotation.x=-s*.75*k;this.armL.rotation.x=-s*.6*k;this.armR.rotation.x=s*.6*k;
    if(this.mode==='fly'){this.legL.rotation.x=this.legR.rotation.x=-1.1;this.armL.rotation.x=this.armR.rotation.x=-2.6;}
    this.body.position.y=Math.abs(Math.cos(this.phase))*.08*k;
    this.group.position.copy(this.pos);this.group.rotation.y=this.yaw;
    this.group.rotation.z=this.mode==='fly'?inp.x*.25:0;
  }
  platAt(x,z){return this.plat.some(p=>x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1);}
  camera(cam,dt){
    const d=this.mode==='fly'?20:this.camDist,p=this.mode==='fly'?.22:this.camPitch;
    const target=this.pos.clone().add(new THREE.Vector3(0,this.mode==='fly'?3:1.7,0));
    const off=new THREE.Vector3(-Math.sin(this.camYaw)*Math.cos(p),Math.sin(p),-Math.cos(this.camYaw)*Math.cos(p)).multiplyScalar(d);
    const want=target.clone().add(off),q=new THREE.Vector3();
    // pull the camera in if a building or the hillside is in the way
    let free=1;for(let i=1;i<=12&&free===1;i++){const f=i/12;q.copy(target).lerp(want,f);const gh=this.map.height(q.x,q.z);
      if(q.y<gh+.9){free=(i-1)/12;break;}
      for(const [cx,cz,cr] of this.col){if(cr>1.6&&q.y<gh+13&&(q.x-cx)**2+(q.z-cz)**2<(cr+1)**2){free=Math.max(.18,(i-1)/12);break;}}}
    if(free<1)want.lerpVectors(target,want,free);
    const gh=this.map.height(want.x,want.z)+1.2;if(want.y<gh)want.y=gh;
    cam.position.lerp(want,Math.min(1,dt*(this.mode==='fly'?3:8)));cam.lookAt(target.x,target.y+1.6,target.z);
  }
}
