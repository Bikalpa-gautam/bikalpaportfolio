import * as THREE from 'three';
// Air: things further away take on the colour of the sky behind them, more so near the ground and towards the sun.
// Every standard material takes part; the numbers live in one small array: [sun, strength] [density, scale height, 0, 0] [colour towards the sun]
const A=new Float32Array(12);A[4]=1/5200;A[5]=700;
export const HAZE={A,set({sun,k,col,low,thick,high}){A[0]=sun.x;A[1]=sun.y;A[2]=sun.z;A[3]=k*(.18+.5*low);A[4]=thick;A[5]=high;A[8]=col.r;A[9]=col.g;A[10]=col.b;}};
let done=false;
export function haze(){if(done)return;done=true;const S=THREE.ShaderChunk,u={value:A};for(const k in THREE.ShaderLib)if(THREE.ShaderLib[k].uniforms&&THREE.ShaderLib[k].uniforms.fogColor)THREE.ShaderLib[k].uniforms.uHz=u;
  S.fog_pars_fragment=S.fog_pars_fragment.replace('uniform vec3 fogColor;','uniform vec3 fogColor;uniform vec4 uHz[3];');
  S.fog_fragment=`#ifdef USE_FOG
  {float hz;vec3 hc=fogColor;
  #if defined( STANDARD ) || defined( PHONG ) || defined( LAMBERT )
    float hd=length(vViewPosition);vec3 hw=(vec4(-vViewPosition,0.)*viewMatrix).xyz;float y0=max(cameraPosition.y,0.),y1=max(cameraPosition.y+hw.y,0.),H=uHz[1].y,dy=y1-y0;float av=abs(dy)<1.?exp(-y0/H):H*(exp(-y0/H)-exp(-y1/H))/dy;
    hz=1.-exp(-hd*uHz[1].x*max(av,0.));float hs=max(dot(hw/max(hd,1e-3),uHz[0].xyz),0.);hc+=uHz[2].rgb*uHz[0].w*(pow(hs,6.)*.5+pow(hs,40.)*.4);
  #else
    hz=1.-exp(-vFogDepth*uHz[1].x);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,clamp(hz,0.,1.));}
  #endif`;}
