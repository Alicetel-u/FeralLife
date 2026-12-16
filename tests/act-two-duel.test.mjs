import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createGame,validateSave} from '../src/simulation.js';
import {validActOne} from '../src/act-one.js';
import {beginActTwo,advanceActTwo,answerActTwo,rewindActTwo,actTwoChoices,refreshDuelYandereEnding} from '../src/act-two.js';
import {DUEL_ART,DUEL_INTRO,DUEL_ROUNDS,duelChoices,duelReplyLines,duelEndingLines} from '../src/act-two-duel.js';
import {duelStageHTML,duelFrame,duelChoiceHTML,mountDuelPlayback,duelReadDelay} from '../src/act-two-duel-stage.js';
import {messagePages} from '../src/message-pages.js';
import {eventConversation} from '../src/event-stage.js';
import {storyCheckpointTarget} from '../src/story-checkpoints.js';
import {rewindBeat,rewindTransitionHTML} from '../src/rewind-transition.js';

function duelStart(){
 const s=beginActTwo(createGame(42));Object.assign(s.actOne,{started:true,titlePending:false,prologuePending:false});
 advanceActTwo(s,100);answerActTwo(s,s.actOne.pending.eventId,'loan');
 advanceActTwo(s,100);
 return s;
}

test('yandere rewind disables every +3 answer after reload and rejects it without changing saves',()=>{
 const failed=duelStart();
 for(const id of ['vow','shield','future','ultimate'])answerActTwo(failed,failed.actOne.pending.eventId,id);
 let s=JSON.parse(JSON.stringify(rewindActTwo(failed)));
 s.actOne.rewindIntroPending=false;advanceActTwo(s,1);
 for(let round=0;round<4;round++){
  s=JSON.parse(JSON.stringify(s));
  const choices=actTwoChoices(s,'duel'),id=s.actOne.pending.eventId;
  const html=duelChoiceHTML(s.events.find(e=>e.id===id),choices);
  assert.match(html,/大家の漢気！全力を出すな！/);
  assert.ok(choices.every(choice=>choice.restrained));
  for(const choice of choices){
   assert.equal(!!choice.disabled,choice.delta===3);
   const button=html.match(new RegExp(`<button[^>]*data-choice="${choice.id}"[^>]*>`))[0];
   if(choice.delta===3){
    assert.match(button,/choice-exhausted/);assert.match(button,/ disabled /);
    const before=JSON.stringify(s);assert.equal(answerActTwo(s,id,choice.id),null);assert.equal(JSON.stringify(s),before);
   }else assert.doesNotMatch(button,/ disabled /);
  }
  assert.ok(answerActTwo(s,id,choices.find(choice=>choice.delta===1).id));
  assert.ok(validateSave(s)&&validActOne(s));
 }
 assert.equal(s.actOne.duel.outcome,'clear');
});

test('initial and low-heart retries keep strong choices, and the +7 ultimate remains available after yandere',()=>{
 const first=duelStart();
 assert.ok(actTwoChoices(first,'duel').every(choice=>!choice.disabled&&!choice.restrained));
 assert.match(duelChoiceHTML({id:1},actTwoChoices(first,'duel')),/大家の漢気、見せてやれ！/);
 for(const id of ['help','discount','sleep','catapult'])answerActTwo(first,first.actOne.pending.eventId,id);
 let low=rewindActTwo(first);low.actOne.rewindIntroPending=false;advanceActTwo(low,1);
 assert.ok(actTwoChoices(low,'duel').every(choice=>!choice.disabled&&!choice.restrained));
 const high=duelStart();for(const id of ['vow','shield','future','ultimate'])answerActTwo(high,high.actOne.pending.eventId,id);
 let retry=rewindActTwo(high);retry.actOne.rewindIntroPending=false;advanceActTwo(retry,1);
 for(const id of ['help','receipt','sleep'])answerActTwo(retry,retry.actOne.pending.eventId,id);
 const ultimate=actTwoChoices(retry,'duel').find(choice=>choice.delta===7);
 assert.equal(ultimate.disabled,false);assert.ok(answerActTwo(retry,retry.actOne.pending.eventId,ultimate.id));
 assert.equal(retry.actOne.duel.outcome,'clear');
 // Another low-heart failure must not erase the earlier yandere memory.
 let again=rewindActTwo(high);again.actOne.rewindIntroPending=false;advanceActTwo(again,1);
 for(const id of ['help','discount','sleep','catapult'])answerActTwo(again,again.actOne.pending.eventId,id);
 again=JSON.parse(JSON.stringify(rewindActTwo(again)));again.actOne.rewindIntroPending=false;advanceActTwo(again,1);
 assert.equal(actTwoChoices(again,'duel').find(choice=>choice.delta===3).disabled,true);
});

test('all twelve answers give the three characters distinct exchanges with stable playback markers',()=>{
 const spoken={hostess:new Set(),cat:new Set(),manager:new Set()},assists=new Set();
 for(let round=0;round<4;round++)for(const choice of duelChoices(round)){
  const lines=duelReplyLines(round,choice),weak=choice.delta<0;
  assert.equal(lines.length,weak?7:5,'keep the existing conversation pace');
  assert.ok(lines.every(line=>line.duelRound===round&&typeof line.text==='string'&&line.text.length));
  assert.equal(lines.filter(line=>line.duelDefeated).length,1);
  assert.equal(lines.filter(line=>line.duelHeartUpdate).length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(lines)),lines,'saved dialogue needs no random state');
  const reaction=lines.find(line=>line.duelHeartUpdate);
  assert.equal(reaction.speaker,'hostess');
  assert.equal(reaction.emotion,weak?'tired':choice.delta>=3?'shy':'neutral');
  for(const speaker of Object.keys(spoken)){
   const line=lines.filter(line=>line.speaker===speaker).at(-1);
   assert.ok(!spoken[speaker].has(line.text),`${speaker} repeats across answers`);
   spoken[speaker].add(line.text);
  }
  if(weak){
   const attack=lines.find(line=>line.duelAttack);
   assert.equal(attack.speaker,'cat');assert.equal(attack.text,attack.duelAttack);
   assert.ok(!assists.has(attack.text));assists.add(attack.text);
  }
 }
 for(const speeches of Object.values(spoken))assert.equal(speeches.size,12);
 assert.equal(assists.size,4);
});

