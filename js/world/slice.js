// Building a place takes a few seconds. So that the screen never stands still meanwhile, the work is cut into small portions:
// whoever builds writes `await rest()` between two steps. As long as the present portion is young it goes straight on; once it
// has lasted SPAN ms the browser gets its turn (draw a frame, take a click) before the next portion begins.
const SPAN=14,Q=[],ch=new MessageChannel();let from=0,seen=0,raf=0;
export const JOB={on:false,n:0,of:1,step:null};
const now=()=>performance.now(),watch=()=>{seen=now();raf=JOB.on?requestAnimationFrame(watch):0;};
ch.port1.onmessage=()=>{const f=Q.shift();
  // the browser may prefer our next portion to its next frame: after 40 ms without one, wait for it
  if(!document.hidden&&now()-seen>40){let done=0;const go=()=>{if(done)return;done=1;from=now();f&&f();};requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,120);}else{from=now();f&&f();}};
// rest(1): the graphics card gets time as well, so wait for the next frame in any case
export function rest(gpu){JOB.n++;if(gpu)seen=-1e3;else if(now()-from<SPAN)return;if(JOB.step)JOB.step(Math.min(1,JOB.n/JOB.of));return new Promise(r=>{Q.push(r);ch.port2.postMessage(0);});}
// a piece of work written as a generator: all at once, or in portions
export const whole=g=>{let r;do r=g.next();while(!r.done);return r.value;};
export async function bits(g){let r;while(!(r=g.next()).done)await rest();return r.value;}
export const start=(of,step)=>{JOB.on=true;JOB.n=0;JOB.of=of||1;JOB.step=step;from=now();if(!raf)watch();};
export const end=()=>{JOB.on=false;JOB.step=null;return JOB.n;};
