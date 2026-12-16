import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapSpeechText, WorldRenderer, WORLD_WIDTH, ObservationBubbles } from '../src/renderer.js';
import { createOuting, homeSpot, sampleJourney } from '../src/movement.js';
import {exteriorFeet} from '../src/exterior-occlusion.js';
import { speakerColors } from '../src/speaker-colors.js';

function view(name, focus = true, room = 101) {
  const renderer = Object.create(WorldRenderer.prototype);
  renderer.view = name;
  renderer.focus = focus;
  renderer.focusRoom = focus ? room : null;
  return renderer;
}
function outing(type, room, at) {
  const person = { type, room, action: 'outing' };
  person.journey = createOuting(person, 18, homeSpot(room));
  const state = { hour: at, selected: room, residents: [person] };
  return { person, state, pos: sampleJourney(person, at, 'table') };
}
function findHour(person, pred) {
  for (let hour = person.journey.startedAt; hour < person.journey.endsAt; hour += 0.002) {
    const pos = sampleJourney(person, hour, 'table');
    if (pred(pos)) return hour;
  }
  throw new Error('position not found');
}

const pen = { measureText: text => ({ width: Array.from(text).length * 10 }) };

test('observation preserves text and live, inner and memory palettes when a card is reused',()=>{
 const old=globalThis.document;
 const node=()=>({children:[],dataset:{},attrs:new Map(),style:{setProperty(k,v){this[k]=v;}},hidden:false,offsetWidth:148,offsetHeight:62,
  append(...items){for(const item of items){item.parentElement=this;this.children.push(item);}},
  remove(){this.parentElement.children=this.parentElement.children.filter(n=>n!==this);},
  setAttribute(k,v){this.attrs.set(k,v);},removeAttribute(k){this.attrs.delete(k);}});
 const box={left:0,top:0,width:390,height:700};
 const root={...node(),hidden:true,parentElement:{getBoundingClientRect:()=>box}};
 const canvas={getBoundingClientRect:()=>({...box,top:240,height:219.375})};
 try{
  globalThis.document={createElement:node,createElementNS:node,querySelectorAll:()=>[]};
  const ui=new ObservationBubbles(root,canvas),r=view('interior'),state={residents:[]},name='大家',text='ひと息。\nここだけの話。';
  r.speechAnchor=()=>({x:980,y:620,tail:true,source:''});
  for(const line of [{speaker:'cat'},{speaker:'hostess'},{speaker:'manager'},{speaker:'manager',innerVoice:true},{speaker:'manager',memoryVoice:true}]){
   r.bubbles=[{...line,name,text}];ui.render(state,r,true);
   const {card}=ui.nodes[0],[light,dark]=speakerColors(line);
   assert.equal(root.hidden,false);assert.equal(card.dataset.anchor,'speaker');
   assert.equal(card.children[0].children[0].textContent,name);assert.equal(card.children[1].textContent,text);
   assert.equal(card.style['--ob-light'],light);assert.equal(card.style['--ob-ink'],dark);
  }
  r.speechAnchor=()=>({x:980,y:620,tail:false,source:'廊下から'});ui.render(state,r,true);
  const {card,tail}=ui.nodes[0];
  assert.equal(card.dataset.anchor,'offstage');assert.equal(card.dataset.voice,'offstage');
  assert.equal(card.children[0].children[1].textContent,'廊下から');assert.equal(tail.attrs.get('display'),'none');
  assert.equal(card.dataset.anchorX,undefined);ui.render(state,r,false);assert.equal(root.hidden,true);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
test('speech preserves explicit line breaks and long dialogue without losing characters', () => {
  const text = '今日は準備の日。\n明日からちゃんと片づけるつもりだけど、まずはごはんを食べて、そのあと少し寝る。';
  const lines = wrapSpeechText(pen, text, 70);
  assert.equal(lines[0], '今日は準備の日。');
  assert.equal(lines.join(''), text.replaceAll('\n', ''));
  assert.ok(lines.length > 3);
});
test('Japanese closing punctuation stays with its preceding phrase', () => {
  const lines = wrapSpeechText(pen, '明日から。「ちゃんとする」って言った。', 50);
  assert.ok(lines.every(line => !'、。「」'.includes(line[0]) || line[0] === '「'));
  assert.ok(lines.every(line => !line.endsWith('「')));
  assert.equal(lines.join(''), '明日から。「ちゃんとする」って言った。');
});

test('a visible resident keeps the speech tail on the head, indoors and outdoors', () => {
  const indoors = outing('cat', 101, 18);
  const inside = view('interior').speechAnchor(indoors.state, 'cat');
  assert.equal(inside.tail, true);
  assert.equal(inside.source, '');
  assert.ok(inside.y < 900);

  const walker = outing('cat', 101, 18);
  const streetHour = findHour(walker.person, pos => pos.zone === 'street' && pos.x > 200 && pos.x < 900);
  const street = outing('cat', 101, streetHour);
  const renderer = view('exterior');
  const place = renderer.speechAnchor(street.state, 'cat');
  const head = renderer.projectExterior(street.pos.x, exteriorFeet(street.pos).y - 80 * 0.86, street.pos);
  const spriteTop = renderer.projectExterior(street.pos.x, exteriorFeet(street.pos).y - 80, street.pos);
  const oldLift = renderer.projectExterior(street.pos.x, exteriorFeet(street.pos).y - 108, street.pos);
  assert.equal(place.tail, true);
  assert.equal(place.source, '');
  assert.ok(Math.abs(place.y - head.y) < 1);
  assert.ok(place.y > spriteTop.y - 1);
  assert.ok(oldLift.y + 40 < place.y);

  const doorHour = findHour(walker.person, pos => pos.zone === 'hall');
  const door = view('exterior').speechAnchor(outing('cat', 101, doorHour).state, 'cat');
  assert.equal(door.tail, true);
  assert.equal(door.source, '');

  const upstairs = outing('cat', 201, 18);
  const stairsHour = findHour(upstairs.person, pos => pos.zone === 'stairs');
  const stairs = view('exterior', true, 201).speechAnchor(outing('cat', 201, stairsHour).state, 'cat');
  assert.equal(stairs.tail, true);
  assert.equal(stairs.source, '');
});

test('speech outside the screen stays at the exit and does not claim to come from the room', () => {
  const walker = outing('cat', 101, 18);
  const edgeHour = findHour(walker.person, pos => pos.x > 1045 && pos.zone === 'street');
  const edge = view('exterior').speechAnchor(outing('cat', 101, edgeHour).state, 'cat');
  assert.equal(edge.source, '外出中の声');
  assert.equal(edge.tail, true);
  assert.ok(edge.x > WORLD_WIDTH / 2);
  assert.equal(edge.source.includes('号室'), false);

  const away = outing('cat', 101, walker.person.journey.arriveAt + 0.2);
  const gone = view('exterior').speechAnchor(away.state, 'cat');
  assert.equal(gone.source, '外出中の声');
  assert.ok(gone.x > WORLD_WIDTH / 2);
  assert.ok(gone.y > 230);

  const left = outing('fox', 102, 18);
  const leftGone = view('exterior', true, 102).speechAnchor(outing('fox', 102, left.person.journey.arriveAt + 0.2).state, 'fox');
  assert.equal(leftGone.source, '外出中の声');
  assert.equal(leftGone.x, 72);

  const interior = view('interior').speechAnchor(away.state, 'cat');
  const roomCenter = (22 + 1156 / 2) * (WORLD_WIDTH / 1200);
  assert.equal(interior.source, '外出中の声');
  assert.equal(interior.tail, false);
  assert.ok(Math.abs(interior.x - roomCenter) < 1);
  assert.ok(Math.abs(interior.x - 1510) > 200);

  const upstairs = outing('cat', 201, 18);
  const onStairs = outing('cat', 201, findHour(upstairs.person, pos => pos.zone === 'stairs'));
  assert.equal(view('interior', true, 201).speechAnchor(onStairs.state, 'cat').source, '階段の声');
});

test('an exterior view locates an indoor voice at the door without a speaker tail', () => {
  const home = { hour: 17, selected: 101, residents: [{ type: 'cat', room: 101, action: 'idle' }] };
  const renderer = view('exterior');
  const place = renderer.speechAnchor(home, 'cat');
  const pos = sampleJourney(home.residents[0], 17, 'table');
  const door = renderer.projectExterior(218 + 113, 440 - 28, pos);
  assert.equal(place.tail, false);
  assert.equal(place.source, '101号室の声');
  assert.ok(Math.abs(place.x - door.x) < 1);
  assert.ok(Math.abs(place.y - door.y) < 1);
});


test('cleanup speech follows the actual animated resident instead of its stationary journey',()=>{
 const state={hour:17.1,selected:101,actOne:{started:true},residents:[{type:'cat',room:101,action:'clean',lifeBeat:17,needs:{},trash:0}]};
 const renderer=view('interior');
 renderer.ctx=new Proxy({},{get:(object,key)=>object[key]??(()=>{})});
 const positions=[];
 for(const time of [0,1.5,2.5,4.6,6,8]){
  renderer.animTime=time;renderer.drawInteriorResident(state,state.residents[0],time);
  const bubble=renderer.speechAnchor(state,'cat');
  assert.ok(Math.abs(bubble.x-renderer.followCharacterX*WORLD_WIDTH/1200)<.001,'tail must follow the same position as the rendered character');
  positions.push(bubble.x);
 }
 assert.ok(Math.max(...positions)-Math.min(...positions)>200,'cleanup must exercise the real walking animation');
});

test('phone-search speech follows every discovery and interpolation without modifying the save',()=>{
 const state={hour:23.9,selected:101,actOne:{started:true,observation:{current:{id:'phone-search',index:0,elapsed:0}}},residents:[{type:'cat',room:101,action:'idle',needs:{},trash:0}]};
 const renderer=view('interior');renderer.ctx=new Proxy({},{get:(object,key)=>object[key]??(()=>{})});renderer.animTime=0;
 const positions=[];
 for(const index of [0,1,2])for(const elapsed of [0,.55,1.1]){
  Object.assign(state.actOne.observation.current,{index,elapsed});const before=JSON.stringify(state);
  renderer.drawInteriorResident(state,state.residents[0],0);const bubble=renderer.speechAnchor(state,'cat');
  assert.ok(Math.abs(bubble.x-renderer.followCharacterX*WORLD_WIDTH/1200)<.001,'camera and speech must track the same searching resident');
  assert.equal(JSON.stringify(state),before);positions.push(bubble.x);
 }
 assert.ok(Math.max(...positions)-Math.min(...positions)>300);
});