test('last Moku answer calls the approved smoke-paw ultimate while preserving its hidden minus-four effect',()=>{
 const choice=duelChoices(3).find(choice=>choice.id==='catapult');
 assert.match(choice.label,/モク！.*助けて/);assert.doesNotMatch(choice.label,/奥義|肉球乱舞/);assert.equal(choice.delta,-4);
 const html=duelChoiceHTML({id:1},duelChoices(3));
 const button=html.split('<button').find(part=>part.includes('data-choice="catapult"'));
 assert.match(button,/duel-cat-command/);assert.match(button,/モクに頼る/);assert.match(button,/ハート<\/span> ？？？/);
 const lines=duelReplyLines(3,choice),attack=lines.find(line=>line.duelAttack);
 assert.equal(lines.length,7);assert.equal(attack.speaker,'cat');assert.equal(attack.duelRank,1);
 assert.equal(attack.duelCatUltimate,true);assert.equal(attack.text,'モク流奥義・煙ノ肉球乱舞ニャ！！');
 assert.match(lines.find(line=>line.duelDefeated).text,/煙.*肉球/);
 const event={id:1,duel:true,cast:['hostess','cat'],detail:lines[0].text,lines};
 const at=eventConversation(event).findIndex(line=>line.duelCatUltimate);
 const stage=duelStageHTML(event,[],at);
 assert.match(stage,/duel-attack-ready duel-attack-moku rank-1 duel-cat-ultimate/);assert.match(stage,/duel-paw-burst/);assert.match(stage,/duel-portrait-phase/);assert.doesNotMatch(stage,/duel-striking/);
 assert.equal((stage.match(/--paw-index:/g)||[]).length,5);
 assert.equal(duelStageHTML(JSON.parse(JSON.stringify(event)),[],at),stage,'reload retains the same ultimate');
 for(let round=0;round<3;round++){
  const ordinary=duelChoices(round).find(choice=>choice.delta<0);
  assert.ok(duelReplyLines(round,ordinary).every(line=>!line.duelCatUltimate));
 }
});
test('both duel BAD endings rewind to the same afternoon and character scene',()=>{
 for(const [choices,outcome] of [[['vow','shield','future','ultimate'],'yandere'],[['help','discount','sleep','catapult'],'domination']]){
  const state=duelStart();
  for(const choice of choices)answerActTwo(state,state.actOne.pending.eventId,choice);
  assert.equal(state.actOne.failure,'duel-'+outcome);
  const next=rewindActTwo(state),intro=next.events.find(e=>e.actScene==='act2-rewind');
  assert.equal(next.hour,84);
  assert.ok(intro?.lines?.length===10);
  assert.equal(intro.resumeDuel,true);
  assert.equal(intro.lines[2].text,'……戻ったのか。ルナに彼氏役を頼まれた、あの時に……。');
  assert.equal(intro.lines[3].speaker,'hostess');
  assert.equal(next.actOne.rewindIntroPending,true);
  assert.equal(next.actOne.pending,null);
 }
});

test('duel rewind must finish the character dialogue before replaying the mini-game',()=>{
 const s=duelStart();
 for(const id of ['vow','shield','future','ultimate'])answerActTwo(s,s.actOne.pending.eventId,id);
 const next=rewindActTwo(s);
 const intro=next.events.find(e=>e.actScene==='act2-rewind');
 assert.ok(intro);
 assert.equal(next.actOne.rewindIntroPending,true);
 const originalEvents=next.events.length;
 advanceActTwo(next,100);
 assert.equal(next.events.length,originalEvents,'time advancement cannot queue duel during rewind dialogue');
 assert.equal(next.actOne.pending,null);
 assert.ok(next.events.some(e=>e.id===intro.id&&!e.read));
 next.actOne.rewindIntroPending=false;
 advanceActTwo(next,0.001);
 assert.equal(next.hour,84,'resume opens the duel without observation time passing');
 assert.equal(next.events.find(e=>e.id===next.actOne.pending.eventId).lines[0].text,DUEL_INTRO[0].text);
 assert.equal(next.actOne.pending?.scene,'duel','game becomes available after rewind intro finishes');
});

test('81 routes preserve saves at every round, resolve only after four enemies, and reach all outcomes',()=>{
 const counts={clear:0,yandere:0,domination:0};let ultimateSafe=0;
 for(let pattern=0;pattern<81;pattern++){
  let s=duelStart(),digits=pattern;
  for(let round=0;round<4;round++){
   const index=digits%3;digits=Math.floor(digits/3);
   assert.equal(s.actOne.duel.round,round);assert.equal(s.actOne.status,'playing');assert.equal(s.ending,null);
   assert.equal(actTwoChoices(s,'duel').length,3);
   const id=duelChoices(round)[index].id,pending=s.actOne.pending.eventId;
   const reply=answerActTwo(s,pending,id);assert.ok(reply);
   assert.equal(answerActTwo(s,pending,id),null,'stale event cannot apply damage twice');
   assert.ok(s.actOne.duel.hearts>=-10&&s.actOne.duel.hearts<=16);
   assert.ok(validateSave(s)&&validActOne(s),`valid save pattern ${pattern}, round ${round}`);
   s=JSON.parse(JSON.stringify(s));
  }
  const outcome=s.actOne.duel.outcome;counts[outcome]++;
  if(outcome==='clear'){
   if(s.actOne.duel.history[3].choice==='ultimate')ultimateSafe++;
   advanceActTwo(s,100);assert.equal(s.actOne.status,'clear');assert.equal(s.hour,105);assert.ok(validActOne(s));
  }else{
   assert.equal(storyCheckpointTarget(s).hour,84);
   const next=rewindActTwo(s);assert.equal(next.hour,84);assert.deepEqual(next.actOne.completed,['bag']);
   assert.equal(next.actOne.duel.hearts,0);assert.ok(validActOne(next)&&validateSave(next));
   next.actOne.rewindIntroPending=false;advanceActTwo(next,1);
   assert.equal(next.actOne.pending.scene,'duel');assert.equal(next.actOne.duel.round,0);
  }
 }
 assert.ok(counts.clear&&counts.yandere&&counts.domination);assert.ok(ultimateSafe,'ultimate is not an automatic BAD');
 console.log('Four-round route counts:',counts);
});

