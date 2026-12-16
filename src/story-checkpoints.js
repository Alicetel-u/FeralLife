// Snapshots live at story milestones, never at a fixed interval before a failure.
export function saveStoryCheckpoint(state,scene,label){
 const snapshot=JSON.parse(JSON.stringify({...state,actOne:{...state.actOne,rollbackPoint:undefined}}));
 state.actOne.rollbackPoint={kind:'story',scene,label,state:snapshot};
}
export function validStoryCheckpoint(point,chapter){
 const s=point?.state,a=s?.actOne;
 if(point?.kind!=='story'||!a||(a.chapter||1)!==chapter||typeof point.label!=='string')return false;
 if(chapter===1&&point.scene==='ash'&&s.hour===23&&a.pending===null&&a.completed.length===0){
  return s.events?.some(e=>e.actScene==='ash'&&e.hour===23)===true;
 }
 if(chapter===1&&point.scene==='dinner'&&s.hour===37&&a.pending===null&&JSON.stringify(a.completed)===JSON.stringify(['ash'])){
  return s.events?.some(e=>e.actScene==='dinner'&&e.hour===37)===true;
 }
 if(chapter===2&&point.scene==='bag'&&s.hour===66&&a.pending===null&&a.completed.length===0)return true;
 const routes=chapter===2?{bag:[57,57,[]],contract:[62,81,['bag']],duel:[84,84,['bag']]}:{ash:[17,17,[]],dinner:[19,37,['ash']]};
 const route=routes[point.scene];if(!route)return false;
 const [min,max,completed]=route;
 const legacyDuel=chapter===2&&point.scene==='duel'&&JSON.stringify(a.completed)===JSON.stringify(['bag','contract']);
 return s.hour>=min&&(min===max?s.hour===max:s.hour<max)&&(legacyDuel||JSON.stringify(a.completed)===JSON.stringify(completed));
}
export function storyCheckpointTarget(state){
 if(state.actOne?.chapter===2&&state.actOne.failure?.startsWith('bag-'))return {hour:66,label:'男が玄関に現れた夕暮れ'};
 if(state.actOne?.failure?.startsWith('duel-'))return {hour:84,label:'ルナに彼氏役を頼まれた昼'};
 const a=state.actOne,second=a.chapter===2,late=second?a.failure?.startsWith('contract-'):a.failure?.startsWith('dinner-');
 const point=a.rollbackPoint;
 if(!second&&late)return {hour:37,label:'料理の相談を受けた昼'};
 if(!second&&!late)return {hour:23,label:'灰皿の相談を受けた夜'};
 return {hour:point?.kind==='story'&&validStoryCheckpoint(point,second?2:1)?point.state.hour:second?(late?62:57):(late?23:17),label:second?(late?'あの男が立ち去った夕暮れ':'ルナが越してきた日'):(late?'灰皿の吸い殻を片づけた夜':'初めてモクの部屋を訪ねた夕暮れ')};
}

// One presentation beat: the first ashtray-fire return, after its dialogue.
export function showFirstFireProtectTitle(state){
 const a=state?.actOne;
 return !!a&&(a.chapter||1)===1&&a.attempt===2&&a.rewindIntroPending===true&&a.pending?.scene==='ash';
}

export function showFirstStalkerProtectTitle(state){
 const a=state?.actOne;
 return !!a&&a.chapter===2&&a.attempt===2&&a.rewindIntroPending===true&&a.pending?.scene==='bag';
}

// Shared handoff for every chapter: restore the real incident first, then expose
// its unanswered choices. Chapter-specific setup belongs in openPending.
// Keep transcripts/checkpoints intact; only presentation state changes here.
export function resumeStoryRewind(state,openPending=()=>{}){
 const a=state.actOne;
 if(!a?.rewindIntroPending)return null;
 a.rewindIntroPending=false;
 const intro=state.events.findLast(e=>e.actScene==='rewind'||e.actScene?.endsWith('-rewind'));
 if(intro)intro.read=true;
 const checkpoint=a.rollbackPoint;
 if(!a.pending)openPending();
 if(checkpoint)a.rollbackPoint=checkpoint;
 const event=state.events.find(e=>e.id===a.pending?.eventId);
 if(!event)return null;
 delete a.conversation;
 event.choicePresented=true;
 event.rewindChoiceReady=true;
 return event.id;
}
