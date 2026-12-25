import * as THREE from 'three';
import {std as std0,add,bake,inst,setInst,meshH,rnd,reseed,pick,mix,ss,glow,bunting,WIND,hullGeo} from './common.js?v=16';
import {zRiver,tx,shore,HB,LIND,CHINA,seti} from './maps.js?v=16';
import {xmas,winter} from './weather.js?v=16';
// What makes the two places worth poking around in: vehicles to take, ziplines, musicians, dogs, speed cameras,
// and in December the Christmas market, the street lights and somebody in red under a paraglider.
const std=(c,o={})=>std0(c,{dry:true,...o});
export function spot(ctx,map,x,z,r=2,min=.8,ok=null){ // the nearest free, flat, dry place
  for(let k=0;k<(ok?900:260);k++){const a=k*2.4,q=Math.sqrt(k)*1.7,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,h=meshH(map,X,Z);if(h<min)continue;
    if(Math.hypot(meshH(map,X+2,Z)-meshH(map,X-2,Z),meshH(map,X,Z+2)-meshH(map,X,Z-2))/4>.34)continue;if(ok&&!ok(X,Z))continue;if(ctx.roads&&!ctx.roads.clear(X,Z,Math.min(3,r)+.4))continue;if(ctx.col.some(([a2,b,c])=>Math.hypot(X-a2,Z-b)<c+r))continue;if(ctx.taken&&ctx.taken.some(([a2,b,c])=>Math.hypot(X-a2,Z-b)<c+r))continue;
    let t=0;ctx.trees&&ctx.trees.near(X,Z,r+.7,()=>{t=1;});if(t)continue;(ctx.taken??=[]).push([X,Z,r]);return [X,Z];}
  return [x,z];}
