// The name as a lattice of springs on the entry screen. Push it with the pointer, click for an impulse.
export function mountGate(canvas){
  const ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIM=[.03,.08,.15,.26],COL=['rgba(29,34,48,.55)','#8a6f63','#c9744f','#d9633b','#b8442f'];
  let W,H,dpr,N=0,E=0,fs,px,py,vx,vy,rx,ry,ea,eb,rest,born=0,raf=0,alive=true;
  const ptr={x:-1e4,y:-1e4,vx:0,vy:0};
  function build(){
    const r=canvas.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;
    const off=document.createElement('canvas');off.width=W;off.height=H;const o=off.getContext('2d');
    const font=s=>`400 ${s}px "Instrument Serif", Georgia, serif`;
    const lines=W<700?['Bikalpa','Gautam']:['Bikalpa Gautam'];
    fs=100;o.font=font(fs);const wid=Math.max(...lines.map(l=>o.measureText(l).width));
    fs=Math.min(fs*W*(W<700?.86:.84)/wid,H*(lines.length>1?.26:.36));o.font=font(fs);o.textAlign='center';o.textBaseline='middle';o.fillStyle='#000';
    const cy=H*.44;lines.forEach((l,i)=>o.fillText(l,W/2,cy+(i-(lines.length-1)/2)*fs*.92));
    const img=o.getImageData(0,0,W|0,H|0).data,s=Math.max(4,Math.round(fs/24));
    const cols=Math.ceil(W/s),rows=Math.ceil(H/s),idx=new Int32Array(cols*rows).fill(-1),tx=[],ty=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*s+s/2|0,y=j*s+s/2|0;if(x<W&&y<H&&img[(y*(W|0)+x)*4+3]>120){idx[j*cols+i]=tx.length;tx.push(x);ty.push(y);}}
    N=tx.length;rx=Float32Array.from(tx);ry=Float32Array.from(ty);px=new Float32Array(N);py=new Float32Array(N);vx=new Float32Array(N);vy=new Float32Array(N);
    const A=[],B=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=idx[j*cols+i];if(a<0)continue;for(const [di,dj] of [[1,0],[0,1],[1,1],[-1,1]]){const ii=i+di,jj=j+dj;if(ii<0||ii>=cols||jj>=rows)continue;const b=idx[jj*cols+ii];if(b>=0){A.push(a);B.push(b);}}}
    E=A.length;ea=Int32Array.from(A);eb=Int32Array.from(B);rest=new Float32Array(E);for(let k=0;k<E;k++)rest[k]=Math.hypot(rx[ea[k]]-rx[eb[k]],ry[ea[k]]-ry[eb[k]]);
    for(let k=0;k<N;k++){if(reduced){px[k]=rx[k];py[k]=ry[k];}else{const a=Math.random()*6.283,d=Math.max(W,H)*(.06+Math.random()*.2);px[k]=W/2+Math.cos(a)*d;py[k]=H/2+Math.sin(a)*d;}}
    born=performance.now();
  }
  function step(){
    const R=fs*.7,R2=R*R,age=(performance.now()-born)/1000,kA=age<2?.025+.06*(1-age/2):.025,t=performance.now()/1000;
    for(let k=0;k<N;k++){vx[k]+=(rx[k]-px[k])*kA;vy[k]+=(ry[k]-py[k])*kA;const dx=px[k]-ptr.x,dy=py[k]-ptr.y,d2=dx*dx+dy*dy;
      if(d2<R2){const d=Math.sqrt(d2)+.001,f=1-d/R;vx[k]+=dx/d*f*f*2.2+ptr.vx*f*.05;vy[k]+=dy/d*f*f*2.2+ptr.vy*f*.05;}
      vy[k]+=Math.sin(rx[k]*.01+t*1.4)*.012;}
    for(let e=0;e<E;e++){const a=ea[e],b=eb[e],dx=px[b]-px[a],dy=py[b]-py[a],L=Math.sqrt(dx*dx+dy*dy)+1e-6,f=.11*(L-rest[e])/L;vx[a]+=dx*f;vy[a]+=dy*f;vx[b]-=dx*f;vy[b]-=dy*f;}
    for(let k=0;k<N;k++){vx[k]*=.86;vy[k]*=.86;px[k]+=vx[k];py[k]+=vy[k];}ptr.vx*=.8;ptr.vy*=.8;
  }
  function draw(){
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const paths=COL.map(()=>new Path2D());
    for(let e=0;e<E;e++){const a=ea[e],b=eb[e],s=Math.abs(Math.hypot(px[b]-px[a],py[b]-py[a])-rest[e])/rest[e];if(s>1.2)continue;let c=0;while(c<LIM.length&&s>LIM[c])c++;if(c===0)continue;paths[c].moveTo(px[a],py[a]);paths[c].lineTo(px[b],py[b]);}
    ctx.lineWidth=1.2;for(let i=1;i<COL.length;i++){ctx.strokeStyle=COL[i];ctx.stroke(paths[i]);}
    ctx.fillStyle='#1d2230';const r=Math.max(1.1,fs/90);for(let k=0;k<N;k++){ctx.beginPath();ctx.arc(px[k],py[k],r,0,6.283);ctx.fill();}
  }
  function loop(){raf=0;if(!alive)return;step();draw();raf=requestAnimationFrame(loop);}
  const host=canvas.parentElement;
  host.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(ptr.x>-1e3){ptr.vx=x-ptr.x;ptr.vy=y-ptr.y;}ptr.x=x;ptr.y=y;});
  host.addEventListener('pointerleave',()=>{ptr.x=ptr.y=-1e4;});
  host.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=canvas.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top,R=fs*2;
    for(let k=0;k<N;k++){const dx=px[k]-cx,dy=py[k]-cy,d=Math.hypot(dx,dy)+.01;if(d<R){const f=(1-d/R)*14;vx[k]+=dx/d*f;vy[k]+=dy/d*f;}}});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(alive)build();},200);});
  const start=()=>{build();if(reduced){draw();}else raf=requestAnimationFrame(loop);};
  (document.fonts?document.fonts.load('400 100px "Instrument Serif"').then(start,start):start());
  return {stop(){alive=false;cancelAnimationFrame(raf);}};
}
