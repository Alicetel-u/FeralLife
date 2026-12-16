import { comicInsertFor, comicReadingDelay } from './comic-insert.js';
import {messagePages} from './message-pages.js';
import {eventStageHTML} from './event-stage.js';
import {chapterDialogueControlsHTML,createChapterDialogueControls} from './dialogue-controls.js';

// Story only: no miniature cast, map navigation or changes to the existing chrome.
const homeSay=(speaker,text,extra={})=>({speaker,text,emotion:'neutral',voiceChapter:3,...extra});
const homeN=(text,extra)=>homeSay('narrator',text,extra);
const homeM=(text,extra)=>homeSay('manager',text,extra);
const homeC=text=>homeSay('cat',text);
const homeL=text=>homeSay('hostess',text);
const homeR=text=>homeSay('rabbit',text);
const homeThink=text=>homeM(text,{innerVoice:true});
const homeShot=(id,image,alt,lines)=>({id,image,alt,lines});

export const ACT_THREE_HOME_CUTS=[
 homeShot('porch','assets/events/chapter3-cel/home-entrance.webp','夕暮れ、けもの荘の表側の外階段に腰を下ろす大家',[
  homeN('四人は、けもの荘へ戻った。'),
  homeC('……はぁ。まさか、またここに帰ってくるとは思わなかったニャ'),
  homeL('ミミちゃん、足は大丈夫？'),
  homeR('うん。肩、貸してくれてありがとう'),
  homeN('モクが外廊下を先に進む。見慣れた部屋のドアが並ぶ前で、大家は足を止めた。'),
  homeC('大家、入らないのかニャ？'),
  homeM('……先に行っててくれ')
 ]),
 homeShot('porch-close','assets/events/chapter3-cel/home-entrance-close.webp','表の外階段の下、縁石に座ってうつむく大家のアップ',[
  homeN('大家は表の外階段の下で、縁石に腰を下ろした。')
 ]),
 homeShot('memory','assets/events/chapter3-cel/bridge-collapse-fall-v2.webp','橋でモクとルナが崩れ落ちた記憶',[
  homeC('生きて帰ったら祝杯ニャ！'),
  homeN('モクとルナが、同時に崩れ落ちる。')
 ]),
 homeShot('porch-return','assets/events/chapter3-cel/home-entrance-close.webp','表の外階段の下でうつむく大家のアップ',[
  homeThink('交差点も、裏道も、今度は抜けられた。橋まで行けば、あとは渡るだけだと思ってた'),
  homeN('外廊下の先から、モクとルナの声が聞こえる。二人にとっては、コンビニから引き返してきただけだ。'),
  homeThink('……道が分かってても、あの二人を連れて出られねぇ'),
  homeL('大家さん？'),
  homeM('悪い。ちょっと座ってたい'),
  homeN('ルナは何か言いかけて、やめた。'),
  homeL('うん。じゃあ、ミミちゃんに部屋を案内してくるね'),
  homeN('ミミは階段に向かいかけて、一度だけ振り返る。コンビニでは何を聞いてもすぐ答えてくれた大家が、今は段に座ったまま、道路を見つめていた。')
 ]),
 homeShot('mimi-room','assets/events/chapter3-cel/home-mimi-window.webp','二階の空き部屋の窓辺に向かうミミ',[
  homeN('ミミはもらった鍵を差し込み、空き部屋の扉を開けた。'),
  homeL('無理に降りてこなくていいからね。何かあったら呼んで'),
  homeR('うん。……ねえ、ここから下、見えるかな'),
  homeL('下？'),
  homeR('大家さん。まだ外にいるから'),
  homeN('ミミは足をかばいながら、窓のそばまで歩いた。')
 ]),
 homeShot('binoculars','assets/events/chapter3-cel/home-mimi-window.webp','窓辺に置かれた古い双眼鏡',[
  homeN('窓辺に、古い双眼鏡が置いてあった。'),
  homeN('ミミは外階段に座った大家を探す。軒に隠れて顔が見えない。')
 ]),
 homeShot('street','assets/events/chapter3-cel/home-street.webp','双眼鏡の先、交差点でふらつく人',[
  homeN('そのまま双眼鏡を少し上げると、交差点の手前を、ひとりの男がふらつきながら歩いていた。',{street:'distorted'}),
  homeN('横断歩道のあたりで、男がけもの荘の方へ一歩寄った。'),
  homeN('その一歩で、男の背筋が伸びた。伸ばしていた手を引っ込め、自分の足元を見下ろす。'),
  homeN('男はよろめいて街の方へ一歩戻った。途端に背中が丸まり、また腕を引きずるように歩きだした。',{street:'distorted'}),
  homeR('……もう一回、こっちに来て',{street:'distorted'}),
  homeN('ミミは男が変わった場所を覚えようと、横断歩道の端にある電柱を目印にした。',{street:'relapse'})
 ]),
 homeShot('mimi-call','assets/events/chapter3-cel/home-hall.webp','ミミが大家を呼ぶ二階の廊下',[
  homeN('廊下の反対側の窓からは裏道が見えた。白線のない道で、別の人がけもの荘の方へ寄った瞬間、同じように背筋が伸びた。'),
  homeR('大家さん。上、来られる？'),
  homeN('返事がない。ミミは手すりにつかまって、もう一度呼んだ。'),
  homeR('ゾンビだった人が、人に戻ったの。二回も')
 ]),
 homeShot('look-up','assets/events/chapter3-cel/home-entrance-close.webp','表の外階段の下でミミの声を聞く大家のアップ',[
  homeN('下で、大家が顔を上げた。')
 ]),
 homeShot('check','assets/events/chapter3-cel/home-hall.webp','二階でミミから双眼鏡を受け取る大家',[
  homeN('大家が二つの窓を見比べる間に、ミミは二人が変わった場所を指さした。電柱のそばと、裏道の塀の切れ目。どちらも、けもの荘に近づいたときに変わったという。')
 ]),
 homeShot('map-marks','assets/events/chapter3/home-map-marks.svg','交差点、裏道、橋に印をつけた地図',[
  homeN('大家は地図に交差点と裏道を記した。橋で二人が倒れたのも、このくらい離れたところだった。あの光景を覚えているのは大家だけだ。黙って、橋の手前に三つ目の印をつけた。'),
  homeL('そこにも、何か見えたの？'),
  homeM('……ああ。前にな')
 ]),
 homeShot('map-center','assets/events/chapter3/home-map-center.svg','交差点・裏道・橋から、けもの荘までの距離を見比べる地図',[
  homeN('三つの印を見比べる。どれも、けもの荘から同じくらい離れているように見えた。'),
  homeR('この建物が、真ん中なの？'),
  homeL('じゃあ……この家に、何かあるの？')
 ]),
 homeShot('moku-clue','assets/events/chapter3-cel/home-hall.webp','けもの荘の二階の踊り場',[
  homeN('大家は地図を押さえたまま、モクを見た。'),
  homeM('モク。お前、俺が大家になる前からここにいたよな。前の大家が、この家で変なことしてなかったか？'),
  homeC('夜中に裏の物置に入って、朝まで出てこないことがあったニャ'),
  homeM('……物置で、朝まで？'),
  homeC('狭いところが好きな変態かと思ってたニャ'),
  homeM('よし、見てくる'),
  homeN('地図はたたまなかった。ミミが押さえていた端に、指を置いて言った。'),
  homeM('俺が戻るまで、さっきの二人を見ててくれるか？'),
  homeR('うん！')
 ]),
 homeShot('shed','assets/events/chapter3-cel/home-shed.webp','けもの荘の裏にある、まだ扉の閉じた物置',[
  homeN('大家は表の階段を下り、建物の脇を回って裏の物置へ向かった。')
 ]),
 homeShot('basement-hatch','assets/events/chapter3-cel/home-basement-hatch.webp','裏の物置の床に開いた扉と、暗闇に続く階段',[
  homeN('物置を開けると、箱の脇の床に、見覚えのない取っ手があった。引き上げると、底の見えない階段が口を開けた。'),
  homeN('大家が物置から呼ぶと、ルナが見張りを引き受けた。ミミは、自分が見つけた異変と関係があるのか確かめたくて、足をかばいながら物置まで来た。'),
  homeR('……大家さん。この下、階段があります'),
  homeM('いや、絶対なかったぞ！　ここの荷物、俺が全部どかしたことあるんだ。そのときは、ただの床だった'),
  homeM('俺が先に行く。足元、気をつけろよ')
 ]),
 homeShot('basement-stairs','assets/events/chapter3-cel/home-basement-stairs.webp','懐中電灯を足元に向け、暗い地下へ慎重に降りる大家とミミ',[
  homeN('大家が一段ずつ足元を照らす。ミミは壁に手をつき、少し遅れて降りてきた。頭上の夕明かりはもう届かない。'),
  homeN('大家が足を止める。足音の反響だけが、暗い先へ落ちていった。')
 ]),
 homeShot('basement-journal','assets/events/chapter3-cel/home-basement-journal.webp','地下室の机で、懐中電灯に照らされる元大家の古い手記',[
  homeN('階段の先には小さな机があった。古びた手記の表紙の裏に、前の大家の名前があった。'),
  homeN('手記には「橋を渡りきる前に、二人とも倒れた。やり直して、別の道を選んだ。それでも、けもの荘から同じくらい離れたところで倒れた」とある。'),
  homeR('……橋が原因じゃなかったんだ'),
  homeM('待て。「やり直した」って……前の大家も、時間を巻き戻してたのか')
 ])
];

