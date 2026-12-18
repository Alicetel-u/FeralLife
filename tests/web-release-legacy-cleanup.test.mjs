import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const bundle = readFileSync(new URL('../web-release/src/game-bundle.js', import.meta.url), 'utf8');
const boot = bundle.indexOf("document.addEventListener('pointerdown',e=>{if(e.pointerType");
assert.ok(boot > 0, 'find DOM startup after story and renderer definitions');
const run = source => vm.runInNewContext(bundle.slice(0, boot) + '\n' + source, {
  URL, URLSearchParams, location: new URL('https://alicetel-u.github.io/FeralLife/'),
}, { timeout: 4000 });

test('the actual first-act clock reaches the old blush threshold without a drinking scene', () => {
  assert.equal(run(`
    const game = createActOne(1, [], 1, true);
    for (let i = 0; i < 42; i++) advanceActOne(game, .125);
    const moku = game.residents[0];
    const p = sampleJourney(moku, game.hour, ACTIONS[moku.action].place);
    JSON.stringify([game.hour, moku.needs.alcohol, moku.action, p.moving, game.actOne.pending])
  `), '[22.25,70,"idle",false,null]');
});

test('story interior and exterior draw without management tint, expressions or needs effects', () => {
  assert.equal(run(`
    const samples = [];
    const noop = () => {};
    const pen = new Proxy({}, { get: (t,k) => k in t ? t[k] : noop });
    const wr = new WorldRenderer({ getContext: () => pen });
    drawSprite = (_ctx,type,x,y,tick,action,scale,dir,opts) => { if(type==='cat') samples.push([action,opts.tint,opts.emotion]); };
    drawCharacterEffects = (_ctx,options) => { if(options.type==='cat') samples.push(options.needs?.stress??null); };
    const game = createActOne(1,[],1,true);
    const r = game.residents[0];
    r.needs.alcohol=98;r.needs.stress=96;r.needs.hygiene=8;r.action='idle';
    function paint(story, outside) {
      wr.scriptedObservation=story;wr.focus=false;
      const p={room:101,x:250,y:430,zone:outside?'street':'room',direction:1,moving:false,action:'idle'};
      if(outside){
        sampleJourney = () => p;
        wr.drawExterior(game,p,2,0);
      } else {
        wr.interiorResidentPosition=() => p;
        wr.drawInteriorResident(game,r,2);
      }
    }
    paint(true,false);paint(true,true);paint(false,false);paint(false,true);
    JSON.stringify(samples)
  `), JSON.stringify([
    ['idle', null, 'neutral'], null, ['idle', null, 'neutral'], null,
    ['idle','rgba(232,96,96,.10)','sad'],96,['idle','rgba(232,96,96,.10)','sad'],96,
  ]));
});

test('authored TV light, dialogue reaction, and explicit anger survive cleanup', () => {
  assert.equal(run(`
    const wr = new WorldRenderer({getContext:()=>null});
    wr.scriptedObservation=true;
    wr.speaking=new Set(['cat']);
    wr.miniReactions=new MiniReactionState();
    wr.miniReactions.update([{speaker:'cat',text:'まさか！',miniEmotion:'surprised'}],1);
    JSON.stringify([
      wr.miniReaction('cat',1,{action:'idle',needs:{stress:99}}).emotion,
      miniDailyEmotion({action:'fight'},true),
      mokuTVBeat(1).on, !!mokuTVBeat(1).tint,
      spriteMotion('drink',false,undefined,1).tint,
      managerFrame({pose:'idle',chat:false},0),managerFrame({pose:'idle',chat:false},.34)
    ])
  `), JSON.stringify(['surprised','angry',true,true,'rgba(232,96,96,.10)','idle','idle']));
});

test('Act II idle talk uses Luna’s current mutters without the disabled chat scheduler', () => {
  assert.doesNotMatch(bundle,/\b(?:secondActChat|chapterChat)\b/);
  assert.equal(run(`
    const game=createActOne(1,[],1,true);
    game.actOne.chapter=2;game.hour=61;
    game.residents.push(createResident('hostess',102));
    const t={mutterShownAt:null,mutterIndex:0,bubbles:[]};
    stepSecondActTalk(t,game,100,false);
    stepSecondActTalk(t,game,500,true);
    JSON.stringify([t.bubbles[0]?.speaker,t.mutterShownAt]);
  `),'["hostess",500]');
});
