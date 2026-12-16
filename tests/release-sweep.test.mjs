import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ACT_THREE_HOME_CUTS,ACT_THREE_HOME_REVISION,actThreeHomeStart,actThreeHomeEntry} from '../src/act-three-home-story.js';
import {chooseObservationCard,observationTail,stateAshtray} from '../src/renderer.js';
import {VOICE_MANIFEST} from '../src/voice-manifest.js';
const src=x=>readFileSync(new URL(x,import.meta.url),'utf8');
const box=(x,y,w,h,critical=false)=>({x,y,w,h,critical});
const intersects=(a,b)=>Math.max(a.x,b.x)<Math.min(a.x+a.w,b.x+b.w)&&Math.max(a.y,b.y)<Math.min(a.y+a.h,b.y+b.h);
test('mixed-orientation observation cards avoid the speaker, other resident and controls',()=>{
 for(const [w,h] of [[320,570],[390,760],[430,932],[568,320],[844,390],[932,430],[768,1024],[1280,720]]){
  for(const x of [20,w*.5,w-20]){
   const y=h*.5;const actor=box(x-19,y-4,38,93,true),head=box(x-19,y-5,38,33,true),controls=box(w-105,8,94,55,true);
   const p={x,y,tail:true,radius:19,faceH:28,bodyH:89},avoid=[actor,head,controls];
   const d=chooseObservationCard(p,159,73,{w,h},avoid,h>w);
   assert(d.x>=12&&d.y>=12&&d.x+d.w<=w-12&&d.y+d.h<=h-12);
   assert(avoid.every(r=>!intersects(d,r))); if(observationTail(d,p,avoid))assert(d.mode!=='away');
  }
 }
});
test('only a first-act unsettled ash story puts ash on the table',()=>{
 const a={started:true,chapter:1,status:'playing',completed:[],observation:{current:{id:'ash-sign',index:0,elapsed:0}}},state={actOne:a,hour:17};
 assert.deepEqual(stateAshtray(state),{show:true,spill:0});
 a.observation.current={id:'ash-sign',index:1,elapsed:1};assert.equal(stateAshtray(state).spill,1);
 a.observation={done:['ash-sign']};a.pending={scene:'ash'};assert.deepEqual(stateAshtray(state),{show:true,spill:1});
 a.completed.push('ash');assert.equal(stateAshtray(state).show,false);
 a.completed=[];a.chapter=2;assert.equal(stateAshtray(state).show,false);
});
test('third act migrates each previously saved cursor, reads research observations before explanation, and reaches the final cut',()=>{
 assert.equal(ACT_THREE_HOME_REVISION,18);
 const ids=ACT_THREE_HOME_CUTS.map(c=>c.id);
 for(const [a,b] of [['crossing-out','crossing-in'],['crossing-back','alley-out'],['map-center','basement-hatch'],['basement-journal','finale-realization'],['finale-realization','basement-question'],['finale-window','finale-exterior']])assert(ids.indexOf(a)>=0&&ids.indexOf(a)<ids.indexOf(b));
 let prev=0;
 for(let c=0;c<83;c++){ const r=actThreeHomeStart({phase:'home-story',homeCursor:c,homePage:1});assert(r.homeCursor>=prev);assert.equal(r.homeRevision,18);assert.equal(actThreeHomeEntry(r.homeCursor,r.homePage).cursor,r.homeCursor);prev=r.homeCursor;}
 assert.equal(actThreeHomeEntry(actThreeHomeStart({phase:'complete',homeBasementDone:true}).homeCursor).cut.id,'basement-journal');
 assert(actThreeHomeEntry(999,999).last);
 assert(src('../src/app.js').includes("'feral-act-one-v1'"));
});
test('targeted dialogue points to its own newly encoded bytes',()=>{
 const keys=Object.values(VOICE_MANIFEST).filter(x=>/acting-v1|manager-e-notch/.test(x.file));
 assert.equal(keys.length,6);
 for(const k of keys){assert(existsSync(k.file));assert(readFileSync(k.file).length>10000);}
 const e=keys.find(k=>k.file.includes('manager-e-notch'));assert(e.text.includes('煙だらけ'));
 assert.equal(createHash('sha256').update(readFileSync(e.file)).digest('hex'),'2ea4223999df054cb31f3178d54c7a6b1c759a4d8fdfd7f4b8bae34fa41bcf39');
});
