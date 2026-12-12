import {strict as assert} from 'node:assert';
import {displacement} from './beam.js';
import {answer} from './pico.js';
import {readFileSync,existsSync} from 'node:fs';
const questions=[
 ['Where is Bikalpa based?', 'place'],['Who is Bikalpa?', 'bio'],
 ['What is El Uvito?', 'uvito'],['Tell me about Medellín','uvito'],
 ['What has he built?','projects'],['Who are you?','pico'],
 ['How can I contact Bikalpa?', 'contact'], ['Research experience','research'],
 ['What about his skills?', 'skills'],['I heard about a bridge in Canada','bridge'],
 ['What does he teach?', 'teaching'],['How do I download his CV?', 'cv'],
 ['What is his background?', 'bio'],['Unity','unity'],['Steel carport','steel'],
 ['Does he have publications?', 'papers'],['What won the student choice award?','pavilion'],
 ['What did he do at SIMTech?', 'singapore'],['Can you explain the bridge lab?', 'lab'],
 ['How old is he?', 'unknown'],['What is 2+2?', 'unknown'],['Show Nepal', 'scene'],
 ['Tell me about the CLD building','cld'],['What is his gold medal for?', 'awards'],
 ['What did he do at UCL?', 'london'], ['What is SHMP?','earth'],
 ['What is his student ID?', 'unknown'],['What is his phone number?', 'unknown'],
 ['Where did he graduate from?', 'education'], ['What is Bikalpa working on?', 'projects'],
 ['What did he use polynomial chaos for?', 'settlement'],['Where does he study?', 'education']
];
let failures=0;
for(const [q,id] of questions){
  if(answer(q)[0]!==id){console.log(q,answer(q)[0],id);failures++}
}
assert.equal(failures,0);
for(let L of [6,10,12.2,18]){
  for(let P of [200,800,2000]){
    assert.ok(Math.abs(displacement(L/2,L,L/2,P)-P*L**3/(48*8e6))<1e-10);
    for(let a of [0,L/4,L/3,L/2,L]){
      assert.equal(displacement(0,L,a,P),0);
      assert.equal(displacement(L,L,a,P),0);
      assert.ok(Math.abs(displacement(a,L,a,P)-P*a**2*(L-a)**2/(24e6*L))<1e-10);
      for(let i=0;i<=100;i++){
        let x=L*i/100;
        assert.ok(Math.abs(displacement(x,L,a,P)-displacement(L-x,L,L-a,P))<1e-10);
      }
    }
  }
}
for(const path of ['index.html','cv.html']){
  const src=readFileSync(path,'utf8');
  for(const [,file] of src.matchAll(/(?:src|href)="([^"#?]+)/g)){
    if(!file.includes(':'))assert.ok(existsSync(file),file);
  }
  const ids=[...src.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
}
assert.equal(readFileSync('assets/terrain.bin').length,160*89);
assert.equal(readFileSync('CNAME','utf8').trim(),'www.bikalpagautam.com.np');
console.log('Portfolio checks passed.');
