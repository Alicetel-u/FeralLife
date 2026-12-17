import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
test('iPhone voice recovers using the same native media element',async()=>{
 const s=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
 const a=s.indexOf('function createVoicePlayer('),b=s.indexOf('// Generated from reachable gameplay',a);
 let elements=0,attempts=[],graphCreates=0,denied=false;
 const sandbox={navigator:{userAgent:'iPhone',platform:'iPhone',maxTouchPoints:5},AudioContext:class{constructor(){graphCreates++;throw Error('speaker graph should not be used');}},voiceLineKey:l=>l.text,voiceSpeaker:l=>l.speaker,duelMobVoiceBoost:()=>1,actThreeVoiceGain:()=>1,setTimeout,clearTimeout};
 const create=vm.runInNewContext(s.slice(a,b)+'\ncreateVoicePlayer',sandbox);
 let element;
 const p=create({manifest:{hello:{file:'voice.mp3'}},storage:{},makeAudio:()=>{elements++;return element={currentTime:0,play(){attempts.push(this.src);if(denied)return Promise.reject({name:'NotAllowedError'});return Promise.resolve();},pause(){},removeAttribute(){this.src='';},load(){}}}});
 p.unlock();await new Promise(setImmediate);assert.match(attempts[0],/^data:audio/);
 p.play({text:'hello',speaker:'cat'},'a');assert.equal(elements,1);assert.equal(attempts.at(-1),'voice.mp3');assert.equal(graphCreates,0);
 element.currentTime=.7;p.setSuspended(true);denied=true;p.setSuspended(false,{recoverStall:true});await new Promise(setImmediate);assert.equal(p.needsGesture,true);
 denied=false;p.unlock();assert.equal(attempts.at(-1),'voice.mp3');assert.equal(element.currentTime,.7);element.onplaying();assert.equal(p.needsGesture,false);assert.equal(elements,1);p.setVolume(0);assert.equal(element.muted,true);p.stop();
});

test('returning to the game does not unpause voices blocked by the story UI',async()=>{
 const s=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
 const a=s.indexOf('function createVoicePlayer('),b=s.indexOf('// Generated from reachable gameplay',a);
 const sandbox={navigator:{userAgent:'iPhone',platform:'iPhone',maxTouchPoints:5},voiceLineKey:l=>l.text,voiceSpeaker:l=>l.speaker,duelMobVoiceBoost:()=>1,actThreeVoiceGain:()=>1,setTimeout,clearTimeout};
 const create=vm.runInNewContext(s.slice(a,b)+'\ncreateVoicePlayer',sandbox);
 let media;
 const played=[];
 const p=create({manifest:{hello:{file:'voice.mp3'}},storage:{},makeAudio:()=>media={currentTime:0,play(){played.push([this.src,this.currentTime]);return Promise.resolve();},pause(){},removeAttribute(){this.src='';},load(){}}});
 p.unlock();await new Promise(setImmediate);
 p.play({text:'hello',speaker:'cat'},'a');media.currentTime=.7;
 p.setSuspended(true);p.setSuspended(true,{source:'page'});
 const prior=played.length;
 p.setSuspended(false,{source:'page'});assert.equal(played.length,prior);
 p.setSuspended(false);assert.deepEqual(played.at(-1),['voice.mp3',.7]);assert.equal(played.length,prior+1);
 p.stop();
});

test('120 voiced lines and repeated lookahead use a single iPhone audio element',async()=>{
 const s=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
 const manifest=Object.fromEntries(Array.from({length:120},(_,i)=>['line'+i,{file:i+'.mp3'}]));
 const a=s.indexOf('function createVoicePlayer('),b=s.indexOf('// Generated from reachable gameplay',a);
 const sandbox={navigator:{userAgent:'iPhone',platform:'iPhone',maxTouchPoints:5},voiceLineKey:l=>l.text,voiceSpeaker:l=>l.speaker,duelMobVoiceBoost:()=>1,actThreeVoiceGain:()=>1,setTimeout,clearTimeout};
 const create=vm.runInNewContext(s.slice(a,b)+'\ncreateVoicePlayer',sandbox);
 let elements=0;
 const p=create({manifest,storage:{},makeAudio:()=>{elements++;return {currentTime:0,play:()=>Promise.resolve(),pause(){},removeAttribute(){this.src='';},load(){}}}});
 p.unlock();await new Promise(setImmediate);
 for(let i=0;i<120;i++){p.play({text:'line'+i,speaker:'cat'},'sample-'+i);for(let j=0;j<16;j++)p.prepare({text:'line'+(i+1),speaker:'cat'});}
 assert.equal(elements,1);p.stop();
});

test('stalled native audio retries at its previous position without unloading',async()=>{
 const s=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
 const a=s.indexOf('function createVoicePlayer('),b=s.indexOf('// Generated from reachable gameplay',a);
 const pending=new Map();let timerSeq=0;
 const sandbox={navigator:{userAgent:'iPhone',platform:'iPhone',maxTouchPoints:5},voiceLineKey:l=>l.text,voiceSpeaker:l=>l.speaker,duelMobVoiceBoost:()=>1,actThreeVoiceGain:()=>1,
 setTimeout(fn,ms){const id=++timerSeq;pending.set(id,{fn,ms});return id;},clearTimeout(id){pending.delete(id);}};
 const create=vm.runInNewContext(s.slice(a,b)+'\ncreateVoicePlayer',sandbox);
 let media;const positions=[];
 const p=create({manifest:{hello:{file:'voice.mp3'}},storage:{},makeAudio:()=>media={currentTime:0,play(){positions.push(this.currentTime);return Promise.resolve();},pause(){},removeAttribute(){this.src='';this.currentTime=0;},load(){}}});
 p.unlock();await new Promise(setImmediate);p.play({text:'hello',speaker:'cat'},'a');media.currentTime=.7;
 p.setSuspended(true,{source:'page'});p.setSuspended(false,{source:'page',recoverStall:true});
 const clock=[...pending.values()].find(x=>x.ms===2500);assert.ok(clock);clock.fn();
 assert.equal(p.needsGesture,true);assert.equal(media.src,'voice.mp3');
 p.unlock();assert.equal(positions.at(-1),.7);p.stop();
});