test('Moku answers subtract two, the final ultimate subtracts four, and scores span minus ten to sixteen',()=>{
 for(const [ids,total,outcome] of [[['help','discount','sleep','catapult'],-10,'domination'],[['vow','shield','future','ultimate'],16,'yandere']]){
  const s=duelStart();let expected=0;
  for(const id of ids){
   const choice=actTwoChoices(s,'duel').find(choice=>choice.id===id);
   if(choice.delta<0)assert.equal(choice.delta,id==='catapult'?-4:-2);
   const reply=answerActTwo(s,s.actOne.pending.eventId,id);expected+=choice.delta;
   assert.equal(s.actOne.duel.hearts,expected);
   assert.equal(reply.duelHearts,expected);
   assert.equal(s.actOne.duel.history.at(-1).scoringVersion,3);
   assert.ok(validActOne(JSON.parse(JSON.stringify(s))));
  }
  assert.equal(s.actOne.duel.hearts,total);assert.equal(s.actOne.duel.outcome,outcome);
 }
});

test('previous minus-two final answers remain valid and unfinished version-two saves use minus four going forward',()=>{
 const old=duelStart();
 for(const id of ['help','discount','sleep'])answerActTwo(old,old.actOne.pending.eventId,id);
 old.actOne.duel.history.forEach(h=>h.scoringVersion=2);
 assert.equal(old.actOne.duel.hearts,-6);assert.ok(validActOne(old));
 const resumed=JSON.parse(JSON.stringify(old));
 answerActTwo(resumed,resumed.actOne.pending.eventId,'catapult');
 assert.equal(resumed.actOne.duel.hearts,-10);assert.ok(validActOne(resumed));
 const legacy=JSON.parse(JSON.stringify(resumed)),h=legacy.actOne.duel.history.at(-1);
 h.scoringVersion=2;h.after=-8;legacy.actOne.duel.hearts=-8;
 const reply=legacy.events.find(e=>e.duelOutcome==='domination');reply.duelHearts=-8;
 assert.ok(validActOne(legacy));assert.ok(validateSave(legacy));
 assert.equal(legacy.actOne.duel.hearts,-8,'completed old answers keep their original total');
});

