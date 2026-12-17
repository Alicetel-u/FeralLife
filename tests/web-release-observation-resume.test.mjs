import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const src=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
test('new ally follows the authored room-to-hall cut, including the pictured eighth line',()=>{
 const a=src.indexOf('const LUNA_NEW_ALLY_ID='),b=src.indexOf('const OBSERVATION_BEATS=',a);
 const c=vm.runInNewContext(src.slice(a,b)+'\n({newAllySceneCamera,newAllyPosition,lines:ACT_TWO_OBSERVATION_BEATS[0].lines})',{ACT_TWO_SECOND_OBSERVATION_BEATS:[],homeSpot:()=>({x:0,y:0,zone:'room',room:101})});
 const current={id:'luna-new-ally',index:7,elapsed:1.8};
 const state={selected:102,actOne:{chapter:2,started:true,status:'playing',observation:{current}}};
 assert.match(c.lines[7].text,/二人とも落ち着いて/);
 assert.equal(c.newAllyPosition(state,'hostess').zone,'hall');
 assert.equal(c.newAllySceneCamera(state),'exterior');
 current.index=2;assert.equal(c.newAllySceneCamera(state),'interior');
 current.index=3;assert.equal(c.newAllySceneCamera(state),'exterior');
 state.selected=101;assert.equal(c.newAllySceneCamera(state),null);
});
test('one foreground event cannot resume through another outstanding background reason',()=>{
 const a=src.indexOf('function createPagePlaybackLifecycle'),b=src.indexOf('const playbackLifecycle=',a);
 const c=vm.runInNewContext(src.slice(a,b)+'\ncreatePagePlaybackLifecycle()');
 assert.equal(c.set('page',true),true);
 assert.equal(c.set('visibility',true),true);
 assert.equal(c.set('blur',false),true);
 assert.equal(c.set('page',false),true);
 assert.equal(c.set('visibility',false),false);
 assert.equal(c.stopped,false);
 assert.match(src,/if\(playbackLifecycle.stopped\|\|document.hidden\|\|document.documentElement/);
 assert.match(src,/const observationStopped=resuming\|\|stopped/);
});
