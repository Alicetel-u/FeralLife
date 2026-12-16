import test from 'node:test';
import assert from 'node:assert/strict';
import {rewindTransitionHTML,startRewindTransition} from '../src/rewind-transition.js';

test('second act rewind shows clock and restored apartment without replaying fire',()=>{
  const html=rewindTransitionHTML('contract-sign',1,true,2);
  assert.match(html,/rewind-clock-dial/);
  assert.match(html,/data-rewind-phase="dark"/);
  assert.match(html,/src="assets\/apartments.png"/);
  assert.doesNotMatch(html,/fire-cinematic|fire-canvas/);
});

test('every rewind is free of skip and click-to-continue controls',()=>{
 for(const chapter of [1,2])for(const attempt of [1,2,3]){
  const html=rewindTransitionHTML(chapter===1?'ash-trash':'bag-return',attempt,false,chapter);
  assert.doesNotMatch(html,/data-rewind-skip|rewind-continue|data-fire-finish|<button|クリックで|スキップ/);
  assert.match(html,/rewind-white-fade/);
 }
});

test('later rewind ignores clicks and automatically exits through the dark fade',()=>{
  const originals={matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,document:globalThis.document,now:performance.now,CustomEvent:globalThis.CustomEvent};
  let now=0,frame=()=>{},done=0;
  globalThis.matchMedia=()=>({matches:false});
  globalThis.requestAnimationFrame=callback=>{frame=callback;return 123;};
  globalThis.cancelAnimationFrame=()=>{};
  globalThis.document={hidden:false};
  globalThis.CustomEvent=class extends Event{constructor(type,options){super(type,options);this.detail=options?.detail;}};
  performance.now=()=>now;
  try{
    const node=()=>{const el=new EventTarget();el.focus=()=>{};el.style={setProperty(){}};el.classList={toggle(){},add(){}};el.dataset={};return el;};
    const skip=node();skip.closest=selector=>selector==='[data-rewind-skip]'?skip:null;
    const root=new EventTarget();root.isConnected=true;root.dataset={};root.classList={add(v){root.fading=v;}};root.querySelector=selector=>selector==='[data-rewind-skip]'?skip:node();
    const stop=startRewindTransition(root,'bag-return',()=>done++,false,2,57,true);
    const skipClick=new Event('click',{bubbles:true});
    Object.defineProperty(skipClick,'target',{get(){return skip;}});
    root.dispatchEvent(skipClick);
    root.dispatchEvent(new Event('click'));
    assert.equal(done,0);
    assert.equal(root.fading,undefined);
    for(let n=0;n<95;n++){now+=100;frame(now);}
    assert.equal(root.fading,'rewind-fading');
    assert.equal(done,1);
    stop();assert.equal(done,1);
  }finally{Object.assign(globalThis,originals);performance.now=originals.now;}
});

test('rewind holds, turns both hands back, settles at the existing destination and exits without a song',()=>{
  const originals={matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,document:globalThis.document,now:performance.now};
  let now=0,frame=()=>{},done=0;
  const node=()=>({style:{setProperty(){}},dataset:{}});
  try{
    globalThis.matchMedia=()=>({matches:false});
    globalThis.requestAnimationFrame=callback=>{frame=callback;return 123;};
    globalThis.cancelAnimationFrame=()=>{};
    globalThis.document={hidden:false};
    performance.now=()=>now;
    const root=new EventTarget(),minute=node(),hour=node(),clock=node(),voice=node();
    root.isConnected=true;root.dataset={chapter:'3'};
    root.classList={add(v){root.fading=v;}};
    root.querySelector=s=>({' .rewind-hand.minute':minute,' .rewind-hand.hour':hour,' .rewind-clock':clock,' .rewind-voice':voice}[' '+s]);
    const stop=startRewindTransition(root,'',()=>done++,true,1,17.5,true,null,{clockOnly:true});
    const advance=n=>{for(let i=0;i<n;i++){now+=50;frame(now);}};
    advance(6);assert.equal(clock.dataset.clockMotion,'held');assert.equal(minute.style.transform,'rotate(180deg)');
    advance(16);assert.equal(clock.dataset.clockMotion,'reverse');
    const prior=[minute.style.transform,hour.style.transform].map(s=>parseFloat(s.slice(7)));
    advance(15);
    for(const [i,node] of [minute,hour].entries()) assert.ok(parseFloat(node.style.transform.slice(7))<prior[i]);
    advance(51);
    assert.equal(clock.dataset.clockMotion,'locked');
    assert.equal(hour.style.transform,'rotate(165deg)');
    assert.equal(minute.style.transform,'rotate(-1260deg)');
    assert.equal(root.fading,undefined);
    document.hidden=true;advance(30);assert.equal(done,0);
    document.hidden=false;advance(48);
    assert.equal(root.fading,'rewind-fading');assert.equal(done,1);
    stop();assert.equal(done,1);
  }finally{const {now:originalNow,...saved}=originals;Object.assign(globalThis,saved);performance.now=originalNow;}
});

test('reduced motion shows the destination without spinning the dial',()=>{
  const originals={matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,document:globalThis.document,now:performance.now};
  let frame=()=>{};
  try{
    globalThis.matchMedia=()=>({matches:true});
    globalThis.requestAnimationFrame=cb=>{frame=cb;return 1;};
    globalThis.cancelAnimationFrame=()=>{};
    globalThis.document={hidden:false};performance.now=()=>0;
    const elements=Object.fromEntries(['.rewind-hand.minute','.rewind-hand.hour','.rewind-clock','.rewind-voice'].map(k=>[k,{style:{},dataset:{}}]));
    const root=new EventTarget();root.isConnected=true;root.dataset={chapter:'3'};
    root.querySelector=s=>elements[s];root.classList={add(){}};
    const stop=startRewindTransition(root,'',()=>{},false,1,17.5,true,null,{clockOnly:true});
    frame(50);
    assert.equal(elements['.rewind-clock'].dataset.clockMotion,'locked');
    assert.equal(elements['.rewind-hand.minute'].style.transform,'rotate(180deg)');
    assert.equal(elements['.rewind-hand.hour'].style.transform,'rotate(165deg)');
    stop();
  }finally{const {now:originalNow,...saved}=originals;Object.assign(globalThis,saved);performance.now=originalNow;}
});
