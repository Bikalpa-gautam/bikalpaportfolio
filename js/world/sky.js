import * as THREE from 'three';
import {noise,ss} from './common.js?v=13';
// The sky of this world: the same sun, moon, high clouds and colours of the day for the open world, the voyage and the lagoon.
export const skyMaterial=touch=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()},moon:{value:0},uBow:{value:0},uGrey:{value:0},uT:{value:0},uNz:{value:noise()}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir;uniform float moon,uBow,uGrey,uT;uniform sampler2D uNz;varying vec3 vP;
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
  float fbs(vec2 p){float s=0.,a=.5;for(int i=0;i<${touch?4:5};i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
  void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.5));vec3 sd=normalize(sunDir);float s=max(dot(vP,sd),0.);
  float low=1.-smoothstep(.0,.35,sd.y);c+=sunCol*(smoothstep(.9994,.9997,s)*3.+pow(s,12.)*.25+pow(s,3.)*.12*low*(1.-smoothstep(0.,.25,vP.y)));
  float m=max(dot(vP,-sd*vec3(1.,-1.,1.)),0.);c+=vec3(.85,.88,1.)*smoothstep(.9993,.9996,m)*moon*(1.-uGrey);
  if(vP.y>.015){vec2 q=vP.xz/(vP.y+.16)*vec2(1.5,2.3)+uT*vec2(.006,.002);float n=fbs(q+fbs(q*1.7+4.)*.8),k=smoothstep(.5,.86,n)*smoothstep(.015,.22,vP.y)*(1.-uGrey*.7);vec3 cc=mix(hor,vec3(max(hor.r,max(hor.g,hor.b))),.55)*1.04+sunCol*(pow(s,6.)*.22+.05);c=mix(c,cc,k*.6);}
  if(uBow>.01){float a=(acos(clamp(dot(vP,-sd),-1.,1.))-.705)/.045;vec3 rb=clamp(vec3(1.6-abs(a-1.)*3.2,1.5-abs(a-.55)*3.4,1.5-abs(a-.12)*3.6),0.,1.);c+=rb*uBow*.3*smoothstep(-.02,.05,vP.y);}gl_FragColor=vec4(c,1.);}`});
// what shiny things see: the same sky in linear light over a plain ground, renewed as the day goes on
export const envMaterial=skyMat=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{...skyMat.uniforms,gnd:{value:new THREE.Color('#6b7a4f')}},vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,hor,sunCol,sunDir,gnd;uniform float uGrey;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=pow(mix(hor,top,pow(h,.5)),vec3(2.2));float s=max(dot(vP,normalize(sunDir)),0.);c+=sunCol*(smoothstep(.985,.997,s)*7.+pow(s,24.)*.5)*(1.-uGrey);float hz=1.-smoothstep(.0,.22,abs(vP.y));c=mix(c,pow(hor,vec3(2.2))*.7,hz*.25);if(vP.y<0.)c=mix(pow(hor,vec3(2.2))*.55,gnd*dot(hor,vec3(.33)),smoothstep(0.,-.35,vP.y));gl_FragColor=vec4(c,1.);}'});
const KEYS=[[-14,'#0a1430','#1f2a4c'],[-6,'#26335f','#b07a78'],[0,'#5b78b4','#f0a070'],[10,'#7395cc','#f6cfa3'],[25,'#6f9fd8','#f1e3cf'],[90,'#5e93d6','#eef0ec']].map(([e,a,b])=>[e,new THREE.Color(a),new THREE.Color(b)]);
export function skyAt(el,cTop,cHor){let i=0;while(i<KEYS.length-2&&el>KEYS[i+1][0])i++;const [a,ta,ha]=KEYS[i],[b,tb,hb]=KEYS[i+1],t=ss(a,b,el);cTop.copy(ta).lerp(tb,t);cHor.copy(ha).lerp(hb,t);}
