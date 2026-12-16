// Story beat, exact existing line and art only. No story or save changes.
export const COMIC_INSERTS = Object.freeze([
  {"scene":"duel:gifter","speaker":"manager","text":"待て。その抱き枕、誰が売った。","src":"assets/comic-inserts/luna-body-pillow.webp","alt":"箱から出てきた、ルナのイラスト入りの大きな抱き枕"},
  {"scene":"ash","speaker":"narrator","text":"夜の101号室。モクはテレビを見ながらタバコを吸っている。テーブルにはストロング缶。灰皿には吸い殻が山盛りだ。","src":"assets/comic-inserts/ashtray.webp","alt":"101号室のテーブルに置かれた山盛りの灰皿と缶"},
  {"scene":"epilogue","speaker":"narrator","text":"モクはいつものように寝転がり、ストロング缶を開ける。プシュッ。","src":"assets/comic-inserts/can-tab.webp","alt":"ストロング缶のプルタブを開けるモクの手元"},
  {"scene":"reply","speaker":"narrator","text":"大家はモクの手から残りのタバコを遠ざけ、ソファに毛布を掛けてやった。","src":"assets/comic-inserts/blanket.webp","alt":"ソファにそっと毛布を掛ける大家の手元"},
  {"scene":"reply","speaker":"cat","text":"唐揚げ弁当。大盛り。あとプリンも頼むニャ。","src":"assets/comic-inserts/bento.webp","alt":"大盛りの唐揚げ弁当とプリン"},
  {"scene":"reply","speaker":"narrator","text":"大家は財布を片手に、近所のコンビニへ向かった。","src":"assets/comic-inserts/wallet.webp","alt":"財布を握って出かける大家の手元"},
  {"scene":"act2-prologue","speaker":"narrator","text":"そのとき、ルナのスマートフォンが小さく振動した。","src":"assets/comic-inserts/luna-phone.webp","alt":"ルナの手元で震えるスマートフォン"},
  {"scene":"act2-prologue","speaker":"narrator","text":"ルナは二人に背を向け、102号室の鍵を差し込んだ。","src":"assets/comic-inserts/luna-key.webp","alt":"102号室の鍵を差し込むルナの手元"},
  {"scene":"act3-home:mimi-room","speaker":"narrator","text":"ミミはもらった鍵を差し込み、空き部屋の扉を開けた。","src":"assets/comic-inserts/mimi-door.webp","alt":"鍵を使って空き部屋のドアノブを回すミミ"},
  {"scene":"act3-home:binoculars","speaker":"narrator","text":"窓辺に、古い双眼鏡が置いてあった。","src":"assets/comic-inserts/binoculars.webp","alt":"窓辺に置かれた古い双眼鏡"},
  {"scene":"act3-home:check","speaker":"narrator","text":"大家が二つの窓を見比べる間に、ミミは二人が変わった場所を指さした。電柱のそばと、裏道の塀の切れ目。どちらも、けもの荘に近づいたときに変わったという。","src":"assets/comic-inserts/binoculars-pass.webp","alt":"ミミが大家の手に双眼鏡を渡す"},
  {"scene":"act3-home:basement-hatch","speaker":"narrator","text":"物置を開けると、箱の脇の床に、見覚えのない取っ手があった。引き上げると、底の見えない階段が口を開けた。","src":"assets/comic-inserts/hatch-ring.webp","alt":"倉庫の床の取っ手にかかる大家の指"},
  {"scene":"act2-epilogue","speaker":"cat","text":"毎日ツナ缶を買って、掃除して、家賃も払ってくれる彼氏がいいニャ。","src":"assets/comic-inserts/tuna-chores.webp","alt":"モクの言う理想の条件を表すツナ缶、ほうき、小銭"},
  {"scene":"act2-epilogue","speaker":"narrator","text":"小さな鍵が回る。古い引き出しが、音もなく開いた。","src":"assets/comic-inserts/vanity-lock.webp","alt":"鏡台の古い引き出しの鍵を回すルナ"},
  {"scene":"bag","speaker":"narrator","text":"夕暮れ。大家がアパートの前を掃除していると、男の声が聞こえてきた。","src":"assets/comic-inserts/sweep.webp","alt":"夕暮れのけもの荘前で落ち葉を掃くほうき"},
  {"scene":"reply","speaker":"narrator","text":"モクは吸い殻を水で確実に消火し、灰皿を安定した安全な場所へ置いた。","src":"assets/comic-inserts/ashtray-wet.webp","alt":"火が消えたあと、水滴の残った灰皿"},
]);

