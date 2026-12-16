import {ACT_ONE_EVENTS} from "./act-one.js";

export const ACT_THREE_BGM_SRC = 'assets/audio/survival-tombs.mp3';
// Third-act exploration and the upcoming convenience-store encounter.
export const ACT_THREE_MAP_BGM_SRC = 'assets/audio/act3-map.mp3';
export const MIMI_BGM_SRC = 'assets/audio/mimi-theme.mp3';
export const DUEL_BGM_SRC = 'assets/audio/duel-ao-wo-isoide.mp3';
export const NORMAL_BGM_SRC = 'assets/audio/normal-pop.mp3';
export const LUNA_BGM_SRC = 'assets/audio/luna-odayakana-gogo.mp3';
export const MOKU_BGM_SRC = 'assets/audio/moku-theme.mp3';
// First-act letter prologue, foyer exchange, and logo card.
export const OPENING_BGM_SRC = 'assets/audio/the-midnight-crossing.mp3';
export const TROUBLE_BGM_SRC = 'assets/audio/trouble-persona.mp3';
export const BAD_END_BGM_SRC = 'assets/audio/bad-end-fire.mp3';
export const TITLE_BGM_SRC = 'assets/audio/title-countdown.mp3';
export const CLOCK_BGM_SRC = 'assets/audio/clock-rewind.mp3';
export const UNEASY_BGM_SRC = 'assets/audio/uneasy-air.mp3';
export const VICTORY_BGM_SRC = 'assets/audio/victory-fanfare.mp3';

export const PROTECT_MOKU_BGM_SRC = 'assets/audio/protect-moku-jazz-rock.mp3';

const PROTECT_MOKU_LOOP_SRC = 'assets/audio/protect-moku-jazz-rock-loop.mp3';

// Keep the intro, then loop from bar to matching bar on the audio clock,
// not a UI timer. Native audio remains a fallback on unsupported browsers.
function jazzLoopTrack(fallback,clipUrl){
  const WebAudio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!WebAudio||typeof fetch!=='function')return fallback;
  const loopStart=6.16750567,loopEnd=39.75950113;
  let context,gain,buffer,download,decode,node,pending;
  let position=0,base=0,started=0,ticket=0,nativeMode=false,level=.35;
  const wrap=time=>time<loopEnd?time:loopStart+(time-loopStart)%(loopEnd-loopStart);
  const now=()=>node?wrap(base+context.currentTime-started):position;
  function prime(){
    if(nativeMode)return;
    try{
      context??=new WebAudio();
      if(context.state!=='running')return context.resume().catch(()=>{});
    }catch{}
  }
  function load(){
    download??=fetch(clipUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
    return download;
  }
  function decoded(){
    if(buffer)return Promise.resolve(buffer);
    decode??=load().then(bytes=>bytes&&context.decodeAudioData(bytes)).then(data=>buffer=data||null).catch(()=>null);
    return decode;
  }
  function pause(){
    ticket++;
    pending=null;
    position=now();
    if(node){try{node.stop();node.disconnect();}catch{}node=null;}
    fallback.pause();
  }
  function play(){
    if(nativeMode)return fallback.play();
    if(node)return Promise.resolve();
    if(pending)return pending;
    const token=++ticket;
    const ready=prime();
    const loadBuffer=context?decoded():Promise.resolve(null);
    const awake=Promise.race([Promise.resolve(ready),new Promise(resolve=>setTimeout(resolve,650))]);
    const enterNative=()=>{
      if(token!==ticket)return;
      nativeMode=true;
      fallback.currentTime=position;
      return fallback.play();
    };
    pending=Promise.all([awake,loadBuffer]).then(([,data])=>{
      if(token!==ticket)return;
      if(!data||context.state!=='running'||data.duration<loopEnd-.05)return enterNative();
      const fresh=context.createBufferSource();fresh.buffer=data;
      fresh.loop=true;fresh.loopStart=loopStart;fresh.loopEnd=Math.min(loopEnd,data.duration);
      if(!gain){gain=context.createGain();gain.connect(context.destination);}
      gain.gain.value=level;
      fresh.connect(gain);
      base=wrap(position);
      started=context.currentTime;
      fresh.start(0,base);
      node=fresh;
    }).catch(enterNative).finally(()=>{if(token===ticket)pending=null;});
    return pending;
  }
  function preload(){
    if(nativeMode){
      fallback.preload='auto';
      if(fallback.paused&&!fallback.currentTime)try{fallback.load();}catch{}
      return;
    }
    // Pre-decode during the preceding scene once the audio context exists.
    // Fetch alone would leave decoding on the first audible transition.
    return context?decoded():load();
  }
  return {
    prime,load:preload,play,pause,
    get paused(){return nativeMode?fallback.paused:!node&&!pending;},
    get ended(){return nativeMode?fallback.ended:false;},
    get currentTime(){return nativeMode?fallback.currentTime:now();},
    set currentTime(value){if(nativeMode)fallback.currentTime=value;else position=wrap(Math.max(0,Number(value)||0));},
    get volume(){return level;},
    set volume(value){level=value;fallback.volume=value;if(gain)gain.gain.value=value;},
  };
}

