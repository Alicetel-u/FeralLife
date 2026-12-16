import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACT_THREE_BASEMENT_CURSOR,ACT_THREE_HOME_CUTS,ACT_THREE_MIMI_ROOM_CURSOR,ACT_THREE_HOME_REVISION,ACT_THREE_JOURNAL_CURSOR,actThreeHasUnreadBasement,actThreeHasUnreadFinale,actThreeHomeStart,actThreeHomeEntry,actThreeHomeHTML} from '../src/act-three-home-story.js';
import {chapterDialogueControlsHTML} from '../src/dialogue-controls.js';

test('home continuation preserves the agreed story, dialogue and stopping point',()=>{
 const cuts=ACT_THREE_HOME_CUTS;
 const lines=cuts.flatMap(c=>c.lines);
 assert.equal(lines[0].text,'四人は、けもの荘へ戻った。');
 assert.deepEqual(cuts.filter(c=>c.id.startsWith('map-')).map(c=>c.id),['map-marks','map-center']);
 const ordered=['mimi-room','binoculars','crossing-out','crossing-in','crossing-back','alley-out','alley-in','mimi-call','map-marks','finale-bridge','map-center','shed','basement-hatch','basement-stairs','basement-journal','finale-journal','finale-realization','basement-question','finale-window-hall','finale-street','finale-window','finale-exterior'];
 const start=cuts.findIndex(c=>c.id==='mimi-room');
 assert.deepEqual(cuts.slice(start).map(c=>c.id),ordered);
 const get=id=>cuts.find(c=>c.id===id);
 assert.equal(get('crossing-out').image,get('crossing-back').image);
 assert.notEqual(get('alley-in').image,get('crossing-in').image);
 assert(get('finale-bridge').lines.every(l=>l.speaker==='manager'&&l.innerVoice&&l.unvoiced));
 assert.match(get('map-center').lines.find(l=>l.speaker==='cat').text,/狭いとこが好きな変態/);
 assert.equal(get('shed').lines.at(-1).text,'大家は表の階段を下り、建物の脇を回って裏の物置へ向かった。');
 assert.equal(actThreeHomeEntry(ACT_THREE_BASEMENT_CURSOR).cut.id,'basement-hatch');
 assert.equal(actThreeHomeEntry(ACT_THREE_JOURNAL_CURSOR).cut.id,'basement-journal');
 assert.match(get('basement-hatch').lines.find(l=>l.speaker==='manager').text,/いや、絶対なかったぞ！/);
 assert.match(get('basement-journal').lines.at(-1).text,/元大家も、時間を巻き戻してたのか/);
 assert.match(get('finale-realization').lines[1].text,/消えた未来で起きた死/);
 assert.match(get('finale-realization').lines[2].text,/誰でも殺すわけじゃない/);
 assert(get('basement-question').lines[0].innerVoice);
 assert.match(get('finale-window-hall').lines[1].text,/今夜は境目を越えない/);
 assert.match(lines.at(-1).text,/二階には、夜になっても灯り/);
 assert(!lines.some(l=>/前の大家は俺/.test(l.text)));
 for(const c of cuts.slice(start))assert.ok(readFileSync(new URL('../'+c.image,import.meta.url)).length>100,c.image);
 assert.ok(readFileSync(new URL('../assets/audio/act3-basement-steps.mp3',import.meta.url)).length>1000);
 assert.match(cuts.find(c=>c.id==='porch').image,/home-entrance\.webp$/);
 for(const id of ['porch-close','porch-return'])assert.match(cuts.find(c=>c.id===id).image,/home-entrance-close\.webp$/);
 assert(!lines.some(l=>/手ぶらだった|復元不可|それ、お前の部屋/.test(l.text)));
 assert(!cuts.some(c=>c.image.includes('assets/characters')));
});

