// Five stations, all made up on the spot: each has its own tempo, scale, instruments and habits. No recordings.
const hz=n=>440*Math.pow(2,(n-69)/12);
export const STATIONS=['Phewa FM','Limmat FM','Alphorn','Nachtbus','Sarangkot Sound'];
export function radio(ac,out){
  const bus=ac.createGain();bus.gain.value=0;const comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3.5;bus.connect(comp).connect(out);
  const wet=ac.createGain();wet.gain.value=.5;const cv=ac.createConvolver(),len=ac.sampleRate*2.6|0,ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8);}cv.buffer=ir;wet.connect(cv).connect(bus);
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const env=(t,a,p,d,s=0)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(Math.max(.0001,s||.0001),t+a+d);return g;};
  const send=(g,w)=>{g.connect(bus);if(w){const s=ac.createGain();s.gain.value=w;g.connect(s).connect(wet);}};
  const osc=(type,f,t,e,to)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start(t);o.stop(e);return o;};
  const noise=(t,d,type,f,q,p,w=0)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=env(t,.002,p,d);s.connect(b).connect(g);send(g,w);s.start(t,Math.random()*.8);s.stop(t+d+.05);};
  const kick=(t,p=.5,f=130)=>{const g=env(t,.002,p,.24),o=osc('sine',f,t,t+.32,g);o.frequency.exponentialRampToValueAtTime(44,t+.11);send(g,0);};
  const snare=(t,p=.2)=>{noise(t,.15,'bandpass',1900,.7,p,.25);const g=env(t,.002,p*.6,.1);osc('triangle',190,t,t+.14,g);send(g,.1);};
  const hat=(t,p=.06,d=.04)=>noise(t,d,'highpass',7600,.7,p);
  // the two heads of a madal
  const ghin=(t,p=.42)=>{const g=env(t,.003,p,.34),o=osc('sine',128,t,t+.4,g);o.frequency.exponentialRampToValueAtTime(84,t+.16);send(g,.12);};
  const tin=(t,p=.2)=>{const g=env(t,.002,p,.17);osc('sine',372,t,t+.2,g);osc('sine',742,t,t+.2,g);send(g,.15);noise(t,.02,'bandpass',2600,1,p*.6);};
  const pluck=(n,t,d,p,type='triangle',cut=2400,w=.25)=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(cut*.25,t+d);const g=env(t,.004,p,d);osc(type,hz(n),t,t+d+.05,f);f.connect(g);send(g,w);};
  const keys=(n,t,d,p)=>{const g=env(t,.006,p,d),m=ac.createGain();m.gain.setValueAtTime(hz(n)*1.4,t);m.gain.exponentialRampToValueAtTime(hz(n)*.05,t+d*.6);const c=osc('sine',hz(n),t,t+d+.05,g);osc('sine',hz(n)*2,t,t+d+.05,m);m.connect(c.frequency);send(g,.3);};
  const pad=(ns,t,d,p,cut=900)=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+d*.3);g.gain.linearRampToValueAtTime(0,t+d*1.05);f.connect(g);for(const n of ns)for(const c of [-7,6]){const o=osc('sawtooth',hz(n),t,t+d*1.06,f);o.detune.value=c;}send(g,.4);};
  let last=0;
  const flute=(n,t,d,p)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+.05);g.gain.setValueAtTime(p*.85,t+Math.max(.06,d-.06));g.gain.linearRampToValueAtTime(0,t+d+.05);
    const o=osc('sine',hz(n),t,t+d+.1,g);if(last&&Math.abs(last-n)<6){o.frequency.setValueAtTime(hz(last),t);o.frequency.exponentialRampToValueAtTime(hz(n),t+.06);}last=n;const h=ac.createGain();h.gain.value=.22;osc('triangle',hz(n)*2,t,t+d+.1,h);h.connect(g);
    const v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(hz(n)*.013,t+Math.min(d,.35));osc('sine',5.3,t,t+d+.1,v);v.connect(o.frequency);send(g,.5);noise(t,Math.min(.12,d),'bandpass',hz(n)*2,2,p*.18,.3);};
  const horn=(f,t,d,p)=>{const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(260,t);l.frequency.linearRampToValueAtTime(f*3.2,t+.16);l.frequency.linearRampToValueAtTime(f*1.8,t+d);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+.11);g.gain.setValueAtTime(p*.9,t+d*.8);g.gain.linearRampToValueAtTime(0,t+d+.18);
    for(const c of [-3,3]){const o=osc('sawtooth',f,t,t+d+.2,l);o.detune.value=c;}l.connect(g);send(g,1);};
  const R=Math.random,ch=a=>a[R()*a.length|0];
  // a phrase: note steps on a scale, leaning back to the middle, repeated with a small change so it sounds meant
  const phrase=(n,span)=>{let p=span/2|0;return Array.from({length:n},()=>{p+=ch([-2,-1,-1,0,1,1,2]);if(p<0)p=1;if(p>span)p=span-1;return {p,r:ch([1,1,2,2,3])};});};
  const PENTA=[0,2,4,7,9,12,14,16,19,21],MINP=[0,3,5,7,10,12,15,17,19,22];
  const S=[
    {bpm:96,init:s=>{s.a=phrase(5,8);s.b=phrase(5,9);},step(s,k,t,q){const b=k%16,bar=k/16|0;
      if([0,6,10].includes(b))ghin(t,b?.3:.42);if([3,4,8,11,12,14].includes(b)&&R()<.9)tin(t,b===4||b===12?.2:.11);
      if(b%8===0)pluck(50+(b?7:0),t,2.4,.1,'sawtooth',900,.5);
      if(b===0){const m=[s.a,s.b,s.a,s.a][bar%4];let o=0;if(bar%8<6)for(const x of m){if(o>=15)break;const d=x.r*2;flute(74+PENTA[x.p%10],t+o*q,Math.min(d,16-o)*q*.92,.13);o+=d;}if(bar%8===7){s.b=phrase(5,9);if(R()<.5)s.a=phrase(5,8);}}}},
    {bpm:76,swing:.18,init:s=>{s.m=phrase(6,7);},step(s,k,t,q){const b=k%16,bar=(k/16|0)%4,C=[[53,57,60,64],[52,55,59,62],[50,53,57,60,64],[48,55,59,64]][bar];
      if(b===0||b===10||(b===7&&R()<.3))kick(t,.42,100);if(b===4||b===12)snare(t,.13);if(b%2===0)hat(t,b%4?.03:.05);
      if(b===0||(b===9&&R()<.6))C.forEach((n,i)=>keys(n,t+i*.014,2.1,.075));if(b===0||b===8)pluck(C[0]-12,t,.8,.24,'sine',600,0);
      if(b%4===2&&R()<.42)keys(72+PENTA[s.m[(k/4|0)%6].p]-12+5,t,1.1,.06);if(R()<.16)noise(t+R()*q,.01,'highpass',3000,1,.018);}},
    {bpm:58,init:s=>{s.w=0;},step(s,k,t,q){if(k%16===0&&(k/16|0)%3!==2){const f=58.3,H=[[3,4,5,6],[6,8,9,8,6],[8,9,10,8],[6,5,4],[8,10,11,10,8],[12,10,8,6]],m=ch(H);let o=0;m.forEach((h,i)=>{const d=(i===m.length-1?2.2:ch([.45,.6,.9]));horn(f*h,t+o,d*.95,.12);o+=d;});}
      if(R()<.07){const f=560+R()*240;for(const [r,a] of [[1,1],[2.76,.5],[5.4,.2]]){const g=env(t,.003,.035*a,.9/r+.2);osc('sine',f*r,t,t+1.2,g);send(g,.6);}}}},
    {bpm:104,init:s=>{s.m=phrase(8,8);},step(s,k,t,q){const b=k%16,bar=(k/16|0)%8,root=[45,45,41,41,48,48,43,43][bar],min=bar<2;
      if(b%4===0)kick(t,.5,140);if(b===4||b===12)snare(t,.24);if(b%4===2)hat(t,.07,.05);else if(R()<.7)hat(t,.03);
      pluck(root-12+(b%4===3?12:0),t,.2,.2,'sawtooth',760,0);if(b===0&&bar%2===0)pad([root+12,root+15+(min?0:1),root+19,root+24],t,q*32,.05,1300);
      if((k/128|0)%2&&b%4===0&&R()<.8){const x=s.m[(k/4|0)%8];pluck(69+MINP[x.p],t,.55,.085,'square',2600,.55);}else if(b%2===0&&bar>3)pluck(root+24+[0,7,12,15,19,12,7,3][b/2],t,.25,.045,'sawtooth',2000,.5);if(k%128===127)s.m=phrase(8,8);}},
    {bpm:118,init:s=>{s.a=phrase(6,8);s.b=phrase(6,9);},step(s,k,t,q){const b=k%16,bar=k/16|0,root=[50,50,55,57][bar%4],full=bar%16>3;
      if(b%4===0&&full)kick(t,.5,150);if(b%4===2)hat(t,.08,.06);if([0,3,6,10,12].includes(b))ghin(t,.26);if([2,5,8,9,13,15].includes(b))tin(t,.15);if((b===4||b===12)&&full)snare(t,.15);
      if(b%4===2)[0,4,7,12].forEach(n=>pluck(root+12+n+(root===57&&n===4?-1:0),t,.16,.05,'sawtooth',2400,.2));if([0,3,6,8,11,14].includes(b)&&full)pluck(root-12,t,.2,.26,'triangle',700,0);
      if(b===0&&bar%8>1){const m=[s.a,s.a,s.b,s.a][bar%4];let o=0;for(const x of m){if(o>=15)break;const d=x.r+1;flute(74+PENTA[x.p%10],t+o*q,Math.min(d,16-o)*q*.88,.12);o+=d;}}if(b===15&&bar%8===7)s.b=phrase(6,9);}}
  ];
  let cur=-1,k=0,next=0,timer=0,st={};
  const tick=()=>{if(cur<0)return;const s=S[cur],q=60/s.bpm/4;if(next<ac.currentTime-.3)next=ac.currentTime+.05;while(next<ac.currentTime+.32){s.step(st,k,next+(s.swing&&k%2?q*s.swing:0),q);next+=q;k++;}};
  return{
    get i(){return cur;},
    play(i){cur=i;k=0;st={};last=0;S[i].init(st);next=ac.currentTime+.12;bus.gain.cancelScheduledValues(ac.currentTime);bus.gain.setTargetAtTime(.62,ac.currentTime,.15);clearInterval(timer);timer=setInterval(tick,90);tick();},
    stop(){cur=-1;clearInterval(timer);bus.gain.setTargetAtTime(0,ac.currentTime,.12);},
    // one alphorn call or a few bars of flute for musicians standing around the maps, v = loudness by distance
    call(kind,v){const t=ac.currentTime+.05;if(kind==='horn'){const f=58.3,m=ch([[6,8,9,8,6],[8,9,10,8],[8,10,11,10,8]]);let o=0;m.forEach((h,i)=>{const d=i===m.length-1?1.9:.6;hornTo(f*h,t+o,d,.16*v);o+=d;});return o;}
      let o=0;for(const x of phrase(7,8)){const d=x.r*.24;fluteTo(74+PENTA[x.p%10],t+o,d*.95,.14*v);o+=d;}return o;}
  };
  function direct(fn){const g=bus.gain,keep=cur;if(cur<0){g.cancelScheduledValues(ac.currentTime);g.setTargetAtTime(.62,ac.currentTime,.05);}fn();void keep;}
  function hornTo(...a){direct(()=>horn(...a));}function fluteTo(...a){direct(()=>flute(...a));}
}