function prepare(audio) {
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0.35;
  return audio;
}

function bgmTrack(provided,src){
  if(provided)return prepare(provided);
  const audio=prepare(Object.assign(new Audio(),{crossOrigin:"anonymous"}));
  audio.src=src;
  return audio;
}

const STINGS = new Set(['trouble', 'bad', 'title', 'clock', 'victory', 'duel', 'opening', 'act3', 'protectMoku']);

// Observation uses the normal bed; dialogue selects character themes explicitly.
// The first-rewind dialogue selects uneasy explicitly.
export function bedCue(actOne) {
  return 'normal';
}

// Choose the first-act resident theme from the conversation's cast, not the
// portrait currently drawn. The landlord has no portrait, but Moku remains
// in the room while the landlord or narration speaks.
export function firstActMokuDialogueTheme(event,actOne) {
  return !!event && actOne?.chapter !== 2 && Array.isArray(event.cast) &&
    event.cast.includes('cat') && !event.cast.includes('hostess');
}

// The first ashtray retry is one musical sequence. No save or branch rules change.
export function protectMokuMusicCue(state,event,{title=false,ashAvoidance=false}={}){
  if(title)return 'protectMoku';
  const a=state?.actOne;
  if(!a||(a.chapter||1)!==1||a.attempt<2)return null;
  if(a.status==='playing'&&event?.actScene==='ash'&&a.pending?.scene==='ash'&&a.pending.eventId===event.id)return 'protectMoku';
  if(event?.actScene!=='reply')return null;
  // Keep the retry cue through the reply; the BAD END scene owns its own cue.
  if(a.status==='bad'&&ACT_ONE_EVENTS.ash.choices.some(choice=>choice.bad===a.failure&&event.title==='返事：'+choice.label))return 'protectMoku';
  return a.status==='playing'&&ashAvoidance?'protectMoku':null;
}

