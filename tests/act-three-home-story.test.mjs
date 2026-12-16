import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACT_THREE_BASEMENT_CURSOR,ACT_THREE_HOME_CUTS,actThreeHasUnreadBasement,actThreeHomeEntry,actThreeHomeHTML} from '../src/act-three-home-story.js';
import {chapterDialogueControlsHTML} from '../src/dialogue-controls.js';

test('home continuation preserves the agreed story, dialogue and stopping point',()=>{
 const cuts=ACT_THREE_HOME_CUTS;
 const lines=cuts.flatMap(c=>c.lines);
 assert.equal(lines[0].text,'四人は、けもの荘へ戻った。');
 assert.deepEqual(cuts.filter(c=>c.id.startsWith('map-')).map(c=>c.id),['map-marks','map-center']);
 const indices=['窓辺に、古い双眼鏡が置いてあった。','ゾンビだった人が、人に戻ったの。二回も','三つの印を見比べる。どれも、けもの荘から同じくらい離れているように見えた。','夜中に裏の物置に入って、朝まで出てこないことがあったニャ','狭いところが好きな変態かと思ってたニャ'].map(text=>lines.findIndex(l=>l.text===text));
 assert(indices.every((i,j)=>i>=0&&(j===0||i>indices[j-1])));
 assert.equal(cuts.find(c=>c.id==='shed').lines.at(-1).text,'大家は表の階段を下り、建物の脇を回って裏の物置へ向かった。');
 assert.deepEqual(cuts.slice(-3).map(c=>c.id),['basement-hatch','basement-stairs','basement-journal']);
 assert.equal(actThreeHomeEntry(ACT_THREE_BASEMENT_CURSOR).cut.id,'basement-hatch');
 assert.match(cuts.at(-3).lines.find(l=>l.speaker==='manager').text,/いや、絶対なかったぞ！/);
 assert.match(lines.at(-1).text,/前の大家も、時間を巻き戻してたのか/);
 assert(!lines.some(l=>/死だけが、こっちに|前の大家は俺/.test(l.text)));
 for(const c of cuts.slice(-3))assert.ok(readFileSync(new URL('../'+c.image,import.meta.url)).length>10000);
 assert.ok(readFileSync(new URL('../assets/audio/act3-basement-steps.mp3',import.meta.url)).length>1000);
 assert.match(cuts.find(c=>c.id==='porch').image,/home-entrance\.webp$/);
 for(const id of ['porch-close','porch-return','look-up'])assert.match(cuts.find(c=>c.id===id).image,/home-entrance-close\.webp$/);
 assert(!lines.some(l=>/手ぶらだった|復元不可|それ、お前の部屋/.test(l.text)));
 assert(!cuts.some(c=>c.image.includes('assets/characters')));
});

test('home uses the unchanged shared controls and clamps saved dialogue/page offsets',()=>{
 const markup=actThreeHomeHTML();
 assert(markup.includes(chapterDialogueControlsHTML()));
 assert(!/map-party|observation-v4|mini-emotions/.test(markup));
 const last=actThreeHomeEntry(1e8,1e8);
 assert(last.last);
 assert.equal(last.cut.id,'basement-journal');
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
 assert.match(app,/onHome:homeAlreadyRead\?null:showActThreeHome/);
 assert.match(app,/phase:'complete',afterSeen:true,homeStoryDone:true,homeBasementDone:true/);
 assert.match(app,/if\(actThreeHasUnreadBasement\(progress\)\)showActThreeHome\(\)/);
 assert.match(app,/homeCursor:start\?progress.homeCursor\|\|0:actThreeHasUnreadBasement\(progress\)\?ACT_THREE_BASEMENT_CURSOR:0/);
 assert.equal(actThreeHasUnreadBasement({phase:'complete',homeStoryDone:true}),true);
 assert.equal(actThreeHasUnreadBasement({phase:'complete',homeStoryDone:true,homeBasementDone:true}),false);
 assert.equal(actThreeHasUnreadBasement({phase:'map'}),false);
 assert.match(app,/setScene\(homeStairQuiet\|\|actThreeCollapse/);
 assert.match(app,/if\(progress.phase==='home-story'\)\{showActThreeHome\(\);return;\}/);
 assert.match(app,/onCursor:\(homeCursor,homePage\)/);
 assert.match(map,/if\(progress.scene==='bridge'\)\{voice\?\.stop\(\);onLoop\(\);return;\}/);
 assert.match(map,/if\(!onHome\|\|progress\?\.scene!=='homecoming'\)return false/);
 assert.match(mods,/'act-three-home-story'/);
});
