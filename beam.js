// Euler–Bernoulli simply supported beam. Inputs in SI, downward positive.
export function displacement(x,L,a,force,EI=8e6){
  const left=x<=a;
  const s=left?x:L-x, d=left?L-a:a;
  return force*d*s*(L*L-d*d-s*s)/(6*EI*L);
}
export function mountBeam(){
  const get=id=>document.getElementById(id);
  const span=get('span'),load=get('load'),position=get('position'),diagram=get('diagram');
  let frame=0,grab=null;
  function update(){
    const L=+span.value, P=+load.value, a=L*(position.value/100);
    const mm=x=>1000*displacement(x,L,a,P);
    const label=(el,value)=>get(el).textContent=value;
    // Use the same visual multiplier across all positions for a given span and load.
    const amplification=Math.min(5,61/(1000*P*L**3/(48*8e6)));
    const y=x=>162+amplification*mm(x);
    const points=[];
    for(let i=0;i<=100;i++)points.push((48+6.24*i)+','+y(L*i/100).toFixed(3));
    get('curve').setAttribute('d','M'+points.join('L'));
    get('walker').setAttribute('transform','translate('+(48+624*a/L)+' '+y(a)+')');
    label('pos-out',a.toFixed(2)+' m');
    label('load-out',P+' N');label('force',P+' N');
    label('span-out',L.toFixed(1)+' m');label('dimension',L.toFixed(1)+' m');
    label('deflection',Math.max(0,mm(a)).toFixed(2)+' mm');
    position.setAttribute('aria-valuetext',a.toFixed(2)+' metres from A');
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;
    get('walk').textContent='Walk across';
  }
  for(let input of [position,span,load])input.oninput=()=>{stop();update()};
  get('reset').onclick=()=>{
    stop();
    for(let input of [position,span,load])input.value=input.defaultValue;
    update();
  };
  get('walk').onclick=()=>{
    if(frame){stop();return}
    get('walk').textContent='Stop walking';
    let start=performance.now();
    function walk(now){
      const t=Math.max(0,Math.min(1,(now-start)/6000));
      position.value=100*t;
      update();
      if(t<1)frame=requestAnimationFrame(walk);
      else stop();
    }
    frame=requestAnimationFrame(walk);
  };
  function move(e){
    if(e.pointerId!==grab)return;
    const r=diagram.getBoundingClientRect();
    position.value=100*((e.clientX-r.left)*720/r.width-48)/624;
    update();
  }
  diagram.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    stop();grab=e.pointerId;diagram.setPointerCapture(grab);move(e);
  };
  diagram.onpointermove=move;
  diagram.onlostpointercapture=()=>grab=null;
  const resetMotion=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',resetMotion);
  update();
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',resetMotion)};

}
