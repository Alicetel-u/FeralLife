import test from 'node:test';
import assert from 'node:assert/strict';
import {createNormalBgm} from '../src/bgm.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('rewind drains the live cue in 180ms and does not start the clock track, even after another gesture',async()=>{
  const original={now:performance.now,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  let frame,now=0;
  globalThis.requestAnimationFrame=fn=>{frame=fn;return 1};
  globalThis.cancelAnimationFrame=()=>{};
  performance.now=()=>now;
  const tracks=Array.from({length:12},()=>({paused:true,count:0,play(){this.count++;this.paused=false;return Promise.resolve()},pause(){this.paused=true}}));
  const tick=t=>{now=t;frame(t);};
  try{
    const bgm=createNormalBgm(...tracks),bad=tracks[2],clock=tracks[4],uneasy=tracks[5];
    await bgm.setScene(false,'bad');await bgm.unlock();assert.equal(bad.paused,false);
    assert.equal(bad.volume,.35);
    bad.currentTime=4;
    bgm.fadeForRewind();tick(90);
    assert.ok(bad.volume>.08 && bad.volume<.09);assert.equal(bad.paused,false);
    bgm.fadeForRewind();await bgm.unlock();tick(180);
    assert.ok(tracks.every(track=>track.paused));assert.equal(clock.count,0);assert.equal(bad.currentTime,4);
    assert.equal(bgm.volume,.35);await bgm.setSuppressed(false);
    assert.ok(tracks.every(track=>track.paused));
    await bgm.setScene(false,'uneasy');assert.equal(uneasy.paused,false);
    assert.equal(uneasy.volume,.35);assert.equal(clock.count,0);
    bgm.fadeForRewind(false);assert.ok(tracks.every(track=>track.paused));
  }finally{
    performance.now=original.now;globalThis.requestAnimationFrame=original.requestAnimationFrame;globalThis.cancelAnimationFrame=original.cancelAnimationFrame;
  }
});

test('app routes both the clock and its exit to silence, not to the clock song',()=>{
 const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const f=source.slice(source.indexOf('function syncNormalBgm(){'),source.indexOf("modal.addEventListener('luna-film-phase'"));
 for(const phase of ['clock','return']){
  let calls=0;
  vm.runInNewContext(f+';syncNormalBgm()',{
   document:{hidden:false},state:{actOne:{chapter:3}},
   modal:{open:true,classList:{contains(){return false;}},querySelector(s){return s==='.rewind-screen'?{dataset:{rewindPhase:phase}}:null;}},
   normalBgm:{fadeForRewind(animate){assert.equal(animate,true);calls++;},setScene(){assert.fail('should be silent');}}
  });
  assert.equal(calls,1);
 }
});
