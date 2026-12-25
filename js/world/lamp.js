import * as THREE from 'three';
// Street lamps light everything round them: how much light falls where is worked out once per place and kept in a small picture seen from
// above (red: brightness, green: height of the ground there). Roads, walls, cars, leaves and people look up their light in it.
const none=()=>{const t=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);t.needsUpdate=true;return t;};
export const LAMP={uLmT:{value:none()},uLmR:{value:new THREE.Vector4(0,0,1,1)},uLmK:{value:0}};
export function lampMap(list,night,lift=0){const R=20,big=list.length;LAMP.uLmK.value=0;if(!big)return;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of list){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
  x0-=R+4;z0-=R+4;x1+=R+4;z1+=R+4;const c=Math.max(1.4,Math.max(x1-x0,z1-z0)/1024),W=Math.ceil((x1-x0)/c),H=Math.ceil((z1-z0)/c),I=new Float32Array(W*H),Y=new Float32Array(W*H),D=new Uint8Array(W*H*4),r=Math.ceil(R/c);
  for(const p of list){const a=(p.x-x0)/c-.5,b=(p.z-z0)/c-.5,y=p.y+lift;for(let j=Math.max(0,Math.floor(b)-r);j<=Math.min(H-1,Math.ceil(b)+r);j++)for(let i=Math.max(0,Math.floor(a)-r);i<=Math.min(W-1,Math.ceil(a)+r);i++){const d2=((i-a)**2+(j-b)**2)*c*c;if(d2>R*R)continue;const e=Math.pow(1/(1+d2/44),1.5)*(1-d2/(R*R)),k=j*W+i;I[k]+=e;Y[k]+=e*y;}}
  for(let k=0;k<W*H;k++){D[k*4]=Math.min(255,I[k]*200);D[k*4+1]=I[k]>0?Math.max(0,Math.min(255,Y[k]/I[k]+20)):0;D[k*4+3]=255;}
  // ground heights reach a little beyond the light, so that they do not blur towards nothing at its edge
  for(let n=0;n<2;n++){const S=D.slice();for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=(j*W+i)*4;if(S[k+1])continue;for(const q of [k-4,k+4,k-W*4,k+W*4])if(S[q+1]){D[k+1]=S[q+1];break;}}}
  const t=new THREE.DataTexture(D,W,H,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;LAMP.uLmT.value.dispose();LAMP.uLmT.value=t;LAMP.uLmR.value.set(x0,z0,W*c,H*c);night.push(k=>{LAMP.uLmK.value=k;});}
export function lampsOff(){LAMP.uLmK.value=0;}
export function lamplit(s){if(s.uniforms.uLmT)return;Object.assign(s.uniforms,LAMP);s.fragmentShader='uniform sampler2D uLmT;uniform vec4 uLmR;uniform float uLmK;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  if(uLmK>.01){vec3 lw=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;vec2 lq=(lw.xz-uLmR.xy)/uLmR.zw;if(lq.x>0.&&lq.y>0.&&lq.x<1.&&lq.y<1.){vec2 lm=texture2D(uLmT,lq).rg;if(lm.r>.004){float hy=lw.y-(lm.g*255.-20.),up=(vec4(normal,0.)*viewMatrix).y;
    float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.68,.38)*(lm.r*uLmK*2.4/(1.+4.*lu*lu)*smoothstep(9.5,4.,hy)*(.40+.60*max(up,0.)));}}}`);}
