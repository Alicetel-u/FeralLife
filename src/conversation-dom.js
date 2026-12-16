
const portraitRequests=new WeakMap();
// Swap the dialogue and controls around the live stage, not through a detached
// template. Keeping the stage, its parent and its figures attached avoids a
// paint/compositing reset while advancing ordinary dialogue.
function updateAroundRetained(parent,draft,retained){
 const keep=new Set(retained.values());
 for(const child of [...parent.childNodes])if(!keep.has(child))child.remove();
 let cursor=parent.firstChild;
 for(const child of [...draft.childNodes]){
  const node=retained.get(child)||child;
  if(node===cursor)cursor=cursor.nextSibling;
  else parent.insertBefore(node,cursor);
 }
}
function copyStageAttributes(target,source){
 for(const attr of [...target.attributes])if(!source.hasAttribute(attr.name))target.removeAttribute(attr.name);
 for(const attr of [...source.attributes])if(target.getAttribute(attr.name)!==attr.value)target.setAttribute(attr.name,attr.value);
}
export function replaceConversationContent(container,html){
 const template=document.createElement('template');template.innerHTML=html;
 const nextStage=template.content.querySelector('.event-stage:not(.memory-whiteout)');
 const previousStage=container.querySelector('.event-stage:not(.memory-whiteout)');
 const previousBody=previousStage?.parentElement,nextBody=nextStage?.parentElement;
 const liveStage=previousBody?.parentElement===container&&nextBody?.parentNode===template.content&&
  previousBody.matches('.conversation-body')&&nextBody.matches('.conversation-body')&&
  nextStage.className===previousStage.className&&
  !nextStage.matches('.duel-stage,.first-fire-stage,[class*="epilogue-"]');
 const keepPortraits=new Map();
 if(nextStage&&previousStage)for(const side of ['left','right']){
  const previous=previousStage.querySelector('.stage-character.'+side);
  const next=nextStage.querySelector('.stage-character.'+side);
  const currentImage=previous?.querySelector('img'),desiredImage=next?.querySelector('img');
  if(!previous||!next||!currentImage||!desiredImage)continue;
  // Never preserve another character's face while the new portrait decodes.
  if(previous.getAttribute('data-character')!==next.getAttribute('data-character'))continue;
  const src=desiredImage.getAttribute('src');
  const pending=portraitRequests.get(previous);
  const request=pending?.src===src?pending:{src};request.alt=desiredImage.alt;
  portraitRequests.set(previous,request);
  copyStageAttributes(previous,next);
  const caption=previous.querySelector('figcaption'),label=next.querySelector('figcaption');
  if(caption&&label&&caption.textContent!==label.textContent)caption.textContent=label.textContent;
  if(currentImage.getAttribute('src')===src)currentImage.alt=desiredImage.alt;
  else if(!request.loading){
   request.loading=true;
   const replacement=Object.assign(new Image(),{crossOrigin:"anonymous"});replacement.alt=desiredImage.alt;
   const ready=replacement.decode?null:new Promise((resolve,reject)=>{replacement.onload=resolve;replacement.onerror=reject;});
   replacement.src=src;
   const decoded=ready||replacement.decode();
   decoded.then(()=>{
    if(previous.isConnected&&portraitRequests.get(previous)===request){replacement.alt=request.alt;currentImage.replaceWith(replacement);}
   }).catch(()=>{request.loading=false;}); // Keep the last visible expression if a replacement is unavailable.
  }
  if(liveStage&&next.parentElement===nextStage&&previous.parentElement===previousStage)keepPortraits.set(next,previous);
  else next.replaceWith(previous);
 }
 if(liveStage){
  copyStageAttributes(previousStage,nextStage);
  copyStageAttributes(previousBody,nextBody);
  updateAroundRetained(previousStage,nextStage,keepPortraits);
  updateAroundRetained(previousBody,nextBody,new Map([[nextStage,previousStage]]));
  updateAroundRetained(container,template.content,new Map([[nextBody,previousBody]]));
  return;
 }
 // Keep the actual ultimate image and sparks mounted across the follow-up lines.
 // Replacing these nodes briefly resets the silhouette and the electricity cycle.
 if(nextStage?.querySelector('.duel-manager-held')&&previousStage){
  for(const selector of ['.duel-manager','.duel-static-electricity']){
   const previous=previousStage.querySelector(selector),next=nextStage.querySelector(selector);
   if(!previous||!next||previous.getAttribute('src')!==next.getAttribute('src'))continue;
   previous.setAttribute('class',next.getAttribute('class'));
   next.replaceWith(previous);
  }
 }
 container.replaceChildren(template.content);
}


// Dialogue position is stored apart from the journal read flag so Continue can
// reopen the same line, including the reply before a BAD ending. Chapter two
// uses the same cursor; duel saves keep their own cursor as a fallback.
