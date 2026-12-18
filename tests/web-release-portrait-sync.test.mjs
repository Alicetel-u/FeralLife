import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const block=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
function gate(){
 const timers=new Map(),loads=new Map();let time=0,hidden=false;
 const scope={modal:{querySelectorAll:()=>[],setAttribute(){},removeAttribute(){}},
  storyStopped:()=>hidden,
  setStoryTimeout(f,ms){let n=++time;timers.set(n,{f,ms});return n;},
  clearStoryTimeout(id){timers.delete(id);},
  readyDialoguePortrait:()=>null,
  loadDialoguePortrait(src){return new Promise(r=>loads.set(src,r));}};
 const g=vm.runInNewContext(block('let portraitHandoff=null;', 'function openModal(')+'\n({holdForDialoguePortraits,cancelPortraitHandoff})',scope);
 return {...g,loads,timers,hidden(value){hidden=value;},async flush(){await new Promise(setImmediate);}};
}
test('pending frame does not skip or duplicate a line, and opens after the current portrait decodes',async()=>{
 const g=gate(),seen=[];
 const show=()=>{seen.push('line');};
 assert.equal(g.holdForDialoguePortraits('line',['luna'],show),true);
 assert.equal(g.holdForDialoguePortraits('line',['luna'],show),true);
 assert.deepEqual(seen,[]);
 assert.equal(g.loads.size,1);
 g.loads.get('luna')(true);
 await g.flush();
 assert.deepEqual(seen,['line']);
 assert.equal(g.timers.size,0);
});
test('replacing a pending scene no longer lets its late portrait open the old dialogue',async()=>{
 const g=gate(),seen=[];
 g.holdForDialoguePortraits('a',['luna'],()=>seen.push('a'));
 g.holdForDialoguePortraits('b',['moku'],()=>seen.push('b'));
 g.loads.get('luna')(true);
 await g.flush();
 assert.deepEqual(seen,[]);
 const {f,ms}=[...g.timers.values()][0];
 assert.equal(ms,1100);
 f();
 assert.deepEqual(seen,['b']);
 g.loads.get('moku')(true);
 await g.flush();
 assert.deepEqual(seen,['b']);
});
test('backgrounded dialogue waits until foreground and manual cancellation prevents later commits',async()=>{
 const g=gate(),seen=[];
 g.holdForDialoguePortraits('a',['luna'],()=>seen.push('a'));
 g.hidden(true);
 g.loads.get('luna')(true);
 await g.flush();
 assert.deepEqual(seen,[]);
 g.cancelPortraitHandoff();
 assert.equal(g.timers.size,0);
});
test('ordinary dialogue gates before committing cursor and voice; arrival and resume use bounded lookahead',()=>{
 const event=block('function showEvent(', 'function scheduleEventAuto(');
 assert.ok(event.indexOf('holdForDialoguePortraits(')<event.indexOf('eventView={id:e.id,index:cursor,page:pageIndex}'));
 assert.ok(event.indexOf('holdForDialoguePortraits(')<event.indexOf('characterVoice.play('));
 assert.match(s,/dialoguePortraitImages\.size>8/);
 assert.match(s,/holdForDialoguePortraits\('luna-title',\[LUNA_DIALOGUE_NEUTRAL_ART\]/);
 assert.match(s,/const resume=continueDestination\(state\)/);
});
test('queued automatic dialogue cannot displace a frame that is waiting for its portrait',()=>{
 assert.match(block('function openNextStageEvent()', 'const announcedTrouble'),/if \(portraitHandoff \|\|/);
});
