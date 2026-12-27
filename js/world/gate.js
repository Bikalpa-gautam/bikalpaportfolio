// The name on the title screen: a lattice of springs made of small lights. It rests quietly until somebody presses it: then a
// wave runs through it, and as long as the finger stays down the lights give way to it. When the game starts they fly off like sparks.
export function mountGate(canvas){
  const ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIM=[.03,.08,.15,.26],COL=['','#ffdcb4','#ffb36b','#ff7d4a','#ff4f72'],TINT=['#fffaf0','#fff0da','#ffe0bd','#ffc9a0','#ffb092'];
  let W,H,dpr,N=0,E=0,fs,px,py,vx,vy,rx,ry,ti,ea,eb,rest,raf=0,alive=true,gone=0,last=0,still=true;const ring=[];
  const ptr={x:-1e4,y:-1e4,vx:0,vy:0},host=canvas.parentElement,lit=host.querySelector('#gate-lit canvas');
  // one soft light per tint, drawn once
  const lamp=TINT.map(c=>{const q=document.createElement('canvas');q.width=q.height=48;const g=q.getContext('2d'),r=g.createRadialGradient(24,24,0,24,24,24);r.addColorStop(0,c);r.addColorStop(.2,c);r.addColorStop(.3,c+'66');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,48,48);return q;});
  function build(){
    const r=canvas.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;
    const off=document.createElement('canvas');off.width=W;off.height=H;const o=off.getContext('2d');
    const font=s=>`400 ${s}px "Instrument Serif", Georgia, serif`,tall=W<H*.9;
    const lines=tall?['Bikalpa','Gautam']:['Bikalpa Gautam'];
    fs=100;o.font=font(fs);const wid=Math.max(...lines.map(l=>o.measureText(l).width));
    fs=Math.min(fs*W*(tall?.84:.8)/wid,H*(tall?.2:.34));o.font=font(fs);o.textAlign='center';o.textBaseline='middle';o.fillStyle='#000';
    const cy=H*(tall?.25:.3);lines.forEach((l,i)=>o.fillText(l,W/2,cy+(i-(lines.length-1)/2)*fs*.9));
    const img=o.getImageData(0,0,W|0,H|0).data,s=Math.max(4,Math.round(fs/26));
    const cols=Math.ceil(W/s),rows=Math.ceil(H/s),idx=new Int32Array(cols*rows).fill(-1),tx=[],ty=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*s+s/2|0,y=j*s+s/2|0;if(x<W&&y<H&&img[(y*(W|0)+x)*4+3]>120){idx[j*cols+i]=tx.length;tx.push(x);ty.push(y);}}
    N=tx.length;rx=Float32Array.from(tx);ry=Float32Array.from(ty);px=new Float32Array(N);py=new Float32Array(N);vx=new Float32Array(N);vy=new Float32Array(N);
    ti=Uint8Array.from(ty,y=>{const k=lines.length>1?(y-(cy-fs*.9))/(fs*1.8):(y-(cy-fs*.42))/(fs*.84);return Math.max(0,Math.min(4,k*5|0));});
    const A=[],B=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=idx[j*cols+i];if(a<0)continue;for(const [di,dj] of [[1,0],[0,1],[1,1],[-1,1]]){const ii=i+di,jj=j+dj;if(ii<0||ii>=cols||jj>=rows)continue;const b=idx[jj*cols+ii];if(b>=0){A.push(a);B.push(b);}}}
    E=A.length;ea=Int32Array.from(A);eb=Int32Array.from(B);rest=new Float32Array(E);for(let k=0;k<E;k++)rest[k]=Math.hypot(rx[ea[k]]-rx[eb[k]],ry[ea[k]]-ry[eb[k]]);
    px.set(rx);py.set(ry);draw();
    // the bright copy that is uncovered from left to right while the world loads
    if(lit&&!host.matches('.ready')){lit.width=canvas.width;lit.height=canvas.height;lit.getContext('2d').drawImage(canvas,0,0);}
  }
  function step(){
    const now=performance.now(),t=now/1000;
    if(gone){const f=(now-gone)/1000;for(let k=0;k<N;k++){vx[k]=vx[k]*.985+Math.sin(ry[k]*.05+t*3+k)*.12;vy[k]=vy[k]*.985-.16;px[k]+=vx[k];py[k]+=vy[k];}if(f>1.5)stop();return;}
    const R=fs*.7,R2=R*R,kA=.025;let rush=0;
    for(let k=0;k<N;k++){vx[k]+=(rx[k]-px[k])*kA;vy[k]+=(ry[k]-py[k])*kA;const dx=px[k]-ptr.x,dy=py[k]-ptr.y,d2=dx*dx+dy*dy;
      if(d2<R2){const d=Math.sqrt(d2)+.001,f=1-d/R;vx[k]+=dx/d*f*f*2.2+ptr.vx*f*.05;vy[k]+=dy/d*f*f*2.2+ptr.vy*f*.05;}}
    for(let e=0;e<E;e++){const a=ea[e],b=eb[e],dx=px[b]-px[a],dy=py[b]-py[a],L=Math.sqrt(dx*dx+dy*dy)+1e-6,f=.11*(L-rest[e])/L;vx[a]+=dx*f;vy[a]+=dy*f;vx[b]-=dx*f;vy[b]-=dy*f;}
    for(let k=0;k<N;k++){vx[k]*=.86;vy[k]*=.86;px[k]+=vx[k];py[k]+=vy[k];rush=Math.max(rush,Math.abs(vx[k])+Math.abs(vy[k]),(Math.abs(px[k]-rx[k])+Math.abs(py[k]-ry[k]))*.1);}ptr.vx*=.8;ptr.vy*=.8;
    if(rush<.012&&!ring.length&&ptr.x<-1e3){px.set(rx);py.set(ry);vx.fill(0);vy.fill(0);still=true;}
  }
  function draw(){
    const now=performance.now(),fade=gone?Math.max(0,1-(now-gone)/1300):1;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.globalAlpha=fade;
    if(!gone){const calm=new Path2D(),paths=COL.map(()=>new Path2D());
      for(let e=0;e<E;e++){const a=ea[e],b=eb[e],s=Math.abs(Math.hypot(px[b]-px[a],py[b]-py[a])-rest[e])/rest[e];if(s>1.2)continue;let c=0;while(c<LIM.length&&s>LIM[c])c++;const p=c?paths[c]:calm;p.moveTo(px[a],py[a]);p.lineTo(px[b],py[b]);}
      ctx.lineWidth=1;ctx.strokeStyle='rgba(255,238,218,.4)';ctx.stroke(calm);ctx.lineWidth=1.5;for(let i=1;i<COL.length;i++){ctx.strokeStyle=COL[i];ctx.stroke(paths[i]);}
      for(let i=ring.length-1;i>=0;i--){const q=ring[i],f=(now-q.t)/700;if(f>1){ring.splice(i,1);continue;}ctx.globalAlpha=fade*(1-f)*.7;ctx.lineWidth=2.5*(1-f)+.3;ctx.strokeStyle='#ffdcb4';ctx.beginPath();ctx.arc(q.x,q.y,fs*(.15+1.5*(1-(1-f)**3)),0,6.283);ctx.stroke();}ctx.globalAlpha=fade;}
    const q=Math.max(4.4,fs/21);for(let k=0;k<N;k++)ctx.drawImage(lamp[ti[k]],px[k]-q,py[k]-q,q*2,q*2);
    ctx.globalAlpha=1;
  }
  // the lattice moves in fixed beats, whatever the screen's rate or the load of the scene behind it, and rests when it has come to a stop
  function loop(now){raf=0;if(!alive)return;let n=Math.min(3,Math.max(1,Math.round((now-(last||now))/16.7)));last=now;while(n--&&alive&&(gone||!still))step();if(!alive)return;draw();if(gone||!still)raf=requestAnimationFrame(loop);else last=0;}
  const wake=()=>{still=false;if(!raf&&alive&&!reduced)raf=requestAnimationFrame(loop);};
  host.addEventListener('pointerdown',e=>{if(gone||!N||e.target.closest('button')||!host.matches('.ready'))return;const cx=e.clientX,cy=e.clientY,R=fs*2;ptr.x=cx;ptr.y=cy;ring.push({x:cx,y:cy,t:performance.now()});
    for(let k=0;k<N;k++){const dx=px[k]-cx,dy=py[k]-cy,d=Math.hypot(dx,dy)+.01;if(d<R){const f=(1-d/R)*14;vx[k]+=dx/d*f;vy[k]+=dy/d*f;}}wake();});
  host.addEventListener('pointermove',e=>{if(ptr.x<-1e3)return;ptr.vx=e.clientX-ptr.x;ptr.vy=e.clientY-ptr.y;ptr.x=e.clientX;ptr.y=e.clientY;wake();});
  const away=()=>{ptr.x=ptr.y=-1e4;};for(const k of ['pointerup','pointerleave','pointercancel'])host.addEventListener(k,away);
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(alive&&!gone)build();},200);});
  function stop(){alive=false;cancelAnimationFrame(raf);ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);}
  const start=()=>{if(!alive)return;build();host.classList.add('named');};
  (document.fonts?document.fonts.load('400 100px "Instrument Serif"').then(start,start):start());
  // how far the world is, 0…1 (js/opening.js lights up the name and lets the sun rise)
  const progress=k=>window.BGOpen&&window.BGOpen.progress&&window.BGOpen.progress(k);
  return {stop,progress,burst(){if(reduced||!N)return stop();gone=performance.now();const cx=W/2,cy=H*.5;for(let k=0;k<N;k++){const dx=px[k]-cx,dy=py[k]-cy,d=Math.hypot(dx,dy)+1,f=2+Math.random()*7;vx[k]+=dx/d*f+(Math.random()-.5)*4;vy[k]+=dy/d*f*.7-Math.random()*5;}if(!raf)raf=requestAnimationFrame(loop);}};
}
