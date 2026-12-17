import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>readFileSync(new URL((name.startsWith('assets/')?'../':'../web-release/')+name,import.meta.url));
const js=read('src/game-bundle.js').toString(),html=read('index.html').toString();
function between(text,a,b){const i=text.indexOf(a),j=text.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return text.slice(i,j);}
const digest=x=>createHash('sha256').update(x).digest('hex');
const hashes={
 'basement-alone':'1e6963bcee9beacba9317c79abcf40dd703a3f1cc893e3002103a708ee6b8f13',
 'basement-notes':'f7530a695308f4c8b1a5c73934a30a4af1c1727ba41753fd6d253006eda447f2',
 'basement-shock':'c9712a81327862df8f627c20fdc7c37c9c2e4ba266d789c84868f4e71d71ce7b',
 'distant-road-shift':'5baddaa57c70a26f3e06aa7bd60dc8250df24b3508b0757480c5db251525da79',
 'distant-road-walk':'1a583c1c1dfee376f1d2b5cf287b55710ab603af77ea9cc2d180e290d1e9169b',
 'porch-attack-undead':'77a1fa578657bbb9483b3a4ad6c1cdc8f9ee92d417b4e08f0c0094431afcbf6e',
 'porch-attack':'3691f2cf8d8479d0ce7623b77e4b7e019c5a1204b49cd8e16097e27f66e1bf5f'
};
test('all seven approved chapter-three stills are packaged byte for byte and routed to the current build',()=>{
 const body=between(js,'const restoredChapterThreeStills=','const homeA=');
 const url='https://example.test/check/index.html?preview=act-three-home';
 const resolve=new Function('URL','location',body+'return restoredChapterThreeImage;')(URL,{href:url});
 const used=[...new Set([...js.matchAll(/(?:homeA\('[^']+','|restoredChapterThreeImage\(')([a-z-]+-v21\.webp)/g)].map(m=>m[1]))];
 assert.deepEqual(used.sort(),Object.keys(hashes).map(n=>n+'-v21.webp').sort());
 for(const [name,hash] of Object.entries(hashes)){
  const file=name+'-v21.webp',path='assets/events/chapter3/home/'+file;
  assert.equal(digest(read(path)),hash);
  assert.equal(resolve(file),'https://example.test/check/'+path);
 }
 assert.equal(resolve('home-entrance.webp'),'assets/events/chapter3/home/home-entrance.webp');
});
test('title very first assets are lightweight derivatives and not gated on the START handler',()=>{
 assert.ok(html.indexOf('assets/title-fast/moku.webp')<html.indexOf('id="entry-start"'));
 assert.match(html,/if\(!matchMedia\('\(max-width:700px\)'\)\.matches\)/);
 assert.equal(read('assets/title-fast/moku.webp').subarray(8,12).toString(),'WEBP');
 assert.equal(read('assets/title-fast/background.webp').subarray(8,12).toString(),'WEBP');
 assert.ok(read('assets/title-fast/moku.webp').length+read('assets/title-fast/background.webp').length<800000);
 const start=between(js,"entryGate.querySelector('#entry-start')","},{once:true});");
 assert.match(start,/if\(state.actOne\)showGameTitle\(\);else startWorldArt\(\)/);
 assert.match(start,/normalBgm\.unlock/);
});
const clock=()=>{
 const images=[],timers=new Map();let serial=0;
 class Image{set src(src){images.push({src,image:this});}decode(){return this.broken?Promise.reject(Error()):Promise.resolve();}}
 const src=between(js,'function createCinemaArtWindow(){','function startActTwoOpening(');
 const {create,find}=new Function('Image','setTimeout','clearTimeout',src+'return {create:createCinemaArtWindow,find:nextCinemaArt};')(Image,(f)=>{timers.set(++serial,f);return serial;},k=>timers.delete(k));
 return {create,find,images,timers};
};
test('current shot does not wait for a later shot, next warm deduplicates and promotes',async()=>{
 const {create,find,images}=clock(),cache=create();
 const first=cache.wait(['a','a']);assert.deepEqual(images.map(i=>i.src),['a']);images[0].image.onload();await first;
 cache.warm(['a'],find(['a'],[['a'],['b'],['c']]));assert.deepEqual(images.map(i=>i.src),['a','b']);assert.equal(images[1].image.fetchPriority,'low');
 const next=cache.wait(['b']);assert.equal(images.length,2);assert.equal(images[1].image.fetchPriority,'high');
 images[1].image.onload();await next;cache.warm(['b'],[]);assert.equal(cache.ready(['a']),false);assert.equal(cache.ready(['b']),true);assert.equal(cache.ready([]),true);
});
test('cinema image network/decode failure and timeout do not poison retry',async()=>{
 const {create,images,timers}=clock(),cache=create();
 const p=cache.wait(['x']);images[0].image.onerror();await assert.rejects(p);
 const p2=cache.wait(['x']);images[1].image.broken=true;images[1].image.onload();await assert.rejects(p2);
 const p3=cache.wait(['x']);for(const timeout of timers.values())timeout();await assert.rejects(p3);
 const p4=cache.wait(['x']);images[3].image.onload();await p4;assert.equal(cache.ready(['x']),true);
});
test('Act 2 opening, Act 3 film and rewind target only their own scene image sets',()=>{
 for(const [a,b] of [['function startActTwoOpening(','// A self-contained cinematic.'],['function startActThree(root,','function actThreeTitleFrame('],['function startActThreeAfter(root,','// Dialogue supplied by the user']]){
  const own=between(js,a,b);assert.match(own,/art\.wait\(current\)/);assert.match(own,/art\.warm\(current,nextCinemaArt/);assert.doesNotMatch(own,/Promise\.all\((ACT_TWO_OPENING|ACT_THREE)/);
 }
 assert.match(js,/ready:\(\)=>prepareEpilogueAssets\(src\)/);
});
test('world art retry capped at three; no negative mini-character or old broom reintroduced',async()=>{
 const images=[],timers=[];
 class Image{set src(x){images.push(this);}}
 const src=between(js,'const imageCache=new Map();','async function assignImage');
 const make=new Function('Image','setTimeout',src+'return loadImage')(Image,(f,ms)=>timers.push([f,ms]));
 const load=make('art.webp');assert.equal(load,make('art.webp'));assert.equal(images.length,1);
 images[0].onerror();assert.equal(timers[0][1],750);timers.shift()[0]();
 images[1].onerror();assert.equal(timers[0][1],2000);timers.shift()[0]();
 images[2].onload();assert.equal(await load,images[2]);assert.equal(timers.length,0);
 assert.doesNotMatch(js,/drawCaretakerBroom|expression-v7\/(angry|serious)\.webp/);
});
test('map DOM defers all map stills and bridge rewind no longer waits for all street art',()=>{
 const map=between(js,'function actThreeMapHTML()','const mapAssetLoads');
 const bridge=between(js,'function showActThreeBridgeRewind()','function showActThreeMap()');
 assert.doesNotMatch(map,/<img[^>]*\bsrc=/);
 assert.match(map,/data-map-art/);
 assert.doesNotMatch(bridge,/mapReady\.then/);
 assert.match(bridge,/actThreeMapFrameAssets\(returnFrame.step,returnFrame\)/);
});
test('map only gates on this checkpoint, store interior, or next leg when needed',()=>{
 const src=between(js,'function actThreeMapFrameAssets','function prepareActThreeMapAssets(');
 const f=new Function('ACT_THREE_MAP_SCENES','ACT_THREE_MAP_PLACES','ACT_THREE_MAP_CAST','ACT_THREE_MIMI_MINI','ACT_THREE_STORE_INTERIOR','ACT_THREE_COLLAPSE_ART','ACT_THREE_MAP_ZOMBIE','ACT_THREE_MAP_EXPLOSION','actThreeMapVisualState','document','actThreeMapDialogueHTML',src+'return actThreeMapFrameAssets;')(
  {departure:{lines:[{}]},store:{lines:[{inside:true}]},bridge:{lines:[{}]}},
  [0,1,2,3,4].map(n=>({image:'map'+n})),[{image:'party'}],'mimi','store',{a:'fall',b:'after'},'horde','boom',
  scene=>({hideCharacters:scene==='bridge',collapse:scene==='bridge'}),{createElement:()=>({content:{querySelectorAll:()=>[{getAttribute:()=> 'portrait'}]}})},()=>'<img>');
 assert.deepEqual(f(0,{scene:'departure',cursor:0,seen:[]}),['map0','portrait']);
 assert.deepEqual(f(0,null,1),['map0','map1','party']);
 assert.deepEqual(f(3,{scene:'store',cursor:0,seen:[]}),['store','portrait']);
 assert.deepEqual(f(4,{scene:'bridge',cursor:0,seen:[]}),['fall','after']);
 assert.deepEqual(f(2,{seen:['return']},1),['map2','map1','party','mimi']);
});
