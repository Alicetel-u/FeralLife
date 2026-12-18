import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const block=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
test('Moku is preloaded before the prologue, and skipping waits boundedly for the first portrait',()=>{
 assert.match(s,/const firstPortrait=prepareOpeningMokuPortrait\(\);\s*openModal\(openingPrologueHTML\(\)\)/);
 const f=block('function prepareOpeningMokuPortrait','const INITIAL_MOKU_LINES');
 assert.match(f,/image\.src=EVENT_EXPRESSIONS\.cat\.neutral/);
 assert.match(f,/Promise\.race\(\[firstPortrait,deadline\]\)\.then\(reveal,reveal\)/);
 assert.match(f,/setStoryTimeout\(resolve,2400\)/);
});
test('first observation smoking is on the open-air hall, with a stair path to the unchanged street conversation',()=>{
 const routes=vm.runInNewContext(block('const MOKU_SMOKE_HALL','function mokuHomeJourney')+ '\n({mokuOutsideSmokePath,mokuMeetLandlordPath})');
 const smoke=routes.mokuOutsideSmokePath({x:300,y:433,zone:'room'});
 assert.equal(smoke.at(-1).zone,'hall');
 assert.equal(smoke[1].x,331);
 assert.equal(routes.mokuMeetLandlordPath(smoke.at(-1)).map(p=>p.zone).join(','),'hall,hall,street,street');
 assert.match(s,/"id": "outside-smoke",[\s\S]{0,150}"place": "hall"/);
 assert.match(s,/if\(restored\)restoreMokuSmokeHall\(state\)/);
});
test('landlord stands while idle and the observation canvas is painted before the dialogue closes',()=>{
 const frame=vm.runInNewContext(block('function managerFrame(','function advanceManager(')+'\nmanagerFrame');
 assert.equal(frame({chat:false,pose:'clean'},10),'idle');
 assert.equal(frame({chat:true,pose:'clean_a'},10),'idle');
 assert.equal(frame({chat:true,pose:'retort'},10),'retort');
 assert.equal(frame({pose:'idle'},10,true,0),'walk_a');
 assert.match(block('function closeModal()',"modal.addEventListener('close'"),/renderer\.draw\(state,performance\.now\(\),true,\[\]\);syncObservationScenePlacement\(0\);[\s\S]*modal\.close\(\)/);
});
