import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const src=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const clockFactory=vm.runInNewContext(src.slice(src.indexOf('function createStoryClock('),src.indexOf('const storyClock='))+'\ncreateStoryClock');
function setup(){
 let now=0,id=0;
 const pending=new Map();
 const clock=clockFactory({now:()=>now,schedule(fn,delay){pending.set(++id,{fn,due:now+delay});return id;},cancel(timer){pending.delete(timer);}});
 function tick(ms){const until=now+ms;while(true){const next=[...pending].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>until)break;
  now=next[1].due;pending.delete(next[0]);next[1].fn();
 }now=until;}
 return {clock,tick,pending};
}
for(const [label,duration] of [['prologue typing',25],['choice commit',420],['duel BAD auto rewind',9500],['chapter three cliffhanger',2450]]){
 test(label+' keeps its remaining foreground time through two app switches',()=>{
  const {clock,tick,pending}=setup();let count=0;
  clock.after(()=>count++,duration);
  const first=Math.floor(duration/3);tick(first);clock.setStopped(true);tick(120000);
  assert.equal(clock.time(),first);assert.equal(count,0);assert.equal(pending.size,0);
  clock.setStopped(false);tick(first);clock.setStopped(true);tick(120000);
  assert.equal(clock.time(),first*2);assert.equal(count,0);
  clock.setStopped(false);tick(duration-first*2-1);assert.equal(count,0);
  tick(1);assert.equal(count,1);
 });
}
test('closed scene cannot advance on return, even if it scheduled while away',()=>{
 const {clock,tick,pending}=setup();let count=0;
 clock.setStopped(true);const id=clock.after(()=>count++,0);tick(1000);
 clock.cancel(id);clock.setStopped(false);tick(1000);assert.equal(count,0);assert.equal(pending.size,0);
});
test('changing scenes while parked starts new holds from the resumed clock',()=>{
 const {clock,tick}=setup();const seen=[];
 clock.setStopped(true);tick(8000);clock.after(()=>seen.push(clock.time()),250);
 tick(1000);clock.setStopped(false);tick(249);assert.deepEqual(seen,[]);
 tick(1);assert.deepEqual(seen,[250]);
});
