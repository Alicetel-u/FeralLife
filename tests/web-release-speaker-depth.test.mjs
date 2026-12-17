import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const js=fs.readFileSync(new URL('../web-release/src/game-bundle.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../web-release/styles.css',import.meta.url),'utf8');
const source=js.slice(js.indexOf('function eventStageHTML('),js.indexOf('const upcomingStoryImages='));
const stage=vm.runInNewContext(source+'\neventStageHTML',{
 eventConversation:e=>e.lines,messagePages:t=>[t],
 eventPortraitPlan:e=>({participants:e.cast,left:e.cast[0],right:e.cast[1]}),
 eventPortraitVisible:(t,l,o)=>!!t&&!o.hideCharacters&&t!=='manager',
 eventPortraitSource:(t,e)=>({src:e.missing===t?null:t+'.webp',emotion:'neutral',bustLayout:true}),
 EVENT_EMOTION_NAMES:{neutral:'Neutral'},eventEscape:String,eventSpeakerName:String,eventDialogueName:l=>l.speaker,
 comicInsertHTML:()=>'',speakerColorStyle:()=>'',eventIcon:()=>'',eventNameFrame:()=>''
});
const render=(speaker,{cast=['cat','hostess'],opts={},...event}={})=>
 stage({cast,lines:[{speaker,text:'Line'}],...event},[],0,0,opts);
const portraits=html=>[...html.matchAll(/<figure class="([^"]+)" data-emotion="[^"]+" data-character="([^"]+)"/g)]
 .map(([,cls,name])=>[name,cls.includes('speaker-depth-portrait'),cls.includes('speaker-depth-front')]);
test('normal two-portrait dialogue switches the anchored push-in with the speaker',()=>{
 assert.deepEqual(portraits(render('cat')),[['cat',true,true],['hostess',true,false]]);
 assert.deepEqual(portraits(render('hostess')),[['cat',true,false],['hostess',true,true]]);
 assert.match(css,/transition:scale 250ms/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{\s*\.event-stage \.stage-character\.speaker-depth-portrait\[data-character\]\{transition:none/);
});
test('offscreen speech and narration release depth; solo, missing, hidden, battle and cinematic do not use it',()=>{
 for(const speaker of ['manager','narrator'])assert.deepEqual(portraits(render(speaker)),[['cat',true,false],['hostess',true,false]]);
 for(const o of [{cast:['cat']},{opts:{hideCharacters:true}},{opts:{cinematic:true}},{duel:true},{missing:'cat'}]){
  assert.doesNotMatch(render('cat',o),/speaker-depth-/);
 }
 assert.doesNotMatch(render('cat',{lines:[{speaker:'cat',text:'Line',innerVoice:true}]}),/speaker-depth-front/);
});
test('map dialogue retains matching portrait nodes so transitions can run across taps',()=>{
 assert.match(js,/replaceConversationContent\(dialogue,markup,\{flatStage:true\}\)/);
 assert.match(js,/if\(\(liveStage\|\|liveFlatStage\)&&next\.parentElement===nextStage/);
});