// from here it goes down, and keeps going
export function runs(map,x,z,drop=30){const h=meshH(map,x,z);for(let k=0;k<46;k++){const gx=meshH(map,x+4,z)-meshH(map,x-4,z),gz=meshH(map,x,z+4)-meshH(map,x,z-4),l=Math.hypot(gx,gz);if(l/8>1.15||l/8<.03)return false;x-=gx/l*3;z-=gz/l*3;}return h-meshH(map,x,z)>drop;}
function wetSpot(map,x,z,depth=-1.6){for(let k=0;k<400;k++){const a=k*2.4,q=Math.sqrt(k)*1.6,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(meshH(map,X,Z)<depth)return [X,Z];}return [x,z];}
const person=(shirt,legs='#2b3340',skin='#c99a74')=>{const g=new THREE.Group();for(const s of [-1,1])add(g,new THREE.BoxGeometry(.2,.8,.24),std(legs),s*.13,.4,0);add(g,new THREE.BoxGeometry(.54,.68,.32),std(shirt),0,1.14,0);add(g,new THREE.SphereGeometry(.2,10,8),std(skin),0,1.7,0);add(g,new THREE.SphereGeometry(.215,10,6,0,6.3,0,1.5),std('#2a1f1b'),0,1.74,-.02);g.arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.35,1.42,0);add(a,new THREE.BoxGeometry(.14,.6,.16),std(shirt),0,-.28,0);add(a,new THREE.BoxGeometry(.12,.13,.13),std(skin),0,-.62,0);g.add(a);return a;});return g;};
export {person};
// lights on strings: one point cloud, every bulb twinkles on its own
function bulbs(scene,night,list,size=1){const n=list.length,p=new Float32Array(n*3),c=new Float32Array(n*3),f=new Float32Array(n),C=new THREE.Color();list.forEach(([x,y,z,col],i)=>{p.set([x,y,z],i*3);C.set(col).convertLinearToSRGB();c.set([C.r,C.g,C.b],i*3);f[i]=Math.random()*40;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('f',new THREE.BufferAttribute(f,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:WIND.t,uK:{value:0},uS:{value:size},uH:{value:800}},vertexShader:'attribute vec3 color;attribute float f;uniform float uT,uS,uH;varying vec3 vC;varying float vA;void main(){vC=color;vA=.62+.38*sin(uT*(1.3+fract(f)*2.2)+f);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(uH*.42*uS/-m.z,1.6,60.);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform float uK;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=pow(1.-d,2.2)+smoothstep(.36,.1,d);gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.3,0.,d)*.6)*k*vA*uK,1.);}'});
  const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=3;scene.add(o);night.push(k=>{m.uniforms.uK.value=.34+k*.9;m.uniforms.uH.value=innerHeight*1.1;});return o;}

export function furnish(scene,ctx,map,H){
  const {upd,night,col}=ctx,Z=map.id==='zurich',P=(x,z,r)=>spot(ctx,map,x,z,r),W=(x,z,d)=>wetSpot(map,x,z,d),SK=(x,z,d=30)=>spot(ctx,map,x,z,1,.8,(a,b)=>runs(map,a,b,d));reseed(Z?99:77);ctx.park=[];ctx.zips=[];ctx.radars=[];ctx.buskers=[];ctx.taken=Z?[[76,-44,17],[76,-64,14],[76,-24,14],[62,-44,9]]:[];ctx.dogs=[];const park=(k,s,yaw,c,o)=>{if(k==='ski'){const [x,z]=s;yaw=Math.atan2(meshH(map,x-6,z)-meshH(map,x+6,z),meshH(map,x,z-6)-meshH(map,x,z+6));}ctx.park.push([k,s[0],s[1],yaw,c,o]);};
  if(Z){
    park('roadster',[56.6,-26],3.1,'#d9633b');park('bike',[50.5,-54],2.6,'#2f6fb3');park('bus',P(HB[0]+30,HB[1]+20,5),1.9,'#f2c22e',{});park('moto',P(tx(-20)+8,-20,1.4),.3,'#1d2230');park('bike',P(LIND[0]+15,LIND[1]+4,1.2),1,'#3a9a6a');
    park('boat',W(...shore(0,.3,1,-9)),.6,'#d9633b');park('boat',W(...shore(0,.52,-1,-9)),.6,'#2f6fb3');park('boat',W(...shore(2,.86,-1,-12)),-2.5,'#3a9a6a');park('heli',P(-116,-70,5),.8,'#d7332a');park('balloon',P(-140,60,4),0,'#d9633b');
    park('balloon',P(250,300,4),0,'#2f6fb3');park('heli',P(150,858,4),2.6,'#d7332a');park('ski',[235.5,912],0,'#d9633b');park('ski',[238.5,913],0,'#2f6fb3');park('heli',P(238,922,5),2.6,'#f2c22e');park('ski',SK(-203,-26,16),0,'#d9633b');park('ski',SK(150,730,20),0,'#3a9a6a');park('roadster',P(430,585,2.4),-2.4,'#2f6fb3');park('moto',P(-150,-790,1.4),0,'#d9633b');
  }else{
    park('jeep',P(178,46,2.4),-2.8,'#4f7a4a');park('moto',P(166,60,1.2),-2.2,'#1d2230');park('bike',P(184,96,1.2),-2.8,'#d9633b');park('bus',P(444,-136,4.6),1.57,'#e94b3c',{});park('boat',W(118,66),-1.6,'#d9633b');park('boat',W(108,12),-1.8,'#2f6fb3');park('boat',W(700,-70),1.2,'#f2c84b');
    park('heli',P(424,-46,5),1.6,'#d7332a');park('balloon',P(396,-112,4),0,'#d9633b');park('balloon',P(210,190,4),0,'#3a9a6a');park('moto',P(-48,-112,1.2),2,'#d9633b');park('jeep',P(640,-6,2.4),1.6,'#2f6fb3');park('cow',P(-20,-862,1.6),.6,'#2e2a28',{yak:true});park('cow',P(-52,-856,1.6),2,'#2e2a28',{yak:true});park('heli',P(-66,-884,5),.4,'#2f6fb3');
  }
  /* ---------- ziplines: climb the post, let go ---------- */
  const zip=(a,b,base)=>{const L=a.distanceTo(b),sag=L*.045,pts=[],n=40;for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=sag*4*t*(1-t);pts.push(p);}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x2a2f3a})));ctx.zips.push({a,b,L,sag,base});
    for(const [p,k] of [[a,0],[b,1]]){const g=meshH(map,p.x,p.z);if(p.y-g<13){add(scene,new THREE.CylinderGeometry(.16,.22,p.y-g+.6,7),std('#6b4a35'),p.x-(k?-.0:0),(p.y+g)/2,p.z);add(scene,new THREE.BoxGeometry(2.6,.16,2.6),std('#9b7653'),p.x,Math.max(g+.1,p.y-3.2),p.z);}}};
  if(Z){const uy=map.height(-213,-40)+30.4;zip(new THREE.Vector3(-210,uy,-41.5),new THREE.Vector3(LIND[0]-3,12.6,LIND[1]-4),[-207.5,-41]);}
  else{const e=P(136,-24,2);zip(new THREE.Vector3(-51,76.8,-118),new THREE.Vector3(e[0],meshH(map,...e)+4,e[1]),[-51,-118]);}
  /* ---------- speed cameras ---------- */
  if(Z)for(const [x,z] of [[tx(-52)+4.6,-52],shore(1,.45,-1,21.5),[99,-46]]){const y=meshH(map,x,z);add(scene,new THREE.CylinderGeometry(.09,.09,1.6,6),std('#8b9097'),x,y+.8,z);const b=add(scene,new THREE.BoxGeometry(.7,1.1,.6),std('#c9ced4',{roughness:.4,metalness:.3}),x,y+2,z);add(scene,new THREE.CylinderGeometry(.16,.16,.66,10),std('#1d2230'),x,y+2.2,z).rotation.x=Math.PI/2;add(scene,new THREE.CylinderGeometry(.16,.16,.74,10),std('#1d2230'),x,y+2.2,z).rotation.z=Math.PI/2;void b;ctx.radars.push({x,y:y+2.2,z,limit:50,cool:0});}
  /* ---------- musicians ---------- */
  const alphorn=(x,z,yaw)=>{const g=person('#2a2f3a','#3b3330');g.position.set(x,Math.max(meshH(map,x,z),H.gh(x,z)),z);g.rotation.y=yaw;const h=new THREE.Group();h.position.set(0,1.62,.22);const t=add(h,new THREE.CylinderGeometry(.04,.12,3.3,8),std('#c08a4e'),0,-.72,1.42);t.rotation.x=Math.PI/2+.5;t.rotation.x=1.98-Math.PI;const b=add(h,new THREE.CylinderGeometry(.13,.3,.62,10),std('#c08a4e'),0,-1.36,3.02);b.rotation.x=-.5;g.add(h);g.arms.forEach((a,i)=>{a.rotation.x=-1.15;a.rotation.z=(i?-1:1)*.3;});add(g,new THREE.CylinderGeometry(.2,.3,.16,12),std('#1d1d1f'),0,1.9,0);scene.add(bake(g));ctx.buskers.push({x,z,kind:'horn'});col.push([x,z,.5]);upd.push(t=>{g.position.y+=0;g.rotation.z=Math.sin(t*.8)*.03;});};
  const flute=(x,z,yaw)=>{const g=person('#b8352c','#4a5160','#b07a55');g.position.set(x,meshH(map,x,z),z);g.rotation.y=yaw;const f=add(g,new THREE.CylinderGeometry(.022,.022,.72,6),std('#c9a06c'),.26,1.64,.22);f.rotation.z=Math.PI/2-.12;g.arms.forEach((a,i)=>{a.rotation.x=-1.9;a.rotation.z=i?-.7:-.25;});add(g,new THREE.CylinderGeometry(.18,.22,.18,10),std('#d9453a'),0,1.9,-.01);scene.add(bake(g));ctx.buskers.push({x,z,kind:'flute'});col.push([x,z,.5]);upd.push(t=>{g.rotation.z=Math.sin(t*1.4)*.05;});};
  if(Z){alphorn(...P(LIND[0]+9,LIND[1]+3,.6),1.2);alphorn(...P(140,806,.6),-2.4);}else{flute(...P(180,60,.6),-2);flute(...P(-24,126,.6),1);}
  /* ---------- a dog that would like to come along ---------- */
  for(const [s,c] of Z?[[P(41,-26,.6),'#b98c5a']]:[[P(162,52,.6),'#c08a4e'],[P(-54,-108,.6),'#3b3330']])ctx.dogs.push(dog(scene,map,s,c,H));
  /* ---------- balloons far off ---------- */
  const far=[];for(let i=0;i<(Z?4:3);i++){const g=H.model('balloon',['#d9633b','#3a9a6a','#f2c84b','#9b59b6'][i]);scene.add(g.g);far.push({g:g.g,em:g.M.env,x:(Z?[-260,320,-420,560]:[260,-220,560])[i],z:(Z?[180,260,-300,120]:[-240,330,180])[i],y:120+i*34,p:i*2});}
  upd.push((t,dt,pl,env)=>far.forEach(b=>{b.g.position.set(b.x+Math.sin(t*.011+b.p)*140,b.y+Math.sin(t*.05+b.p)*18,b.z+Math.cos(t*.009+b.p)*120);b.em.emissiveIntensity=env.night*(.3+.55*Math.max(0,Math.sin(t*.9+b.p*3)));}));
  /* ---------- little lights on the lake after dark ---------- */
  if(!Z){const L=[];for(let i=0;i<260;i++){const a=rnd()*6.283,r=.3+rnd()*.62,x=Math.cos(a)*145*r,z=40+Math.sin(a)*58*r;if(meshH(map,x,z)<-1)L.push([x,.28,z,'#ffb45e']);}const b=bulbs(scene,[],L,1.15);night.push(k=>{b.material.uniforms.uK.value=ss(.35,.9,k)*1.15;b.visible=k>.35;b.material.uniforms.uH.value=innerHeight*1.1;});}
  if(xmas())christmas(scene,ctx,map,H,Z,P);
  if(Z&&winter()){const men=[];for(const [x,z] of [[58,-10],[34,40],[LIND[0]-10,LIND[1]+8],[-150,0],[170,868],[440,604],[-200,-60]])men.push(P(x,z,1));for(const [x,z] of men)snowman(scene,map,x,z,col);}
}
function snowman(scene,map,x,z,col){const g=new THREE.Group(),w=std('#f4f7fb');g.position.set(x,meshH(map,x,z),z);g.rotation.y=rnd()*6;add(g,new THREE.IcosahedronGeometry(.75,1),w,0,.55,0);add(g,new THREE.IcosahedronGeometry(.52,1),w,0,1.45,0);add(g,new THREE.IcosahedronGeometry(.36,1),w,0,2.15,0);add(g,new THREE.ConeGeometry(.06,.36,6),std('#e07a3a'),0,2.15,.46).rotation.x=Math.PI/2;
  for(const s of [-1,1]){add(g,new THREE.SphereGeometry(.045,6,5),std('#1d2230'),s*.13,2.26,.31);add(g,new THREE.CylinderGeometry(.02,.03,.9,5),std('#6b4a35'),s*.8,1.6,0).rotation.z=-s*1.05;}add(g,new THREE.TorusGeometry(.34,.08,6,14),std('#d9633b'),0,1.86,0).rotation.x=Math.PI/2;add(g,new THREE.CylinderGeometry(.26,.28,.42,12),std('#1d2230'),0,2.64,0);add(g,new THREE.CylinderGeometry(.42,.42,.05,12),std('#1d2230'),0,2.44,0);scene.add(bake(g));col.push([x,z,.75]);}