test('home uses the unchanged shared controls and clamps saved dialogue/page offsets',()=>{
 const markup=actThreeHomeHTML();
 assert(markup.includes(chapterDialogueControlsHTML()));
 assert(!/map-party|observation-v4|mini-emotions/.test(markup));
 const last=actThreeHomeEntry(1e8,1e8);
 assert(last.last);
 assert.equal(last.cut.id,'finale-exterior');
 assert.equal(actThreeHomeEntry(-5,-1).cursor,0);
 for(let i=0;i<=last.cursor;i++){
  const a=actThreeHomeEntry(i,0),b=actThreeHomeEntry(i,1e8);
  assert.equal(b.page,b.pageCount-1);
  assert.equal(a.line,b.line);
 }
});
test('map arrival launches the continuation without removing the existing menu or bridge rewind',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const map=readFileSync(new URL('../src/act-three-map.js',import.meta.url),'utf8');
 const mods=readFileSync(new URL('../tools/game-modules.mjs',import.meta.url),'utf8');
 assert.match(app,/onHome:finaleDone\?null:showActThreeHome/);
 assert.match(app,/phase:'complete',afterSeen:true,homeStoryDone:true,homeBasementDone:true,homeFinaleDone:true/);
 assert.match(app,/\.\.\.actThreeHomeStart\(progress\)/);
 assert.equal(actThreeHasUnreadBasement({phase:'complete',homeStoryDone:true}),true);
 assert.equal(actThreeHasUnreadBasement({phase:'complete',homeStoryDone:true,homeBasementDone:true}),false);
 assert.equal(actThreeHasUnreadBasement({phase:'map'}),false);
 assert.equal(actThreeHasUnreadFinale({phase:'complete',homeBasementDone:true}),true);
 assert.equal(actThreeHasUnreadFinale({phase:'complete',homeBasementDone:true,homeFinaleDone:true}),false);
 assert.match(app,/setScene\(homeStairQuiet\|\|actThreeCollapse/);
 assert.match(app,/if\(progress.phase==='home-story'\)\{showActThreeHome\(\);return;\}/);
 assert.match(app,/onCursor:\(homeCursor,homePage\)/);
 assert.match(map,/if\(progress.scene==='bridge'\)\{voice\?\.stop\(\);onLoop\(\);return;\}/);
 assert.match(map,/if\(!onHome\|\|progress\?\.scene!=='homecoming'\)return false/);
 assert.match(mods,/'act-three-home-story'/);
});

test('legacy saves resume at the earlier unread checkpoint or migrate to the corresponding scene',()=>{
 const start=(cursor,revision)=>actThreeHomeStart({phase:'home-story',homeRevision:revision,homeCursor:cursor,homePage:1});
 const cutAt=p=>actThreeHomeEntry(p.homeCursor,p.homePage).cut.id;
 assert.equal(cutAt(actThreeHomeStart({phase:'complete',homeStoryDone:true})),'basement-hatch');
 assert.equal(cutAt(actThreeHomeStart({phase:'complete',homeStoryDone:true,homeBasementDone:true})),'basement-journal');
 assert.deepEqual(start(ACT_THREE_MIMI_ROOM_CURSOR,ACT_THREE_HOME_REVISION),{homeRevision:ACT_THREE_HOME_REVISION,homeCursor:ACT_THREE_MIMI_ROOM_CURSOR,homePage:1});
 assert.equal(start(ACT_THREE_MIMI_ROOM_CURSOR-1,17).homePage,1);
 for(const [offset,id] of [[0,'mimi-room'],[8,'crossing-out'],[14,'mimi-call'],[19,'map-marks'],[26,'map-center'],[35,'shed'],[36,'basement-hatch'],[43,'basement-journal'],[51,'finale-realization'],[2048,'basement-journal']]){
  const migrated=start(ACT_THREE_MIMI_ROOM_CURSOR+offset,17);
  assert.equal(cutAt(migrated),id,'legacy offset '+offset);
  assert.equal(migrated.homePage,0);
 }
});
