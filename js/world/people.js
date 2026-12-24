// Passers-by. Walk up to someone and they stop, turn to you and say hello; walk into them and they say sorry.
// With sound on, the line is spoken with the browser's own voices (no recordings, nothing leaves the page).
// Each person keeps their own line, voice and pitch, so the same person always sounds the same.
const LINES={
  naya:{
    langs:['en-gb','en'],
    greet:['Hey!','Hi there!','Nice evening!','Namaste!','Hey, neighbour!','Did you see that sunset?','Going to the park tonight?','Hola!','Good to see you!'],
    sorry:['Oops, sorry!','Whoa!','My fault!','Watch it!','Hey, easy!'],
    lend:['Bring it back, okay?','Hey! That is my car!','Fine, take it!'],thanks:['Thanks, keep the change!','Great ride!'],ssh:['Some of us are sleeping!','Shhh!']
  },
  zurich:{
    langs:['de-ch','de'],
    greet:['Grüezi!','Hoi!','Sali zäme!','Hallo!','Grüezi mitenand!','Hoi, wie gahts?','En schöne Tag no!','Ciao zäme!'],
    sorry:['Äxgüsi!','Oh, Entschuldigung!','Hoppla!','Entschuldigung!','Sorry, gäll!'],
    lend:['Kei Problem!','Nimm nur, aber vorsichtig, gäll!','Guet, viel Spass!'],thanks:['Merci vilmal!','Danke, schöne Tag no!'],ssh:['Rueh jetzt!','Es isch Nachtrueh!']
  },
  pokhara:{
    // [Devanagari for a Nepali or Hindi voice, romanised for any other voice]
    langs:['ne','hi'],roman:['en-in','en'],
    greet:[['नमस्ते!','Namaste!'],['के छ?','K cha?'],['ओहो, धेरै दिन पछि भेट भयो!','Oho, dherai din pachhi bhet bhayo!'],['सन्चै हुनुहुन्छ?','Sanchai hunuhunchha?'],['कता जाने?','Kata jaane?'],['नमस्ते दाइ!','Namaste dai!'],['खाना खानु भयो?','Khana khanu bhayo?']],
    sorry:[['बाटो हेरेर हिँड्नुस् न!','Bato herera hidnus na!'],['माफ पाऊँ!','Maaf paun!'],['ओहो, सरी है!','Oho, sorry hai!'],['बिस्तारै, बिस्तारै!','Bistarai, bistarai!']],
    lend:[['लैजानुस्, लैजानुस्!','Laijanus, laijanus!'],['बिस्तारै चलाउनुस् है!','Bistarai chalaunus hai!']],thanks:[['धन्यवाद!','Dhanyabad!'],['धन्यवाद दाइ!','Dhanyabad dai!']],ssh:[['चुप लाग्नुस् न!','Chup lagnus na!']]
  }
};
const quality=v=>(/natural|neural|premium|enhanced|google|siri/i.test(v.name)?2:0)+(v.localService?1:0);
function find(langs){
  const all=window.speechSynthesis?speechSynthesis.getVoices():[];
  for(const l of langs){const vs=all.filter(v=>v.lang.replace('_','-').toLowerCase().startsWith(l));if(vs.length)return vs.sort((a,b)=>quality(b)-quality(a)).slice(0,3);}
  return null;
}

export function people(){
  const synth=window.speechSynthesis||null;let T=0,quiet=0,cache={},unlocked=false;
  if(synth&&synth.addEventListener)synth.addEventListener('voiceschanged',()=>{cache={};});
  function voices(id){
    if(cache[id])return cache[id];const L=LINES[id];let vs=find(L.langs),roman=false;
    if(!vs&&L.roman){vs=find(L.roman);roman=true;}
    return cache[id]={vs:vs||[],roman:roman||!vs};
  }
  function say(w,id,kind,d,sound){
    const L=LINES[id];if(!L)return;
    if(w.pitch===undefined){w.pitch=.82+Math.random()*.42;w.rate=.9+Math.random()*.16;w.vi=Math.random()*3|0;w.gi=Math.random()*L.greet.length|0;w.si=Math.random()*L.sorry.length|0;}
    if(!sound||!synth||document.hidden)return;
    const {vs,roman}=voices(id),A=L[kind]||L.greet,line=kind==='greet'?A[w.gi%A.length]:kind==='sorry'?A[w.si%A.length]:A[Math.random()*A.length|0];
    const text=Array.isArray(line)?line[roman?1:0]:line;
    if(kind!=='greet')synth.cancel();else if(synth.speaking||synth.pending)return;
    const u=new SpeechSynthesisUtterance(text);
    if(vs.length){u.voice=vs[w.vi%vs.length];u.lang=u.voice.lang;}
    u.pitch=w.pitch;u.rate=w.rate;u.volume=Math.max(.35,Math.min(1,1.15-d/7));synth.speak(u);
    if(api.log)api.log.push(text);
  }
  const api={
    log:null,
    // called every frame while walking: ctx.people from the map, the player, the map id, whether sound is on
    frame(dt,list,player,id,sound){
      T+=dt;if(!list||player.mode!=='walk')return;
      const px=player.pos.x,pz=player.pos.z,py=player.pos.y;let greeted=false;
      for(let i=0;i<list.length;i++){const w=list[i];if(w.x===undefined)continue;
        const dx=w.x-px,dz=w.z-pz;if(dx>7||dx<-7||dz>7||dz<-7||Math.abs(w.y-py)>2.5)continue;
        const d=Math.hypot(dx,dz);
        if(d<.95){
          // a bump: step apart, they hop back, turn to you and apologise (or tell you to look where you're going)
          const k=d>1e-3?(.95-d)/d:0;player.pos.x-=dx*k;player.pos.z-=dz*k;player.vel.x*=.3;player.vel.z*=.3;
          if(T>(w.bumpT||0)){w.bumpT=T+4;w.next=T+40;w.hold=1.9;w.hop=.45;w.face=Math.atan2(-dx,-dz);quiet=T+2.6;say(w,id,'sorry',d,sound);}
        }else if(!greeted&&d<5.5&&T>quiet&&T>(w.next||0)){
          // a hello: they stop for a moment and turn to you
          greeted=true;w.next=T+45+Math.random()*30;w.hold=1.7;w.face=Math.atan2(-dx,-dz);quiet=T+2.4;say(w,id,'greet',d,sound);
        }
      }
    },
    // drivers, passengers and annoyed neighbours
    shout(id,kind,sound,w={},d=2){say(w,id,kind,d,sound);},
    stop(){if(synth)synth.cancel();},
    // iOS only lets a page speak after a tap has started speech once
    unlock(){if(!synth||unlocked)return;unlocked=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;synth.speak(u);}catch(e){}}
  };
  return api;
}
