import * as THREE from 'three';
// Dust, spray, sparks and confetti (one pooled point cloud) and the marks that tyres, skis and hulls leave behind.
export class Puffs{
  constructor(scene,n=1600){this.n=n;this.i=0;this.live=0;const g=this.g=new THREE.BufferGeometry(),A=(k,s)=>{const a=new THREE.BufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a.array;};
    this.p=A('position',3);this.c=A('color',4);this.s=A('size',1);this.v=new Float32Array(n*3);this.l=new Float32Array(n);this.L=new Float32Array(n);this.k=new Float32Array(n*3);
    const mk=add=>{const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.NormalBlending,uniforms:{uH:{value:700},uL:{value:new THREE.Color(1,1,1)}},
      vertexShader:'attribute vec4 color;attribute float size;uniform float uH;varying vec4 vC;void main(){vC=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(uH*size/-m.z,0.,90.);gl_Position=projectionMatrix*m;}',
      fragmentShader:'uniform vec3 uL;varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);if(d>.5||vC.a<=0.)discard;vec3 c=vC.a>1.?vC.rgb:vC.rgb*uL;gl_FragColor=vec4(c,min(1.,vC.a)*smoothstep(.5,.08,d));}'}));m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m;};
    this.m=mk();}
  // grow: size change per second; drag; grav. Alpha above 1 means it glows and ignores the daylight
  add(x,y,z,vx,vy,vz,life,size,r,g,b,a=.7,grow=0,drag=1.5,grav=0){const i=this.i=(this.i+1)%this.n;this.p.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.c.set([r,g,b,a],i*4);this.s[i]=size;this.l[i]=this.L[i]=life;this.k.set([grow,drag,grav],i*3);this.a??=new Float32Array(this.n);this.a[i]=a;this.live=1;}
  update(dt,env,h){this.m.material.uniforms.uL.value.copy(env.light);this.m.material.uniforms.uH.value=h*1.1;if(!this.live)return;let any=0;const {p,v,l,L,k,c,s}=this;
    for(let i=0;i<this.n;i++){if(l[i]<=0){if(c[i*4+3]){c[i*4+3]=0;s[i]=0;}continue;}any=1;l[i]-=dt;const e=Math.exp(-k[i*3+1]*dt);v[i*3]*=e;v[i*3+1]=v[i*3+1]*e-k[i*3+2]*dt;v[i*3+2]*=e;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt;s[i]+=k[i*3]*dt;const f=Math.max(0,l[i]/L[i]),a=this.a[i];c[i*4+3]=a>1?(f>.02?1.01+f:0):a*f;}
    this.live=any;for(const q of ['position','color','size'])this.g.attributes[q].needsUpdate=true;}
  firework(x,y,z,col,n=90,sp=17){const [r,g,b]=col;for(let i=0;i<n;i++){const u=Math.random()*6.283,w=Math.random()*2-1,q=Math.sqrt(1-w*w),k=sp*(.75+Math.random()*.3);this.add(x,y,z,Math.cos(u)*q*k,w*k,Math.sin(u)*q*k,1.5+Math.random()*.9,2.1,r,g,b,2,-.35,1.1,5);}}
}
export class Trail{
  constructor(scene,n=900,lift=.05){this.n=n;this.i=0;this.last=null;const g=this.g=new THREE.BufferGeometry();this.p=new Float32Array(n*12);this.c=new Float32Array(n*16);this.life=new Float32Array(n);this.lift=lift;
    const pa=new THREE.BufferAttribute(this.p,3),ca=new THREE.BufferAttribute(this.c,4);pa.setUsage(THREE.DynamicDrawUsage);ca.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('color',ca);
    const ix=new Uint32Array(n*6);for(let i=0;i<n;i++)ix.set([i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2],i*6);g.setIndex(new THREE.BufferAttribute(ix,1));
    this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));this.m.frustumCulled=false;this.m.renderOrder=2;scene.add(this.m);}
  // one stretch from the previous point to this one: centre a, half width vector (hx,hz)
  mark(key,x,y,z,hx,hz,r,g,b,a,life=60,a2=a){const L=this.last||(this.last={}),q=L[key];L[key]=[x,y,z,hx,hz];if(!q||Math.hypot(q[0]-x,q[2]-z)>6)return;const i=this.i=(this.i+1)%this.n,u=this.lift;
    this.p.set([q[0]-q[3],q[1]+u,q[2]-q[4],q[0]+q[3],q[1]+u,q[2]+q[4],x-hx,y+u,z-hz,x+hx,y+u,z+hz],i*12);for(let k=0;k<4;k++)this.c.set([r,g,b,k%2?a2:a],i*16+k*4);this.life[i]=life;this.dirty=1;}
  lift_(key){if(this.last)this.last[key]=null;}
  update(dt,env){this.m.material.color.copy(env.light);this.t=(this.t||0)+dt;if(this.t>.25){for(let i=0;i<this.n;i++)if(this.life[i]>0){this.life[i]-=this.t;if(this.life[i]<4){const k=Math.max(0,this.life[i]/4);for(let j=0;j<4;j++)this.c[i*16+j*4+3]=Math.min(this.c[i*16+j*4+3],k*.6);this.dirty=1;}}this.t=0;}
    if(this.dirty){this.g.attributes.position.needsUpdate=this.g.attributes.color.needsUpdate=true;this.dirty=0;}}
}
