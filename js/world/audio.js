import {WIND,ss} from './common.js?v=22';
import {radio} from './radio.js?v=22';
// All the sound: wind, water, birds, cowbells, engines, horns, tyres, thunder and the radio. h gives access to the world.
export function sound(h){
  const {env,player}=h;let ac=null,out=null,wind,windF,motor,water,waterF,rain,rainG,eng,screech,on=false,bellT=0,wT=0,radioI=0,R=null,mus=3,sir=null;
  const N=()=>ac.currentTime;
  function start(){
    ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=1;out.connect(ac.destination);
    const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0),wb=ac.createBuffer(1,len,ac.sampleRate),w=wb.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const r=Math.random()*2-1;last=(last+.02*r)/1.02;d[i]=last*3.5;w[i]=r;}
    const loop=(b,type,f,q,rate=1)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;const l=ac.createBiquadFilter();l.type=type;l.frequency.value=f;l.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(l).connect(g).connect(out);s.start();return [g,l];};
    [wind,windF]=loop(buf,'lowpass',420,.7);[water,waterF]=loop(buf,'bandpass',700,.6,1.7);[rain,rainG]=loop(wb,'highpass',2600,.4);[screech]=loop(wb,'bandpass',1500,7,.9);
    const mk=(types,cut)=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;const g=ac.createGain();g.gain.value=0;const os=types.map(([t,r])=>{const o=ac.createOscillator();o.type=t;o.r=r;o.frequency.value=60*r;o.connect(f);o.start();return o;});f.connect(g).connect(out);return {g,f,os};};
    motor=mk([['sawtooth',1]],300);eng=mk([['sawtooth',1],['square',.5],['triangle',2.01]],500);
    setInterval(()=>{if(!on||document.hidden)return;if(h.map()&&h.map().wild){jungle();return;}env.night>.5?cricket():Math.random()<.5&&chirp();},1700);
    R=radio(ac,out);R.onNext(n=>h.onSong&&h.onSong(n));
  }
  const ev=(g,t,a,p,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
  const tone=(f,t,a,p,d,type='sine',to=0)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+a+d);ev(g,t,a,p,d);o.connect(g).connect(out);o.start(t);o.stop(t+a+d+.05);};
  const burst=(t,d,type,f,p,q=.8,to=0)=>{const n=ac.createBufferSource(),b=ac.createBuffer(1,Math.max(1,ac.sampleRate*d|0),ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,1.6);n.buffer=b;const l=ac.createBiquadFilter();l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+d);const g=ac.createGain();g.gain.value=p;n.connect(l).connect(g).connect(out);n.start(t);};
  function chirp(){const t=N();for(let i=0;i<2+Math.random()*3;i++)tone(2600+Math.random()*900,t+i*.13,.01,.016,.09,'sine',4200+Math.random()*900);}
  function cricket(){const t=N();for(let i=0;i<4;i++)tone(4300,t+i*.06,.005,.006,.03,'triangle');}
  // the rainforest: insects in waves, whistles that slide, frogs after dark, howler monkeys far away
  function jungle(){const t=N(),n=env.night>.5,q=Math.random;for(let i=0;i<(n?9:5);i++)tone(n?3100+i%2*420:5200+q()*300,t+i*(n?.19:.33),.03,n?.008:.005,.12,'triangle');
    if(!n&&q()<.55){const f=900+q()*1700,k=q();if(k<.4)for(let i=0;i<3;i++)tone(f,t+.2+i*.34,.05,.022,.22,'sine',f*(1.5-i*.12));else if(k<.7){tone(f*.7,t+.1,.25,.026,.5,'sine',f*1.25);tone(f*1.25,t+.95,.05,.02,.35,'sine',f*.6);}else for(let i=0;i<7;i++)tone(f*1.3,t+i*.085,.005,.016,.05,'square',f*1.1);}
    if(n)for(let i=0;i<3+q()*4;i++)tone(240+q()*60,t+q()*1.4,.01,.03,.09,'triangle',420+q()*80);if(q()<.045)beast('howl',.22);}
  function beast(k,v=1){if(!live()||v<=.02)return;const t=N(),R0=.92+Math.random()*.16;
    // a voice: a rough tone through a throat that opens and closes
    const voice=(f0,f1,d,p,cut0,cut1,am=0,at=.05)=>{const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter(),m=ac.createOscillator(),mg=ac.createGain(),x=ac.createGain();o.type='sawtooth';o2.type='square';for(const [q,r] of [[o,1],[o2,.503]]){q.frequency.setValueAtTime(f0*R0*r,t+at-.05);q.frequency.exponentialRampToValueAtTime(f1*R0*r,t+d);q.connect(x);}m.type='sawtooth';m.frequency.value=am||20;mg.gain.value=am?.55:0;x.gain.value=.6;m.connect(mg).connect(x.gain);l.type='lowpass';l.Q.value=3;l.frequency.setValueAtTime(cut0,t);l.frequency.linearRampToValueAtTime(cut1,t+d*.35);l.frequency.linearRampToValueAtTime(cut0*.8,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p*v,t+at);g.gain.setValueAtTime(p*v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0001,t+d);x.connect(l).connect(g).connect(out);for(const q of [o,o2,m]){q.start(t);q.stop(t+d+.05);}};
    if(k==='growl'){voice(74,58,1.5,.30,240,520,26,.2);burst(t,1.3,'lowpass',420,.10*v,.7);}else if(k==='roar'){voice(150,70,1.15,.52,520,1500,31,.06);burst(t,.9,'bandpass',900,.24*v,.8,380);}else if(k==='hiss')burst(t,.9,'highpass',3600,.17*v,.5);else if(k==='rattle'){for(let i=0;i<26;i++)burst(t+i*.028,.02,'bandpass',5200,.15*v*Math.sin(i/25*3.1),2);burst(t+.2,.6,'highpass',4200,.08*v,.5);}
    else if(k==='snort'){for(let i=0;i<3;i++)burst(t+i*.17,.10,'bandpass',620*R0,.34*v,1.6,300);voice(190,120,.35,.16,500,900,44);}else if(k==='click')for(let i=0;i<9;i++)burst(t+i*.055+Math.random()*.02,.014,'bandpass',2600+Math.random()*900,.2*v,3);else if(k==='snap'){burst(t,.05,'bandpass',1700,.5*v,1.2);tone(130,t,.002,.35*v,.14,'triangle',52);}
    else if(k==='monkey'){for(let i=0;i<6;i++)tone((1250+Math.random()*300)*R0,t+i*.12,.012,.06*v,.09,'sawtooth',1750);}else if(k==='howl')voice(135,175,3.4,.5,300,620,17,.9);else if(k==='macaw'){for(let i=0;i<2;i++){tone(980*R0,t+i*.42,.02,.055*v,.3,'sawtooth',700);tone(1430*R0,t+i*.42,.02,.04*v,.28,'square',980);}}else if(k==='whistle')tone(1500,t,.05,.07*v,.7,'sine',2500);
    else if(k==='twang'){tone(196,t,.002,.22*v,.22,'triangle',150);burst(t,.10,'bandpass',2400,.12*v,.9);}else if(k==='drop'){tone(74,t,1.3,.30*v,3.4,'sawtooth',61);tone(111,t,1.3,.12*v,3.2,'triangle',92);burst(t,3.6,'lowpass',420,.22*v,.4,200);}else if(k==='shot'){burst(t,.05,'highpass',1800,.75*v,.5);burst(t,.22,'bandpass',620,.85*v,.6,180);tone(150,t,.001,.5*v,.12,'triangle',44);burst(t+.05,.75,'lowpass',900,.20*v,.4,140);}else if(k==='puff'){burst(t,.10,'bandpass',1500,.5*v,.7,500);tone(240,t,.002,.18*v,.08,'sine',90);}else if(k==='heart'){tone(58,t,.01,.34*v,.13,'sine',40);tone(52,t+.2,.01,.26*v,.13,'sine',38);}else if(k==='hurt')voice(230,150,.28,.22,700,1100,0,.02);}
  // everything of a match: shots by their pitch and weight, softer and duller the further away; q is a silencer
  function side(pan,f){if(!pan||!ac.createStereoPanner){f();return;}const o=out,s=ac.createStereoPanner();s.pan.value=pan;s.connect(o);out=s;try{f();}finally{out=o;}setTimeout(()=>s.disconnect(),2600);}
  let shotT=0,shotN=0;
  function gun([p,w],v=1,d=0,pan=0,q=0){if(!live())return;const t=N()+Math.min(.5,d/340),far=ss(8,190,d),k=v*(q?.16:1)*Math.pow(1/(1+d/26),.95);if(k<.012)return;if(t-shotT<.03&&d>30){if(++shotN>2)return;}else{shotT=t;shotN=0;}side(pan,()=>{const r=.96+Math.random()*.08;if(q){burst(t,.07,'bandpass',1900*p*r,.9*k*3,.8,700);tone(210*p,t,.001,.3*k*3,.05,'triangle',80);return;}
    if(d<70)burst(t,.035,'highpass',2300*p*r,1.05*k*(1-far),.5);burst(t,.13+.07*w,'bandpass',(780-440*far)*p*r,1.25*k*w,.55,170*p);tone(165*p*r,t,.001,.85*k*w,.10+.05*w,'triangle',42);burst(t+.03,.5+.5*w,'lowpass',mix_(1300,420,far),.34*k*w,.4,130);if(d<120)burst(t+.16+.1*w,.6,'lowpass',620,.10*k*w,.5,160);});}
  const mix_=(a,b,t)=>a+(b-a)*t;
  function boom(d=0){if(!live())return;const t=N()+Math.min(.6,d/340),k=1/(1+d/34);burst(t,.08,'highpass',900,.7*k,.4);burst(t,.9,'lowpass',620,1.5*k,.5,70);tone(92,t,.002,1.1*k,.55,'sine',28);burst(t+.12,1.8,'lowpass',300,.5*k,.4,60);}
  function click(k,v=1,pan=0){if(!live())return;const t=N();if(k==='step'){side(pan,()=>{burst(t,.06,'lowpass',340,.34*v,.9,150);burst(t+.02,.05,'highpass',2600,.05*v,.5);});return;}if(k==='draw'){burst(t,.04,'bandpass',1900,.16,1.4);burst(t+.09,.05,'bandpass',1200,.2,1.6);tone(320,t+.09,.001,.07,.04,'square',190);}else if(k==='out'){burst(t,.05,'bandpass',1500,.2,1.5);tone(240,t,.001,.08,.05,'square',150);burst(t+.18,.08,'lowpass',700,.18,.8);}else if(k==='in'){burst(t,.04,'bandpass',1300,.26,1.6);tone(200,t,.001,.12,.05,'square',120);burst(t+.13,.05,'bandpass',2200,.24,1.7);tone(420,t+.13,.001,.08,.04,'square',260);}else if(k==='take'){tone(640,t,.002,.07,.06,'sine',880);burst(t,.05,'bandpass',1500,.1,1);}else if(k==='cloth'){burst(t,.16,'bandpass',2600,.09,.5);burst(t+.2,.14,'bandpass',2100,.07,.5);}
    else if(k==='hit'){tone(1050,t,.001,.10,.05,'square',760);burst(t,.03,'highpass',3200,.12);}else if(k==='ping'){tone(1750,t,.001,.13,.18,'sine',1690);tone(2630,t,.001,.07,.14,'sine');burst(t,.03,'highpass',3600,.16);}else if(k==='kill'){tone(523,t,.004,.13,.10,'triangle');tone(784,t+.08,.004,.13,.12,'triangle');tone(1046,t+.16,.004,.11,.26,'triangle');}else if(k==='thwack'){burst(t,.09,'lowpass',900,.55,.8,200);tone(130,t,.001,.35,.09,'triangle',60);}else if(k==='crackh'||k==='crack'){burst(t,.05,'bandpass',2600,.4,1.4);burst(t+.03,.12,'bandpass',1200,.35,1,400);tone(180,t,.001,.3,.1,'triangle',70);}
    else if(k==='whizz'){burst(t,.11,'bandpass',4200,.32*v,3,1700);}else if(k==='tick'){tone(980,t,.001,.09*v,.05,'square',520);burst(t,.03,'bandpass',2400,.12*v,2);}else if(k==='gas'){burst(t,1.6,'highpass',2200,.34*v,.5);}else if(k==='chute'){burst(t,.28,'lowpass',1100,.7,.6,260);burst(t+.12,.5,'bandpass',800,.25,.6);}else if(k==='storm'){burst(t,.5,'highpass',1700,.16,.5);tone(96,t,.02,.12,.3,'sawtooth',70);}else if(k==='thunder'){burst(t,2.8,'lowpass',260,.55*v,.6,48);burst(t+.2,1.1,'lowpass',520,.24*v,.6,90);}
    else if(k==='horn'){for(const [f,o] of [[196,0],[233,.02],[294,.04]])tone(f,t+o,.25,.10,1.5,'sawtooth',f*.985);burst(t,1.7,'lowpass',500,.10,.5);}else if(k==='engine'){for(let i=0;i<2;i++)tone(58+i*3,t,2.5,.16,24,'sawtooth',54+i*3);burst(t,26,'lowpass',240,.12,.5);}}
  function bell(v){const t=N(),f=520+Math.random()*260;for(const [r,a] of [[1,1],[2.76,.5],[5.4,.25]])tone(f*r,t,.004,.05*v*a,.7/r+.3);}
  const live=()=>ac&&on;
  const HORN={car:[[415,523]],bus_zurich:[[277.2],[329.6],[220]],bus_pokhara:[[523],[659],[784],[1047],[784],[1047]],moto:[[520]],bike:null,boat:[[196,247]],cow:null};
  const api={
    get on(){return on;},get station(){return R?R.name:'';},get radio(){return R;},
    toggle(v=!on){on=v;if(on&&!ac)start();if(ac)(on?ac.resume():ac.suspend());h.onToggle(on);},
    frame(dt){if(!live())return;const t=N(),f=player.mode==='fly',v=player.veh||player.host,map=h.map(),ctx=h.ctx(),W=h.weather.W;
      const air=W.roof?.004:f?.1:v&&v.k.type==='balloon'?.05:v?Math.min(.12,player.speed*.0032):.03;
      wind.gain.setTargetAtTime(air+Math.min(.12,WIND.speed*.006),t,.4);windF.frequency.setTargetAtTime(f?900+player.air*20:380+WIND.speed*20+(v?player.speed*16:0),t,.4);
      motor.g.gain.setTargetAtTime(f?player.throttle*.05:0,t,.15);motor.os[0].frequency.setTargetAtTime(60+player.throttle*50,t,.2);
      rain.gain.setTargetAtTime(W.rain*(W.roof?.016:.055),t,.5);
      const S=v&&v.snd;if(S&&v.k.engine){const r=v.k.engine[0]*(1+v.rpm*v.k.engine[1]);for(const o of eng.os)o.frequency.setTargetAtTime(r*o.r,t,.05);eng.f.frequency.setTargetAtTime(300+v.rpm*v.k.engine[2]+v.load*500,t,.06);eng.g.gain.setTargetAtTime(v.k.engine[3]*(.45+v.load*.55),t,.08);}else eng.g.gain.setTargetAtTime(0,t,.1);
      screech.gain.setTargetAtTime(v&&v.slip>.25&&v.grounded&&v.onRoad&&h.snow()<.1?Math.min(.09,v.slip*.06):0,t,.04);
      if((wT-=dt)<0){wT=.5;let wet=0;const px=player.pos.x,pz=player.pos.z;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(map.height(px+Math.cos(a)*18,pz+Math.sin(a)*18)<-.5)wet++;}
        const agl=player.pos.y-map.height(px,pz),fall=map.id==='zurich'?ss(140,20,Math.hypot(px+120,pz-(-860+Math.sin(-120*.004)*45))):map.fallAt?ss(330,30,Math.hypot(px-map.fallAt[0],pz-map.fallAt[1]))*1.5:0;
        water.gain.setTargetAtTime((wet/8*.05+fall*.16)*ss(60,5,agl+fall*40),t,.6);waterF.frequency.setTargetAtTime(500+fall*500+Math.sin(t*.7)*120,t,.4);
        // buskers
        if(ctx.buskers&&(mus-=.5)<0&&R.i<0){mus=2;for(const b of ctx.buskers){const d=Math.hypot(b.x-px,b.z-pz);if(d<48){mus=R.call(b.kind,ss(48,6,d))+2.2+Math.random()*2;break;}}}}
      if(ctx.bells&&(bellT-=dt)<0){bellT=.25;let best=1e9;for(const herd of ctx.bells)for(const c of herd){if(c.off)continue;const d=Math.hypot(c.x-player.pos.x,(c.y||0)-player.pos.y,c.z-player.pos.z);if(d<best)best=d;}
        if(v&&v.k.animal&&player.speed>1)best=Math.min(best,8);if(best<60&&Math.random()<.35)bell(ss(60,6,best));}},
    // steps are barely there: a soft tick on hard ground, a crunch in snow
    step(){if(!live()||R.i>=0)return;const s=h.snow()>.4;burst(N(),.05,s?'highpass':'lowpass',s?1800:420,s?.016:.022);},
    beast,gun,boom,click,
    flap(d=5){if(!live())return;const t=N(),v=.05*Math.max(.1,1-d/14);for(let i=0;i<14;i++)burst(t+i*.055+Math.random()*.03,.04,'bandpass',900+Math.random()*900,v*(1-i/18)*3,.9);},
    // digging, hammering, glass, doors
    block(k,dig){if(!live())return;const t=N(),r=.9+Math.random()*.2;if(k==='dirt'){burst(t,.11,'lowpass',620*r,.3,.7);if(dig)burst(t+.05,.09,'bandpass',1500*r,.1,.8);}else if(k==='wood'){tone(210*r,t,.002,.22,.07,'triangle',120);burst(t,.04,'bandpass',1700*r,.13,1.2);}else if(k==='glass'){for(let i=0;i<(dig?6:2);i++)tone((2300+Math.random()*2600)*r,t+i*.018,.001,.05,.12,'sine');if(dig)burst(t,.16,'highpass',3800,.1);}else if(k==='door'){tone(150*r,t,.01,.07,.18,'sawtooth',95);burst(t+.16,.05,'lowpass',700,.16);}else if(k==='no'){tone(880*r,t,.001,.09,.09,'square',700);burst(t,.05,'highpass',2600,.1);}else{burst(t,.07,'bandpass',900*r,.3,1.4);tone(170*r,t,.002,.13,.05,'square',90);if(dig)burst(t+.05,.12,'lowpass',500,.16);}},
    // two notes going up and down, louder the nearer they are
    siren(v){if(!ac)return;if(!sir){if(!v)return;const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter(),m=ac.createOscillator(),k=ac.createGain();o.type='square';o.frequency.value=505;m.type='square';m.frequency.value=.95;k.gain.value=70;m.connect(k).connect(o.frequency);l.type='lowpass';l.frequency.value=1500;g.gain.value=0;o.connect(l).connect(g).connect(out);o.start();m.start();sir=g;}sir.gain.setTargetAtTime(on?v*v*.045:0,ac.currentTime,.15);},
    alarm(n){if(!live())return;const t=N();for(let i=0;i<Math.min(3,n);i++){tone(740,t+i*.16,.004,.1,.1,'square');tone(988,t+i*.16+.07,.004,.08,.1,'square');}},
    pop(){if(!live())return;const t=N();burst(t,.09,'bandpass',1400,.3,.7);for(let i=0;i<5;i++)tone(1200+Math.random()*1500,t+.05+i*.045,.002,.03,.12,'triangle');},
    pass(){if(live())tone(420,N(),.02,.06,.25,'sawtooth',150);},
    coin(){if(!live())return;const t=N();tone(988,t,.003,.07,.09,'square');tone(1319,t+.07,.003,.07,.28,'square');},
    ring(){if(!live())return;const t=N();for(let i=0;i<2;i++)for(const [f,d] of [[1175,0],[1397,.09],[1760,.18]])tone(f,t+i*.42+d,.004,.05,.16,'triangle');},
    whoosh(){if(live())tone(180,N(),.02,.05,.4,'sine',70);},
    thud(p){if(!live())return;const t=N();tone(120,t,.003,Math.min(.5,p*.05),.16,'sine',46);burst(t,.12,'lowpass',900,Math.min(.35,p*.035));},
    crack(){if(!live())return;const t=N();for(let i=0;i<4;i++)burst(t+i*.05+Math.random()*.03,.05,'bandpass',1200+Math.random()*1200,.22,1.5);burst(t+.5,.3,'lowpass',500,.25);},
    splash(){if(live())burst(N(),.5,'bandpass',900,.3,.6,300);},
    honk(kind,v=1){if(!live())return;v*=1.7;const seq=HORN[kind]===undefined?HORN.car:HORN[kind],t=N();if(!seq){if(kind==='cow'){tone(150,t,.12,.16*v,.9,'sawtooth',118);tone(302,t,.12,.05*v,.8,'triangle',236);}else for(let i=0;i<5;i++)tone(2350,t+i*.055,.002,.05*v,.12,'sine');return;}
      const one=seq.length===1,d=one?.34:kind==='bus_zurich'?.3:.11;seq.forEach((fs,i)=>fs.forEach(f=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=1700;o.type='sawtooth';o.frequency.value=f;const s=t+i*d;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.06*v,s+.02);g.gain.setValueAtTime(.06*v,s+d*.85);g.gain.linearRampToValueAtTime(0,s+d);o.connect(l).connect(g).connect(out);o.start(s);o.stop(s+d+.02);}));},
    thunder(dist){if(!live())return;const t=N()+dist/343,p=Math.min(.7,130/dist+.16);burst(t,.25,'lowpass',2200,p*.7*ss(700,150,dist));burst(t+.05,3.4,'lowpass',190,p*1.5,.4,60);burst(t+.6,2.6,'lowpass',120,p,.4,50);},
    chime(k=0){if(!live())return;const t=N();[0,4,7,12].forEach((n,i)=>tone(523.25*Math.pow(2,(n+k)/12),t+i*.075,.005,.07,.7,'triangle'));},
    tick(){if(live())tone(1760,N(),.001,.014,.05,'triangle');},
    beep(hi){if(live())tone(hi?1046:523,N(),.005,.09,hi?.5:.18,'triangle');},
    stamp(){if(!live())return;const t=N();burst(t,.09,'lowpass',420,.6);tone(92,t,.002,.35,.12,'sine',50);},
    shutter(){if(!live())return;const t=N();burst(t,.03,'highpass',2500,.22);burst(t+.09,.04,'highpass',1800,.18);},
    bang(d=100){if(!live())return;const t=N()+d/343,p=Math.min(.32,26/d);tone(150,t,.002,p,.3,'sine',38);burst(t,.9,'lowpass',900,p*.9,.5,160);burst(t+.25,.8,'highpass',4200,p*.12);},
    // radio: one press goes to the next song, after the last comes silence
    tune(i,at=0){if(!ac)return '';radioI=i===undefined?radioI:i;if(radioI>=R.n||radioI<0){R.stop();return '';}R.play(radioI,at);return R.name;},
    nextStation(){if(!live())return null;radioI=R.i<0?(radioI>=R.n?0:radioI):R.i+1;const n=api.tune(radioI);if(!n)radioI=99;return n;},
    radioOn(){if(live()&&R.i<0&&radioI<R.n)return api.tune(radioI);return '';},radioOff(){if(R){if(R.i>=0)radioI=R.i;R.stop();}},
    ownSongs(l){if(!live())return 0;return R.files(l);}
  };
  return api;
}
