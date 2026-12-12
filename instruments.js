// Small experiments tied to the illustrations and to the measured lab data.
export function reader(frame,img){
  const control=document.createElement('div');
  control.className='inspect';
  control.innerHTML='<button aria-pressed="false">Magnify ×2</button><span>Drag to inspect a detail</span>';
  const b=control.querySelector('button');
  frame.after(control);
  let active=false;
  function change(on){
    active=on;
    frame.classList.toggle('magnified',on);
    b.textContent=on?'Fit drawing':'Magnify ×2';
    b.setAttribute('aria-pressed',on);
    img.style.transformOrigin='50% 50%';
  }
  function position(e){
    const r=frame.getBoundingClientRect(),pct=n=>Math.min(100,Math.max(0,n*100))+'%';
    img.style.transformOrigin=pct((e.clientX-r.left)/r.width)+' '+pct((e.clientY-r.top)/r.height);
  }
  b.onclick=()=>change(!active);
  frame.onpointerdown=e=>{
    if(!e.isPrimary)return;
    if(!active)change(true);
    frame.setPointerCapture(e.pointerId);position(e);
  };
  frame.onpointermove=e=>{if(active)position(e)};
  return ()=>change(false);
}
export function soil(node){
  node.className='mix experiment-box';
  node.innerHTML=`<h3>How much water?</h3><p>We started each test with 30 g of dry soil. Choose one of the three tests or compare the means.</p>
    <div class="gallery"><button>Trial 1</button><button>Trial 2</button><button>Trial 3</button><button>Mean</button></div>
    <div class="bars-soil"></div><div class="bars-soil"></div><small>SHMP is sodium hexametaphosphate. Bars show added liquid in grams and as a share of dry soil mass.</small>`;
  const values=[[7,5,5,17/3],[4,2,3,3]],buttons=Array.from(node.querySelectorAll('button'));
  function update(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    node.querySelectorAll('.bars-soil').forEach((bar,j)=>{
      const v=values[j][i];
      bar.innerHTML=`<strong>${j?'With':'Without'} SHMP</strong><output>${v.toFixed(1)} g · ${(v/30*100).toFixed(1)}%</output><div><i style="width:${v/7*100}%"></i></div>`;
    });
  }
  buttons.forEach((b,j)=>b.onclick=()=>update(j));update(3);
}
export function surrogate(node){
  node.className='experiment-box';
  node.innerHTML=`<h3>What if the training data stop early?</h3><p>Move the last sample to the right. A quadratic fit can look convincing until you see the far end of the curve.</p>
    <canvas width="800" height="315" role="img" aria-label="A curved response and a fitted quadratic with six training points"></canvas>
    <label>Last sample <output></output><input type="range" value=".58" min=".25" max="1" step=".01" aria-label="Last training sample"></label>
    <small>Illustration with a made-up response y = x + 3x⁵. The solid line is the response. The dashed line is the fit. This is a one-input example of extrapolation.</small>`;
  const c=node.querySelector('canvas').getContext('2d'),slider=node.querySelector('input'),out=node.querySelector('output');
  function plot(){
    const v=+slider.value,f=x=>x+3*x**5;
    // Orthogonal basis on six equally spaced points, rescaled to [0,v].
    const xs=Array.from({length:6},(_,i)=>v*i/5);
    const basis=[()=>1,x=>x/v-.5,x=>(x/v-.5)**2-7/60];
    const coeff=basis.map(g=>xs.reduce((s,x)=>s+g(x)*f(x),0)/xs.reduce((s,x)=>s+g(x)**2,0));
    const fit=x=>basis.reduce((s,g,i)=>s+coeff[i]*g(x),0);
    out.value=Math.round(v*100)+'% · end error '+Math.round(Math.abs(f(1)-fit(1))/4*100)+'%';
    const u=x=>24+744*x,w=y=>292-65*y;
    c.fillStyle='#102139';c.fillRect(0,0,800,315);c.fillStyle='#24516a';c.fillRect(24,15,744*v,277);
    for(const [fn,color] of [[f,'#f9d37e'],[fit,'#e1f9ff']]){
      c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.setLineDash(fn===fit?[10,8]:[]);
      for(let i=0;i<=150;i++)c.lineTo(u(i/150),w(fn(i/150)));
      c.stroke();
    }
    for(const x of xs){c.fillStyle='#ff7650';c.beginPath();c.arc(u(x),w(f(x)),7,0,Math.PI*2);c.fill()}
  }
  slider.oninput=plot;plot();
}