test('signed and over-limit hearts stay hidden until the reaction, and appear in both HUD and final results',()=>{
 const s=duelStart();
 for(const [value,before] of [[-8,-6],[-2,0],[0,-2],[3,-2],[10,3],[11,4],[16,9]]){
  const event={id:1,duel:true,duelHearts:value,duelPreviousHearts:before,duelResolvedRound:0,detail:'返事',lines:[
   {speaker:'manager',text:'返事',duelRound:0},
   {speaker:'hostess',text:'反応',duelRound:0,duelHeartUpdate:true}
  ]};
  assert.equal(duelFrame(event,0).hearts,before);assert.equal(duelFrame(event,1).hearts,value);
  const html=duelStageHTML(event,s.residents,1);
  assert.ok(html.includes(`<b>${value}<small> / 10</small></b>`));
  assert.match(html,new RegExp(`感情メーター ${value}個、基準10個`));
  assert.equal((html.match(/class="duel-heart-gem /g)||[]).length,Math.max(10,value));
  assert.equal((html.match(/duel-heart-slot lit/g)||[]).length,Math.min(10,Math.abs(value)));
  assert.equal(html.includes('heart-negative'),value<0);assert.equal(html.includes('heart-hot'),value>=10);
  assert.equal(html.includes('限界突破'),value>10);
  const final={...event,detail:'勝利',lines:[{speaker:'narrator',text:'勝利',duelVictoryResult:value>=10?'yandere':value<=1?'domination':'clear',duelRound:3,duelDefeated:true}]};
  const result=duelStageHTML(final,s.residents,0);
  assert.ok(result.includes(`<span class="duel-final-count">${value}<small> / 10</small>`));
  assert.ok(result.includes(`ルナのハート ${value}個 / 10個`));
 }
});

test('legacy capped histories retain their totals and support new signed answers after reload',()=>{
 const legacy=duelStart();
 for(const id of ['vow','discount']){
  const before=legacy.actOne.duel.hearts;
  const reply=answerActTwo(legacy,legacy.actOne.pending.eventId,id),h=legacy.actOne.duel.history.at(-1);
  const after=Math.max(0,Math.min(10,before+(id==='vow'?3:-1)));
  Object.assign(h,{before,after});delete h.scoringVersion;
  legacy.actOne.duel.hearts=after;reply.duelHearts=after;reply.duelPreviousHearts=before;
 }
 assert.equal(legacy.actOne.duel.hearts,2);assert.ok(validActOne(legacy));
 const restored=JSON.parse(JSON.stringify(legacy)),history=JSON.stringify(restored.actOne.duel.history);
 answerActTwo(restored,restored.actOne.pending.eventId,'sleep');
 assert.equal(restored.actOne.duel.hearts,0);assert.ok(validActOne(restored));
 assert.equal(JSON.stringify(restored.actOne.duel.history.slice(0,2)),history,'past scores are unchanged');
 answerActTwo(restored,restored.actOne.pending.eventId,'ultimate');
 assert.equal(restored.actOne.duel.hearts,7);assert.equal(restored.actOne.duel.outcome,'clear');assert.ok(validActOne(restored));
 for(const mutate of [s=>s.actOne.duel.hearts=17,s=>s.actOne.duel.history[2].after=-2,s=>s.actOne.duel.history[2].scoringVersion=999]){
  const corrupt=JSON.parse(JSON.stringify(restored));mutate(corrupt);assert.equal(validActOne(corrupt),false);
 }
});

test('saved transcript keeps enemies gone after impact and hearts hidden until Luna reacts',()=>{
 const s=duelStart();
 for(const choice of ['vow','receipt','sleep','ultimate']){
  const original=s.events.find(e=>e.id===s.actOne.pending.eventId),at=eventConversation(original).length-1;
  assert.equal(duelFrame(original,at).defeated,false,'next opponent is visible');
  const before=s.actOne.duel.hearts;
  const reply=answerActTwo(s,original.id,choice),lines=eventConversation(reply);
  const impact=lines.findIndex(l=>l.duelAttack),reaction=lines.findIndex(l=>l.duelHeartUpdate);
  for(let i=0;i<reaction;i++)assert.equal(duelFrame(reply,i).hearts,before);
  assert.equal(duelFrame(reply,reaction).hearts,s.actOne.duel.hearts);
  assert.equal(duelFrame(reply,0).entrance,false,'answer never replays enemy arrival');
  assert.doesNotMatch(duelStageHTML(reply,s.residents,impact),/duel-arriving/);
  for(let i=impact+1;i<lines.length&&lines[i].duelRound===lines[impact].duelRound;i++){
   assert.equal(duelFrame(reply,i).defeated,true,'retreat is permanent within this encounter');
   assert.match(duelStageHTML(reply,s.residents,i),/duel-enemy duel-defeated/);
  }
  const restored=JSON.parse(JSON.stringify(reply));
  assert.deepEqual(duelFrame(restored,reaction),duelFrame(reply,reaction));
 }
});

test('dedicated commands keep existing ids, repeat history, and reserve gold for the final move',()=>{
 for(let round=0;round<4;round++){
  const choices=duelChoices(round),html=duelChoiceHTML({id:42},choices,new Set(['duel:'+choices[1].id]));
  for(const choice of choices)assert.ok(html.includes(`data-choice="${choice.id}"`));
  assert.equal((html.match(/data-case-event="42"/g)||[]).length,3);
  assert.match(html,/選択済/);assert.equal(html.includes('duel-ultimate'),round===3);
  assert.doesNotMatch(html,/ヤンデレ|BAD|2〜9/,'does not disclose ending thresholds');
  for(const choice of choices){
   const button=html.split('<button').find(part=>part.includes('data-choice="'+choice.id+'"'));
   const tier=choice.delta===7?'ultimate':choice.delta>=3?'high':choice.delta<0?'assist':'medium';
   assert.ok(button.includes('duel-expect-'+tier));
   assert.ok(button.includes('ハート</span> '+(choice.delta<0?'？？？':(choice.delta>0?'+':'')+choice.delta)));
   if(choice.delta<0){assert.match(button,/モクに頼る/);assert.doesNotMatch(button.replace(/<[^>]*>/g,''),/低期待|-[12]/);assert.doesNotMatch(button,/duel-expect-meter/);}
   assert.equal((button.match(/class="lit"/g)||[]).length,choice.delta===7?4:choice.delta>=3?3:choice.delta<0?0:2);
  }
 }
});

test('impact bubble stays visible while voice plays instead of fading on a fixed timer',async()=>{
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(css,/\.duel-impact\{[^}]*animation:duel-slam-in/);
 assert.match(css,/@keyframes duel-slam-in\{/);
 const source=readFileSync(new URL('../src/act-two-duel-stage.js',import.meta.url),'utf8');
 assert.match(source,/const cut=strike&&page===0/);
 assert.doesNotMatch(source,/style="animation-duration:\\$\\{duelReadDelay\\(line\\)\\}ms"/);

});

test('attack subtitle waits for actual voice completion, not merely an idle flag',()=>{
 let time=0,outcome='playing',advanced=0,fn;
 const stop=mountDuelPlayback({duelAttack:true,text:'こいつの明日は、俺が守る！'},{
  advance:()=>advanced++,blocked:()=>false,voiceOutcome:()=>outcome,now:()=>time,
  schedule:callback=>{fn=callback;return 1},cancel:()=>{}
 });
 time=5000;assert.equal(stop.canAdvance(),false,'active speech cannot disappear');
 outcome='ended';assert.equal(stop.canAdvance(),false,'confirmed onended retains the attack tail');
 time+=449;assert.equal(stop.canAdvance(),false,'attack callout remains through the audible tail');
 time+=1;assert.equal(stop.canAdvance(),true,'attack callout releases after 450ms tail');
 fn();assert.equal(advanced,1);stop();
 time=0;outcome='error';
 const failed=mountDuelPlayback({duelAttack:true,text:'失敗しても表示を維持！'},{
  advance:()=>{},blocked:()=>false,voiceOutcome:()=>outcome,now:()=>time,schedule:()=>1,cancel:()=>{}
 });
 time=duelReadDelay({text:'失敗しても表示を維持！'});
 assert.equal(failed.canAdvance(),false,'playback errors keep text visible longer');
 time+=1200;assert.equal(failed.canAdvance(),true);failed();
});

test('attack montage pauses for hidden tabs and menus, cancels stale callbacks, and leaves choices manual',()=>{
 let id=0,advances=0,blocked=true,time=0;const timers=new Map();
 const options={advance:()=>advances++,blocked:()=>blocked,now:()=>time,schedule:fn=>{timers.set(++id,fn);return id;},cancel:id=>timers.delete(id)};
 const tick=()=>{time+=4000;const [id,fn]=timers.entries().next().value;timers.delete(id);fn();};
 const stop=mountDuelPlayback({duelAttack:'モク出動！'},options);
 tick();assert.equal(advances,0);assert.equal(timers.size,1);
 blocked=false;tick();assert.equal(advances,1);assert.equal(timers.size,0);stop();
 const cancel=mountDuelPlayback({duelPlayback:true},options),stale=[...timers.values()][0];
 cancel();assert.equal(timers.size,0);stale();assert.equal(advances,1);
 mountDuelPlayback({duelRound:1,text:'会話'},options);assert.equal(timers.size,0);
 mountDuelPlayback({duelEnding:'clear',duelDefeated:true},options);assert.equal(timers.size,0);
});
test('approved opening, supplied corrected art, ten hearts, original dialogue window and distinct ending CGs',()=>{
 assert.deepEqual(DUEL_INTRO.slice(0,6).map(l=>l.text),['大家さ〜ん♡ ちょっとお願いがあるんだけど','……嫌な予感しかしねぇ。','今日だけ、あたしの彼氏になってくれない？','はぁ！？ 昨日も似たようなことやっただろ！！','昨日は昨日。今日は今日♡','大家、彼氏のアルバイト始めたニャ？']);
 for(const path of Object.values(DUEL_ART))assert.ok(existsSync(path),path);
 const s=duelStart(),e=s.events.find(e=>e.id===s.actOne.pending.eventId),index=eventConversation(e).length-1;
 const html=duelStageHTML(e,s.residents,index);
 assert.match(html,/stage-bubble/);assert.match(html,/stage-speaker/);assert.match(html,/duel-field/);
 assert.equal((html.match(/class="duel-heart-gem "/g)||[]).length,10);
 for(const id of ['vow','shield','future','ultimate'])answerActTwo(s,s.actOne.pending.eventId,id);
 const last=s.events.find(e=>e.duelOutcome==='yandere'),lines=eventConversation(last),at=lines.findIndex(l=>l.duelEndingPhase==='reveal');
 assert.match(duelStageHTML(last,s.residents,at),/assets\/events\/duel-cel\/yandere\.webp/);
 assert.equal(DUEL_ROUNDS.length,4);
});

test('duel intro uses portraits until first opponent, including a replay after rewind',()=>{
 const first=duelStart();
 const intro=first.events.find(e=>e.actScene==='duel'&&e.duel);
 assert.ok(intro);
 const lines=eventConversation(intro);
 const firstRound=lines.findIndex(l=>l.duelRound===0);
 assert.ok(firstRound>5);
 for(let i=0;i<firstRound;i++){
  const html=duelStageHTML(intro,first.residents,i);
  assert.match(html,/stage-character/,'residents remain in the full-size opening scene when the landlord speaks');
  assert.match(html,/class="duel-opening-background" src="assets\/apartments.png"/,'intro takes place outside at the apartment entrance');
  assert.doesNotMatch(html,/duel-field|duel-enemy/,'intro must not show mini-game arena');
 }
 assert.match(duelStageHTML(intro,first.residents,firstRound),/duel-field/);
 for(const id of ['vow','shield','future','ultimate'])answerActTwo(first,first.actOne.pending.eventId,id);
 const replay=rewindActTwo(first);
 replay.actOne.rewindIntroPending=false;
 advanceActTwo(replay,100);
 const restarted=replay.events.find(e=>e.id===replay.actOne.pending?.eventId);
 assert.ok(restarted);
 assert.match(duelStageHTML(restarted,replay.residents,0),/stage-character/);
 assert.match(duelStageHTML(restarted,replay.residents,0),/duel-opening-background/);
});

test('Luna high-heart BAD develops through ordinary scenes and reserves the CG for its final reveal',()=>{
 const s=duelStart();
 for(const id of ['vow','shield','future','ultimate'])answerActTwo(s,s.actOne.pending.eventId,id);
 const ending=s.events.find(e=>e.duelOutcome==='yandere'),lines=eventConversation(ending);
 const phases=[...new Set(lines.map(l=>l.duelEndingPhase).filter(Boolean))];
 assert.deepEqual(phases,['day-1','day-2','day-3','day-4','day-5','reveal']);
 const start=lines.findIndex(l=>l.duelStoryDay===1),reveal=lines.findIndex(l=>l.duelEndingPhase==='reveal');
 for(let index=0;index<start;index++)if(lines[index].duelEnding==='yandere')assert.doesNotMatch(duelStageHTML(ending,s.residents,index),/assets\/events\/duel-cel\/yandere\.webp/,'post-duel introduction must not show final CG');
 assert.equal(lines.filter(l=>l.duelEnding==='yandere'&&!l.duelEndingPhase).length,6,'six introduction lines before five days');
 assert.equal(reveal-start,10,'five daily exchanges precede the final image');
 assert.equal(lines.length-reveal,3,'the final three-line exchange uses the yandere CG');
 for(let index=start;index<lines.length;index++)for(let page=0;page<messagePages(lines[index].text).length;page++){
  const html=duelStageHTML(ending,s.residents,index,page);
  assert.match(html,/stage-bubble/);assert.match(html,/stage-speaker/);
  assert.doesNotMatch(html,/duel-enemy|duel-hud|duel-result/);
  if(index<reveal){assert.doesNotMatch(html,/assets\/events\/duel-cel\/yandere\.webp/);assert.match(html,/data-character="hostess"/);}
  else {assert.match(html,/assets\/events\/duel-cel\/yandere\.webp/);assert.doesNotMatch(html,/stage-character/);}
 }
 const restored=JSON.parse(JSON.stringify(s)),saved=restored.events.find(e=>e.id===ending.id);
 for(const phase of phases){
  const at=lines.findIndex(l=>l.duelEndingPhase===phase);
  assert.equal(duelStageHTML(saved,restored.residents,at),duelStageHTML(ending,s.residents,at));
 }
 assert.equal(s.hour,84,'bad-ending passage of days never changes the rewind checkpoint');
 assert.equal(storyCheckpointTarget(s).hour,84);
 assert.deepEqual(rewindActTwo(s).actOne.completed,['bag']);
 const legacy={duel:true,detail:'過去の会話',lines:[{speaker:'hostess',text:'過去の会話',duelEnding:'yandere'}]};
 assert.match(duelStageHTML(legacy,[]),/assets\/events\/duel-cel\/yandere\.webp/,'old saved transcripts remain readable');
 for(const outcome of ['clear','domination'])assert.ok(duelEndingLines(outcome).every(l=>!l.duelEndingPhase));
});

test('unfinished legacy yandere saves resume the expanded ending without replaying fights or losing earlier incidents',()=>{
 for(const cursorInEnding of [false,true]){
  const s=duelStart();for(const id of ['vow','shield','future','ultimate'])answerActTwo(s,s.actOne.pending.eventId,id);
  const event=s.events.find(e=>e.duelOutcome==='yandere'),start=event.lines.findIndex(l=>l.duelEnding);
  const prefix=JSON.stringify(event.lines.slice(0,start)),history=JSON.stringify(s.actOne.duel.history),checkpoint=JSON.stringify(s.actOne.rollbackPoint);
  event.lines=[...event.lines.slice(0,start),{speaker:'hostess',text:'これで邪魔する人はいないね。',duelEnding:'yandere'},{speaker:'manager',text:'……ルナ？',duelEnding:'yandere'}];
  Object.assign(s.actOne.duel,{eventId:event.id,cursor:cursorInEnding?start+1:0,page:0});
  const restored=JSON.parse(JSON.stringify(s));assert.equal(refreshDuelYandereEnding(restored),true);
  const updated=restored.events.find(e=>e.id===event.id);
  assert.equal(JSON.stringify(updated.lines.slice(0,start)),prefix);
  assert.equal(updated.lines[start].speaker,'hostess','restored route begins with the new introduction');
  assert.equal(updated.lines[start+6].duelEndingPhase,'day-1','five-day story follows six new introduction lines');
  assert.equal(restored.actOne.duel.cursor,cursorInEnding?start:0);
  assert.equal(JSON.stringify(restored.actOne.duel.history),history);
  assert.equal(JSON.stringify(restored.actOne.rollbackPoint),checkpoint);
  assert.ok(validateSave(restored)&&validActOne(restored));assert.equal(refreshDuelYandereEnding(restored),false);
  s.actOne.duel.dialogueComplete=true;assert.equal(refreshDuelYandereEnding(s),false);
 }
});

test('each opponent gets one result stamp, including paginated defeats and the final victory dialogue',()=>{
 const s=duelStart();
 for(const id of ['vow','shield','future','ultimate']){
  const reply=answerActTwo(s,s.actOne.pending.eventId,id),lines=eventConversation(reply);
  let stamps=0;
  for(let index=0;index<lines.length;index++)for(let page=0;page<messagePages(lines[index].text).length;page++){
   const html=duelStageHTML(reply,s.residents,index,page);
   stamps+=(html.match(/class="duel-result"/g)||[]).length;
   if(lines[index].duelHeartUpdate)assert.doesNotMatch(html,/class="duel-result"/);
  }
  assert.equal(stamps,1,`one stamp for ${id}`);
 }
});

test('all twelve commands are spoken exactly once and attack bubbles use the spoken wording',()=>{
 for(let round=0;round<4;round++)for(const choice of duelChoices(round)){
  const lines=duelReplyLines(round,choice);
  assert.equal(lines.filter(l=>l.speaker==='manager'&&l.text===choice.label).length,1);
  assert.equal(lines[0].text,choice.label);
  for(const line of lines.filter(l=>l.duelAttack))assert.equal(line.duelAttack,line.text);
  if(choice.delta>=0)assert.equal(lines.filter(l=>l.speaker==='manager'&&l.duelAttack).length,1);
 }
 for(const round of DUEL_ROUNDS)for(const line of round.lines.filter(l=>l.speaker==='manager')){
  assert.match(line.text,/誰|？/,'pre-choice landlord lines only ask questions, not settle the argument');
 }
});

test('real dialogue advance rejects rapid taps for 650ms on every duel page and 1400ms on attacks',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const source=app.slice(app.indexOf('function advanceConversation(){'),app.indexOf("modal.addEventListener('click',e=>{"));
 let time=0,shown=0;
 const event={id:1,duel:true,detail:'一行目',lines:[{text:'一行目'},{text:'二行目'},{text:'三行目'}]};
 const context={state:{events:[event]},eventView:{id:1,index:0,page:0},eventConversation,messagePages,comicReadingDelay:()=>0,
  modal:{open:true,classList:{contains:c=>c==='conversation-modal'},querySelector:sel=>sel==='.event-menu'?{hidden:true}:null},
  showEvent(id,index,page=0){shown++;context.eventView={id,index,page};context.cleanupDuelPlayback=mountDuelPlayback(event.lines[index],{advance(){},blocked:()=>false,now:()=>time});}};
 context.cleanupDuelPlayback=mountDuelPlayback(event.lines[0],{advance(){},blocked:()=>false,now:()=>time});
 vm.createContext(context);vm.runInContext(source,context);
 for(time=0;time<650;time+=100)assert.equal(context.advanceConversation(),false);
 time=650;assert.equal(context.advanceConversation(),true);assert.equal(shown,1);
 for(let i=0;i<5;i++)assert.equal(context.advanceConversation(),false);
 time=1300;assert.equal(context.advanceConversation(),true);assert.equal(shown,2);
 time=0;let blockedVoice=true;
 const stop=mountDuelPlayback({text:'こいつの明日は、俺が守る！',duelAttack:true},{advance(){},blocked:()=>blockedVoice,now:()=>time,schedule:()=>1,cancel(){}});
 time=649;assert.equal(stop.canAdvance(),false);time=650;assert.equal(stop.canAdvance(),false);blockedVoice=false;time=duelReadDelay({text:'こいつの明日は、俺が守る！',duelAttack:true})-1;assert.equal(stop.canAdvance(),false);time++;assert.equal(stop.canAdvance(),true);stop();assert.equal(stop.canAdvance(),false);
 assert.ok(duelReadDelay({text:'忘れ物だけ返せ。今の暮らしは本人が決める！'})>=1800);
});

test('only the yandere rewind gives the landlord a hint about affection and boundaries',()=>{
 for(const [choices,hint] of [[['vow','shield','future','ultimate'],true],[['help','discount','sleep','catapult'],false]]){
  const s=duelStart();for(const id of choices)answerActTwo(s,s.actOne.pending.eventId,id);
  assert.equal(s.actOne.status,'bad');
  const next=rewindActTwo(s),lines=next.events.find(e=>e.actScene==='act2-rewind').lines;
  const thought=lines.find(line=>line.text.includes('助けるつもりが'));
  assert.equal(!!thought,hint);
  if(hint){assert.equal(thought.innerVoice,true);assert.ok(lines.some(line=>line.innerVoice&&line.text.includes('期待させすぎない')));}
  assert.equal(next.hour,84);assert.deepEqual(next.actOne.completed,['bag']);
  assert.ok(validActOne(next)&&validateSave(next));
 }
});


test('yandere clock animation says landlord reaction, not other routes\' resolve',()=>{
 const clock=rewindBeat(4,2,true,2,'duel-yandere');
 assert.equal(clock.phase,'clock');
 assert.equal(clock.text,'ルナ……お前……');
 assert.notEqual(rewindBeat(4,2,true,2,'duel-domination').text,clock.text);
 assert.equal(rewindTransitionHTML('duel-yandere',2,true,2).includes('ルナ……お前……'),false,'do not reveal the line before clock phase');
});


test('after-day voice waits for the curtain and cancels on scene replacement',()=>{
 for(const day of [1,2,3,4,5]){
  let time=0,spoken=0;const timers=new Map();let id=0;
  const stop=mountDuelPlayback({duelDayStart:true,duelStoryDay:day},{advance(){},blocked:()=>false,now:()=>time,
   onDayReveal(){spoken++;},schedule(fn,delay){timers.set(++id,{fn,delay});return id;},cancel(key){timers.delete(key);}});
  assert.equal(spoken,0);
  const [{fn,delay}]=timers.values();assert.equal(delay,day===5?3500:3000);
  time=delay-1;assert.equal(stop.canAdvance(),false);
  time=delay;fn();assert.equal(spoken,1);assert.equal(stop.canAdvance(),true);
  stop();assert.equal(timers.size,0);fn();assert.equal(spoken,1);
 }
});

test('landlord ultimate guards Luna with a dedicated effect only on its attack page',()=>{
 const lines=duelReplyLines(3,duelChoices(3).find(choice=>choice.id==='ultimate'));
 const event={id:1,duel:true,cast:['hostess','cat'],detail:lines[0].text,lines};
 const at=eventConversation(event).findIndex(line=>line.duelRank===4);
 assert.match(duelStageHTML(event,[],at),/class="duel-manager-aura"/);
 assert.doesNotMatch(duelStageHTML(event,[],at,1),/class="duel-manager-aura"/);
 assert.doesNotMatch(duelStageHTML(event,[],at+1),/class="duel-manager-aura"/);
 assert.match(lines.find(line=>line.duelDefeated).text,/両腕を広げ、ルナを背にかばった/);
});

test('landlord ultimate launches only after its spoken name and preserves the complete flight',()=>{
 let time=0,outcome='playing',strikes=0,blocked=false;
 const stop=mountDuelPlayback({duelAttack:'大家流超絶漢気奥義！',duelRank:4,text:'大家流超絶漢気奥義！'},{
  now:()=>time,voiceOutcome:()=>outcome,blocked:()=>blocked,advance:()=>{},onAttack:()=>strikes++,schedule:()=>1,cancel:()=>{}
 });
 time=5000;assert.equal(stop.canAdvance(),false);assert.equal(strikes,0);
 outcome='ended';assert.equal(stop.canAdvance(),false);
 time+=450;blocked=true;assert.equal(stop.canAdvance(),false);assert.equal(strikes,0);
 blocked=false;assert.equal(stop.canAdvance(),false);assert.equal(strikes,1);
 time+=1599;assert.equal(stop.canAdvance(),false);assert.equal(strikes,1);
 time++;assert.equal(stop.canAdvance(),true);assert.equal(strikes,1);
 stop();
});
test('ultimate stays in windup initially and its opponent flies without fading away',()=>{
 const lines=duelReplyLines(3,duelChoices(3).find(c=>c.id==='ultimate'));
 const event={id:1,duel:true,cast:['hostess','cat'],detail:lines[0].text,lines};
 const index=eventConversation(event).findIndex(l=>l.duelRank===4);
 assert.match(duelStageHTML(event,[],index),/duel-portrait-phase/);
 assert.doesNotMatch(duelStageHTML(event,[],index),/duel-striking/);
 assert.doesNotMatch(duelStageHTML(event,[],index+1),/duel-portrait-phase|duel-striking/);
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(css,/@keyframes duel-fly\{[^}]*\}100%\{[^}]*translate\(180vw,-35vh\)[^}]*opacity:1/);
 assert.match(lines.find(l=>l.duelDefeated).text,/弾き飛ばされ/);
});

test('landlord remains frozen in his ultimate pose throughout the follow-up exchange and reload',()=>{
 const lines=duelReplyLines(3,duelChoices(3).find(c=>c.id==='ultimate'));
 const event={id:1,duel:true,cast:['hostess','cat'],detail:lines[0].text,lines};
 const conversation=eventConversation(event),attack=conversation.findIndex(l=>l.duelRank===4);
 for(let index=attack+1;index<conversation.length;index++){
  const html=duelStageHTML(event,[],index);
  assert.match(html,/duel-manager-held/);
  assert.match(html,/src="assets\/characters\/manager\/new-poses\/act2-battle\/ougi.png"/);
  assert.doesNotMatch(html,/duel-striking|duel-manager-aura|duel-ultimate-waiting/);
  assert.equal(duelStageHTML(JSON.parse(JSON.stringify(event)),[],index),html);
 }
 const victory={...event,lines:[...lines,...duelEndingLines('clear')]};
 const victoryIndex=eventConversation(victory).findIndex(l=>l.duelVictoryResult);
 assert.doesNotMatch(duelStageHTML(victory,[],victoryIndex),/duel-manager-held/);
 for(const outcome of ['clear','yandere','domination']){
  const ending={...event,lines:[...lines,...duelEndingLines(outcome)]};
  const index=eventConversation(ending).findIndex(l=>l.duelEnding===outcome);
  assert.doesNotMatch(duelStageHTML(ending,[],index),/duel-manager-held/);
 }
 const ordinary=duelReplyLines(3,duelChoices(3).find(c=>c.id==='leave'));
 assert.doesNotMatch(duelStageHTML({...event,lines:ordinary},[],ordinary.length),/duel-manager-held/);
});

test('residual electricity accompanies the ultimate pose through every response page only',()=>{
 const lines=duelReplyLines(3,duelChoices(3).find(c=>c.id==='ultimate'));
 const event={id:1,duel:true,cast:['hostess','cat'],detail:lines[0].text,lines:[...lines,...duelEndingLines('clear')]};
 const conversation=eventConversation(event),end=conversation.findIndex(l=>l.duelVictoryResult);
 for(let i=0;i<end;i++)for(const page of [0,1]){
  const html=duelStageHTML(event,[],i,page);
  assert.match(html,/duel-static-electricity/);
  assert.match(html,/src="assets\/characters\/manager\/new-poses\/act2-battle\/ougi.png"/);
  if(i>0)assert.match(html,/duel-manager-held/);
 }
 assert.doesNotMatch(duelStageHTML(event,[],end),/duel-static-electricity|duel-manager-held/);
 const normal=duelReplyLines(3,duelChoices(3).find(c=>c.id==='leave'));
 assert.doesNotMatch(duelStageHTML({...event,detail:normal[0].text,lines:normal},[],1),/duel-static-electricity/);
});

test('start splash appears on the first battle round, including rewind and debug destinations',()=>{
 const s=duelStart(),event=s.events.find(e=>e.id===s.actOne.pending.eventId);
 const opening=duelStageHTML(event,s.residents,0);
 assert.match(opening,/duel-opening-stage/);
 assert.doesNotMatch(opening,/duel-start-title/,'start splash belongs to the battle, not its long introduction');
 assert.doesNotMatch(duelStageHTML(event,s.residents,1),/duel-start-title/);
 const firstEnemy=eventConversation(event).findIndex(l=>l.duelRound===0);
 const battleStart=duelStageHTML(event,s.residents,firstEnemy);
 assert.match(battleStart,/duel-start-title/);
 assert.match(battleStart,/ミニゲーム開始：嘘つきルナを守れ！/);
 assert.doesNotMatch(duelStageHTML(event,s.residents,firstEnemy,1),/duel-start-title/);
 assert.doesNotMatch(duelStageHTML(event,s.residents,firstEnemy+1),/duel-start-title/);
 assert.match(duelStageHTML({...event,debugDuelSplash:true},s.residents,firstEnemy),/duel-start-title/);
 const replay=JSON.parse(JSON.stringify(event));assert.match(duelStageHTML(replay,s.residents,firstEnemy),/duel-start-title/);
 const reply=duelReplyLines(0,duelChoices(0)[0]);
 assert.doesNotMatch(duelStageHTML({...event,detail:reply[0].text,lines:reply},[],0),/duel-start-title/);
});

test('post-battle mini cast reacts differently to Luna, Moku and landlord speeches',()=>{
 const lines=duelEndingLines('clear');
 const event={id:880,detail:lines[0].text,lines,duelHearts:5,duelPreviousHearts:5,duelResolvedRound:3};
 const html=i=>duelStageHTML(event,[],i);
 const first=html(0);
 assert.match(first,/duel-post-battle/);
 assert.match(first,/duel-finale-luna-idle|duel-luna/);
 const lunaShy=lines.findIndex(line=>line.speaker==='hostess'&&line.emotion==='shy');
 assert.ok(lunaShy>0);
 assert.match(html(lunaShy),/duel-finale-shy/);
 assert.match(html(lunaShy),/duel-crop-hostess-charm/,'Luna must update expression after the last battle attack');
 const lunaHappy=lines.findIndex(line=>line.speaker==='hostess'&&line.emotion==='happy');
 assert.match(html(lunaHappy),/duel-finale-cheer/);
 const moku=lines.findIndex(line=>line.speaker==='cat'&&line.duelEnding==='clear');
 assert.match(html(moku),/duel-finale-tease/);
 const angry=lines.findIndex(line=>line.speaker==='manager'&&line.text.includes('赤くねぇ'));
 assert.match(html(angry),/duel-finale-retort/);
 assert.match(html(angry),/kime|protect\.png/);
 const before={id:881,detail:DUEL_ROUNDS[0].lines[0].text,lines:DUEL_ROUNDS[0].lines.map(line=>({...line,duelRound:0})),duelHearts:0,duelResolvedRound:-1};
 assert.doesNotMatch(duelStageHTML(before,[],0),/duel-post-battle|duel-finale-shy|duel-finale-tease/);
 const styles=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 for(const gesture of ['duel-finale-cheer','duel-finale-shy','duel-finale-retort','duel-finale-moku-tease','duel-finale-luna-idle'])assert.ok(styles.includes(gesture));
});
test('post-battle low and high outcomes keep character-specific motions before story CG',()=>{
 for(const ending of ['yandere','domination']){
  const event={id:882,detail:duelEndingLines(ending)[0].text,lines:duelEndingLines(ending),duelHearts:ending==='yandere'?11:0,duelResolvedRound:3};
  assert.match(duelStageHTML(event,[],1),/duel-post-battle/);
  const lines=event.lines;
  const luna=lines.findIndex(line=>line.duelEnding===ending&&line.speaker==='hostess');
  if(ending==='yandere')assert.match(duelStageHTML(event,[],luna),/duel-finale-shy/);
  else assert.match(duelStageHTML(event,[],luna),/duel-cg/);
 }
});