function dog(scene,map,[x,z],c,H){const g=new THREE.Group(),b=std(c),k=std('#f4efe6');add(g,new THREE.BoxGeometry(.34,.36,.86),b,0,.58,0);add(g,new THREE.BoxGeometry(.3,.12,.5),k,0,.42,.12);const h=new THREE.Group();h.position.set(0,.84,.48);g.add(h);add(h,new THREE.BoxGeometry(.32,.3,.32),b,0,0,0);add(h,new THREE.BoxGeometry(.17,.15,.22),k,0,-.05,.24);add(h,new THREE.BoxGeometry(.07,.06,.05),std('#1d1d1f'),0,0,.36);for(const s of [-1,1]){add(h,new THREE.BoxGeometry(.1,.2,.05),std('#6b4a35'),s*.17,.1,-.04).rotation.z=-s*.3;add(h,new THREE.SphereGeometry(.028,5,4),std('#1d1d1f'),s*.09,.06,.17);}add(g,new THREE.TorusGeometry(.17,.03,5,10),std('#d9633b'),0,.76,.36).rotation.x=.9;
  const legs=[];for(const [a,q] of [[-.12,.3],[.12,.3],[-.12,-.3],[.12,-.3]]){const l=new THREE.Group();l.position.set(a,.44,q);add(l,new THREE.BoxGeometry(.1,.44,.1),b,0,-.22,0);g.add(l);legs.push(l);}const tail=new THREE.Group();tail.position.set(0,.72,-.42);add(tail,new THREE.BoxGeometry(.07,.38,.07),b,0,.16,-.08).rotation.x=-.5;g.add(tail);scene.add(bake(g,false));
  const D={g,x,z,y:meshH(map,x,z),ry:rnd()*6,friend:false,v:0,t:rnd()*9,jump:0,
    update(dt,p,env){D.t+=dt;let want=0,tx=D.x,tz=D.z;const d=Math.hypot(p.pos.x-D.x,p.pos.z-D.z);if(D.friend){g.visible=p.mode!=='seat'&&p.mode!=='fly';if(!g.visible||d>70||Math.abs(p.pos.y-D.y)>14&&p.mode==='walk'){const a=p.yaw+2.6;D.x=p.pos.x+Math.sin(a)*2.4;D.z=p.pos.z+Math.cos(a)*2.4;D.y=H.gh(D.x,D.z);if(!g.visible)return;}
        const a=p.yaw+2.5;tx=p.pos.x+Math.sin(a)*1.9;tz=p.pos.z+Math.cos(a)*1.9;const q=Math.hypot(tx-D.x,tz-D.z);want=q>1?Math.min(14,q*2.1):0;}
      else if(d<9)D.ry+=Math.atan2(Math.sin(Math.atan2(p.pos.x-D.x,p.pos.z-D.z)-D.ry),Math.cos(Math.atan2(p.pos.x-D.x,p.pos.z-D.z)-D.ry))*Math.min(1,dt*5);
      D.v+=(want-D.v)*Math.min(1,dt*6);if(D.v>.2){const w=Math.atan2(tx-D.x,tz-D.z);D.ry+=Math.atan2(Math.sin(w-D.ry),Math.cos(w-D.ry))*Math.min(1,dt*9);D.x+=Math.sin(D.ry)*D.v*dt;D.z+=Math.cos(D.ry)*D.v*dt;}
      D.jump=Math.max(0,D.jump-dt);const gy=Math.max(H.gh(D.x,D.z),-.55);D.y+=(gy-D.y)*Math.min(1,dt*14);g.position.set(D.x,D.y+Math.abs(Math.sin(D.jump*9))*.5*(D.jump>0?1:0),D.z);g.rotation.y=D.ry;const s=Math.min(1,D.v/4),q=D.t*(8+D.v);legs.forEach((l,i)=>{l.rotation.x=Math.sin(q+(i===0||i===3?0:Math.PI))*.8*s;});tail.rotation.z=Math.sin(D.t*(D.friend||d<9?16:4))*.6;h.rotation.x=d<9&&!D.friend?-.35:Math.sin(q)*.08*s;h.rotation.z=d<9&&!D.friend?Math.sin(D.t*.8)*.3:0;}};return D;}

