// Perspective table-tennis rally. Each shot crosses the net, bounces once
// with reduced vertical speed, and reaches the opposite paddle.
export function heightAt(t){
  const g=4.15,b=.72,h=.205,v=g*b/2-h/b;
  if(t<b)return h+v*t-g*t*t/2;
  return (g*b-v)*.79*(t-b)-g*(t-b)**2/2;
}
export function rally({canvas,controls,$,readings,ui}){
  const {rect,line,circle,face,sky,c}=ui;
  controls.innerHTML=`<h3>First to five</h3><p>Table tennis is one of my favourite ways to take a break. See if you can get past Pico.</p>
    <div class="choices"><button aria-pressed="true">Friendly</button><button aria-pressed="false">Fast</button></div>
    <p>Move left or right with your finger, mouse or arrow keys. Catch the ball near the edge of your paddle to send it wide.</p>
    <div class="game-actions"><button class="primary" id="serve">Serve</button><button id="restart">Reset</button></div>
    <p id="point" role="status">Your serve. Press Space or tap the table.</p>`;
  readings.innerHTML='<div>You<strong>0</strong></div><div>Rally<strong>0</strong></div><div>Pico<strong>0</strong></div>';
  const [left,count,right]=readings.querySelectorAll('strong');
  let me=0,robot=0,x=0,from=0,to=0,t=0,direction=1,playing=false,held=0,hits=0,score=[0,0],speed=0,fast=0,lost=false,aim=0,streak=[];
  const serve=$('#serve'),prompt=$('#point');
  const say=message=>prompt.textContent=message;
  const over=()=>Math.max(...score)>=5;
  const tone=notes=>document.dispatchEvent(new CustomEvent('tones',{detail:notes}));
  function reset(){
    playing=lost=false;hits=0;t=0;me=robot=0;streak=[];score=[0,0];
    left.textContent=right.textContent=count.textContent='0';
    serve.textContent='Serve';say('Your serve. Press Space or tap the table.');
  }
  $('#restart').onclick=reset;
  const modes=[...$('.choices').children];
  modes.forEach((el,i)=>el.onclick=()=>{fast=i;reset();modes.forEach(b=>b.setAttribute('aria-pressed',el===b))});
  function shot(a,b,sign){
    t=0;from=a;to=Math.max(-.92,Math.min(.92,b));direction=sign;
    speed=(fast?1.46:1.03)+Math.min(.8,hits*.052);
    const drift=Math.min(.46,.14+hits*.034);
    aim=sign===1?to+(Math.random()-.5)*drift:0;
    streak=[];tone([sign===1?440:349]);
  }
  function pause(){
    held=0;
    if(playing){playing=false;serve.textContent='Resume';say('Paused. Your rally is safe.')}
  }
  function toggle(){
    if(playing){pause();return}
    if(over())reset();
    if(serve.textContent!=='Resume'){hits=0;lost=false;shot(me,-me*.75,1);count.textContent='0'}
    playing=true;serve.textContent='Pause';say('Keep your eye on the bounce.');
    canvas.focus({preventScroll:true});
  }
  serve.onclick=toggle;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Table tennis. Space to serve or pause. Move with the left and right arrows.');
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return;
    const r=canvas.getBoundingClientRect();
    me=Math.max(-1,Math.min(1,((e.clientX-r.x)/r.width-.5)*480/191));
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove(e);
    if(!playing)toggle();
  };
  canvas.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight',' '].includes(e.key)){
      e.preventDefault();
      if(e.key===' '){if(!e.repeat)toggle()}
      else held=e.key==='ArrowLeft'?-1:1;
    }
  };
  canvas.onkeyup=()=>held=0;
  canvas.onblur=pause;
  // Keep focus on the table when the pause button is pressed with a mouse.
  serve.onpointerdown=e=>{if(playing)e.preventDefault()};
  function point(winner){
    score[winner]++;left.textContent=score[0];right.textContent=score[1];
    playing=false;lost=true;
    say(over()?(winner?'Pico wins. One more game?':'You beat Pico!'):(winner?'Point to Pico. Try to line up earlier.':'Your point! Nice angle.'));
    serve.textContent=over()?'Play again':'Serve';
    tone(winner?[330,220]:[440,587,784]);
  }
  const d=z=>1/(1+z*.96);
  const pos=(x,z,h=0)=>[240+191*x*d(z),258-(315*z+190*h)*d(z)];
  function paddle(x,z,h,colour){
    const [a,b]=pos(x,z,h),r=Math.round(22*d(z));
    line(a,b,a+9*d(z),b+37*d(z),'#f5b768',6);
    circle(a,b,r+2,'#12233f');circle(a,b,r,colour);
    line(a-r*.7,b-r*.3,a-r*.4,b-r*.7,'#ffbb8d',2);
  }
  function draw(dt){
    me=Math.max(-1,Math.min(1,me+held*dt*2.7));
    if(playing){
      const prev=t;
      t=Math.min(1,t+dt*speed);
      x=from+(to-from)*t;
      if(prev<.72&&t>=.72)tone([650]);
      const step=dt*(fast?1.64:1.18);
      if(direction<0||t>.17)robot+=Math.max(-step,Math.min(step,aim-robot));
      if(t>=1){
        const diff=x-(direction===1?robot:me);
        if(Math.abs(diff)>(direction===1?.208:.22))point(direction===1?0:1);
        else{
          hits++;count.textContent=hits;
          if(direction===1)shot(x,(Math.random()>.5?1:-1)*(.26+Math.random()*.61),-1);
          else shot(x,diff*5-x*.86,1);
        }
      }
    }
    sky(['#142141','#685185','#f09576','#21345d']);
    circle(369,53,23,'#ffda94');
    for(let i=0;i<32;i++){
      const y=48+i*31%55;
      rect(i*16,y,17,155,'#312e56');
      for(let j=0;j<10;j++)rect(i*16+3+(j%2)*6,y+4+Math.floor(j/2)*7,4,3,(i+j)%3?'#605383':'#e69073');
    }
    rect(0,129,480,171,'#1c264b');rect(0,130,480,3,'#8895be');
    for(let i=0;i<8;i++)line(240,130,-500+i*210,300,'#303c67');
    const px=240+robot*97;
    rect(px-20,69,40,43,'#f5442e');rect(px-24,44,48,36,'#131d36');rect(px-21,41,42,36,'#ff533a');
    rect(px-18,49,36,21,'#15263b');rect(px-10,53,4,12,'#d3fff4');rect(px+7,53,4,12,'#d3fff4');
    rect(px-1,31,2,10,'#100e2b');circle(px,31,4,'#ff653f');
    face([[49,258],[431,258],[431,269],[49,269]],'#112136');
    face([pos(-1,0),pos(1,0),pos(1,1),pos(-1,1)],'#21868a');
    face([pos(-1,0),pos(1,0),pos(1,.5),pos(-1,.5)],'#259d98');
    for(const a of [-1,0,1])line(...pos(a,0),...pos(a,1),'#d0f7df',2);
    for(const z of [0,1])line(...pos(-1,z),...pos(1,z),'#d0f7df',2);
    paddle(robot,1,.206,'#ff5631');
    const [nx,ny]=pos(1.04,.5);
    rect(480-nx,ny-23,2*nx-480,23,'#062444a0');
    for(let a=480-nx;a<nx;a+=5)rect(a,ny-23,1,23,'#152e51');
    for(let a=ny-22;a<ny;a+=4)rect(480-nx,a,2*nx-480,1,'#152e51');
    rect(480-nx,ny-24,2*nx-480,3,'#ffeeca');
    const ready=!playing&&serve.textContent!=='Resume';
    const z=ready?0:direction===1?t:1-t;
    const [a,b]=pos(ready?me:x,z,ready?.41:heightAt(t));
    const r=Math.round(8*d(z));
    rect(a-r,pos(0,z)[1],r*2,3,'#06394a99');
    paddle(me,0,.2,'#f33b2b');
    if(!ready&&playing){
      streak.unshift([a,b]);streak=streak.slice(0,6);
      streak.forEach(([u,v],i)=>circle(u,v,Math.max(1,r-i),'#ffde782e'));
    }
    if(!lost){circle(a,b,r+1,'#bb5221');circle(a,b,r,'#ffe454');circle(a-1,b-2,2,'white')}
  }
  return {draw,pause};
}
