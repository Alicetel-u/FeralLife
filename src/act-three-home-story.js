import { comicInsertFor, comicReadingDelay } from './comic-insert.js';
import {messagePages} from './message-pages.js';
import {eventStageHTML} from './event-stage.js';
import {chapterDialogueControlsHTML,createChapterDialogueControls} from './dialogue-controls.js';

const homeSay=(speaker,text,extra={})=>({speaker,text,emotion:'neutral',voiceChapter:3,...extra});
const homeN=(text,extra)=>homeSay('narrator',text,extra);
const homeM=(text,extra)=>homeSay('manager',text,extra);
const homeC=text=>homeSay('cat',text);
const homeL=text=>homeSay('hostess',text);
const homeR=text=>homeSay('rabbit',text);
const homeThink=text=>homeM(text,{innerVoice:true});
const homeShot=(id,image,alt,lines)=>({id,image,alt,lines});

export const ACT_THREE_HOME_CUTS=[
 homeShot('porch','assets/events/chapter3/home/home-entrance.webp','夕暮れ、けもの荘の表側の外階段に腰を下ろす大家',[
  homeN('四人は、けもの荘へ戻った。'),
  homeC('……はぁ。まさか、またここに帰ってくるとは思わなかったニャ'),
  homeL('ミミちゃん、足は大丈夫？'),
  homeR('うん。肩、貸してくれてありがとう'),
  homeN('モクが外廊下を先に進む。見慣れた部屋のドアが並ぶ前で、大家は足を止めた。'),
  homeC('大家、入らないのかニャ？'),
  homeM('……先に行っててくれ')
 ]),
 homeShot('porch-close','assets/events/chapter3/home/home-entrance-close.webp','表の外階段の下、縁石に座ってうつむく大家のアップ',[
  homeN('大家は表の外階段の下で、縁石に腰を下ろした。')
 ]),
 homeShot('memory','assets/events/chapter3/home/bridge-collapse-fall-v2.webp','橋でモクとルナが崩れ落ちた記憶',[
  homeC('生きて帰ったら祝杯ニャ！'),
  homeN('モクとルナが、同時に崩れ落ちる。')
 ]),
 homeShot('porch-return','assets/events/chapter3/home/home-entrance-close.webp','表の外階段の下でうつむく大家のアップ',[
  homeThink('交差点も、裏道も、今度は抜けられた。橋まで行けば、あとは渡るだけだと思ってた'),
  homeN('外廊下の先から、モクとルナの声が聞こえる。二人にとっては、コンビニから引き返してきただけだ。'),
  homeThink('……道が分かってても、あの二人を連れて出られねぇ'),
  homeL('大家さん？'),
  homeM('悪い。ちょっと座ってたい'),
  homeN('ルナは何か言いかけて、やめた。'),
  homeL('うん。じゃあ、ミミちゃんに部屋を案内してくるね'),
  homeN('ミミは階段に向かいかけて、一度だけ振り返る。コンビニでは何を聞いてもすぐ答えてくれた大家が、今は段に座ったまま、道路を見つめていた。')
 ]),
 homeShot("mimi-room","assets/events/chapter3/home/reframe-mimi-1.webp","空き部屋の鍵を開けるミミ",[
  {...homeN("ルナに肩を借りて二階まで上がったミミは、コンビニで預かった鍵で空き部屋を開けた。"),unvoiced:true},
  {...homeL("ミミちゃん、何かあったら呼んで。無理に階段を下りないでね。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeR("うん。……大家さん、まだ外にいるのかな。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("binoculars","assets/events/chapter3/home/reframe-mimi-2.webp","窓辺のミミが古い双眼鏡を持ち上げる",[
  {...homeN("窓辺に古い双眼鏡があった。下の階段は軒に隠れて見えない。ミミはレンズを少し上に向けた。"),unvoiced:true}
 ]),
 homeShot("crossing-out","assets/events/chapter3/home/reframe-street-1.webp","交差点。電柱の向こう側で腕を引きずる男",[
  {...homeN("交差点に男が一人。電柱の向こうを、片腕を引きずるように歩いている。"),unvoiced:true}
 ]),
 homeShot("crossing-in","assets/events/chapter3/home/reframe-street-2.webp","同じ男が手前に一歩入ると背筋を伸ばし、自分の手を見る",[
  {...homeN("男がこちらへ。電柱の手前に入った、その一歩で背筋が伸びた。男は自分の手を見た。"),unvoiced:true},
  {...homeR("……今、普通に立った。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("crossing-back","assets/events/chapter3/home/reframe-street-1.webp","男が電柱の向こうに戻り、また背を丸める",[
  {...homeN("よろけて電柱の向こうへ戻ると、男はまた背を丸めた。電柱のそばを行き来するたびに、歩き方が変わる。"),unvoiced:true}
 ]),
 homeShot("alley-out","assets/events/chapter3/home/reframe-street-3.webp","白線のない裏道。塀が途切れた先に、体をかがめた別の人",[
  {...homeN("ミミは反対側の窓へ。白線も横断歩道もない裏道に、別の人がいた。"),unvoiced:true}
 ]),
 homeShot("alley-in","assets/events/chapter3/home/reframe-street-4.webp","同じ裏道。手前に入って人らしい姿勢に戻る別の人",[
  {...homeN("その人も、塀の切れ目からけもの荘側に入ったときだけ、しっかり立ち直った。"),unvoiced:true}
 ]),
 homeShot("mimi-call","assets/events/chapter3/home/reframe-mimi-3.webp","わかったことを外階段の大家に伝えるミミ",[
  {...homeR("大家さん、上に来て！ ゾンビみたいだった人が、こっちに一歩来たら普通に立ったの。裏道でも、別の人が！"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("map-marks","assets/events/chapter3/home/reframe-map-marks.svg","地図に観測した交差点と裏道を記す",[
  {...homeN("ミミが電柱と塀の切れ目を指さす。大家はその二か所を地図に写した。"),unvoiced:true}
 ]),
 homeShot("finale-bridge","assets/events/chapter3/home/reframe-final-1.webp","消えた周回の記憶。境目の先に倒れたモクとルナ、その手前に大家",[
  {...homeThink("橋でも、先を歩いてた二人だけが倒れた。俺はまだ手前にいた。"),unvoiced:true},
  {...homeThink("でも、それを覚えてるのは俺だけだ。今の二人にとっては、コンビニから帰ってきただけだ。"),unvoiced:true}
 ]),
 homeShot("map-center","assets/events/chapter3/home/reframe-map-center.svg","交差点・裏道・橋の3地点と、中心のけもの荘",[
  {...homeN("大家は橋の手前に、三つ目の印をつけた。どの印も、けもの荘からほぼ同じ距離にある。"),unvoiced:true},
  {...homeR("道はばらばらなのに……けもの荘が真ん中だ。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeL("じゃあ、この建物に何かあるのかな？"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeM("そこはまだわからない。モク、前の大家はここで何かしてなかったか？"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeC("よく夜中に裏の物置へ入って、朝まで出てこなかったニャ。狭いとこが好きな変態かと思ってたニャ。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("shed","assets/events/chapter3/home/reframe-underground-1.webp","表の階段から建物の脇を回って着いた裏の物置",[
  {...homeN("大家は表の階段を下り、建物の脇を回って裏の物置へ向かった。"),unvoiced:true}
 ]),
 homeShot("basement-hatch","assets/events/chapter3/home/reframe-underground-2.webp","以前は板張りの床だった場所にある地下への入口",[
  {...homeN("箱の脇に見慣れない取っ手がある。引き上げると、床の下に階段が続いていた。"),unvoiced:true},
  {...homeM("いや、絶対なかったぞ！ ここの荷物を全部どかしたときは、ただの床だった。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeN("ルナが代わりに窓を見張る。自分の見たことと関係があるのか確かめたくて、ミミも物置までやって来た。"),unvoiced:true}
 ]),
 homeShot("basement-stairs","assets/events/chapter3/home/reframe-underground-3.webp","大家が照らした地下階段を、壁に手を添えて降りるミミ",[
  {...homeM("俺が先に降りる。足元を照らすから、一段ずつな。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeN("ミミは壁に手をついて後に続く。頭上の明かりが消え、足音だけが響く。"),unvoiced:true}
 ]),
 homeShot("basement-journal","assets/events/chapter3/home/reframe-underground-4.webp","地下の机に残された、元大家の研究メモ",[
  {...homeN("小さな机に、古びた研究メモが残っていた。表紙の裏には、元大家の名前。"),unvoiced:true},
  {...homeN("巻き戻す前。ある人が死ぬところを見た。"),unvoiced:true},
  {...homeN("巻き戻した後。その人は生きていた。けもの荘の前で、私に「おはよう」と言った。"),unvoiced:true},
  {...homeM("……元大家も、時間を巻き戻してたのか。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("finale-journal","assets/events/chapter3/home/reframe-final-2.webp","ミミが研究メモで、自分の観察と同じ記録を見つける",[
  {...homeN("その人を追う。けもの荘から離れたところで足取りが崩れ、呼んでも振り向かない。こちらへ戻ると返事をした。"),unvoiced:true},
  {...homeR("私が見たのと同じ。向こうにいると変になるけど、こっちに戻ると違った。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("finale-realization","assets/events/chapter3/home/reframe-street-1.webp","ゾンビに見えた人は、今を生きている人だった",[
  {...homeThink("モクもルナも、今は生きてる。橋で二人が倒れた未来は消えた。元大家が見た死も、消えたはずなのに……。"),unvoiced:true},
  {...homeM("死体が起き上がったんじゃない。消えた未来で起きた死が、今を生きてる人に入り込んだんだ。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeM("境目の外では、その影響が強く出る。境目そのものが、誰でも殺すわけじゃない。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("basement-question","assets/events/chapter3/home/reframe-underground-2.webp","床だった場所に口を開ける地下への入口",[
  {...homeThink("……ここは前にはなかった。巻き戻して残ったのは、死だけじゃないのか？"),unvoiced:true},
  {...homeM("上に戻ろう。二人を待たせてる。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("finale-window-hall","assets/events/chapter3/home/reframe-final-3.webp","二階の窓辺に集まった四人",[
  {...homeL("他の道から、街の外に出られそう？"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeM("橋だけ避けてもダメだ。今夜は境目を越えない。何が起きるか、ここから四人で確かめよう。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeC("反対の窓はモクが見るニャ。……大家、今度は一人で行くなよ。"),reframed:true,voicePerformance:"act3-home-reframe"},
  {...homeL("何か見えたらすぐ呼ぼう。私も見るから。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("finale-street","assets/events/chapter3/home/reframe-street-2.webp","最初に見た男が、けもの荘側へ一歩戻って手を見つめる",[
  {...homeN("あの男が、また電柱の手前へ一歩。まっすぐ立って、自分の手を見た。"),unvoiced:true},
  {...homeR("……戻った。みんな、見て。"),reframed:true,voicePerformance:"act3-home-reframe"}
 ]),
 homeShot("finale-window","assets/events/chapter3/home/reframe-mimi-4.webp","今度は仲間と街を見守るミミ",[
  {...homeN("さっきは大家を探すためにのぞいた窓。ミミは今度は、みんなと街を見つめていた。"),unvoiced:true}
 ]),
 homeShot("finale-exterior","assets/events/chapter3/home/reframe-final-4.webp","四人がとどまった、夜のけもの荘",[
  {...homeN("けもの荘の二階には、夜になっても灯りがともっていた。"),unvoiced:true}
 ])
];

const homeLines=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines);
const homeEntries=ACT_THREE_HOME_CUTS.flatMap(cut=>cut.lines.map(line=>({cut,line})));
export const ACT_THREE_MEMORY_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='memory');
export const ACT_THREE_MIMI_ROOM_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='mimi-room');
export const ACT_THREE_BASEMENT_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='basement-hatch');
const ACT_THREE_LEGACY_HOME_SEGMENTS=[["mimi-room", 6], ["binoculars", 2], ["street", 6], ["mimi-call", 4], ["look-up", 1], ["check", 1], ["map-marks", 3], ["map-center", 3], ["moku-clue", 9], ["shed", 1], ["basement-hatch", 5], ["basement-stairs", 2], ["basement-journal", 4], ["finale-journal", 4], ["finale-bridge", 2], ["finale-realization", 3], ["finale-window-hall", 7], ["finale-street", 1], ["finale-window", 1]];
export const ACT_THREE_HOME_REVISION=18;
export const ACT_THREE_JOURNAL_CURSOR=homeEntries.findIndex(({cut})=>cut.id==='basement-journal');
export function actThreeHasUnreadBasement(progress){return !!progress?.homeStoryDone&&!progress.homeBasementDone;}
export function actThreeHasUnreadFinale(progress){return !!progress?.homeBasementDone&&!progress.homeFinaleDone;}
export function actThreeHomeStart(progress){
 const cursor=progress?.homeCursor||0;
 const revision=ACT_THREE_HOME_REVISION;
 if(progress?.phase==='home-story'){
  if(progress.homeRevision===revision||cursor<ACT_THREE_MIMI_ROOM_CURSOR)return {homeRevision:revision,homeCursor:cursor,homePage:progress.homePage||0};
  const redirect={street:'crossing-out',check:'map-marks','look-up':'mimi-call','moku-clue':'map-center','finale-bridge':'finale-realization'};
  let n=ACT_THREE_MIMI_ROOM_CURSOR;
  for(const [id,length] of ACT_THREE_LEGACY_HOME_SEGMENTS){
   n+=length;if(cursor<n){
    const next=homeEntries.findIndex(({cut})=>cut.id===(redirect[id]||id));
    return {homeRevision:revision,homeCursor:next<0?ACT_THREE_MIMI_ROOM_CURSOR:next,homePage:0};
   }
  }
  return {homeRevision:revision,homeCursor:ACT_THREE_JOURNAL_CURSOR,homePage:0};
 }
 return {homeRevision:revision,homeCursor:actThreeHasUnreadFinale(progress)?ACT_THREE_JOURNAL_CURSOR:actThreeHasUnreadBasement(progress)?ACT_THREE_BASEMENT_CURSOR:0,homePage:0};
}
const homeBound=(v,max)=>Math.max(0,Math.min(max,Number.isSafeInteger(v)?v:0));
export function actThreeHomeEntry(cursor=0,page=0){
 const i=homeBound(cursor,homeEntries.length-1);
 const {line,cut}=homeEntries[i];
 const pages=messagePages(line.text);
 return {line,cut,cursor:i,page:homeBound(page,pages.length-1),pageCount:pages.length,last:i===homeEntries.length-1&&homeBound(page,pages.length-1)===pages.length-1};
}
export function actThreeHomeHTML(){return `<section class="act-screen act3-film act3-after" data-act3-home-story data-chapter="3" tabindex="-1" aria-label="第三幕 けもの荘帰還"><h2 id="modal-title" class="visually-hidden">第三幕 けもの荘帰還</h2><div class="act3-rig"><img class="act3-image" alt=""><svg data-home-optics hidden aria-hidden="true" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><path fill="#040407" fill-opacity=".95" fill-rule="evenodd" d="M0 0H1000V560H0Z M500 145C340 25 135 103 135 280 S340 535 500 415 C660 535 865 457 865 280 S660 25 500 145Z"/></svg></div><div data-home-context hidden></div><div class="act3-dialogue" data-renderer="event-stage"></div>${chapterDialogueControlsHTML()}<div class="act3-loading" role="status"><span>画像を読み込んでいます…</span><button type="button" data-home-story-retry hidden>再読み込み</button></div></section>`;}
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
 const decoded=new Map(),assetPaths=[...new Set(ACT_THREE_HOME_CUTS.map(c=>c.image))];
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
  const filter=['memory','finale-bridge'].includes(cut.id)?'saturate(.42) contrast(1.11) brightness(.89)':filtered?'saturate(.47) contrast(1.12) brightness(.79)':'none';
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
  const label=section.querySelector('[data-home-context]');
  const captions={'crossing-out':'ミミの視点 ・ 交差点 ／ 境目の外','crossing-in':'ミミの視点 ・ 交差点 ／ けもの荘側','crossing-back':'ミミの視点 ・ 交差点 ／ 境目の外','alley-out':'ミミの視点 ・ 裏道 ／ 境目の外','alley-in':'ミミの視点 ・ 裏道 ／ けもの荘側','finale-bridge':'大家の記憶 ・ 巻き戻す前','finale-street':'現在 ・ 交差点 ／ けもの荘側','basement-journal':'元大家の研究メモ','finale-journal':'元大家の研究メモ'};
  label.textContent=line.speaker==='narrator'||!cut.id.includes('journal')?(captions[cut.id]||''):'';
  label.hidden=!label.textContent;
  const picture=cut.image;
  if(img.getAttribute('src')!==picture){
   const next=decoded.get(picture)?.cloneNode?.()||Object.assign(new Image(),{crossOrigin:"anonymous"});
   next.className='act3-image';if(!next.getAttribute('src'))next.src=picture;
   img.replaceWith(next);img=next;
  }
  img.alt=cut.alt;
  if(cut.id==='map-marks'||cut.id==='map-center')img.style.objectFit='contain';
  else img.style.removeProperty('object-fit');
  const throughBinoculars=false; // Keep the entire before/after gesture and street landmarks visible.
  optics.toggleAttribute('hidden',!throughBinoculars);optics.style.display=throughBinoculars?'block':'none';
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
  const visible=!line.unvoiced&&!line.reframed&&homePortraits.includes(line.speaker)&&!homePictureOnly.includes(cut.id)&&!cut.id.startsWith('basement-')&&!cut.id.startsWith('map-');
  dialogue.innerHTML=eventStageHTML({detail:homeLines[0].text,lines:homeLines,cast:visible?[line.speaker]:[]},[],cursor,page,{hideCharacters:!visible,cinematic:!visible,comicInsert:comicInsertFor('act3-home:'+cut.id,line,{page})});
  const name=dialogue.querySelector('.speaker-name');if(name)name.textContent=homeNames[line.speaker];
  if(spoken!==line){spoken=line;voice?.stop();if(line.speaker!=='narrator'&&!line.unvoiced)voice?.play(line,'act3-home:'+cursor);}
  refreshHomeControls();onCursor(cursor,page);
 };
 section.querySelector('[data-event-skip]')?.remove();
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
 const controls=createChapterDialogueControls(section,{getState:()=>({active:ready,canAdvance:performance.now()>=tenseUntil,line:at.line,lines:homeLines,canBack:at.cursor>0||at.page>0,last:at.last}),onNext:advance,onBack:back,voice,bgm,silent,onBlock:blocked=>{if(blocked){stopFootstep();stopMemoryTape();}}});
 function click(e){if(controls.click(e))return;if(e.target.closest('[data-home-story-retry]')){e.preventDefault();e.stopPropagation();load();}}
 function key(e){if(e.repeat||controls.blocked||e.target.closest('button'))return;if(['Enter','Space','ArrowRight','ArrowLeft'].includes(e.code)){e.preventDefault();e.stopPropagation();if(e.code==='ArrowLeft')back();else advance();}}
 function load(){
  const v=++version;ready=false;loading.hidden=false;loading.querySelector('span').textContent='画像を読み込んでいます…';loading.querySelector('button').hidden=true;
  Promise.all(assetPaths.map(src=>new Promise((resolve,reject)=>{const item=Object.assign(new Image(),{crossOrigin:"anonymous"});item.onload=async()=>{try{await item.decode?.();decoded.set(src,item);resolve();}catch(e){reject(e);}};item.onerror=reject;item.src=src;}))).then(()=>{
   if(closed||v!==version)return;ready=true;loading.hidden=true;paint();
  }).catch(()=>{if(closed||v!==version)return;loading.querySelector('span').textContent='画像を読み込めませんでした';loading.querySelector('button').hidden=false;});
 }
 section.addEventListener('click',click);section.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);
 globalThis.addEventListener?.('resize',homeFitOptics);homeFitOptics();section.focus({preventScroll:true});controls.refresh();load();return stop;
}