const homeLines=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines);
const homeEntries=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines.map(line=>({cut,line})));
export const ACT_THREE_MEMORY_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='memory');
export const ACT_THREE_MIMI_ROOM_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='mimi-room');
export const ACT_THREE_BASEMENT_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='basement-hatch');
export function actThreeHasUnreadBasement(progress){return !!progress?.homeStoryDone&&!progress.homeBasementDone;}
const homeBound=(v,max)=>Math.max(0,Math.min(max,Number.isSafeInteger(v)?v:0));
export function actThreeHomeEntry(cursor=0,page=0){
 const i=homeBound(cursor,homeEntries.length-1);
 const {line,cut}=homeEntries[i];
 const pages=messagePages(line.text);
 return {line,cut,cursor:i,page:homeBound(page,pages.length-1),pageCount:pages.length,last:i===homeEntries.length-1&&homeBound(page,pages.length-1)===pages.length-1};
}
export function actThreeHomeHTML(){return `<section class="act-screen act3-film act3-after" data-act3-home-story data-chapter="3" tabindex="-1" aria-label="第三幕 けもの荘帰還"><h2 id="modal-title" class="visually-hidden">第三幕 けもの荘帰還</h2><div class="act3-rig"><img class="act3-image" alt=""><svg data-home-optics hidden aria-hidden="true" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><path fill="#040407" fill-opacity=".95" fill-rule="evenodd" d="M0 0H1000V560H0Z M500 145C340 25 135 103 135 280 S340 535 500 415 C660 535 865 457 865 280 S660 25 500 145Z"/></svg></div><div class="act3-dialogue" data-renderer="event-stage"></div>${chapterDialogueControlsHTML()}<div class="act3-loading" role="status"><span>画像を読み込んでいます…</span><button type="button" data-home-story-retry hidden>再読み込み</button></div></section>`;}
const homeStreetAltered='assets/events/chapter3-cel/home-street-altered.webp';
const homeNames={manager:'大家',cat:'モク',hostess:'ルナ',rabbit:'ミミ',narrator:'けもの荘',mystery:'男'};
const homePortraits=['cat','hostess','rabbit'];
const homePictureOnly=['porch-close','porch-return','look-up','memory','mimi-room','binoculars','street','mimi-call','shed'];
const homeMemoryTape='assets/audio/act3-memory-tape.mp3';
const homeBasementFootsteps='assets/audio/act3-basement-steps.mp3';
export function startActThreeHome(root,onDone,{initialCursor=0,initialPage=0,onCursor=()=>{},bgm=null,voice=null,silent=false}={}){
 const section=root.querySelector('[data-act3-home-story]');if(!section)return ()=>{};
 let img=section.querySelector('.act3-image');
 const dialogue=section.querySelector('.act3-dialogue'),loading=section.querySelector('.act3-loading'),optics=section.querySelector('[data-home-optics]');
 const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const decoded=new Map(),assetPaths=[...new Set([...ACT_THREE_HOME_CUTS.map(c=>c.image),homeStreetAltered])];
 let footstep=null,memoryTape=null;
 let tenseUntil=0,tenseTimer=0;
 const refreshHomeControls=()=>{controls.refresh();section.querySelector('.chapter-dialogue-controls [data-dialogue-next]').disabled=performance.now()<tenseUntil;};
 const stopHomeEffect=audio=>{if(audio){audio.pause();try{audio.currentTime=0;}catch{}}};
 const stopFootstep=()=>stopHomeEffect(footstep);
 const stopMemoryTape=()=>stopHomeEffect(memoryTape);
 let at=actThreeHomeEntry(initialCursor,initialPage),ready=false,closed=false,version=0,spoken=null,previousCut='',previousFilter='',effect=null;
 const imageFX=(cut,line,changed)=>{
  effect?.cancel?.();effect=null;
  const filtered=line.street==='distorted'||line.street==='relapse';
  const filter=cut.id==='memory'?'saturate(.42) contrast(1.11) brightness(.89)':filtered?'saturate(.47) contrast(1.12) brightness(.79)':'none';
  const transform=cut.id==='binoculars'?'scale(1.06)':'none';
  img.style.transformOrigin='center';
  const fromFilter=previousFilter||'none';previousFilter=filter;
  img.style.filter=filter;img.style.transform=transform;
  if(media?.matches||typeof img.animate!=='function')return;
  if(cut.id==='street'&&line.street==='relapse'){
   effect=img.animate([{filter:'none',transform:'translateX(0)'},{filter:'saturate(.65) contrast(1.2)',transform:'translateX(2px)',offset:.45},{filter,transform:'translateX(0)'}],{duration:360,easing:'ease-out'});
  }else if(changed&&cut.id==='basement-stairs'){
   effect=img.animate([{opacity:.12,transform:'scale(1)'},{opacity:1,transform:'scale(1.025)'}],{duration:900,easing:'ease-out'});
  }else if(changed){
   effect=img.animate([{opacity:0,transform:cut.id==='memory'?'scale(1.045)':transform},{opacity:1,transform}],{duration:cut.id==='memory'?155:280,easing:'ease-out'});
  }else if(fromFilter!==filter){
   effect=img.animate([{filter:fromFilter},{filter}],{duration:240,easing:'ease-out'});
  }
 };
 const paint=()=>{
  const {cut,line,cursor,page}=at;
  const changed=previousCut!==cut.id;previousCut=cut.id;section.dataset.homeCut=cut.id;section.dataset.homeSpeaker=line.speaker;
  const picture=cut.id==='street'&&line.street?homeStreetAltered:cut.image;
  if(img.getAttribute('src')!==picture){
   const next=decoded.get(picture)?.cloneNode?.()||new Image();
   next.className='act3-image';if(!next.getAttribute('src'))next.src=picture;
   img.replaceWith(next);img=next;
  }
  img.alt=cut.alt;
  if(cut.id==='map-marks'||cut.id==='map-center')img.style.objectFit='contain';
  else img.style.removeProperty('object-fit');
  optics.toggleAttribute('hidden',cut.id!=='street');optics.style.display=cut.id==='street'?'block':'none';
  imageFX(cut,line,changed);
  if(changed){
   const stairs=cut.id==='basement-stairs';
   section.dataset.homeQuiet=String(stairs);
   section.dispatchEvent(new CustomEvent('act3-home-phase',{bubbles:true}));
   stopFootstep();stopMemoryTape();clearTimeout(tenseTimer);tenseUntil=0;
   // A brief tape cue accompanies the cut, never the following line or the present.
   if(cut.id==='memory'&&!silent&&bgm?.enabled&&bgm.volume>0&&!document.hidden&&typeof Audio==='function'){
    memoryTape||=new Audio(homeMemoryTape);
    memoryTape.volume=Math.min(.24,bgm.volume*.28);
    memoryTape.play()?.catch(()=>{});
   }
   if(stairs){
    // Keep one intentional breath in the descent, including when audio is muted.
    tenseUntil=performance.now()+680;
    tenseTimer=setTimeout(refreshHomeControls,700);
    if(!silent&&bgm?.enabled&&bgm.volume>0&&!document.hidden&&typeof Audio==='function'){
     footstep||=new Audio(homeBasementFootsteps);
     footstep.volume=Math.min(.65,bgm.volume*.85);
     footstep.play()?.catch(()=>{});
    }
   }
  }
  const visible=homePortraits.includes(line.speaker)&&!homePictureOnly.includes(cut.id)&&!cut.id.startsWith('basement-')&&!cut.id.startsWith('map-');
  dialogue.innerHTML=eventStageHTML({detail:homeLines[0].text,lines:homeLines,cast:visible?[line.speaker]:[]},[],cursor,page,{hideCharacters:!visible,cinematic:!visible,comicInsert:comicInsertFor('act3-home:'+cut.id,line,{page})});
  const name=dialogue.querySelector('.speaker-name');if(name)name.textContent=homeNames[line.speaker];
  if(spoken!==line){spoken=line;voice?.stop();if(line.speaker!=='narrator')voice?.play(line,'act3-home:'+cursor);}
  refreshHomeControls();onCursor(cursor,page);
 };
 const homeFitOptics=()=>{
  const portrait=globalThis.matchMedia?.('(max-width:700px) and (orientation:portrait)')?.matches;
  optics.style.height=portrait?'auto':'100%';
  optics.style.aspectRatio=portrait?'1000 / 560':'auto';
  optics.style.top=portrait?'50%':'0';
  optics.style.bottom=portrait?'auto':'0';
  optics.style.transform=portrait?'translateY(-50%)':'none';
 };
 const visibility=()=>{voice?.setSuspended?.(document.hidden||controls.blocked);if(document.hidden){stopFootstep();stopMemoryTape();}};
 const stop=()=>{if(closed)return;closed=true;version++;clearTimeout(tenseTimer);stopFootstep();stopMemoryTape();effect?.cancel?.();controls.stop();voice?.stop();voice?.setSuspended?.(false);document.removeEventListener('visibilitychange',visibility);globalThis.removeEventListener?.('resize',homeFitOptics);section.removeEventListener('click',click);section.removeEventListener('keydown',key);};
 const advance=()=>{if(!ready||closed||performance.now()<tenseUntil||comicReadingDelay(section)>0)return;if(at.last){stop();onDone();return;}at=at.page+1<at.pageCount?actThreeHomeEntry(at.cursor,at.page+1):actThreeHomeEntry(at.cursor+1,0);paint();};
 const back=()=>{if(!ready||closed)return;if(at.page)at=actThreeHomeEntry(at.cursor,at.page-1);else if(at.cursor)at=actThreeHomeEntry(at.cursor-1,Number.MAX_SAFE_INTEGER);else return;paint();};
 const controls=createChapterDialogueControls(section,{getState:()=>({active:ready,canAdvance:performance.now()>=tenseUntil,line:at.line,lines:homeLines,canBack:at.cursor>0||at.page>0,last:at.last}),onNext:advance,onBack:back,onSkip:()=>{at=actThreeHomeEntry(homeEntries.length-1,Number.MAX_SAFE_INTEGER);paint();},voice,bgm,silent,onBlock:blocked=>{if(blocked){stopFootstep();stopMemoryTape();}}});
 function click(e){if(controls.click(e))return;if(e.target.closest('[data-home-story-retry]')){e.preventDefault();e.stopPropagation();load();}}
 function key(e){if(e.repeat||controls.blocked||e.target.closest('button'))return;if(['Enter','Space','ArrowRight','ArrowLeft'].includes(e.code)){e.preventDefault();e.stopPropagation();if(e.code==='ArrowLeft')back();else advance();}}
 function load(){
  const v=++version;ready=false;loading.hidden=false;loading.querySelector('span').textContent='画像を読み込んでいます…';loading.querySelector('button').hidden=true;
  Promise.all(assetPaths.map(src=>new Promise((resolve,reject)=>{const item=new Image();item.onload=async()=>{try{await item.decode?.();decoded.set(src,item);resolve();}catch(e){reject(e);}};item.onerror=reject;item.src=src;}))).then(()=>{
   if(closed||v!==version)return;ready=true;loading.hidden=true;paint();
  }).catch(()=>{if(closed||v!==version)return;loading.querySelector('span').textContent='画像を読み込めませんでした';loading.querySelector('button').hidden=false;});
 }
 section.addEventListener('click',click);section.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);
 globalThis.addEventListener?.('resize',homeFitOptics);homeFitOptics();section.focus({preventScroll:true});controls.refresh();load();return stop;
}