export function comicInsertFor(scene,line,{page=0,blocked=false,entries=COMIC_INSERTS}={}){
  if(!scene||!line||page!==0||blocked)return null;
  const matches=entries.filter(item=>item?.scene===scene&&item.speaker===line.speaker&&item.text===line.text);
  return matches.length===1?matches[0]:null;
}

function insertEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function comicInsertHTML(item){
  const src=item?.src;
  if(typeof src!=='string'||!(/^(?:assets\/comic-inserts\/[\w-]+\.(?:png|webp)(?:\?v=[a-f0-9]+)?|data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+=*)$/i).test(src))return '';
  return `<figure class="story-comic-insert" data-story-comic-insert aria-hidden="true"><img src="${insertEscape(src)}" alt="${insertEscape(item.alt)}" decoding="async"></figure>`;
}
const comicOverlap=(a,b,pad=0)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y;

export function findComicInsertSlot(view,occupied){
  const {w,h}=view,small=w<=700,pad=small?7:13;
  const largest=Math.min(small?112:200,Math.floor(w*(small ? .32 : .18)),Math.floor(h*.29));
  const smallest=small?68:96;
  for(let width=largest;width>=smallest;width-=4){
    const height=Math.round(width*3/4);
    const xs=[w-width-pad,pad,Math.round((w-width)/2),...occupied.flatMap(r=>[r.x-width-pad,r.x+r.w+pad])];
    const ys=[pad,Math.round(h*.1),Math.round(h*.2),...occupied.flatMap(r=>[r.y-height-pad,r.y+r.h+pad])].sort((a,b)=>a-b);
    for(const y of new Set(ys.map(Math.round)))for(const x of new Set(xs.map(Math.round))){
      const q={x:Math.round(x),y:Math.round(y),w:width,h:height};
      if(q.x<pad||q.y<pad||q.x+width>w-pad||q.y+height>h-pad)continue;
      if(!occupied.some(ob=>comicOverlap(q,ob,pad-1)))return q;
    }
  }
  return null;
}
// Use the upper stage like a dedicated cutaway. Portraits may sit behind it,
// but the dialogue, alert, room badge and controls must remain fully visible.
export function findFeaturedComicSlot({w,h},occupied,aspect=4/3){
  const pad=w<=700?10:18;
  const ratio=Math.min(2,Math.max(.65,aspect||4/3));
  const max=Math.min(490,Math.floor(w*(w<=700?.82:.56)),Math.floor((h-2*pad)*ratio));
  const min=Math.min(220,Math.floor(w*.59));
  for(let width=max;width>=min;width-=4){
    const height=Math.round(width/ratio);
    const x=Math.round((w-width)/2),middle=Math.round((h-height)/2);
    const ys=[middle,pad,Math.floor(h-height-pad),
      ...occupied.flatMap(r=>[Math.floor(r.y-height-pad),Math.ceil(r.y+r.h+pad)])]
      .sort((a,b)=>Math.abs(a-middle)-Math.abs(b-middle));
    for(const y of ys){
      const box={x,y,w:width,h:height};
      if(y>=pad&&y+height<=h-pad&&!occupied.some(ob=>comicOverlap(box,ob,pad-1)))return box;
    }
  }
  return null;
}
const comicReadClocks=new WeakMap();
const COMIC_READ_BEAT_MS=820;
const COMIC_WAIT_FOR_PAINT_MS=1400;
function comicClock(insert,now){
  let clock=comicReadClocks.get(insert);
  if(!clock){clock={openedAt:now,shownAt:null,unavailable:false};comicReadClocks.set(insert,clock);}
  return clock;
}
export function comicReadingDelay(root,now=performance.now()){
  const pane=root?.querySelector('[data-story-comic-insert]');
  if(!pane)return 0;
  const clock=comicClock(pane,now);
  if(clock.shownAt!==null)return Math.max(0,clock.shownAt+COMIC_READ_BEAT_MS-now);
  const img=pane.querySelector('img');
  if(clock.unavailable||(img?.complete&&!img.naturalWidth))return 0;
  return Math.max(0,clock.openedAt+COMIC_WAIT_FOR_PAINT_MS-now);
}

