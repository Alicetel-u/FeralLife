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
 homeShot('porch','assets/events/chapter3/home-entrance.png','夕暮れ、けもの荘の表側の外階段に腰を下ろす大家',[
  homeN('四人は、けもの荘へ戻った。'),
  homeC('……はぁ。まさか、またここに帰ってくるとは思わなかったニャ'),
  homeL('ミミちゃん、足は大丈夫？'),
  homeR('うん。肩、貸してくれてありがとう'),
  homeN('モクが外廊下を先に進む。見慣れた部屋のドアが並ぶ前で、大家は足を止めた。'),
  homeC('大家、入らないのかニャ？'),
  homeM('……先に行っててくれ')
 ]),
 homeShot('porch-close','assets/events/chapter3/home-entrance-close.png','表の外階段の下、縁石に座ってうつむく大家のアップ',[
  homeN('大家は表の外階段の下で、縁石に腰を下ろした。')
 ]),
 homeShot('memory','assets/events/chapter3/bridge-collapse-fall-v2.png','橋でモクとルナが崩れ落ちた記憶',[
  homeC('生きて帰ったら祝杯ニャ！'),
  homeN('モクとルナが、同時に崩れ落ちる。')
 ]),
 homeShot('porch-return','assets/events/chapter3/home-entrance-close.png','表の外階段の下でうつむく大家のアップ',[
  homeThink('交差点も、裏道も、今度は抜けられた。橋まで行けば、あとは渡るだけだと思ってた'),
  homeN('外廊下の先から、モクとルナの声が聞こえる。二人にとっては、コンビニから引き返してきただけだ。'),
  homeThink('……道が分かってても、あの二人を連れて出られねぇ'),
  homeL('大家さん？'),
  homeM('悪い。ちょっと座ってたい'),
  homeN('ルナは何か言いかけて、やめた。'),
  homeL('うん。じゃあ、ミミちゃんに部屋を案内してくるね'),
  homeN('ミミは階段に向かいかけて、一度だけ振り返る。コンビニでは何を聞いてもすぐ答えてくれた大家が、今は段に座ったまま、道路を見つめていた。')
 ]),
 homeShot('mimi-room','assets/events/chapter3/home-mimi-window.png','二階の空き部屋の窓辺に向かうミミ',[
  homeN('ミミはもらった鍵を差し込み、空き部屋の扉を開けた。'),
  homeL('無理に降りてこなくていいからね。何かあったら呼んで'),
  homeR('うん。……ねえ、ここから下、見えるかな'),
  homeL('下？'),
  homeR('大家さん。まだ外にいるから'),
  homeN('ミミは足をかばいながら、窓のそばまで歩いた。')
 ]),
 homeShot('binoculars','assets/events/chapter3/home-mimi-window.png','窓辺に置かれた古い双眼鏡',[
  homeN('窓辺に、古い双眼鏡が置いてあった。'),
  homeN('ミミは外階段に座った大家を探す。軒に隠れて顔が見えない。')
 ]),
 homeShot('street','assets/events/chapter3/home-street.png','双眼鏡の先、交差点でふらつく人',[
  homeN('そのまま双眼鏡を少し上げると、交差点の手前を、ひとりの男がふらつきながら歩いていた。',{street:'distorted'}),
  homeN('男が横断歩道の白線をまたいだ。そこで足を止め、通りの向こうへ手を伸ばした。'),
  homeSay('mystery','……誰か'),
  homeN('人の声だった。その人が半歩よろめいて元の場所へ戻った途端、声はまたうめきに変わった。',{street:'distorted'}),
  homeR('……もう一回、こっちに来て',{street:'distorted'}),
  homeN('男は前へ一歩。今度は自分の足元を見て、小さく「立てる」と言った。けれど、足を滑らせて白線の外へ戻ると、またさっきと同じになった。',{street:'relapse'})
 ]),
 homeShot('mimi-call','assets/events/chapter3/home-hall.png','ミミが大家を呼ぶ二階の廊下',[
  homeN('ミミは部屋を出て、廊下の反対側の窓ものぞく。裏道にも、似た動きをする人がいる。ただし、そこには白線なんかない。'),
  homeR('大家さん。上、来られる？'),
  homeN('返事がない。ミミは手すりにつかまって、もう一度呼んだ。'),
  homeR('ゾンビだった人が、人に戻ったの。二回も')
 ]),
 homeShot('look-up','assets/events/chapter3/home-entrance-close.png','表の外階段の下でミミの声を聞く大家のアップ',[
  homeN('下で、大家が顔を上げた。')
 ]),
 homeShot('check','assets/events/chapter3/home-hall.png','二階でミミから双眼鏡を受け取る大家',[
  homeN('大家はミミから双眼鏡を受け取る。交差点、裏道。離れた二か所なのに、どちらも、けもの荘に近づいたときだけ人の姿に戻っていた。')
 ]),
 homeShot('map-marks','assets/events/chapter3/home-map-marks.svg','交差点、裏道、橋に印をつけた地図',[
  homeN('階段の踊り場に地図を広げ、ミミが教えた場所に印をつける。大家が三つ目の印を打ったのは、橋の手前だった。'),
  homeL('そこにも、何か見えたの？'),
  homeM('……ああ。前にな')
 ]),
 homeShot('map-center','assets/events/chapter3/home-map-center.svg','三つの境目から等距離にあるけもの荘を示す地図',[
  homeN('三つの印は、けもの荘を中心に弧を描いていた。'),
  homeR('この建物が、真ん中なの？'),
  homeL('じゃあ……この家に、何かあるの？')
 ]),
 homeShot('moku-clue','assets/events/chapter3/home-hall.png','けもの荘の二階の踊り場',[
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
 homeShot('shed','assets/events/chapter3/home-shed.png','けもの荘の裏にある、まだ扉の閉じた物置',[
  homeN('大家は表の階段を下り、建物の脇を回って裏の物置へ向かった。')
 ])
];

const homeLines=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines);
const homeEntries=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines.map(line=>({cut,line})));
const homeBound=(v,max)=>Math.max(0,Math.min(max,Number.isSafeInteger(v)?v:0));
export function actThreeHomeEntry(cursor=0,page=0){
 const i=homeBound(cursor,homeEntries.length-1);
 const {line,cut}=homeEntries[i];
 const pages=messagePages(line.text);
 return {line,cut,cursor:i,page:homeBound(page,pages.length-1),pageCount:pages.length,last:i===homeEntries.length-1&&homeBound(page,pages.length-1)===pages.length-1};
}
export function actThreeHomeHTML(){return `<section class="act-screen act3-film act3-after" data-act3-home-story data-chapter="3" tabindex="-1" aria-label="第三幕 けもの荘帰還"><h2 id="modal-title" class="visually-hidden">第三幕 けもの荘帰還</h2><div class="act3-rig"><img class="act3-image" alt=""><svg data-home-optics hidden aria-hidden="true" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><path fill="#040407" fill-opacity=".95" fill-rule="evenodd" d="M0 0H1000V560H0Z M500 145C340 25 135 103 135 280 S340 535 500 415 C660 535 865 457 865 280 S660 25 500 145Z"/></svg></div><div class="act3-dialogue" data-renderer="event-stage"></div>${chapterDialogueControlsHTML()}<div class="act3-loading" role="status"><span>画像を読み込んでいます…</span><button type="button" data-home-story-retry hidden>再読み込み</button></div></section>`;}
const homeStreetAltered='assets/events/chapter3/home-street-altered.png';
const homeNames={manager:'大家',cat:'モク',hostess:'ルナ',rabbit:'ミミ',narrator:'けもの荘',mystery:'男'};
const homePortraits=['cat','hostess','rabbit'];
const homePictureOnly=['porch-close','porch-return','look-up','memory','mimi-room','binoculars','street','mimi-call','shed'];
export function startActThreeHome(root,onDone,{initialCursor=0,initialPage=0,onCursor=()=>{},bgm=null,voice=null,silent=false}={}){
 const section=root.querySelector('[data-act3-home-story]');if(!section)return ()=>{};
 let img=section.querySelector('.act3-image');
 const dialogue=section.querySelector('.act3-dialogue'),loading=section.querySelector('.act3-loading'),optics=section.querySelector('[data-home-optics]');
 const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const decoded=new Map(),assetPaths=[...new Set([...ACT_THREE_HOME_CUTS.map(c=>c.image),homeStreetAltered])];
 let at=actThreeHomeEntry(initialCursor,initialPage),ready=false,closed=false,version=0,spoken=null,previousCut='',previousFilter='',effect=null;
 const imageFX=(cut,line,changed)=>{
  effect?.cancel?.();effect=null;
  const filtered=line.street==='distorted'||line.street==='relapse';
  const filter=filtered?'saturate(.47) contrast(1.12) brightness(.79)':'none';
  const transform=cut.id==='binoculars'?'scale(1.06)':'none';
  img.style.transformOrigin='center';
  const fromFilter=previousFilter||'none';previousFilter=filter;
  img.style.filter=filter;img.style.transform=transform;
  if(media?.matches||typeof img.animate!=='function')return;
  if(cut.id==='street'&&line.street==='relapse'){
   effect=img.animate([{filter:'none',transform:'translateX(0)'},{filter:'saturate(.65) contrast(1.2)',transform:'translateX(2px)',offset:.45},{filter,transform:'translateX(0)'}],{duration:360,easing:'ease-out'});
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
  const visible=homePortraits.includes(line.speaker)&&!homePictureOnly.includes(cut.id)&&!cut.id.startsWith('map-');
  dialogue.innerHTML=eventStageHTML({detail:homeLines[0].text,lines:homeLines,cast:visible?[line.speaker]:[]},[],cursor,page,{hideCharacters:!visible,cinematic:!visible});
  const name=dialogue.querySelector('.speaker-name');if(name)name.textContent=homeNames[line.speaker];
  if(spoken!==line){spoken=line;voice?.stop();if(line.speaker!=='narrator')voice?.play(line,'act3-home:'+cursor);}
  controls.refresh();onCursor(cursor,page);
 };
 const homeFitOptics=()=>{
  const portrait=globalThis.matchMedia?.('(max-width:700px) and (orientation:portrait)')?.matches;
  optics.style.height=portrait?'auto':'100%';
  optics.style.aspectRatio=portrait?'1000 / 560':'auto';
  optics.style.top=portrait?'50%':'0';
  optics.style.bottom=portrait?'auto':'0';
  optics.style.transform=portrait?'translateY(-50%)':'none';
 };
 const visibility=()=>{voice?.setSuspended?.(document.hidden||controls.blocked);};
 const stop=()=>{if(closed)return;closed=true;version++;effect?.cancel?.();controls.stop();voice?.stop();voice?.setSuspended?.(false);document.removeEventListener('visibilitychange',visibility);globalThis.removeEventListener?.('resize',homeFitOptics);section.removeEventListener('click',click);section.removeEventListener('keydown',key);};
 const advance=()=>{if(!ready||closed)return;if(at.last){stop();onDone();return;}at=at.page+1<at.pageCount?actThreeHomeEntry(at.cursor,at.page+1):actThreeHomeEntry(at.cursor+1,0);paint();};
 const back=()=>{if(!ready||closed)return;if(at.page)at=actThreeHomeEntry(at.cursor,at.page-1);else if(at.cursor)at=actThreeHomeEntry(at.cursor-1,Number.MAX_SAFE_INTEGER);else return;paint();};
 const controls=createChapterDialogueControls(section,{getState:()=>({active:ready,line:at.line,lines:homeLines,canBack:at.cursor>0||at.page>0,last:at.last}),onNext:advance,onBack:back,onSkip:()=>{at=actThreeHomeEntry(homeEntries.length-1,Number.MAX_SAFE_INTEGER);paint();},voice,bgm,silent});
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