// Moku's theme during ordinary play, uneasy air after the first time leap, countdown on the game title,
// a persona sting on a trouble card, the result fanfare on a cleared trouble,
// the fire track through a bad ending, and the clock piece once the rewind dial appears.
export function createNormalBgm(normalAudio, troubleAudio, badAudio, titleAudio, clockAudio, uneasyAudio, victoryAudio, mokuAudio, duelAudio, lunaAudio, openingAudio, actThreeAudio, protectMokuAudio) {
  const fallbackProtect=bgmTrack(protectMokuAudio ?? (typeof Audio === 'undefined' ? normalAudio : null), PROTECT_MOKU_BGM_SRC);
  const tracks = {
    normal: bgmTrack(normalAudio, NORMAL_BGM_SRC),
    mimi: bgmTrack(typeof Audio === 'undefined' ? normalAudio : null, MIMI_BGM_SRC),
    act3map: bgmTrack(typeof Audio === 'undefined' ? normalAudio : null, ACT_THREE_MAP_BGM_SRC),
    act3: bgmTrack(actThreeAudio ?? (typeof Audio === 'undefined' ? normalAudio : null), ACT_THREE_BGM_SRC),
    duel: bgmTrack(duelAudio, DUEL_BGM_SRC),
    moku: bgmTrack(mokuAudio, MOKU_BGM_SRC),
    opening: bgmTrack(openingAudio ?? (typeof Audio === 'undefined' ? normalAudio : null), OPENING_BGM_SRC),
    luna: bgmTrack(lunaAudio, LUNA_BGM_SRC),
    trouble: bgmTrack(troubleAudio, TROUBLE_BGM_SRC),
    bad: bgmTrack(badAudio, BAD_END_BGM_SRC),
    title: bgmTrack(titleAudio, TITLE_BGM_SRC),
    clock: bgmTrack(clockAudio, CLOCK_BGM_SRC),
    protectMoku: protectMokuAudio||typeof Audio==='undefined'?fallbackProtect:jazzLoopTrack(fallbackProtect,PROTECT_MOKU_LOOP_SRC),
    uneasy: bgmTrack(uneasyAudio, UNEASY_BGM_SRC),
    victory: bgmTrack(victoryAudio, VICTORY_BGM_SRC),
  };
  tracks.clock.loop = false;
  const warmed=new Set();
  const warm=name=>{
    const audio=tracks[name];if(!audio||warmed.has(audio))return;
    warmed.add(audio);audio.preload='auto';
    // load() on a playing media element would restart it. Warm each track once.
    if(audio.paused)try{audio.load?.();}catch{}
  };


  let enabled = true;
  let volume = 0.35;
  try {
    const raw = globalThis.localStorage?.getItem('feral-bgm-volume');
    if (raw !== null && raw !== undefined) {
      const saved = Number(raw);
      if (Number.isFinite(saved)) volume = Math.max(0, Math.min(1, saved));
    }
  } catch {}
  const syncLevel = () => {
    // Keep the user's BGM slider unchanged; reduce only the actual playback level on phones.
    const mobile = globalThis.matchMedia?.('(pointer: coarse) and (max-width: 950px)')?.matches === true;
    const level = volume * (mobile ? 0.3 : 1);
    for(const [name,audio] of Object.entries(tracks))if(name!=='protectMoku')audio.volume=level;
    // On phones, give this cue the slider level without the general mobile cut.
    // Preserve louder native-reference levels and leave other cues as they are.
    const screen=globalThis.screen;
    const phone=mobile||(globalThis.navigator?.maxTouchPoints>0&&screen&&Math.min(screen.width,screen.height)<=600);
    const referenceLevel=tracks.normal.volume;
    const reference=Number.isFinite(referenceLevel)?referenceLevel:level;
    tracks.protectMoku.volume=volume===0?0:Math.max(reference,phone?volume:0);
  };
  syncLevel();
  let suppressed = false;
  let unlocked = false;
  let cue = 'normal';
  let openingUnavailable = false;
  let rewindQuiet = false;
  let rewindEnvelope = null;
  const finishRewindSilence = () => {
    if(rewindEnvelope){
      globalThis.cancelAnimationFrame?.(rewindEnvelope.frame);
      rewindEnvelope=null;
    }
    for(const track of new Set(Object.values(tracks)))track.pause();
    syncLevel();
  };
  const fadeForRewind = (animate=true) => {
    if(rewindQuiet){
      if(!animate)finishRewindSilence();
      return false;
    }
    rewindQuiet=true;
    suppressed=true;
    const sounding=[...new Set(Object.values(tracks))].filter(track=>!track.paused)
      .map(track=>({track,level:track.volume}));
    if(!animate||!enabled||!sounding.length||typeof requestAnimationFrame!=='function'){
      finishRewindSilence();
      return false;
    }
    const envelope={start:performance.now(),frame:0};
    rewindEnvelope=envelope;
    const fade=now=>{
      if(rewindEnvelope!==envelope)return;
      const remaining=1-Math.min(1,Math.max(0,(now-envelope.start)/180));
      for(const {track,level} of sounding)track.volume=level*remaining*remaining;
      if(remaining>0)envelope.frame=requestAnimationFrame(fade);
      else finishRewindSilence();
    };
    envelope.frame=requestAnimationFrame(fade);
    return false;
  };
  const sync = async () => {
    // Unlocks, tab events and volume toggles must not restart a track over the dial.
    if(rewindQuiet){
      if(!enabled||volume===0)finishRewindSilence();
      return false;
    }
    // If the opening file cannot play, keep the title theme instead of silence.
    const requestedCue=cue;
    const active = requestedCue === 'opening' && openingUnavailable ? tracks.title : tracks[requestedCue];
    for (const audio of Object.values(tracks)) if (audio !== active) audio.pause();
    if (!unlocked || !enabled || volume === 0 || suppressed) { active.pause(); return false; }
    warm(cue==='opening'&&openingUnavailable?'title':cue);
    if (active.ended && cue === 'clock') return true;
    if (!active.paused) return true;
    try { await active.play(); return true; }
    catch(error) {
      // A tap may pause a still-loading cue to show the next scene. Its
      // rejection does not mean the new opening cue is unavailable.
      if(requestedCue==='opening'&&cue===requestedCue&&active===tracks.opening&&!openingUnavailable&&
        error?.name!=='AbortError'&&error?.name!=='NotAllowedError'){
        openingUnavailable=true;return sync();
      }
      return false;
    }
  };
  return {
    preload(...names) { for(const name of names)warm(name); },
    get enabled() { return enabled; },
    get volume() { return volume; },
    setVolume(value) { volume = Math.max(0, Math.min(1, Number(value) || 0)); try { globalThis.localStorage?.setItem('feral-bgm-volume', String(volume)); } catch {} if(rewindQuiet)finishRewindSilence();else syncLevel(); return sync(); },
    get cue() { return cue; },
    get clockAudio() { return tracks.clock; },
    label() { return enabled ? '♫ <span>BGM ON</span>' : '♫ <span>BGM OFF</span>'; },
    unlock() { unlocked = true; if(enabled)tracks.protectMoku.prime?.(); return sync(); },
    setEnabled(value) { enabled = !!value; return sync(); },
    fadeForRewind,
    setSuppressed(value) { suppressed = !!value; if(rewindQuiet&&suppressed)finishRewindSilence();return sync(); },
    setScene(suppressedValue, nextCue) {
      if(rewindQuiet){finishRewindSilence();rewindQuiet=false;}
      suppressed = !!suppressedValue;
      const name = STINGS.has(nextCue) || nextCue === 'uneasy' || nextCue === 'moku' || nextCue === 'luna' || nextCue === 'act3map' || nextCue === 'mimi' ? nextCue : 'normal';
      if (STINGS.has(name) && cue !== name) tracks[name].currentTime = 0;
      cue = name;
      return sync();
    },
  };
}