const comicPortraitCache = new WeakMap();
const comicSampleCells=40;
function portraitMask(image){
  const src=image.currentSrc;
  const cached=comicPortraitCache.get(image);
  if(cached?.src===src)return cached.rows;
  let rows=null;
  if(image.complete&&image.naturalWidth&&image.naturalHeight)try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=comicSampleCells;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,comicSampleCells,comicSampleCells);
    const pix=ctx.getImageData(0,0,comicSampleCells,comicSampleCells).data;
    rows=[];
    for(let y=0;y<comicSampleCells;y++){
      let left=comicSampleCells,right=-1;
      for(let x=0;x<comicSampleCells;x++)if(pix[(y*comicSampleCells+x)*4+3]>8){left=Math.min(left,x);right=x;}
      if(right>=left)rows.push({y,left,right});
    }
  }catch{} // A missing or cross-origin image is protected as a full rectangle.
  if(image.complete&&image.naturalWidth)comicPortraitCache.set(image,{src,rows});
  return rows;
}
const comicAxisAligned=style=>{
  const matrix=style.transform.match(/^matrix\((.+)\)$/)?.[1]?.split(',').map(Number);
  return style.transform==='none'||matrix?.length===6&&matrix[0]>0&&matrix[3]>0&&matrix[1]===0&&matrix[2]===0;
};
const comicPosition=part=>{
  const known={left:0,top:0,center:.5,right:1,bottom:1};
  if(Object.hasOwn(known,part))return known[part];
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)%$/.test(part)?Number.parseFloat(part)/100:null;
};
export function comicPortraitRects(figure){
  const image=figure.querySelector('img');
  const rect=figure.getBoundingClientRect();
  if(!image)return [rect];
  const is=getComputedStyle(image),fs=getComputedStyle(figure);
  const positions=is.objectPosition.split(/\s+/).map(comicPosition);
  const rows=portraitMask(image);
  if(!rows?.length||!comicAxisAligned(is)||!comicAxisAligned(fs)||positions.length!==2||positions.includes(null))return [rect];
  const frame=image.getBoundingClientRect(),w=frame.width,h=frame.height;
  if(!w||!h)return [rect];
  let dw=w,dh=h;
  if(is.objectFit==='contain'||is.objectFit==='cover'){
    const ratios=[w/image.naturalWidth,h/image.naturalHeight];
    const fit=is.objectFit==='contain'?Math.min(...ratios):Math.max(...ratios);
    dw=image.naturalWidth*fit;dh=image.naturalHeight*fit;
  }else if(is.objectFit!=='fill')return [rect];
  const x=frame.left+(w-dw)*positions[0],y=frame.top+(h-dh)*positions[1];
  const cw=dw/comicSampleCells,ch=dh/comicSampleCells;
  const boxes=rows.map(r=>({
    left:Math.max(frame.left,x+(r.left-1)*cw),right:Math.min(frame.right,x+(r.right+2)*cw),
    top:Math.max(frame.top,y+(r.y-1)*ch),bottom:Math.min(frame.bottom,y+(r.y+2)*ch)
  })).filter(b=>b.right>b.left&&b.bottom>b.top);
  const cap=figure.querySelector('figcaption');
  if(cap&&cap.getClientRects().length&&getComputedStyle(cap).visibility!=='hidden')boxes.push(cap.getBoundingClientRect());
  return boxes.length?boxes:[rect];
}
const comicProtected = [
  '.stage-character','.stage-bubble','.stage-speaker','.voice-settings-open','.event-toolbar',
  '.room101-place','.stage-page','.message-continuation','.modal-footer','.decision-panel','.trouble-card',
  '.act3-location','.act3-controls','.duel-hud','.duel-mini','.conversation-log[open]','.event-menu:not([hidden])'
].join(',');