function christmas(scene,ctx,map,H,Z,P){
  const {upd,night,col}=ctx,L=[],PAL=['#ffd9a0','#ffcf87','#ffe9c4'],FEST=['#ff7a5c','#ffd166','#7fd1ff','#8ce99a','#ff9fd0'],road=[],wire=[];
  // lights hung over the main street
  if(Z)for(let z=-94;z<=14;z+=3.6)road.push([tx(z),z,1,.35]);else{const c=[[150,152],[176,112],[184,72],[180,32],[170,-6],[148,-36]];for(let i=0;i<c.length-1;i++)for(let t=0;t<1;t+=.11)road.push([mix(c[i][0],c[i+1][0],t),mix(c[i][1],c[i+1][1],t),1,-Math.atan2(c[i+1][0]-c[i][0],c[i+1][1]-c[i][1])]);}
  road.forEach(([x,z,,a],k)=>{const y=meshH(map,x,z)+(Z?9.5:7),nx=Z?Math.cos(Math.atan(.35)):Math.cos(-a),nz=Z?-Math.sin(Math.atan(.35)):-Math.sin(-a),w=Z?4.6:4;let p=null;for(let s=-w;s<=w+.01;s+=Z?.92:.8){const sg=-Math.cos(s/w*1.57)*.7,X=x+nx*s,Zz=z+nz*s,q=new THREE.Vector3(X,y+sg,Zz);if(p)wire.push(p,q);p=q;if(Z){const n=2+(k*7+Math.round(s*3)&3);for(let i=0;i<n;i++)L.push([X,y+sg-.35-i*.55,Zz,PAL[(i+k)%3]]);}else L.push([X,y+sg-.15,Zz,FEST[Math.abs(Math.round(s*1.3)+k)%5]]);}});
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire),new THREE.LineBasicMaterial({color:0x3a3f48,transparent:true,opacity:.5})));
  if(Z){ // the tree and the market by the opera
    const [x,z]=P(-58,56,13.5),y=meshH(map,x,z),g=new THREE.Group();g.position.set(x,y,z);add(g,new THREE.CylinderGeometry(.5,.7,2.4,8),std('#6b4a35'),0,1.2,0);for(let i=0;i<6;i++){const t=i/5;const c=add(g,new THREE.ConeGeometry(4.6-t*3.2,4-t*1.1,9),std0('#2b5a3c'),0,3.2+i*2.05,0);c.rotation.y=i*.7;}
    add(g,new THREE.OctahedronGeometry(.75,0),std('#ffe08a',{emissive:0xffc860,emissiveIntensity:1.4}),0,16.2,0);scene.add(g);const mk=new THREE.Group();if(!map.goto.some(a=>a[0]==='Wienachtsmärt'))map.goto.splice(2,0,['Wienachtsmärt',[x+7,z-15]]);col.push([x,z,2.6]);(map.rocks??=[]).push([x,z,4]);
    for(let i=0;i<230;i++){const t=i/230,a=i*.52,r=(4.7-t*4.2)*(1-.14*((t*6)%1));L.push([x+Math.cos(a)*r,y+2.2+t*12.6,z+Math.sin(a)*r,FEST[i%5]]);}
    const stalls=[];for(let i=0;i<9;i++){const a=i/9*6.283+.3,q=P(x+Math.cos(a)*12,z+Math.sin(a)*12,1.9);stalls.push([...q,Math.atan2(x-q[0],z-q[1])]);}
    for(const [i,[a,b,ry]] of stalls.entries()){const s=new THREE.Group(),h=meshH(map,a,b);s.position.set(a,h,b);s.rotation.y=ry;add(s,new THREE.BoxGeometry(3,1,.5),std('#8a5a3c'),0,.6,1);add(s,new THREE.BoxGeometry(3,2.5,.12),std('#7a4f35'),0,1.25,-1);for(const e of [-1,1])add(s,new THREE.BoxGeometry(.12,2.5,2),std('#7a4f35'),e*1.45,1.25,0);
      const rf=add(s,new THREE.CylinderGeometry(1.75,1.75,3.5,3),std0(['#b8352c','#f4efe6','#3a6a4a'][i%3]),0,2.85,0);rf.rotation.z=Math.PI/2;rf.rotation.x=-Math.PI/2;rf.scale.set(1,1,.55);for(let q=0;q<5;q++)add(s,new THREE.IcosahedronGeometry(.16,0),std(['#d9633b','#f2c84b','#f4efe6','#8a5a3c','#b8352c'][(q+i)%5]),-1.1+q*.55,1.2,.95);const p=person(pick(['#b8352c','#2f6fb3','#3a9a6a','#1d2230']));p.position.set(0,.05,.1);s.add(p);mk.add(s);col.push([a,b,1.7]);
      const c=Math.cos(ry),n=Math.sin(ry);for(let q=0;q<9;q++){const e=-1.6+q*.4;L.push([a+c*e+n*1.1,h+2.5,b-n*e+c*1.1,PAL[q%3]]);}for(let q=1;q<14;q++){const t=q/14;L.push([mix(a,x,t),mix(h+3.2,y+9,t)-Math.sin(t*3.14)*1.6,mix(b,z,t),PAL[q%3]]);}}
    // people having something hot
    for(let i=0;i<14;i++){const a=rnd()*6.28,r=5+rnd()*4,X=x+Math.cos(a)*r,Q=z+Math.sin(a)*r;if(col.some(([c,d,e])=>Math.hypot(X-c,Q-d)<e+.4))continue;const p=person(pick(['#b8352c','#2f6fb3','#3a9a6a','#e2b13c','#1d2230','#8fb3d9']),'#2b3340',pick(['#c99a74','#e0b48f','#8a5a3c']));p.position.set(X,meshH(map,X,Q),Q);p.rotation.y=rnd()*6;p.arms[1].rotation.x=-1.5;add(p,new THREE.CylinderGeometry(.06,.05,.13,8),std('#d9633b'),.35,1.5,.66);mk.add(p);}
    bake(g);scene.add(bake(mk));
  }
  // red coat, white beard, orange wing
  const s=person('#c9302a','#c9302a');add(s,new THREE.ConeGeometry(.2,.5,8),std('#c9302a'),0,2.05,-.02);add(s,new THREE.SphereGeometry(.17,8,6),std('#f7f7f4'),0,1.58,.1);add(s,new THREE.IcosahedronGeometry(.4,0),std('#8a5a3c'),0,1.2,-.45);s.arms.forEach(a=>a.rotation.x=-2.7);const w=H.wing('#c9302a');bake(s);s.add(w);scene.add(s);
  const st=[];upd.push(t=>{const a=t*.055,R=Z?95:130,cx=Z?-10:60,cz=Z?-20:10;s.position.set(cx+Math.cos(a)*R,(Z?52:70)+Math.sin(t*.13)*9,cz+Math.sin(a)*R*.8);s.rotation.set(0,-a,-.22,'YXZ');});void st;
  bulbs(scene,night,L);
}
