import {mountLandscape} from './landscape.js?v=5';
const byId=id=>document.getElementById(id);
const media=matchMedia('(prefers-reduced-motion: reduce)');
const scene=mountLandscape(byId('art'),media);
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function time(){byId('clock').textContent=clock.format(new Date())}
time();setInterval(time,1000);

import {mountBeam} from './beam.js';
import {mountProjects} from './projects.js';
import {mountGuide} from './pico.js?v=5';
mountBeam();
mountProjects();
mountGuide(scene);
document.addEventListener('landscape',e=>scene.choose(e.detail));

// Keep the floating guide out of the way of the beam controls and the project gallery.
const guide=byId('ask');
new IntersectionObserver(([entry])=>{
  guide.classList.toggle('compact',entry.intersectionRatio<.72);
},{threshold:[0,.72]}).observe(byId('top'));
new IntersectionObserver(([entry])=>{
  guide.classList.toggle('covered',entry.isIntersecting);
},{rootMargin:'-2% 0px -1% 0px'}).observe(document.querySelector('.inputs'));

const menu=byId('menu'),nav=byId('nav');
function openMenu(open){
  menu.setAttribute('aria-expanded',open);
  nav.classList.toggle('open',open);
}
menu.onclick=()=>openMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){
    openMenu(false);menu.focus();
  }
});
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('.x').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const {left,right,top,bottom}=dialog.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)dialog.close();
  });
}

// Short, opt-in interface sounds. No music files or network requests.
const sound=byId('sound');
let audio,enabled=false;
function play(notes){
  if(!enabled)return;
  notes.forEach((frequency,i)=>{
    const start=audio.currentTime+i*.078;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='triangle';osc.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(.055,start+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,start+.22);
    osc.connect(gain).connect(audio.destination);osc.start(start);osc.stop(start+.24);
  });
}
const AudioClass=window.AudioContext||window.webkitAudioContext;
if(!AudioClass){sound.hidden=true;document.querySelector('.sep').hidden=true}
sound.onclick=async()=>{
  audio??=new AudioClass();
  if(audio.state==='suspended')await audio.resume();
  enabled=!enabled;
  sound.setAttribute('aria-pressed',enabled);
  sound.title=enabled?'Mute sound':'Turn on sound';
  byId('sound-label').textContent=enabled?'Sound on':'Sound off';
  play([392,493.88,587.33]);
};
document.addEventListener('click',e=>{
  const control=e.target.closest('button,a,summary');
  if(!control||control===sound)return;
  play(({ask:[523,784],next:[440,659],previous:[659,440],theme:[587,740,880],walk:[330,494]})[control.id]||[440]);
});