export function updateComicInsertLayout(stage){
  const insert=stage?.querySelector('[data-story-comic-insert]');
  if(!insert)return;
  const reading=comicClock(insert,performance.now());
  const show=(box,featured=false,measured=false)=>{
    insert.toggleAttribute('data-comic-feature',Boolean(box&&featured));
    if(!box){if(measured&&reading.shownAt===null)reading.unavailable=true;insert.removeAttribute('data-comic-fit');insert.setAttribute('aria-hidden','true');return;}
    for(const [key,v] of Object.entries({left:box.x,top:box.y,width:box.w,height:box.h}))insert.style[key]=v+'px';
    if(reading.shownAt===null)reading.shownAt=performance.now();
    insert.dataset.comicFit='true';insert.removeAttribute('aria-hidden');
  };
  const scope=stage.closest('dialog')||stage;
  if(scope.matches('dialog:not([open]),.choice-mode,.event-ui-hidden')||insert.closest('.event-ui-hidden')||scope.querySelector('.event-menu:not([hidden]),.conversation-log[open]'))return show(null);
  const img=insert.querySelector('img');
  if(!img?.naturalWidth)return show(null);
  const stageRect=stage.getBoundingClientRect();
  if(!stageRect.width||!stageRect.height)return show(null);
  const bounds=[],controls=[];
  let topTo=stageRect.height;
  for(const el of scope.querySelectorAll(comicProtected)){
    if(!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;
    const parts=el.matches('.stage-character')?comicPortraitRects(el):[el.getBoundingClientRect()];
    for(const b of parts){
      const left=Math.max(b.left,stageRect.left),right=Math.min(b.right,stageRect.right);
      const top=Math.max(b.top,stageRect.top),bottom=Math.min(b.bottom,stageRect.bottom);
      if(right<=left||bottom<=top)continue;
      const ob={x:left-stageRect.left,y:top-stageRect.top,w:right-left,h:bottom-top};
      bounds.push(ob);
      if(!el.matches('.stage-character'))controls.push(ob);
      if(el.matches('.stage-bubble'))topTo=Math.min(topTo,ob.y);
    }
  }
  const topStage={w:stageRect.width,h:topTo};
  const large=findFeaturedComicSlot(topStage,controls,img.naturalWidth/img.naturalHeight);
  if(large)return show(large,true);
  // A very short landscape viewport may only have room for a side inset.
  show(findComicInsertSlot(topStage,bounds),false,true);
}

export function watchComicInserts(root){
  let raf=0;
  const sync=()=>{raf=0;for(const n of root.querySelectorAll('.event-stage:has([data-story-comic-insert])'))updateComicInsertLayout(n);};
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(sync);};
  const mutations=new MutationObserver(schedule);
  mutations.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','src']});
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
  resize?.observe(root);
  root.addEventListener('load',schedule,true);root.addEventListener('error',schedule,true);
  window.addEventListener('resize',schedule);
  schedule();
  return ()=>{
    mutations.disconnect();resize?.disconnect();cancelAnimationFrame(raf);
    root.removeEventListener('load',schedule,true);root.removeEventListener('error',schedule,true);window.removeEventListener('resize',schedule);
  };
}
