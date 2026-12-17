import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const s=readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const section=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
const create=vm.runInNewContext(section('const LUNA_VICTORY_OBSERVE_SECONDS','function lunaNearby')+'\n({lunaVictoryObservation,stepLunaVictoryObservation,secondActLife})',{
 advanceActTwo:(state,delta)=>{state.hour=Math.min(105,state.hour+delta);state.ending={name:'第二幕クリア'};state.actOne.status='clear';},
 homeSpot:(room,place)=>({x:room===102?445:275,y:425,zone:'room',room,place}),
 holdStoryResident:(resident,state,p)=>{resident.position=p;},
});
function state(outcome='clear'){
 return {hour:84,residents:[{type:'cat'},{type:'hostess'}],actOne:{chapter:2,started:true,status:outcome==='clear'?'playing':'bad',completed:['bag','duel'],duel:{round:4,outcome,dialogueComplete:true}}};
}
test('clear route holds the player with Luna in 102, then reaches the existing dawn epilogue',()=>{
 const v=state();create.secondActLife(v);
 assert.equal(v.residents[1].position.room,102);
 assert.equal(v.residents[0].position.room,101);
 assert.equal(create.stepLunaVictoryObservation(v,3),true);
 assert.equal(v.hour,84);
 const reloaded=JSON.parse(JSON.stringify(v));assert.equal(reloaded.actOne.duel.quietElapsed,3);
 assert.equal(create.stepLunaVictoryObservation(reloaded,4.9),true);
 assert.equal(reloaded.ending,undefined);
 create.stepLunaVictoryObservation(reloaded,.2);
 assert.equal(reloaded.hour,105);assert.equal(reloaded.ending.name,'第二幕クリア');
 assert.equal(create.stepLunaVictoryObservation(reloaded,30),false);
});
test('failure, incomplete duel dialogue, and pending choices do not enter the victory observation',()=>{
 for(const outcome of ['yandere','domination'])assert.equal(create.lunaVictoryObservation(state(outcome)),false);
 const v=state();v.actOne.duel.dialogueComplete=false;assert.equal(create.lunaVictoryObservation(v),false);
 v.actOne.duel.dialogueComplete=true;v.actOne.pending={scene:'duel'};assert.equal(create.lunaVictoryObservation(v),false);
});
test('observation does not draw a procedural mini while approved art is unavailable',()=>{
 const draw=vm.runInNewContext(section('function drawSprite(', 'function drawPortrait(')+'\ndrawSprite',{
 CHARACTER_ART:{cat:{image:null}},MINI_EMOTION_ART:{cat:{image:null}},
 });
 const forbidden=new Proxy({}, {get(_target,key){throw Error('unexpected draw '+key);}});
 draw(forbidden,'cat',10,10);draw(forbidden,'manager',10,10);draw(forbidden,'hostess',10,10);
});
test('story image prefetch does not load unused residents and unrelated battle poses',async()=>{
 const requests=[];const art=type=>({src:type,poses:{sit:{src:type+'-sit'},clean:{src:type+'-clean'},chat:{src:type+'-chat'},battle_hit:{src:type+'-battle'}}});
 const cast=Object.fromEntries(['manager','cat','hostess','rabbit','patron','bear'].map(t=>[t,art(t)]));
 const mini=Object.fromEntries(Object.keys(cast).map(t=>[t,{src:t+'-mini'}]));
 const load=vm.runInNewContext(section('function loadCharacterArt(', '// Authored conflicts')+'\nloadCharacterArt',{
  SCENE_ART:{src:'world'},CHARACTER_ART:cast,MINI_EMOTION_ART:mini,
  assignImage:async(a,p,src)=>{if(src)requests.push(src);},window:{requestIdleCallback:queueMicrotask},
 });
 await load(()=>{},undefined,()=>true,new Set(['cat','manager']));await new Promise(setImmediate);
 assert.ok(requests.includes('world')&&requests.includes('cat-clean')&&requests.includes('manager-chat'));
 assert.ok(!requests.some(x=>/hostess|rabbit|patron|bear/.test(x)));
});

test('an epilogue with missing art still opens and removes the fade',async()=>{
 const root={setAttribute(){},animate(){return {finished:Promise.resolve(),play(){},pause(){},cancel(){}}},remove(){this.removed=true;}};
 const doc={createElement:()=>root,addEventListener(){},removeEventListener(){}};
 const start=vm.runInNewContext(section('function startEpilogueTransition(', '// Brief local Foley')+'\nstartEpilogueTransition',{
  storyStopped:()=>false,setStoryTimeout:setTimeout,clearStoryTimeout:clearTimeout
 });
 let swaps=0;
 await new Promise(resolve=>start({ownerDocument:doc,append(){}},'fade',()=>swaps++,resolve,{ready:()=>Promise.reject(Error('image unavailable'))}));
 assert.equal(swaps,1);assert.equal(root.removed,true);
});
