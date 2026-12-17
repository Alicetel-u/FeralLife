import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const s=readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const region=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
test('bubble placement coalesces same-shot frames but refreshes dialogue, shots and resize immediately',()=>{
 const make=vm.runInNewContext(region('function createVisualRefreshGate(', 'class ObservationBubbles')+'\ncreateVisualRefreshGate');
 const gate=make(31);
 let drawn=0;
 for(let i=0;i<3600;i++)drawn+=Number(gate.shouldPaint('same shot',i*1000/60));
 assert.equal(drawn,1800);
 assert.equal(gate.shouldPaint('new speaker or shot',60000),true);
 assert.equal(gate.shouldPaint('new speaker or shot',60002),false);
 gate.invalidate();assert.equal(gate.shouldPaint('new speaker or shot',60003),true);
});
test('ten thousand frame samples keep at most the bounded recent window and summarize without raw input',()=>{
 const make=vm.runInNewContext(region('function createMobileSamples(', 'function createMobileQA')+'\ncreateMobileSamples');
 const stats=make(400);
 for(let i=0;i<10000;i++)stats.add('frame',i<9600?55:17);
 stats.add('frame',NaN);stats.add('frame',-10);
 assert.deepEqual(JSON.parse(JSON.stringify(stats.summary())),{frame:{n:10000,recentSamples:400,recentP95Ms:17,maxMs:55}});
});
test('chapter two film keeps its current utterance through a page suspension',()=>{
 const f=region('function startActTwoOpening(', 'function fireEndingPhase');
 assert.match(f,/function visibility\(\)\{last=null;if\(storyStopped\(\)\)\{foley.pause\(\);\}else if\(ready\)/);
 assert.match(f,/addEventListener\('feralplaybackchange',visibility\)/);
 assert.match(f,/if\(ready&&!storyStopped\(\)\)/);
});
test('chapter three travel frames skip dialogue, button and landmark rewrites',()=>{
 const f=region('function startActThreeMap(', 'function developerObservationBeats');
 assert.match(f,/\}else paint\(true\);/);
 assert.match(f,/presentMapFrame\(actThreeMapFrameAssets\(step,progress,moving\?step-1:null\),\(\)=>paint\(\)\)/);
 assert.ok(f.indexOf('if(motionOnly===true)return;')<f.indexOf('next.innerHTML'));
 assert.match(f,/if\(motionOnly!==true\|\|!width\)/);
});

test('clock cue retries an interrupted start only within its existing start window',async()=>{
 let stopped=false,listener=null,calls=0,reject;
 const clip={paused:true,ended:false,pause(){this.paused=true;reject?.({name:'AbortError'});},play(){calls++;this.paused=false;if(calls===1)return new Promise((resolve,fail)=>{reject=fail;});return Promise.resolve();}};
 const factory=vm.runInNewContext(region('function rewindClockSound(', 'function rewindClockSVG')+'\nrewindClockSound',{
  Audio:function(){return clip;},REWIND_CLOCK_SFX:'clock.mp3',REWIND_NEEDLE_START:.46,storyStopped:()=>stopped,
  document:{addEventListener(_type,callback){listener=callback;},removeEventListener(){listener=null;}}
 });
 const sound=factory(true,{enabled:true,volume:.5,clockAudio:clip});
 sound.update(.50,'clock');assert.equal(calls,1);
 stopped=true;listener();await new Promise(setImmediate);
 stopped=false;sound.update(.52,'clock');assert.equal(calls,2);
 sound.stop();sound.update(.54,'clock');assert.equal(calls,2);assert.equal(listener,null);
});
