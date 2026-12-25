// The radio: eight original songs, streamed one at a time, and a slot for the visitor's own files (they stay on this device).
// The musicians standing around the maps (alphorn, bansuri) are still played live.
const hz=n=>440*Math.pow(2,(n-69)/12);
export const SONGS=[['naya-bay-drive','Naya Bay Drive','#e85d9a'],['boulevard','Boulevard','#f0a03c'],['lakeside-after-dark','Lakeside After Dark','#3fb6a8'],['drift-tax','Drift Tax','#d9453a'],['mango-avenue','Mango Avenue','#f2c84b'],['gotthard-172','Gotthard 172','#5b7fe0'],['pokhara-express','Pokhara Express','#d9633b'],['nachtbus-home','Nachtbus Home','#8a6fd0']];
export const STATIONS=SONGS.map(s=>s[1]);
export function radio(ac,out){
  const bus=ac.createGain();bus.gain.value=0;const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;bus.connect(comp).connect(out);
  const wet=ac.createGain();wet.gain.value=.5;const cv=ac.createConvolver(),len=ac.sampleRate*2.6|0,ir=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8);}cv.buffer=ir;wet.connect(cv).connect(bus);
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const env=(t,a,p,d,s=0)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(Math.max(.0001,s||.0001),t+a+d);return g;};
  const send=(g,w)=>{g.connect(bus);if(w){const s=ac.createGain();s.gain.value=w;g.connect(s).connect(wet);}};
  const osc=(type,f,t,e,to)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start(t);o.stop(e);return o;};
  const noise=(t,d,type,f,q,p,w=0)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=env(t,.002,p,d);s.connect(b).connect(g);send(g,w);s.start(t,Math.random()*.8);s.stop(t+d+.05);};
  let last=0;
  const flute=(n,t,d,p)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+.05);g.gain.setValueAtTime(p*.85,t+Math.max(.06,d-.06));g.gain.linearRampToValueAtTime(0,t+d+.05);
    const o=osc('sine',hz(n),t,t+d+.1,g);if(last&&Math.abs(last-n)<6){o.frequency.setValueAtTime(hz(last),t);o.frequency.exponentialRampToValueAtTime(hz(n),t+.06);}last=n;const h=ac.createGain();h.gain.value=.22;osc('triangle',hz(n)*2,t,t+d+.1,h);h.connect(g);
    const v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(hz(n)*.013,t+Math.min(d,.35));osc('sine',5.3,t,t+d+.1,v);v.connect(o.frequency);send(g,.5);noise(t,Math.min(.12,d),'bandpass',hz(n)*2,2,p*.18,.3);};
  const horn=(f,t,d,p)=>{const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(260,t);l.frequency.linearRampToValueAtTime(f*3.2,t+.16);l.frequency.linearRampToValueAtTime(f*1.8,t+d);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+.11);g.gain.setValueAtTime(p*.9,t+d*.8);g.gain.linearRampToValueAtTime(0,t+d+.18);
    for(const c of [-3,3]){const o=osc('sawtooth',f,t,t+d+.2,l);o.detune.value=c;}l.connect(g);send(g,1);};
  const R=Math.random,ch=a=>a[R()*a.length|0];
  const phrase=(n,span)=>{let p=span/2|0;return Array.from({length:n},()=>{p+=ch([-2,-1,-1,0,1,1,2]);if(p<0)p=1;if(p>span)p=span-1;return {p,r:ch([1,1,2,2,3])};});};
  const PENTA=[0,2,4,7,9,12,14,16,19,21];
  // one <audio> element, sent through the same mixer; a gentle low-pass when the player is outside the car
  const el=new Audio();el.preload='none';el.loop=false;el.playsInline=true;const src=ac.createMediaElementSource(el),lp=ac.createBiquadFilter(),mg=ac.createGain();lp.type='lowpass';lp.frequency.value=20000;mg.gain.value=0;src.connect(lp).connect(mg).connect(comp);
  const an=ac.createAnalyser();an.fftSize=64;an.smoothingTimeConstant=.7;mg.connect(an);const bins=new Uint8Array(32);
  let cur=-1,own=[],oi=0,url='',tm=0,cb=null;
  const vol=(v,k=.25)=>{mg.gain.cancelScheduledValues(ac.currentTime);mg.gain.setTargetAtTime(v,ac.currentTime,k);};
  const go=(at=0)=>{clearTimeout(tm);if(url){URL.revokeObjectURL(url);url='';}el.src=cur<SONGS.length?`music/${SONGS[cur][0]}.m4a`:(url=URL.createObjectURL(own[oi]));el.currentTime=0;if(at>.5)el.addEventListener('loadedmetadata',()=>{if(at<el.duration-1)el.currentTime=at;},{once:true});const p=el.play();p&&p.catch(()=>{});vol(.85,.12);};
  el.onended=()=>{if(cur<0)return;if(cur<SONGS.length)cur=(cur+1)%SONGS.length;else oi=(oi+1)%own.length;go();cb&&cb(api.name);};
  const api={
    get i(){return cur;},get n(){return SONGS.length+(own.length?1:0);},get name(){return cur<0?'':cur<SONGS.length?SONGS[cur][1]:own[oi].name.replace(/\.[^.]+$/,'').slice(0,40);},get color(){return cur<0?'':cur<SONGS.length?SONGS[cur][2]:'#f4efe6';},
    get pos(){return el.duration?el.currentTime/el.duration:0;},
    onNext(f){cb=f;},
    play(i,at=0){cur=i;oi=0;go(at);},
    get time(){return el.currentTime||0;},seek(t){if(el.duration&&t>=0&&t<el.duration-1)el.currentTime=t;},own(i){return i>=SONGS.length;},
    stop(){cur=-1;vol(0,.12);clearTimeout(tm);tm=setTimeout(()=>el.pause(),500);},
    loud(k){if(cur>=0)vol(.85*k,.2);},
    muffle(k){lp.frequency.setTargetAtTime(k?900:20000,ac.currentTime,.15);},
    level(){if(cur<0)return 0;an.getByteFrequencyData(bins);let s=0;for(let i=1;i<5;i++)s+=bins[i];return s/1020;},
    // the visitor's own songs: read in place, never uploaded
    files(list){own=[...list].filter(f=>/^audio\//.test(f.type)||/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(f.name));if(own.length){cur=SONGS.length;oi=0;go();}return own.length;},
    // one alphorn call or a few bars of flute for musicians standing around the maps, v = loudness by distance
    call(kind,v){const t=ac.currentTime+.05;bus.gain.setTargetAtTime(.62,ac.currentTime,.05);if(kind==='horn'){const f=58.3,m=ch([[6,8,9,8,6],[8,9,10,8],[8,10,11,10,8]]);let o=0;m.forEach((h,i)=>{const d=i===m.length-1?1.9:.6;horn(f*h,t+o,d,.16*v);o+=d;});return o;}
      let o=0;for(const x of phrase(7,8)){const d=x.r*.24;flute(74+PENTA[x.p%10],t+o,d*.95,.14*v);o+=d;}return o;}
  };
  return api;
}
