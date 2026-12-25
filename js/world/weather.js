import * as THREE from 'three';
import {SEASON,WIND,ss,mix} from './common.js?v=16';
// Weather that blends from one kind to the next. Rain and snow fall in a box that travels with the camera (all on the GPU);
// snow builds up on roofs and fields and melts again; thunder arrives as late as sound does.
const KINDS={ // grey sky, light left, fog, rain, snow, wind factor
  clear:[0,1,0,0,0,1],clouds:[.62,.72,.12,0,0,1.15],rain:[.9,.5,.42,.75,0,1.5],storm:[1,.34,.55,1,0,2.7],snow:[.78,.66,.62,0,1,1.05],fog:[.7,.72,.93,0,0,.35]
};
export const ORDER=['clear','rain','storm','snow'];
export const winter=()=>{const m=new Date().getMonth();return m===11||m<2;};
export const xmas=()=>{const d=new Date(),m=d.getMonth(),n=d.getDate();return (m===10&&n>24)||m===11||(m===0&&n<7);};
const box=new THREE.Vector3(74,46,74);
export function weather(hooks){
  const W={kind:'clear',grey:0,dim:1,fog:0,rain:0,snow:0,wind:1,flash:0,bow:0,cover:0};
  const off=new THREE.Vector3(),offS=new THREE.Vector3(),vel=new THREE.Vector3();
  const N=3200,pr=new Float32Array(N*6),pe=new Float32Array(N*2);for(let i=0;i<N;i++){const a=Math.random(),b=Math.random(),c=Math.random();pr.set([a,b,c,a,b,c],i*6);pe[i*2+1]=1;}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(pr,3));rg.setAttribute('e',new THREE.BufferAttribute(pe,1));
  const U={uC:{value:new THREE.Vector3()},uO:{value:off},uV:{value:vel},uB:{value:box},uA:{value:0},uL:{value:new THREE.Color(1,1,1)}};
  const rain=new THREE.LineSegments(rg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
    vertexShader:'attribute float e;uniform vec3 uC,uO,uV,uB;varying float vA;void main(){vec3 p=mod(position*uB+uO-uC,uB)-uB*.5;vA=(1.-smoothstep(18.,36.,length(p.xz)))*(.35+.65*e);p+=uC+uV*.032*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform float uA;uniform vec3 uL;varying float vA;void main(){gl_FragColor=vec4(vec3(.78,.85,.93)*uL,vA*uA*.5);}'}));
  const M=5200,ps=new Float32Array(M*3);for(let i=0;i<M*3;i++)ps[i]=Math.random();const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(ps,3));
  const US={uC:U.uC,uO:{value:offS},uB:{value:box},uA:{value:0},uT:{value:0},uL:U.uL,uH:{value:700}};
  const snow=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:US,
    vertexShader:'uniform vec3 uC,uO,uB;uniform float uT,uH;varying float vA;void main(){vec3 q=position*uB+uO;q.x+=sin(uT*.9+position.y*40.)*.9;q.z+=cos(uT*.7+position.x*40.)*.9;vec3 p=mod(q-uC,uB)-uB*.5;vA=1.-smoothstep(24.,37.,length(p.xz));vec4 m=viewMatrix*vec4(p+uC,1.);gl_PointSize=clamp(uH*(.045+.05*position.z)/-m.z,1.,16.);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform float uA;uniform vec3 uL;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(.95,.97,1.),uL,.35),vA*uA*smoothstep(.5,.2,d));}'}));
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(64*6),3));
  const bolt=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:0xf2f4ff,fog:false,transparent:true}));
  rain.frustumCulled=snow.frustumCulled=bolt.frustumCulled=false;rain.renderOrder=snow.renderOrder=5;let next=3,boltT=0,live=false;
  function strike(px,pz,map){
    const a=Math.random()*6.28,d=160+Math.random()*700,x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d,g=map.height(x,z),p=bg.attributes.position.array;let X=x+(Math.random()-.5)*60,Y=g+320,Z=z+(Math.random()-.5)*60,k=0;
    for(let i=0;i<30;i++){const f=(i+1)/30,nx=mix(X,x,f*f)+(Math.random()-.5)*16*(1-f),ny=g+320*(1-f),nz=mix(Z,z,f*f)+(Math.random()-.5)*16*(1-f);p.set([X,Y,Z,nx,ny,nz],k);k+=6;if(i%5===3&&k<64*6-6){p.set([nx,ny,nz,nx+(Math.random()-.5)*46,ny-20-Math.random()*20,nz+(Math.random()-.5)*46],k);k+=6;}X=nx;Y=ny;Z=nz;}
    bg.setDrawRange(0,k/3);bg.attributes.position.needsUpdate=true;boltT=.26;W.flash=1;hooks.thunder&&hooks.thunder(d);
  }
  const api={W,
    get live(){return live;},set live(v){live=v;},
    attach(scene,map){scene.add(rain,snow,bolt);SEASON.snowY.value=map.id==='pokhara'?120:-100;W.cover=SEASON.snow.value=map.cold?1:map.id==='zurich'&&winter()?.82:map.id==='pokhara'?.5:0;},
    set(k){if(KINDS[k]){if((W.kind==='rain'||W.kind==='storm')&&k!=='storm'&&k!=='rain')W.bow=1;W.kind=k;next=2.5;}},
    cycle(){const i=ORDER.indexOf(W.kind);api.set(ORDER[(i+1)%ORDER.length]);return W.kind;},
    // the real sky over the real place, asked for only when someone wants it
    async real(map){const [la,lo]=map.id==='pokhara'?[28.2096,83.9856]:map.id==='alps'?[46.0207,7.7491]:map.id==='amazon'?[-3.119,-60.0217]:[47.3769,8.5417];
      const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code,wind_speed_10m,cloud_cover`);if(!r.ok)throw Error(r.status);
      const c=(await r.json()).current,w=c.weather_code,k=w>=95?'storm':(w>=71&&w<=77)||w===85||w===86?'snow':w>=51?'rain':w===45||w===48?'fog':c.cloud_cover>60?'clouds':'clear';return {k,t:Math.round(c.temperature_2m),wind:c.wind_speed_10m};},
    update(dt,t,cam,env,map){
      const K=KINDS[W.kind],e=Math.min(1,dt*.55);W.grey+=(K[0]-W.grey)*e;W.dim+=(K[1]-W.dim)*e;W.fog+=(K[2]-W.fog)*e;W.rain+=(K[3]-W.rain)*e;W.snow+=(K[4]-W.snow)*e;W.wind+=(K[5]-W.wind)*e;
      W.flash*=Math.exp(-dt*7);if(W.bow&&W.rain<.03)W.bow=Math.max(0,W.bow-dt/40);
      const base=map.cold?1:map.id==='pokhara'?.5:map.id==='zurich'&&winter()?.82:0,goal=W.snow>.4?1:base;W.cover+=(goal-W.cover)*Math.min(1,dt*(W.snow>.4?.05:W.rain>.3?.03:.02));SEASON.snow.value=W.cover;if(map.id==='pokhara')SEASON.snowY.value+=((W.snow>.4?26:120)-SEASON.snowY.value)*Math.min(1,dt*.05);
      SEASON.wet.value+=((W.rain>.2?1:0)-SEASON.wet.value)*Math.min(1,dt*(W.rain>.2?.25:.05));
      U.uC.value.copy(cam.position);U.uL.value.copy(env.light).lerp(env.hor,.4);if(env.night>.5)U.uL.value.addScalar(.18);
      vel.set(WIND.x*WIND.speed*1.4,-27,WIND.z*WIND.speed*1.4);off.addScaledVector(vel,dt);offS.x+=WIND.x*WIND.speed*.55*dt;offS.z+=WIND.z*WIND.speed*.55*dt;offS.y-=(2.1+WIND.speed*.12)*dt;
      for(const o of [off,offS]){o.x%=74;o.y%=46;o.z%=74;}
      U.uA.value=W.rain;rain.visible=W.rain>.02&&!W.roof;US.uA.value=W.snow;US.uT.value=t;snow.visible=W.snow>.02&&!W.roof;US.uH.value=innerHeight*1.1;
      if(W.kind==='storm'&&(next-=dt)<0){next=3+Math.random()*7;strike(cam.position.x,cam.position.z,map);}
      boltT-=dt;bolt.visible=boltT>0;if(boltT>0&&boltT<.13&&boltT+dt>=.13)W.flash=.8;
    }};
  return api;
}
