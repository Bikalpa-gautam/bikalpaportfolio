// Runs the server on this computer (no account needed) and checks the rules that matter: node test.mjs
import {Miniflare} from 'miniflare';import {readFileSync} from 'node:fs';
const S='https://bikalpagautam.com.np',src=new URL('./src/index.js',import.meta.url).pathname;let bad=0;
const ok=(c,t)=>{console.log((c?'  ok   ':'  FAIL ')+t);if(!c)bad++;};
const mk=code=>new Miniflare({modules:[{type:'ESModule',path:src}],compatibilityDate:'2026-06-01',durableObjects:{WORLD:{className:'World',useSQLite:true}},bindings:{SITE:S,...(code===undefined?{}:{INVITE_CODE:code})}});
for(const c of [undefined,'short','change-me']){const m=mk(c),r=await m.dispatchFetch('http://x/join',{method:'POST',headers:{Origin:S},body:'{}'});ok(r.status===503,'refuses to work with invite code '+c);await m.dispose();}
const mf=mk('blue-kettle-42'),post=(p,b,h={})=>mf.dispatchFetch('http://x'+p,{method:'POST',headers:{Origin:S,'content-type':'application/json',...h},body:JSON.stringify(b)}),J=async r=>[r.status,await r.json()];
let r=await mf.dispatchFetch('http://x/login',{method:'POST',headers:{Origin:'https://evil.example'},body:'{}'});ok(r.status===403&&!r.headers.get('access-control-allow-origin'),'other sites are refused');
r=await mf.dispatchFetch('http://x/login',{method:'OPTIONS',headers:{Origin:S}});ok(r.status===204&&r.headers.get('access-control-allow-origin')===S,'preflight for the own site');
ok((await J(await post('/join',{code:'nope',id:'Asha',pass:'longenough'})))[1].error==='code','wrong invite code');
ok((await J(await post('/join',{code:'blue-kettle-42',id:'Asha',pass:'short'})))[1].error==='password','short password');
ok((await J(await post('/join',{code:'blue-kettle-42',id:'<b>x</b>',pass:'longenough'})))[1].error==='name','names are plain');
const T=[];for(let i=0;i<6;i++){const [s,j]=await J(await post('/join',{code:'blue-kettle-42',id:'Friend'+i,pass:'password-'+i,look:{shirt:'#ff0000',evil:'x'}}));T.push(j.token);ok(s===200&&j.seat===i,'seat '+i);}
ok((await J(await post('/join',{code:'blue-kettle-42',id:'Seventh',pass:'password-7'})))[1].error==='full','a seventh person finds no seat');
ok((await J(await post('/join',{code:'blue-kettle-42',id:'friend1',pass:'password-6'})))[1].error==='taken','names are unique, whatever the case');
ok((await post('/login',{id:'FRIEND1',pass:'password-1'})).status===200,'sign in');ok((await post('/login',{id:'Friend1',pass:'password-2'})).status===403,'wrong password');
const conn=async(t,o=S)=>{const r=await mf.dispatchFetch('http://x/live',{headers:{Upgrade:'websocket',Origin:o,'Sec-WebSocket-Protocol':'street, t.'+t}});if(!r.webSocket)return {status:r.status};const w=r.webSocket,L=[];w.addEventListener('message',e=>L.push(JSON.parse(e.data)));let code=0;w.addEventListener('close',e=>{code=e.code;});w.accept();return {w,L,get code(){return code;},send:m=>w.send(JSON.stringify(m)),last:k=>L.filter(m=>m[0]===k).pop()};},nap=ms=>new Promise(r=>setTimeout(r,ms));
ok((await conn('x'.repeat(43))).status===401,'no connection without a session');ok((await conn(T[0],'https://evil.example')).status===403,'no connection from another site');
const A=await conn(T[0]),B=await conn(T[1]);await nap(150);ok(A.last('hi')[1].owner&&!B.last('hi')[1].owner,'the first friend looks after the seats');ok(!JSON.stringify(A.last('hi')).match(/salt|hash/),'no password data ever leaves the server');ok(JSON.stringify(B.last('hi')[1].look)==='{"shirt":"#ff0000"}','unknown look fields are dropped');
A.send(['p','naya',1.234,2,3,.5,1,'roadster','#ff8800',12,0,0,123456,9,2.4,3,-5000]);A.send(['p','naya',1,2,'x',.5,1]);A.send(['p','mars',1,2,3,.5,1]);await nap(120);ok(B.L.filter(m=>m[0]==='p').length===1&&B.last('p')[1]===0&&B.last('p')[3]===1.234&&JSON.stringify(B.last('p').slice(13))==='[0,123456,5,2,3,-5000]','positions pass, nonsense does not');
A.send(['k',1,'ride']);A.send(['k',1,'cash',99999,'x'.repeat(60)]);A.send(['k',1,'steal',1]);await nap(80);{const k=B.L.filter(m=>m[0]==='k');ok(k.length===2&&k[0][2]==='ride'&&k[1][3]===4000&&k[1][4].length===24,'hop in, shared pay, nothing else');}
A.send(['c','<img src=x onerror=1> hello']);await nap(80);ok(B.last('c')[3].includes('hello'),'chat');
A.send(['b',[1,0,1,4, 40,0,1,4, 1,0,2,999, 2,0,2,5]]);await nap(120);ok(JSON.stringify(B.last('b'))==='["b",0,[1,0,1,4,2,0,2,5]]','building stays inside one\'s own plot');
const B2=await conn(T[1]);await nap(150);ok(B.last('bye')?.[1]==='elsewhere','the same friend on a second screen replaces the first');ok(B2.last('hi')[1].homes[0][1].length===8,'homes are kept');
const Z=await conn(T[2]);await nap(80);A.send(['n','kill',0]);await nap(60);ok(!Z.last('n'),'no hunt, no points');B2.send(['n','go',5]);await nap(80);ok(Z.last('n')[1].by===1&&Z.last('n')[1].all===3e5&&A.last('n')[1].k.join()==='0,0,0,0,0,0','a friend starts a hunt for everybody');
A.send(['n','go',9]);Z.send(['n','stop']);Z.send(['n','go','x']);await nap(80);ok(A.L.filter(m=>m[0]==='n').length===1,'a running hunt is not started again or stopped by others');
for(let i=0;i<20;i++)Z.send(['n','kill',3]);await nap(60);A.send(['n','kill','x']);A.send(['n','kill',2]);await nap(80);ok(A.last('n')[1].k.join()==='1,0,1,0,0,0'&&A.last('n')[1].last.join()==='0,2','points are kept here, a burst counts once');
A.send(['f',2,'hit',5,30,1,2,3,4,5]);A.send(['f',2,'kick',1]);A.send(['f',9,'hit',1]);await nap(60);ok(Z.L.filter(m=>m[0]==='f').length===1&&Z.last('f').join()==='f,0,hit,5,30,1,2,3','a blow reaches the one who has the animal, nothing else does');
{const late=await conn(T[3]);await nap(80);const h=late.last('hi')[1].hunt;ok(h.k.join()==='1,0,1,0,0,0'&&h.left>2.9e5,'who comes later finds the hunt running');late.w.close();}
B2.send(['n','stop']);await nap(80);ok(Z.last('n')[1].left<=0,'whoever started it can end it');Z.w.close();await nap(60);
B2.send(['a','reset',2]);await nap(80);ok(!B2.last('a'),'only the owner manages seats');A.send(['a','reset',2]);await nap(300);const np=A.last('a')[3];ok((await post('/login',{id:'Friend2',pass:np})).status===200&&(await post('/login',{id:'Friend2',pass:'password-2'})).status===403,'a new password for somebody who forgot');ok((await conn(T[2])).status===401,'old sessions end with it');
A.send(['a','free',4]);await nap(150);ok((await J(await post('/join',{code:'blue-kettle-42',id:'Newcomer',pass:'password-9'})))[1].seat===4,'a freed seat can be taken again');
A.send(['t',1]);await nap(60);B2.send(['t',0]);await nap(60);ok(A.last('t')[1]===0,'tag is handed on');A.send(['r','ring',61234]);A.send(['r','ring',70000]);await nap(60);ok(B2.last('r')[3]===61234&&B2.L.filter(m=>m[0]==='r').length===1,'only a better time counts');
for(let i=0;i<300;i++)A.send(['e','wave']);await nap(200);ok(B2.L.filter(m=>m[0]==='e').length<110,'floods are cut off');
ok((await post('/password',{old:'password-1',pass:'another-one'},{authorization:'Bearer '+T[1]})).status===200&&(await post('/login',{id:'Friend1',pass:'another-one'})).status===200,'change of password');
let n=0;for(let i=0;i<14;i++)if((await post('/login',{id:'Friend3',pass:'guess'+i})).status===429)n++;ok(n>0,'guessing is stopped after a few tries');ok(!/INVITE_CODE\s*=\s*"[^"]*"/.test(readFileSync(new URL('./wrangler.toml',import.meta.url),'utf8')),'no invite code in the files');
await mf.dispose();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
