import test from 'node:test';
import assert from 'node:assert/strict';
import {COMIC_INSERTS,comicInsertFor,comicInsertHTML,findComicInsertSlot} from '../src/comic-insert.js';
import {eventStageHTML} from '../src/event-stage.js';

const line={speaker:'narrator',text:'枠の表示を確認するための仮文。'};
const entry={scene:'fixture',...line,src:'assets/comic-inserts/fixture.webp',alt:'確認用の仮画像'};
test('an unregistered line means no DOM, no request or story modification',()=>{
 assert.equal(comicInsertFor('fixture',line),null);
 assert.equal(comicInsertHTML(null),'');
 const e={detail:line.text,lines:[line],cast:['cat']};
 assert.equal(eventStageHTML(e,[]),eventStageHTML(e,[],0,0,{comicInsert:null}));
 assert.doesNotMatch(eventStageHTML(e,[]),/story-comic-insert|comic-inserts/);
});
test('only the exact registered scene, speaker and first page of a line show an insert',()=>{
 const entries=[entry];
 assert.equal(comicInsertFor('fixture',line,{entries}),entry);
 assert.equal(comicInsertFor('other',line,{entries}),null);
 assert.equal(comicInsertFor('fixture',{...line,speaker:'cat'},{entries}),null);
 assert.equal(comicInsertFor('fixture',{...line,text:'前の行'},{entries}),null);
 assert.equal(comicInsertFor('fixture',line,{page:1,entries}),null);
 assert.equal(comicInsertFor('fixture',line,{blocked:true,entries}),null);
 assert.equal(comicInsertFor('fixture',line,{entries:[entry,entry]}),null);
});
test('validated images render inert, escaped, and initially hidden until placement',()=>{
 assert.match(comicInsertHTML({...entry,alt:'\"仮<絵>'}),/aria-hidden="true".+alt="&quot;仮&lt;絵&gt;"/);
 for(const src of ['https://unknown.example/asset.png','assets/comic-inserts/../other.png','javascript:1','assets/comic-inserts/test.svg'])assert.equal(comicInsertHTML({...entry,src}),'');
 assert.match(comicInsertHTML({...entry,src:'assets/comic-inserts/fixture.webp?v=abc3'}),/<img /);
 const e={detail:line.text,lines:[line],cast:['cat']};
 const before=eventStageHTML(e,[]);
 const after=eventStageHTML(e,[],0,0,{comicInsert:entry});
 assert.equal(after.replace(comicInsertHTML(entry),''),before);
});
test('insufficient space hides the insert rather than covering a portrait or dialogue',()=>{
 for(const [w,h] of [[360,450],[390,520],[1366,580]]) {
  assert.equal(findComicInsertSlot({w,h},[{x:0,y:0,w,h}]),null);
  const a={x:0,y:0,w:w*.55,h};
  const p=findComicInsertSlot({w,h},[a]);
  assert.ok(p&&p.x>a.w&&p.y>=0&&p.x+p.w<w&&p.y+p.h<h);
 }
});

test('all registered art is a unique cue and an existing local WebP',async()=>{
 const {readFile}=await import('node:fs/promises');
 const keys=new Set();
 for(const entry of COMIC_INSERTS){
  const key=JSON.stringify([entry.scene,entry.speaker,entry.text]);
  assert.ok(!keys.has(key));keys.add(key);
  assert.equal(comicInsertFor(entry.scene,entry),entry);
  const buffer=await readFile(new URL('../'+entry.src,import.meta.url));
  assert.equal(buffer.subarray(8,12).toString(),'WEBP');
 }
 assert.equal(keys.size,16);
 assert.ok(COMIC_INSERTS.some(x=>x.scene==='duel:gifter'&&/抱き枕/.test(x.text)));
});
