// The name as a lattice of springs. Each node is tied weakly to its rest position and
// stiffly to its neighbours; the pointer is a load. Edges are coloured by axial strain.
export function mountHero(canvas,reduced){
  const ctx=canvas.getContext('2d');
  const hud={n:document.getElementById('h-nodes'),e:document.getElementById('h-els'),s:document.getElementById('h-strain'),x:document.getElementById('h-x'),y:document.getElementById('h-y')};
  const COLORS=['rgba(236,235,230,0.26)','#55708f','#7fd3ff','#ffe14d','#ff9a3d','#ff4f1f'];
  const LIMITS=[0.035,0.09,0.16,0.26,0.42];let born=0;
  let W=0,H=0,dpr=1,N=0,E=0,fs=0;
  let px,py,vx,vy,rx,ry,ea,eb,rest;
  const ptr={x:-1e4,y:-1e4,vx:0,vy:0,active:false,last:0};
  let visible=true,sleeping=false,frame=0,raf=0;

  function build(){
    const r=canvas.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=W*dpr;canvas.height=H*dpr;
    const off=document.createElement('canvas');off.width=W;off.height=H;const o=off.getContext('2d');
    const lines=['BIKALPA','GAUTAM'];
    fs=100;o.font=`700 ${fs}px Inter, system-ui, sans-serif`;
    const widest=Math.max(...lines.map(l=>o.measureText(l).width));
    fs=Math.min(fs*(W*(W<700?.9:.8))/widest,H*.27);
    o.font=`700 ${fs}px Inter, system-ui, sans-serif`;o.textAlign='center';o.textBaseline='middle';o.fillStyle='#fff';
    const cy=H*.47,gap=fs*.9;
    try{o.letterSpacing=`${-fs*.04}px`;}catch{}
    o.fillText(lines[0],W/2,cy-gap/2);o.fillText(lines[1],W/2,cy+gap/2);
    const img=o.getImageData(0,0,W|0,H|0).data;
    const s=Math.max(5,Math.round(fs/27));
    const cols=Math.ceil(W/s),rows=Math.ceil(H/s),index=new Int32Array(cols*rows).fill(-1);
    const tx=[],ty=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=i*s+s/2|0,y=j*s+s/2|0;if(x>=W||y>=H)continue;
      if(img[(y*(W|0)+x)*4+3]>140){index[j*cols+i]=tx.length;tx.push(x);ty.push(y);}
    }
    N=tx.length;px=new Float32Array(N);py=new Float32Array(N);vx=new Float32Array(N);vy=new Float32Array(N);rx=Float32Array.from(tx);ry=Float32Array.from(ty);
    const A=[],B=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=index[j*cols+i];if(a<0)continue;
      for(const [di,dj] of [[1,0],[0,1],[1,1],[-1,1]]){
        const ii=i+di,jj=j+dj;if(ii<0||ii>=cols||jj>=rows)continue;
        const b=index[jj*cols+ii];if(b>=0){A.push(a);B.push(b);}
      }
    }
    E=A.length;ea=Int32Array.from(A);eb=Int32Array.from(B);rest=new Float32Array(E);
    for(let k=0;k<E;k++)rest[k]=Math.hypot(rx[ea[k]]-rx[eb[k]],ry[ea[k]]-ry[eb[k]]);
    for(let k=0;k<N;k++){
      if(reduced){px[k]=rx[k];py[k]=ry[k];}
      else{const a=Math.random()*Math.PI*2,d=Math.max(W,H)*(.08+Math.random()*.22);px[k]=W/2+Math.cos(a)*d;py[k]=H/2+Math.sin(a)*d;}
    }
    hud.n.textContent=N.toLocaleString('en');hud.e.textContent=E.toLocaleString('en');
    sleeping=false;born=performance.now();
  }

  function step(){
    const R=fs*.85,R2=R*R,age=(performance.now()-born)/1000,kA=age<2.2?.022+.06*(1-age/2.2):.022,kS=.11,damp=.86;
    const t=performance.now()/1000,idle=!ptr.active||t-ptr.last>2.5;
    let energy=0;
    for(let k=0;k<N;k++){
      vx[k]+=(rx[k]-px[k])*kA;vy[k]+=(ry[k]-py[k])*kA;
      const dx=px[k]-ptr.x,dy=py[k]-ptr.y,d2=dx*dx+dy*dy;
      if(d2<R2){
        const d=Math.sqrt(d2)+.001,f=1-d/R,f2=f*f;
        vx[k]+=dx/d*f2*2.4+ptr.vx*f*.06;vy[k]+=dy/d*f2*2.4+ptr.vy*f*.06;
      }
      if(idle&&!reduced){vy[k]+=Math.sin(rx[k]*.011+t*1.6)*.018;}
    }
    for(let e=0;e<E;e++){
      const a=ea[e],b=eb[e],dx=px[b]-px[a],dy=py[b]-py[a],L=Math.sqrt(dx*dx+dy*dy)+1e-6,f=kS*(L-rest[e])/L;
      vx[a]+=dx*f;vy[a]+=dy*f;vx[b]-=dx*f;vy[b]-=dy*f;
    }
    for(let k=0;k<N;k++){vx[k]*=damp;vy[k]*=damp;px[k]+=vx[k];py[k]+=vy[k];energy+=vx[k]*vx[k]+vy[k]*vy[k];}
    ptr.vx*=.8;ptr.vy*=.8;
    return energy/Math.max(1,N);
  }

  function draw(){
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const paths=COLORS.map(()=>new Path2D());let maxS=0;
    for(let e=0;e<E;e++){
      const a=ea[e],b=eb[e],L=Math.hypot(px[b]-px[a],py[b]-py[a]),s=Math.abs(L-rest[e])/rest[e];
      if(s>1.2)continue;if(s>maxS)maxS=s;
      let c=0;while(c<LIMITS.length&&s>LIMITS[c])c++;
      paths[c].moveTo(px[a],py[a]);paths[c].lineTo(px[b],py[b]);
    }
    ctx.lineWidth=1;
    paths.forEach((p,i)=>{ctx.strokeStyle=COLORS[i];ctx.lineWidth=i>2?1.5:1;ctx.stroke(p);});
    if(frame%6===0)hud.s.textContent=maxS.toFixed(3);
    if(performance.now()-born<2600){ctx.fillStyle='rgba(236,235,230,.55)';for(let k=0;k<N;k+=2)ctx.fillRect(px[k]-.75,py[k]-.75,1.5,1.5);}
  }

  function loop(){
    raf=0;if(!visible)return;
    const en=step();draw();frame++;
    sleeping=en<.0004&&(!ptr.active||performance.now()/1000-ptr.last>2.5)&&false;
    raf=requestAnimationFrame(loop);
  }
  function wake(){if(!raf&&visible&&!reduced)raf=requestAnimationFrame(loop);}

  const host=canvas.parentElement;
  host.addEventListener('pointermove',e=>{
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(ptr.x>-1e3){ptr.vx=x-ptr.x;ptr.vy=y-ptr.y;}
    ptr.x=x;ptr.y=y;ptr.active=true;ptr.last=performance.now()/1000;
    if(frame%3===0){hud.x.textContent=Math.round(x*.2646);hud.y.textContent=Math.round((H-y)*.2646);}
    if(reduced){reducedPoke();}else wake();
  },{passive:true});
  host.addEventListener('pointerleave',()=>{ptr.x=ptr.y=-1e4;ptr.active=false;});
  host.addEventListener('pointerdown',e=>{
    if(e.target.closest('a,button'))return;
    const r=canvas.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top,R=fs*2.6;
    for(let k=0;k<N;k++){const dx=px[k]-cx,dy=py[k]-cy,d=Math.hypot(dx,dy)+.01;if(d<R){const f=(1-d/R)*16;vx[k]+=dx/d*f;vy[k]+=dy/d*f;}}
    wake();if(reduced)reducedPoke();
  });
  let rp=0;
  function reducedPoke(){ // reduced motion: a few settled frames instead of a continuous loop
    if(rp)return;let n=0;const go=()=>{step();draw();if(++n<40)rp=requestAnimationFrame(go);else rp=0;};rp=requestAnimationFrame(go);
  }

  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake();}).observe(canvas);
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const w=canvas.getBoundingClientRect().width;if(Math.abs(w-W)>40){build();if(reduced)draw();else wake();}},200);});
  const start=()=>{build();draw();wake();};
  if(document.fonts&&document.fonts.load)document.fonts.load('700 100px Inter').then(start,start);else start();
}
