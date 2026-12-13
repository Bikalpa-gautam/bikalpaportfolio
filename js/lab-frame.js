// Three-storey shear frame: M ü + C u̇ + K u = −M·1·a_g. Unit floor masses, Rayleigh damping.
const INK='#1d2230',MODE=['#d9633b','#3f6fb5','#3f9a73'];
function jacobi3(A){ // eigen-decomposition of a symmetric 3×3 matrix
  const a=A.map(r=>r.slice()),V=[[1,0,0],[0,1,0],[0,0,1]];
  for(let sweep=0;sweep<30;sweep++){
    let off=Math.abs(a[0][1])+Math.abs(a[0][2])+Math.abs(a[1][2]);if(off<1e-10)break;
    for(const [p,q] of [[0,1],[0,2],[1,2]]){
      if(Math.abs(a[p][q])<1e-12)continue;
      const th=(a[q][q]-a[p][p])/(2*a[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<3;k++){const akp=a[k][p],akq=a[k][q];a[k][p]=c*akp-s*akq;a[k][q]=s*akp+c*akq;}
      for(let k=0;k<3;k++){const apk=a[p][k],aqk=a[q][k];a[p][k]=c*apk-s*aqk;a[q][k]=s*apk+c*aqk;}
      for(let k=0;k<3;k++){const vkp=V[k][p],vkq=V[k][q];V[k][p]=c*vkp-s*vkq;V[k][q]=s*vkp+c*vkq;}
    }
  }
  const out=[0,1,2].map(i=>({l:a[i][i],v:[V[0][i],V[1][i],V[2][i]]})).sort((x,y)=>x.l-y.l);
  out.forEach(m=>{if(m.v[2]<0)m.v=m.v.map(x=>-x);});
  return out;
}
export function mount(reduced){
  const cv=document.getElementById('frame-canvas'),c=cv.getContext('2d');
  const gf=document.getElementById('gf'),gfo=document.getElementById('gf-out'),dmg=document.getElementById('dmg'),dmgo=document.getElementById('dmg-out');
  const k=287,zeta=.02;
  const w1=Math.sqrt(k*0.198062),w3=Math.sqrt(k*3.24698);
  const alpha=2*zeta*w1*w3/(w1+w3),beta=2*zeta/(w1+w3);
  let K,C,modes,u=[0,0,0],v=[0,0,0],t=0,drag=-1,dragX=0,W=0,H=0,dpr=1,visible=false,raf=0,last=0;
  const hist=new Float32Array(480);let hi=0;
  function setK(){
    const k1=k*dmg.value/100;
    K=[[k1+k,-k,0],[-k,2*k,-k],[0,-k,k]];
    C=K.map(r=>r.map(x=>beta*x));for(let i=0;i<3;i++)C[i][i]+=alpha;
    modes=jacobi3(K).map(m=>({w:Math.sqrt(m.l),f:Math.sqrt(m.l)/(2*Math.PI),v:m.v}));
  }
  function size(){const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;}
  // geometry
  const geo=()=>{const nar=W<600,bw=nar?W*.62:Math.min(W*.5,520),x0=W*.06+bw*.08,base=nar?H*.55:H*.86,sh=nar?H*.42/3:(H*.72)/3,width=bw*.62;return{x0,base,sh,width,nar,s:nar?Math.min(1,W/520):Math.min(1,W/900)};};
  function ground(){const f=+gf.value;if(!f)return{ug:0,ag:0};const U=2.2,w=2*Math.PI*f;return{ug:U*Math.sin(w*t),ag:-U*w*w*Math.sin(w*t)};}
  function stepSim(dt){
    const n=8,h=dt/n;
    for(let s=0;s<n;s++){
      t+=h;const {ag}=ground();
      const a=[0,0,0];
      for(let i=0;i<3;i++){let f=-ag;for(let j=0;j<3;j++)f-=K[i][j]*u[j]+C[i][j]*v[j];a[i]=f;}
      for(let i=0;i<3;i++){if(i===drag){v[i]=0;u[i]+=(dragX-u[i])*.5;continue;}v[i]+=a[i]*h;u[i]+=v[i]*h;u[i]=Math.max(-170,Math.min(170,u[i]));}
      if(s===n-1){hist[hi++%hist.length]=a[2]+ag;}
    }
  }
  function draw(){
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    const g=geo(),{ug}=ground(),S=g.s;
    // grid
    c.strokeStyle='rgba(22,24,27,.06)';c.lineWidth=1;for(let x=0;x<W;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=0;y<H;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    const X=i=>g.x0+(i<0?ug:ug+u[i]*S);
    // ghost
    c.setLineDash([5,5]);c.strokeStyle='rgba(22,24,27,.25)';
    for(let i=0;i<3;i++){c.strokeRect(g.x0,g.base-(i+1)*g.sh-6,g.width,12);}c.setLineDash([]);
    // ground
    c.fillStyle='#d9d4c6';c.fillRect(g.x0-40+ug,g.base,g.width+80,18);
    c.strokeStyle=INK;c.lineWidth=1;for(let x=-40;x<g.width+40;x+=10){c.beginPath();c.moveTo(g.x0+x+ug,g.base+18);c.lineTo(g.x0+x+ug+8,g.base+26);c.stroke();}
    // columns
    c.lineWidth=5*Math.max(.7,S);c.strokeStyle=INK;c.lineCap='round';
    for(let i=0;i<3;i++){
      const yb=g.base-i*g.sh,yt=yb-g.sh+6,xb=i?X(i-1):X(-1),xt=X(i);
      for(const off of [8,g.width-8]){c.beginPath();c.moveTo(xb+off,yb-(i?6:0));c.bezierCurveTo(xb+off,yb-g.sh*.5,xt+off,yt+g.sh*.5,xt+off,yt);c.stroke();}
    }
    // slabs
    for(let i=0;i<3;i++){
      const y=g.base-(i+1)*g.sh,x=X(i);
      c.fillStyle=i===drag?'#d9633b':INK;c.fillRect(x-14,y-7,g.width+28,14);
      c.fillStyle='rgba(22,24,27,.6)';c.font='italic 400 19px "Instrument Serif",Georgia,serif';c.fillText('m'+(i+1),x+g.width+24,y+6);
    }
    // sensor on roof
    const ry=g.base-3*g.sh-7;c.fillStyle='#d9633b';c.fillRect(X(2)+g.width/2-6,ry-12,12,12);
    // right panel
    const px=g.nar?W*.06:Math.max(W*.52,g.x0+g.width+110),pw=g.nar?W*.88:W-px-W*.05,top=g.nar?H*.62:0,sc=g.nar?.42:1;
    c.fillStyle=INK;c.font='italic 400 21px "Instrument Serif",Georgia,serif';c.fillText('Natural frequencies and modal energy',px,top+H*.1*sc+(g.nar?14:0));
    let Es=modes.map(m=>{let q=0,qd=0;for(let i=0;i<3;i++){q+=m.v[i]*u[i];qd+=m.v[i]*v[i];}return .5*(m.w*m.w*q*q+qd*qd);});
    const Emax=Math.max(1e-6,...Es,4000);
    modes.forEach((m,i)=>{
      const y=top+(g.nar?40:0)+H*.16*sc+i*(g.nar?48:H*.12*sc);
      c.fillStyle=MODE[i];c.font='400 '+Math.round(23*Math.max(.8,S))+'px "Instrument Serif",Georgia,serif';c.fillText(`Mode ${i+1}  ${m.f.toFixed(2)} Hz`,px,y);
      c.fillStyle='rgba(22,24,27,.08)';c.fillRect(px,y+8,pw*(g.nar?.6:.7),8);
      c.fillStyle=MODE[i];c.fillRect(px,y+8,pw*(g.nar?.6:.7)*Math.sqrt(Es[i]/Emax),8);
      // mini mode shape
      const mx=px+pw*.8,mh=H*.09*(g.nar?.5:1);c.strokeStyle=MODE[i];c.lineWidth=2;c.beginPath();c.moveTo(mx,y+18);
      m.v.forEach((val,j)=>c.lineTo(mx+val*pw*.12,y+18-(j+1)*mh/3));c.stroke();
      c.strokeStyle='rgba(22,24,27,.2)';c.lineWidth=1;c.beginPath();c.moveTo(mx,y+18);c.lineTo(mx,y+18-mh);c.stroke();
    });
    // accelerometer trace
    if(!g.nar){const ty=g.nar?H*.93:H*.6,th=g.nar?H*.09:H*.26;c.fillStyle=INK;c.font='italic 400 21px "Instrument Serif",Georgia,serif';c.fillText('Roof accelerometer',px,ty-th/2-10);
    c.strokeStyle='rgba(22,24,27,.18)';c.beginPath();c.moveTo(px,ty);c.lineTo(px+pw,ty);c.stroke();
    let amax=1;for(let i=0;i<hist.length;i++)amax=Math.max(amax,Math.abs(hist[i]));
    c.strokeStyle='#d9633b';c.lineWidth=1.5;c.beginPath();
    for(let i=0;i<hist.length;i++){const val=hist[(hi+i)%hist.length],x=px+i/hist.length*pw,y=ty-val/amax*th/2;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
    if(drag<0&&Math.max(...u.map(Math.abs))<.5&&!+gf.value){c.fillStyle='rgba(22,24,27,.6)';c.font='italic 400 24px "Instrument Serif",Georgia,serif';c.fillText('← drag a floor sideways',g.x0+g.width+40,g.base-1.5*g.sh);}
  }
  function loop(now){
    raf=0;if(!visible)return;
    const dt=Math.min(1/30,(now-(last||now))/1000);last=now;
    stepSim(dt||1/60);draw();raf=requestAnimationFrame(loop);
  }
  function wake(){if(!raf&&visible){last=0;raf=requestAnimationFrame(loop);}}
  function hit(e){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,g=geo();
    for(let i=0;i<3;i++){const sy=g.base-(i+1)*g.sh;if(Math.abs(y-sy)<Math.max(22,g.sh*.25)&&x>g.x0-80&&x<g.x0+g.width+80+Math.abs(u[i]))return{i,x};}return null;}
  let startX=0,startU=0;
  cv.addEventListener('pointerdown',e=>{const h=hit(e);if(!h)return;drag=h.i;startX=e.clientX;startU=u[h.i];dragX=u[h.i];cv.setPointerCapture(e.pointerId);wake();});
  cv.addEventListener('pointermove',e=>{if(drag<0){cv.style.cursor=hit(e)?'grab':'';return;}dragX=Math.max(-150,Math.min(150,startU+(e.clientX-startX)/geo().s));});
  const up=()=>{drag=-1;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  document.querySelectorAll('#frame-lab [data-mode]').forEach(b=>b.addEventListener('click',()=>{
    if(b.dataset.mode==='stop'){u=[0,0,0];v=[0,0,0];gf.value=0;gf.dispatchEvent(new Event('input'));return;}
    const m=modes[+b.dataset.mode],mx=Math.max(...m.v.map(Math.abs));u=m.v.map(x=>x/mx*70);v=[0,0,0];wake();
  }));
  gf.addEventListener('input',()=>{gfo.textContent=+gf.value?(+gf.value).toFixed(2)+' Hz':'off';wake();});
  dmg.addEventListener('input',()=>{dmgo.textContent=dmg.value+'%';setK();wake();});
  setK();size();addEventListener('resize',size);
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake();}).observe(cv);
  if(reduced){u=[0,0,0];}else{u=modes[0].v.map(x=>x*60);} // start ringing in mode 1
}
