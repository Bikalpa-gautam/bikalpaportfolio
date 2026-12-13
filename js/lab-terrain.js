// El Uvito 2024 relief (160 × 89, 8-bit between 1883.69 and 2810.54 m) with a bathtub water level.
const COLS=160,ROWS=89,ZMIN=1883.69,ZMAX=2810.54;
const PAL=[[18,101,112],[38,127,115],[68,166,111],[121,191,107],[160,207,112],[211,223,130],[243,220,137],[255,196,118],[255,155,100],[239,114,85],[206,87,77],[160,70,70]];
export async function mount(reduced){
  const cv=document.getElementById('terrain-canvas'),c=cv.getContext('2d');
  const wl=document.getElementById('wl'),wlo=document.getElementById('wl-out'),ex=document.getElementById('ex'),exo=document.getElementById('ex-out');
  wl.max=2400;
  const [bytes,ov]=await Promise.all([fetch('assets/terrain.bin').then(r=>r.arrayBuffer()),fetch('assets/uvito.json').then(r=>r.json()).catch(()=>null)]);
  const g=new Uint8Array(bytes);if(g.length!==COLS*ROWS)throw Error('terrain size');
  const z=(x,y)=>g[Math.min(ROWS-1,Math.max(0,y|0))*COLS+Math.min(COLS-1,Math.max(0,x|0))];
  const zb=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;return z(x0,y0)*(1-fx)*(1-fy)+z(x0+1,y0)*fx*(1-fy)+z(x0,y0+1)*(1-fx)*fy+z(x0+1,y0+1)*fx*fy;};
  const toM=v=>ZMIN+v/255*(ZMAX-ZMIN),fromM=m=>(m-ZMIN)/(ZMAX-ZMIN)*255;
  // per-cell colour bucket (elevation band × hillshade)
  const NC=(COLS-1)*(ROWS-1),band=new Uint8Array(NC),shade=new Uint8Array(NC),mean=new Float32Array(NC);
  for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++){
    const i=y*(COLS-1)+x,a=z(x,y),b=z(x+1,y),d=z(x,y+1),e=z(x+1,y+1);
    mean[i]=(a+b+d+e)/4;band[i]=Math.min(PAL.length-1,Math.floor(mean[i]/256*PAL.length*1.25));
    const sx=(b+e-a-d)/2,sy=(d+e-a-b)/2,l=(-sx*.7-sy*.7)*.06+.5;shade[i]=Math.max(0,Math.min(5,Math.round(l*5)));
  }
  const fills=[];for(const p of PAL)for(let s=0;s<6;s++){const k=.62+s*.12;fills.push(`rgb(${p.map(v=>Math.min(255,v*k|0))})`);}
  const WATER=Array.from({length:6},(_,i)=>`rgba(${30+i*8},${110+i*14},${215+i*6},.92)`);
  let theta=-.55,pitch=.98,W=0,H=0,dpr=1,year='2021',order=null,orderTheta=NaN,visible=false,auto=!reduced,raf=0;
  function size(){const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;}
  function draw(){
    const ct=Math.cos(theta),st=Math.sin(theta),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const scale=Math.min(W/150,H/95)*(W<600?.86:1.02),hs=.17*(+ex.value),level=fromM(+wl.value);
    const P=(x,y,h)=>{const dx=x-79.5,dy=y-44,X=dx*ct-dy*st,D=dx*st+dy*ct;return[W/2+X*scale,H*.56+D*scale*sp-h*hs*scale*cp,D];};
    if(theta!==orderTheta){
      const depth=new Float32Array(NC);order=new Uint32Array(NC);
      for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++){const i=y*(COLS-1)+x;depth[i]=(x+.5-79.5)*st+(y+.5-44)*ct;order[i]=i;}
      order.sort((a,b)=>depth[a]-depth[b]);orderTheta=theta;
    }
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    // fill cells in back-to-front order, batching consecutive cells that share a colour
    let cur=-1,path=null;
    const flush=()=>{if(path){const col=cur>=1000?WATER[cur-1000]:fills[cur];c.fillStyle=col;c.strokeStyle=col;c.lineWidth=.7;c.fill(path);c.stroke(path);}};
    for(let n=0;n<NC;n++){
      const i=order[n],x=i%(COLS-1),y=(i/(COLS-1))|0;
      const wet=mean[i]<level,key=wet?1000+Math.min(5,Math.floor((level-mean[i])/6)):band[i]*6+shade[i];
      if(key!==cur){flush();cur=key;path=new Path2D();}
      const h=v=>wet?level:v;
      const a=P(x,y,h(z(x,y))),b=P(x+1,y,h(z(x+1,y))),d=P(x+1,y+1,h(z(x+1,y+1))),e=P(x,y+1,h(z(x,y+1)));
      path.moveTo(a[0],a[1]);path.lineTo(b[0],b[1]);path.lineTo(d[0],d[1]);path.lineTo(e[0],e[1]);path.closePath();
    }
    flush();
    if(ov){
      c.strokeStyle='rgba(127,211,255,.95)';c.lineWidth=1.6;
      for(const line of ov.rivers){c.beginPath();line.forEach(([x,y],k)=>{const p=P(x,y,zb(x,y)+1);k?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);});c.stroke();}
      if(year!=='none'&&ov.pins[year]){c.fillStyle='#d9633b';c.strokeStyle='#1d2230';c.lineWidth=.8;
        for(const [x,y] of ov.pins[year]){const p=P(x,y,zb(x,y)+2),s=Math.max(2.2,scale*.5);c.fillRect(p[0]-s/2,p[1]-s,s,s);c.strokeRect(p[0]-s/2,p[1]-s,s,s);}}
    }
    // compass + readouts
    const cx=W-48,cy=46;c.strokeStyle='#1d2230';c.lineWidth=1.2;c.beginPath();c.arc(cx,cy,22,0,7);c.stroke();
    const nx=-st,ny=-ct*sp;const nl=Math.hypot(nx,ny)||1;c.fillStyle='#d9633b';c.beginPath();c.moveTo(cx+nx/nl*18,cy+ny/nl*18);c.lineTo(cx-ny/nl*5,cy+nx/nl*5);c.lineTo(cx+ny/nl*5,cy-nx/nl*5);c.fill();
    c.fillStyle='#1d2230';c.font='italic 400 20px "Instrument Serif",Georgia,serif';c.fillText('N',cx+nx/nl*32-5,cy+ny/nl*32+6);
    c.font='italic 400 21px "Instrument Serif",Georgia,serif';c.fillText('El Uvito, Medellín, 2024 terrain',20,30);
    const wetCount=mean.reduce((s,m)=>s+(m<level),0);
    c.fillText(`Below ${Math.round(+wl.value)} m: ${(wetCount/NC*100).toFixed(1)} % of cells`,20,56);
    if(year!=='none'&&ov)c.fillText(`${ov.pins[year].length} buildings detected in ${year}`,20,82);
  }
  let queued=false;const req=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw();});}};
  function spin(){raf=0;if(!visible||!auto)return;theta+=.0035;draw();raf=requestAnimationFrame(spin);}
  let drag=null;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,t:theta,p:pitch};auto=false;cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(!drag)return;theta=drag.t+(e.clientX-drag.x)*.008;pitch=Math.max(.55,Math.min(1.35,drag.p-(e.clientY-drag.y)*.004));req();});
  cv.addEventListener('pointerup',()=>{drag=null;});
  wl.addEventListener('input',()=>{wlo.textContent=Math.round(+wl.value).toLocaleString('en').replace(',',' ')+' m';req();});
  ex.addEventListener('input',()=>{exo.textContent=(+ex.value).toFixed(1)+'×';req();});
  document.querySelectorAll('#terrain-lab [data-year]').forEach(b=>b.addEventListener('click',()=>{year=b.dataset.year;document.querySelectorAll('#terrain-lab [data-year]').forEach(x=>x.classList.toggle('on',x===b));req();}));
  size();addEventListener('resize',()=>{size();req();});
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&auto&&!raf)raf=requestAnimationFrame(spin);}).observe(cv);
  draw();
}
