import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

test('boot has no measurement screen and the cache version matches',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const version=html.match(/name="app-version" content="([^"]+)"/)[1];
 assert.doesNotMatch(html,/boot-diagnostics|boot-report|bootdiag|getEntriesByType|計測結果/);
 assert.match(html,new RegExp(`styles\\.css\\?v=${version.replaceAll('.','\\.')}`));
 assert.match(html,new RegExp(`src/app\\.js\\?v=${version.replaceAll('.','\\.')}`));
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,new RegExp(`BUILD_VERSION='${version}'`));
 for(const file of ['src/app.js','src/act-two.js','src/act-two-duel-stage.js']){
  for(const pin of readFileSync(new URL('../'+file,import.meta.url),'utf8').matchAll(/\?v=([^'"]+)/g))assert.equal(pin[1],version,file);
 }
});

test('a restored fire waits at START without replaying or saving before the title',()=>{
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  const source=app.slice(app.indexOf('function frame(now)'),app.indexOf('\nsyncStageCursor();',app.indexOf('function frame(now)')));
  let scheduled=0;
  const context={lastTime:0,renderer:{last:0},state:{ending:true,actOne:{status:'bad'}},endingShown:false,
    document:{hidden:false,documentElement:{classList:{contains:()=>false}},querySelector:selector=>selector==='#entry-gate:not([hidden])'?{}:null},
    requestAnimationFrame:()=>scheduled++};
  vm.createContext(context);
  vm.runInContext(source+'\nframe(100);frame(200);',context);
  assert.equal(scheduled,2);
  assert.equal(context.renderer.last,200);
  assert.equal(context.endingShown,false);
  assert.equal(context.state.ending,true);
});

test('START is available without poster downloads and unlocks sound only on the click',async()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const boot=app.slice(app.indexOf('async function finishBoot(){'),app.indexOf('\nfinishBoot();'));
 let start,shown=0,unlocks=0,world=0;
 const warmed=[];
 const gate={hidden:true,remove(){this.removed=true;},querySelector:()=>({addEventListener:(type,handler)=>{start=handler;}})};
 const screen={classList:{add(){}},remove(){this.removed=true;}};
 const elements={'entry-gate':gate,'boot-screen':screen};
 const context={previewType:null,paintBootProgress(){},$:id=>elements[id],
    requestAnimationFrame:fn=>fn(),setTimeout:fn=>fn(),matchMedia:()=>({matches:true}),
    document:{documentElement:{classList:{remove(){}}},getElementById:id=>elements[id]},
    window:{kemonoBoot:{destroy(){}}},location:{search:''},URLSearchParams,
    state:{actOne:{}},startWorldArt(){world++;},warmHD2DRoom(room){warmed.push(room);},showGameTitle:()=>shown++,normalBgm:{unlock:()=>{unlocks++;return Promise.resolve();}}};
 vm.createContext(context);vm.runInContext(boot,context);await context.finishBoot();
 assert.equal(screen.removed,true);assert.equal(gate.hidden,false);assert.equal(shown,0);assert.equal(unlocks,0);assert.deepEqual(warmed,[]);
 start();assert.equal(shown,1);assert.equal(unlocks,1);assert.equal(world,0);assert.deepEqual(warmed,[101]);
});

function artHarness(){
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const source=app.slice(app.indexOf('const TITLE_ART_SOURCES='),app.indexOf('const talk ='));
 const stores=Array.from({length:4},(_,i)=>({dataset:{titleArt:String(i)},handlers:{},addEventListener(n,fn){this.handlers[n]=fn;},removeAttribute(name){delete this[name];}}));
 const poster={isConnected:true,querySelectorAll:()=>stores};
 const ctx={EVENT_EXPRESSIONS:{hostess:{happy:'luna.png'},sister:{happy:'nemu.png'},cat:{tired:'moku.png'}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,poster,stores};
}
test('title city and Moku load before side portraits; one bad image never prevents the others',async()=>{
 const {ctx,poster,stores}=artHarness();
 ctx.mountTitleArt(poster);
 assert.deepEqual(stores.map(x=>x.src),['assets/apartments.compact.webp',undefined,undefined,'moku.png']);
 assert.equal(stores[0].fetchPriority,'high');
 stores[0].handlers.error();stores[3].handlers.load();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(stores.map(x=>x.src),[undefined,'luna.png','nemu.png','moku.png']);
 assert.equal(stores[1].fetchPriority,'low');
});
test('leaving the title cancels unsent side-portrait work',async()=>{
 const {ctx,poster,stores}=artHarness();
 ctx.mountTitleArt(poster);
 poster.isConnected=false;
 stores[0].handlers.load();stores[3].handlers.load();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(stores[1].src,undefined);assert.equal(stores[2].src,undefined);
});

test('a load failure before the body exists still offers retry when the loading screen mounts',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const elements={},listeners={};
 const context={window:{},document:{getElementById:id=>elements[id],addEventListener:(name,fn)=>listeners[name]=fn}};
 vm.createContext(context);vm.runInContext(script,context);
 context.window.kemonoBoot.fail('読み込みを完了できませんでした。再読み込みしてください');
 elements['boot-label']={};elements['boot-retry']={hidden:true};listeners.readystatechange();
 assert.equal(elements['boot-retry'].hidden,false);assert.match(elements['boot-label'].textContent,/再読み込み/);
});
