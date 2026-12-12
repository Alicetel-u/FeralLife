import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MOKU_POSES,MOKU_STRIDE,sampleMokuWalk} from '../src/moku-walk.js';
import {CHARACTER_ART} from '../src/character-art.js';
import {OBSERVATION_ACTION_ART} from '../src/observation-art.js';
import {WorldRenderer,drawSprite,resolvePose} from '../src/renderer.js';

const half=110;
const base={x:0,y:0,artScale:1,direction:1,route:'room',active:true};
test('support shoe stays put between contacts and the four assets alternate',()=>{
  let state, names=[];
  for(let x=0;x<=2*MOKU_STRIDE;x++){
    state=sampleMokuWalk(state,{...base,x});
    if(names.at(-1)!==state.pose)names.push(state.pose);
    const foot = MOKU_POSES.find(p=>p.name===state.pose).foot;
    assert.equal(x+state.offsetX+foot, Math.floor(x/half)*half + (Math.floor(x/half)%2?231:226));
  }
  assert.deepEqual(names,[...MOKU_POSES,...MOKU_POSES,MOKU_POSES[0]].map(p=>p.name));
});
test('stopping, waiting, turning and switching rooms do not inherit the last step',()=>{
  let s=sampleMokuWalk(null,base);
  s=sampleMokuWalk(s,{...base,x:67});
  assert.equal(s.pose,'walk_cycle_pass_a');
  assert.equal(sampleMokuWalk(s,{...base,x:67}).phase,s.phase);
  assert.equal(sampleMokuWalk(s,{...base,x:69,active:false}),null);
  assert.equal(sampleMokuWalk(s,{...base,x:68,direction:-1}).phase,0);
  assert.equal(sampleMokuWalk(s,{...base,x:68,route:'stairs'}).phase,0);
  assert.equal(sampleMokuWalk(s,{...base,x:1000}).phase,0);
  const stairs=sampleMokuWalk(s,{...base,x:67,y:35});
  assert.equal(Math.abs(stairs.offsetX),0);
});
test('game renderer picks the new poses only for moving Moku, with fallback before load',()=>{
  const art=CHARACTER_ART.cat, r=Object.create(WorldRenderer.prototype);
  const p={x:0,y:60,moving:true,direction:1,zone:'room',room:101};
  assert.equal(r.mokuWalk('cat',p,'interior',1),null);
  art.image={width:295,height:397,src:'stand'};
  for (const {name,file} of MOKU_POSES){
    const asset=OBSERVATION_ACTION_ART.cat[name], header=fs.readFileSync(new URL('../'+asset.src,import.meta.url));
    assert.equal(asset.src.split('/').at(-1),file);
    assert.deepEqual(asset.origin,[185,394]);
    assert.equal(header.readUInt32BE(16),370);
    assert.equal(header.readUInt32BE(20),400);
    assert.equal(header[25],6);
    art.poses[name].image={width:370,height:400,src:asset.src};
  }
  const move={...p};
  const ctx={save(){},restore(){},translate(){},scale(x){ctx.dir=x},drawImage(image){ctx.image=image}};
  for (const stage of ['interior:overview','interior:101','exterior']){
    const first=r.mokuWalk('cat',move,stage,1);
    assert.equal(first.pose,'walk_cycle_a');
    const next=r.mokuWalk('cat',{...move,x:4},stage,1);
    assert.equal(next.pose,'walk_cycle_pass_a');
    drawSprite(ctx,'cat',0,0,0,'outing',1,1,{pose:next.pose});
    assert.equal(ctx.image.src,OBSERVATION_ACTION_ART.cat[next.pose].src);
  }
  const left=r.mokuWalk('cat',{...move,direction:-1},'exterior',1);
  drawSprite(ctx,'cat',0,0,0,'outing',1,-1,{pose:left.pose});
  assert.ok(ctx.dir<0);
  assert.equal(r.mokuWalk('rabbit',move,'exterior',1),null);
  assert.equal(resolvePose('cat','idle',false,0,0),'base');
  r.reducedMotion=true;
  assert.equal(r.mokuWalk('cat',move,'exterior',1),null);
});

test('actual indoor/outdoor drawing paths use the same cat gait',()=>{
  const ctx=new Proxy({images:[],drawImage(img){this.images.push(img.src)}},{get(t,p){return t[p]??(()=>{})}});
  const renderer=new WorldRenderer({getContext:()=>ctx,width:1920,height:1080});
  const resident={type:'cat',action:'idle',room:101,needs:{},trash:0};
  const state={residents:[resident],hour:17,selected:101};
  const moving=(x,y,zone)=>({x,y,zone,room:101,moving:true,direction:1});
  renderer.interiorResidentPosition=()=>moving(280,416,'room');
  renderer.drawInteriorResident(state,resident,0);
  assert.ok(ctx.images.at(-1).endsWith('moku_walk_01.png'));
  renderer.interiorResidentPosition=()=>moving(286,416,"room");
  renderer.drawInteriorResident(state,resident,.1);
  assert.ok(ctx.images.at(-1).endsWith('moku_pass_01.png'),JSON.stringify(renderer.mokuWalkState));

  renderer.focus=false;
  renderer.exteriorCamera=()=>({zoom:1,ox:0,oy:0});
  renderer.managerPreviewPose='idle';
  resident.journey={kind:'room',startedAt:17,arriveAt:19,returnAt:19,endsAt:19,back:[],path:[{x:430,y:513,zone:'street',room:101},{x:600,y:513,zone:'street',room:101}]};
  state.hour=17;
  renderer.drawExterior(state,null,0,0);
  assert.ok(ctx.images.at(-1).endsWith('moku_walk_01.png'));
  state.hour=17.03;
  renderer.drawExterior(state,null,.1,0);
  assert.ok(ctx.images.at(-1).includes('/walk-contact/'));
});
