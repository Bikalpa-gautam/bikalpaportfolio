import * as THREE from 'three';
// Real surfaces: asphalt, paving, plaster, brick, concrete, stone, grass, soil, rock, sand, planks, bark, snow and mossy rock, photographed and tileable
// (Poly Haven and ambientCG, public domain; packed by hand into two pictures), and a floor of fallen leaves, painted (tools/look/jungle.py). All shaders share the two stacks.
export const LAYER={asphalt:0,paving:1,plaster:2,brick:3,brickw:4,concrete:5,stone:6,grass:7,forest:8,rock:9,sand:10,planks:11,bark:12,snow:13,litter:14,mossy:15};
const N=16,MEAN=[[.1133,.117,.122],[.0799,.0406,.0193],[.1682,.1529,.1229],[.1949,.0917,.0495],[.3195,.2708,.2236],[.3763,.3433,.3067],[.4155,.3197,.1824],[.0908,.066,.0154],[.1597,.105,.0658],[.1758,.1173,.073],[.6273,.4764,.3027],[.2162,.1665,.1389],[.0809,.0666,.041],[.7573,.8267,.8844],[.0544,.0299,.013],[.134,.1281,.0834]];
const srgb=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055));
const stack=(s,colour)=>{const d=new Uint8Array(s*s*4*N);for(let l=0;l<N;l++){const m=colour?MEAN[l].map(srgb):[128,128,216];for(let i=l*s*s*4;i<(l+1)*s*s*4;i+=4){d[i]=m[0];d[i+1]=m[1];d[i+2]=m[2];d[i+3]=255;}}
  const t=new THREE.DataArrayTexture(d,s,s,N);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.colorSpace=colour?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;};
// until the pictures are there, every surface is simply its own average
export const SURF={uSC:{value:stack(4,true)},uSN:{value:stack(4,false)},uSM:{value:MEAN.map(m=>new THREE.Vector3(...m))}};
let wait=null;
export function loadSurfaces(coarse,aniso=4){const pic=(u,s,colour)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d',{willReadFrequently:true}),t=stack(s,colour),w=im.width;g.imageSmoothingQuality='high';
    // rows run upwards in a texture, so each surface is laid in upside down
    for(let l=0;l<N;l++){g.setTransform(1,0,0,-1,0,s);g.drawImage(im,0,l*w,w,w,0,0,s,s);t.image.data.set(g.getImageData(0,0,s,s).data,l*s*s*4);}t.anisotropy=aniso;t.needsUpdate=true;ok(t);}catch(e){no(e);}};im.onerror=no;im.src=u;});
  return wait??=Promise.all([pic('assets/surf/colour.webp?v=21',coarse?256:512,true),pic('assets/surf/normal.webp?v=21',coarse?256:512,false)]).then(([a,b])=>{SURF.uSC.value=a;SURF.uSN.value=b;});}
// sfC: colour as a factor around 1, sfA: colour as it is, sfN: slope to the right, slope upwards, roughness
export const SURF_GLSL=`#ifndef SURF_IN
#define SURF_IN
uniform highp sampler2DArray uSC,uSN;uniform vec3 uSM[16];
vec3 sfA(vec2 p,int l){return texture(uSC,vec3(p,float(l))).rgb;}
vec3 sfC(vec2 p,int l){return texture(uSC,vec3(p,float(l))).rgb/uSM[l];}
// the same with its own large spots taken out, so that a meadow does not show the size of the picture
vec3 sfH(vec2 p,int l){return texture(uSC,vec3(p,float(l))).rgb/max(mix(uSM[l],textureLod(uSC,vec3(p,float(l)),6.).rgb,.85),vec3(.02));}
vec3 sfN(vec2 p,int l){vec3 n=texture(uSN,vec3(p,float(l))).rgb;return vec3(n.xy*2.-1.,n.b);}
// the plane a point lies in: x,y in metres, and the two directions that go with them
vec2 sfP(vec3 w,vec3 n,out vec3 T,out vec3 B){vec3 a=abs(n);if(a.y>.62){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);return vec2(w.x,-w.z);}B=vec3(0.,1.,0.);if(a.x>a.z){float s=n.x<0.?1.:-1.;T=vec3(0.,0.,s);return vec2(w.z*s,w.y);}float s=n.z<0.?-1.:1.;T=vec3(s,0.,0.);return vec2(w.x*s,w.y);}
#endif
`;
// painted colours are toned down to what paint, plants and stone reflect in daylight
export function natural(c){const L=.2126*c.r+.7152*c.g+.0722*c.b,s=.74;let r=L+(c.r-L)*s,g=L+(c.g-L)*s,b=L+(c.b-L)*s;const k=1-.24*Math.min(1,Math.max(0,(L-.12)/.6));if(c.g>c.r*1.06&&c.g>c.b*1.2){r+=(g*.86-r)*.4;b*=.72;const q=.74;r*=q;g*=q;b*=q;}return c.setRGB(Math.max(0,r*k),Math.max(0,g*k),Math.max(0,b*k));}
