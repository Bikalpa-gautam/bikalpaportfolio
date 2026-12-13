// Single-mode footbridge under a harmonic walking force (steady state).
export function mount(reduced){
  const cv=document.getElementById('bridge-canvas'),c=cv.getContext('2d');
  const pace=document.getElementById('pace'),po=document.getElementById('pace-out'),z=document.getElementById('zeta'),zo=document.getElementById('zeta-out');
  const f1=2.0,L=12.2,step=.75;
  let W=0,H=0,dpr=1,t=0,last=0,visible=false,raf=0,walker=0,dragging=false;
  const daf=(r,zeta)=>1/Math.sqrt((1-r*r)**2+(2*zeta*r)**2);
  function size(){const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;}
  function draw(){
    const fp=+pace.value,zeta=z.value/100,r=fp/f1,D=daf(r,zeta),phi=Math.atan2(2*zeta*r,1-r*r);
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    const S=Math.min(1,W/900);
    // sky lines
    c.strokeStyle='rgba(22,24,27,.06)';for(let x=0;x<W;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
    // bridge
    const x0=W*.07,x1=W*.93,yb=H*.38,A=Math.min(H*.16,(H*.16)*Math.tanh(D*1.6/(H*.16)*H*.01)),amp=A*Math.sin(2*Math.PI*fp*t-phi);
    const yAt=s=>yb+amp*Math.sin(Math.PI*s);
    // abutments + water
    c.fillStyle='#d9d4c6';c.fillRect(x0-50,yb+6,56,H*.2);c.fillRect(x1-6,yb+6,56,H*.2);
    c.fillStyle='rgba(47,123,255,.12)';c.fillRect(x0+6,yb+H*.15,x1-x0-12,H*.07);
    // envelope
    c.strokeStyle='rgba(217,99,59,.25)';c.setLineDash([4,5]);
    for(const sg of [1,-1]){c.beginPath();for(let i=0;i<=60;i++){const s=i/60,x=x0+(x1-x0)*s,y=yb+sg*A*Math.sin(Math.PI*s);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
    c.setLineDash([]);
    // deck with stress-ish colour
    c.lineWidth=9*Math.max(.6,S);c.lineCap='round';
    for(let i=0;i<40;i++){const s0=i/40,s1=(i+1)/40,k=Math.abs(amp)/Math.max(1,H*.16)*Math.sin(Math.PI*(s0+s1)/2);
      c.strokeStyle=`hsl(${210-k*200},${50+k*40}%,${28+k*25}%)`;c.beginPath();c.moveTo(x0+(x1-x0)*s0,yAt(s0));c.lineTo(x0+(x1-x0)*s1,yAt(s1));c.stroke();}
    // handrail posts
    c.lineWidth=1.5;c.strokeStyle='rgba(22,24,27,.5)';
    for(let i=0;i<=24;i++){const s=i/24,x=x0+(x1-x0)*s,y=yAt(s);c.beginPath();c.moveTo(x,y-5);c.lineTo(x,y-26*Math.max(.7,S));c.stroke();}
    c.beginPath();for(let i=0;i<=60;i++){const s=i/60;c.lineTo(x0+(x1-x0)*s,yAt(s)-26*Math.max(.7,S));}c.stroke();
    // walker
    const s=walker,wx=x0+(x1-x0)*s,wy=yAt(s)-6,ph=2*Math.PI*fp*t,legs=Math.sin(ph/2)*9*Math.max(.7,S),hs=Math.max(.7,S);
    c.strokeStyle='#d9633b';c.fillStyle='#d9633b';c.lineWidth=4*hs;
    c.beginPath();c.moveTo(wx,wy-26*hs);c.lineTo(wx-legs,wy);c.moveTo(wx,wy-26*hs);c.lineTo(wx+legs,wy);c.moveTo(wx,wy-26*hs);c.lineTo(wx,wy-50*hs);c.stroke();
    c.beginPath();c.arc(wx,wy-58*hs,8*hs,0,7);c.fill();
    // labels
    c.fillStyle='#1d2230';c.font='italic 400 20px "Instrument Serif",Georgia,serif';
    c.fillText(`L = ${L} m   f₁ = ${f1.toFixed(1)} Hz   ζ = ${(zeta*100).toFixed(1)} %`,x0,H*.08);
    const nar=W<600,dy=nar?H*.07:0;c.textAlign='right';c.fillText('Dynamic amplification',x1,H*.08+dy);c.textAlign='left';
    c.font='400 '+Math.round(46*Math.max(.7,S))+'px "Instrument Serif",Georgia,serif';c.fillStyle=D>8?'#d9633b':'#1d2230';c.textAlign='right';c.fillText('×'+D.toFixed(1),x1,H*.08+dy+38*Math.max(.7,S));c.textAlign='left';
    // DAF curve
    const gx=x0,gw=x1-x0,gy=H*.95,gh=H*.3,fmin=1.2,fmax=2.8,dmax=Math.min(60,daf(1,zeta)*1.08);
    const X=f=>gx+(f-fmin)/(fmax-fmin)*gw,Y=d=>gy-Math.min(1,d/dmax)*gh;
    c.fillStyle='rgba(255,225,77,.25)';c.fillRect(X(1.6),gy-gh,X(2.4)-X(1.6),gh);
    c.fillStyle='rgba(22,24,27,.62)';c.font='italic 400 19px "Instrument Serif",Georgia,serif';c.fillText('Typical walking, 1.6–2.4 Hz',X(1.6)+8,gy-gh+22);
    c.strokeStyle='rgba(22,24,27,.3)';c.lineWidth=1;c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+gw,gy);c.stroke();
    for(let f=1.2;f<=2.81;f+=nar?.8:.4){c.fillText(f.toFixed(1)+' Hz',X(f)-16,gy+20);}
    c.strokeStyle='#1d2230';c.lineWidth=2;c.beginPath();for(let i=0;i<=300;i++){const f=fmin+(fmax-fmin)*i/300;const y=Y(daf(f/f1,zeta));i?c.lineTo(X(f),y):c.moveTo(X(f),y);}c.stroke();
    c.fillStyle='#d9633b';c.beginPath();c.arc(X(fp),Y(D),7,0,7);c.fill();
    c.strokeStyle='rgba(217,99,59,.5)';c.setLineDash([3,4]);c.beginPath();c.moveTo(X(fp),Y(D));c.lineTo(X(fp),gy);c.stroke();c.setLineDash([]);
  }
  function loop(now){
    raf=0;if(!visible)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
    t+=dt;if(!dragging)walker=(walker+dt*step*(+pace.value)/L)%1;
    draw();raf=requestAnimationFrame(loop);
  }
  function wake(){if(reduced){draw();return;}if(!raf&&visible){last=0;raf=requestAnimationFrame(loop);}}
  // drag on the curve sets the pace
  const setFromX=e=>{const r=cv.getBoundingClientRect(),x0=r.width*.07,x1=r.width*.93,f=1.2+(e.clientX-r.left-x0)/(x1-x0)*1.6;pace.value=Math.max(1.2,Math.min(2.8,f));pace.dispatchEvent(new Event('input'));};
  cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();if(e.clientY-r.top>r.height*.55){dragging=true;cv.setPointerCapture(e.pointerId);setFromX(e);}});
  cv.addEventListener('pointermove',e=>{if(dragging)setFromX(e);});
  cv.addEventListener('pointerup',()=>{dragging=false;});
  pace.addEventListener('input',()=>{po.textContent=(+pace.value).toFixed(2)+' Hz';wake();});
  z.addEventListener('input',()=>{zo.textContent=(+z.value).toFixed(1)+'%';wake();});
  size();addEventListener('resize',()=>{size();draw();});
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake();}).observe(cv);
  draw();
}
