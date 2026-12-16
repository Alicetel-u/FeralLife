import {actTwoObservationPosition,actTwoObservationFrame} from './act-two-observation.js';
import { MINI_EMOTION_ART, MiniReactionState, miniDailyEmotion, miniEmotionFrameName, drawMiniEmotion } from './mini-emotions.js';
import {managerTarget,managerFrame,advanceManager} from './manager-life.js';
import { speakerColors } from './speaker-colors.js';
import { ROOM_LAYOUTS, OBSERVATION_CHARACTER_SIZE } from './room-layouts.js';
import { ROOMS, CHARACTERS, ACTIONS, dateAt } from './simulation.js';
import { CHARACTER_ART, ROOM_ART, SCENE_ART } from './character-art.js';
import { exteriorRoomBounds, sampleJourney, sampleCompanion, motionLabel } from './movement.js';
import { drawCharacterEffects, spriteMotion } from './effects.js';
import {observationComedy,drawObservationComedy} from './observation-comedy.js';
import { drawExteriorForeground, exteriorFeet } from './exterior-occlusion.js';

let reducedQuery=null,reducedMotion=false,reducedSource=null;
export function prefersReducedMotion(){
 const source=globalThis.matchMedia;
 if(source!==reducedSource){
  reducedSource=source;
  reducedQuery=source?.('(prefers-reduced-motion: reduce)')??null;
  reducedMotion=reducedQuery?.matches??false;
  reducedQuery?.addEventListener?.('change',event=>{reducedMotion=event.matches;});
 }
 return reducedMotion;
}

export const WORLD_WIDTH = 1920;
export const WORLD_HEIGHT = 1080;
export function roomBounds(room, focusRoom = null) {
  if (focusRoom) return room === focusRoom ? { x: 22, y: 35, w: 1156, h: 598 } : null;
  return { x: 10 + ((room % 100) - 1) * 397, y: room >= 200 ? 27 : 352, w: 386, h: 284 };
}
const rect = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const noise = (x, y, seed) => { const v = Math.sin(x * 12.9898 + y * 78.233 + seed * 3.11) * 43758.5453; return v - Math.floor(v); };

// Match the inner edge of the CRT painted into 101 (not the bezel).
const MOKU_CRT = [[.646,.376],[.762,.374],[.766,.512],[.639,.505]];
const MOKU_TV_COLORS=[
  ['#20364d','#3e6681','#a7ccde','132,186,227'],
  ['#342d48','#6c5470','#d2adc3','208,139,188'],
  ['#253b3d','#4b6c64','#c3d8b3','155,195,165'],
];
const mokuEase = q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q);};
function mokuImpulse(age,pre,hit,release){
  if(age<-pre||age>hit+release)return 0;
  if(age<0)return -.42*mokuEase((age+pre)/pre);
  if(age<hit)return -.42+1.42*mokuEase(age/hit);
  return 1-mokuEase((age-hit)/release);
}
function mokuTVBeat(age,reduced=false){
  const clock=Math.max(0,age);
  const cut=clock<3.55?.48:3.55+Math.floor((clock-3.55)/4.85)*4.85;
  const imminent=clock<3.55&&clock>3.37?3.55:clock>=3.55&&clock-cut>4.67?cut+4.85:cut;
  const chapter=clock<3.55?0:1+Math.floor((clock-3.55)/4.85);
  const dt=clock-imminent;
  const tap=reduced?0:mokuImpulse(dt,.19,.072,.38);
  const glow=reduced?0:Math.max(0,1-Math.max(0,clock-cut)/.225);
  const palette=MOKU_TV_COLORS[(reduced?0:chapter)%MOKU_TV_COLORS.length];
  return {on:reduced||clock>=.48,tap,glow,palette,time:reduced?0:clock,cut:reduced?-1:clock-cut,
    tint:palette[3]+','+(glow>.5?.20:.13),reduced};
}
function drawMokuTV(ctx,x,y,w,h,beat){
  if(!beat?.on)return;
  const [dark,mid,bright,rgb]=beat.palette;
  const sx=x+.638*w,sy=y+.373*h,sw=.129*w,sh=.145*h;
  ctx.save();
  // Light spill comes before the screen and can't animate or move the furniture.
  const g=ctx.createRadialGradient(sx+sw*.49,sy+sh*.58,0,sx+sw*.49,sy+sh*.58,w*.186);
  g.addColorStop(0,'rgba('+rgb+','+(.13+beat.glow*.037)+')');g.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=g;ctx.fillRect(sx-w*.15,sy-h*.11,sw+w*.3,sh+h*.28);
  ctx.beginPath();
  MOKU_CRT.forEach(([px,py],i)=>i?ctx.lineTo(x+px*w,y+py*h):ctx.moveTo(x+px*w,y+py*h));
  ctx.closePath();ctx.clip();
  const pre=ctx.createLinearGradient(sx,sy,sx+sw,sy+sh);
  pre.addColorStop(0,mid);pre.addColorStop(1,dark);ctx.fillStyle=pre;
  ctx.fillRect(sx-sw*.06,sy-sh*.05,sw*1.12,sh*1.15);
  // A tiny illustrated programme frame; all shapes are clipped to the glass.
  const slide=(beat.reduced?0:Math.sin(beat.time*.62))*.14;
  ctx.fillStyle=bright;ctx.globalAlpha=.68;
  ctx.beginPath();ctx.ellipse(sx+sw*(.69+slide),sy+sh*.27,sw*.085,sh*.10,0,0,2*Math.PI);ctx.fill();
  ctx.globalAlpha=.78;ctx.fillStyle=mid;ctx.beginPath();ctx.moveTo(sx-sw*.1,sy+sh*.79);
  ctx.lineTo(sx+sw*(.30-slide),sy+sh*.32);ctx.lineTo(sx+sw*.57,sy+sh*.67);ctx.lineTo(sx+sw*.78,sy+sh*.52);
  ctx.lineTo(sx+sw*1.12,sy+sh*.96);ctx.lineTo(sx+sw*1.1,sy+sh*1.12);ctx.lineTo(sx-sw*.1,sy+sh*1.12);ctx.fill();
  ctx.globalAlpha=.62;ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(sx-sw*.1,sy+sh*.91);
  ctx.bezierCurveTo(sx+sw*.35,sy+sh*.51,sx+sw*.53,sy+sh*1.01,sx+sw*1.16,sy+sh*.64);
  ctx.lineTo(sx+sw*1.16,sy+sh*1.14);ctx.lineTo(sx-sw*.1,sy+sh*1.14);ctx.fill();
  ctx.globalAlpha=.27;ctx.fillStyle=bright;
  ctx.fillRect(sx+sw*.11,sy+sh*.76,sw*.26,sh*.041);ctx.fillRect(sx+sw*.11,sy+sh*.84,sw*.17,sh*.034);
  if(beat.cut>=0&&beat.cut<.20){
    ctx.globalAlpha=(1-beat.cut/.20)*.23;
    const scan=sy+sh*(beat.cut/.20);
    ctx.fillRect(sx,scan,sw,sh*.104);
  }
  // CRT glass reflection and faint dark rim preserve the original silhouette.
  ctx.globalAlpha=.12;ctx.fillStyle='#d7efe9';ctx.beginPath();
  ctx.moveTo(sx,sy+sh*.72);ctx.lineTo(sx+sw*.48,sy);ctx.lineTo(sx+sw*.64,sy);
  ctx.lineTo(sx,sy+sh*.95);ctx.closePath();ctx.fill();
  ctx.restore();
}
function mokuSweep(t,reduced){
  if(reduced)return {push:0,angle:0};
  const j=(t%1.24+1.24)%1.24;
  const hit=j<.96?j-.38:j-1.62;
  const swing=mokuImpulse(hit,.23,.12,.43);
  return {push:4.4*swing,angle:.068*swing};
}

// 行動・移動状態から表示するポーズ名を決める。hour（ゲーム内時刻）で30分ごとにパターンを切り替える。
export function resolvePose(type, action, moving = false, tick = 0, hour = 0) {
  const art = CHARACTER_ART[type];
  if (!art?.poses) return 'base';
  const ready = name => name !== 'base' && art.poses[name]?.image;
  if (moving) { const frame = Math.floor(tick * 4) % 2 ? 'walk_b' : 'walk_a'; return ready(frame) ? frame : 'base'; }
  let pick = art.actionPoses?.[action] ?? 'base';
  if (Array.isArray(pick)) pick = pick[Math.floor(hour * 2) % pick.length];
  return ready(pick) ? pick : 'base';
}
// 色味の重ね塗り用の作業キャンバス（スプライトの不透明部分だけを染める）
const spriteTintCache = new WeakMap();
function tintedImage(image, tint) {
  let cached = spriteTintCache.get(image);
  if (cached?.tint === tint) return cached.canvas;
  const canvas = cached?.canvas || document.createElement('canvas');
  if (canvas.width !== image.width) canvas.width = image.width;
  if (canvas.height !== image.height) canvas.height = image.height;
  const pen = canvas.getContext('2d');
  pen.imageSmoothingEnabled = false;
  pen.globalCompositeOperation = 'source-over'; pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0);
  pen.globalCompositeOperation = 'source-atop';
  if(tint.startsWith('@tv:')){
    const [side,rgb]=tint.slice(4).split(':');
    const glow=pen.createRadialGradient(image.width*(side==='left'?.21:.74),image.height*.34,0,image.width*(side==='left'?.21:.74),image.height*.34,image.width*.82);
    glow.addColorStop(0,'rgba('+rgb+')');
    glow.addColorStop(1,'transparent');
    pen.fillStyle=glow;
  }else pen.fillStyle=tint;
  pen.fillRect(0,0,canvas.width,canvas.height);
  pen.globalCompositeOperation = 'source-over';
  spriteTintCache.set(image, {tint, canvas});
  return canvas;
}
/**
 * キャラを描画する。opts:
 *  pose   … 差分ポーズ名（'base' または CHARACTER_ART[type].poses のキー）
 *  tint   … スプライトに重ねる色（例：テレビの青い光、酔いの赤み）
 *  sx, sy … 足元を基準にした伸縮（呼吸など）
 *  rotate … 足元を軸にした傾き（ラジアン。千鳥足など）
 */
// First evening: Moku walks a few steps, stops to pick up litter, then changes spots.
// Use animation time rather than story time so each gesture keeps moving while dialogue pauses the clock.
function firstEveningCleanup(state,r,position,t){
  if(r.type!=='cat'||r.action!=='clean'||r.lifeBeat!==17||!state.actOne?.started||state.hour>=17.25||position.zone!=='room')return position;
  const phase=((t%9)+9)%9;
  const stops=[{until:1,x:0},{until:2,x:-22},{until:4,x:-22},{until:5.2,x:22},{until:7.2,x:22},{until:8,x:0},{until:9,x:0}];
  let from=0,prev=0;
  for(const stop of stops){
    if(phase<stop.until){
      const walking=stop.x!==from;
      const ratio=walking?(phase-prev)/(stop.until-prev):1;
      const x=from+(stop.x-from)*mokuEase(ratio);
      return {...position,x:position.x+x,y:position.y+(walking?Math.sin(ratio*Math.PI)*1.2:0),moving:walking,direction:walking?(stop.x>from?1:-1):position.direction};
    }
    from=stop.x;prev=stop.until;
  }
  return position;
}
// During the smartphone search, move between nearby floor spots before each discovery.
const PHONE_SEARCH_WALK_SECONDS=1.1, PHONE_REVEAL_BEAT_SECONDS=.12;
function phoneSearchWalk(state,r,position,t,reduced=false){
  const scene=state.actOne?.observation?.current;
  if(r.type!=='cat'||scene?.id!=='phone-search'||position.zone!=='room')return position;
  const idx=Math.min(2,scene.index||0);
  const route=[[-18,-8],[38,-4],[0,0]];
  const from=idx===0?[0,0]:route[idx-1],to=route[idx];
  const progress=reduced?1:Math.min(1,Math.max(0,(scene.elapsed||0)/PHONE_SEARCH_WALK_SECONDS));
  const eased=progress*progress*(3-2*progress),walking=progress<1;
  return {...position,x:273+from[0]+(to[0]-from[0])*eased,y:436+from[1]+(to[1]-from[1])*eased,moving:walking,direction:to[0]>=from[0]?1:-1};
}
export function drawSprite(ctx, type, x, y, tick = 0, action = 'idle', scale = 1, direction = 1, opts = {}) {
  const art = CHARACTER_ART[type];
  const moving=opts.pose?.startsWith('walk')||action==='outing';
  const emotion=opts.emotion||(!art?.image?'relieved':null);
  const allowsEmotion=!opts.poseLocked&&(!moving||type==='patron')&&action!=='sleep'&&(!['eat','drink','clean','smoke'].includes(action)||opts.emotionActive);
  if(type!=='manager'&&((allowsEmotion&&emotion&&emotion!=='neutral'&&emotion!=='tired')||(!art?.image&&MINI_EMOTION_ART[type]?.image))){
    const fallbackEmotion=(moving&&type!=='patron')||action==='sleep'?'relieved':emotion==='tired'?'sad':emotion&&miniEmotionFrameName(type,emotion)?emotion:'relieved';
    const step=moving&&!opts.reduced?Math.sin(tick*11)*.35*scale:0;
    if(drawMiniEmotion(ctx,type,x,y+step,tick,scale,direction,fallbackEmotion,{moving,baseHeight:art?.image?art.displayHeight:26,reduced:opts.reduced})){
      if(!art?.image&&action!=='sleep')drawMiniActionProp(ctx,x,y+step,scale,direction,action);
      return;
    }
  }
  if (art?.image) {
    const poseName = type==='manager'&&!moving&&!opts.poseLocked&&opts.emotionActive&&art.poses?.[emotion]?emotion:opts.pose;
    const pose = poseName && poseName !== 'base' ? art.poses?.[poseName] : null;
    const image = pose?.image || art.image, origin = pose?.image ? pose.origin : art.origin;
    // 基本立ち絵と同じ比率で全ポーズを描く。
    const px = art.displayHeight / art.image.height;
    const width = image.width * px, height = image.height * px;
    const ox = origin[0] * px, oy = origin[1] * px;
    const walking = opts.pose?.startsWith('walk');
    const bob = opts.stillPose || opts.reduced || type==='manager' || action === 'sleep' || walking ? 0 : Math.sin(tick * 2) > .75 ? -1 : 0;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (opts.rotate) ctx.rotate(opts.rotate);
    ctx.scale(scale * direction * (opts.sx || 1), scale * (opts.sy || 1));
    // Smooth the sprite once at the final display resolution; room pixels stay crisp.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(opts.tint ? tintedImage(image, opts.tint) : image, -ox, -oy, width, height);
    ctx.restore();
    return;
  }
  const c = CHARACTERS[type] || { color: '#d9a486', shirt: '#353237', accent: '#8f4b50' };
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale * direction, scale);
  const p = (x, y, w, h, col) => rect(ctx, x, y, w, h, col);
  const fur = c.color, accent = c.accent, outline = '#33352d';
  const bob = action === 'sleep' ? 0 : Math.sin(tick * 2) > .75 ? -1 : 0;
  ctx.translate(0, bob);
  // 専用原稿のない住人も、猫の耳と尻尾で表示する。
  if (c.species === '猫') {
    p(-9,-23,6,10,outline);p(3,-23,6,10,outline);p(-8,-22,4,8,fur);p(4,-22,4,8,fur);p(-7,-20,2,3,'#b68f82');p(5,-20,2,3,'#b68f82');
    p(8,-9,3,10,fur);p(10,-6,4,3,fur);p(12,-11,2,7,fur);
  }
  const wide = type === 'bear' ? 2 : 0;
  p(-8-wide,-16,16+wide*2,14,outline);p(-7-wide,-15,14+wide*2,12,c.shirt);p(-5,-13,3,10,c.shirt);p(-6,-3,5,4,outline);p(1,-3,5,4,outline);p(-7,0,6,2,'#534c40');p(1,0,6,2,'#534c40');
  p(-9,-20,18,13,outline);p(-8,-19,16,11,fur);p(-6,-20,12,1,fur);
  if (type === 'tanuki') { p(-7,-16,6,4,'#51493f');p(1,-16,6,4,'#51493f'); }
  p(-4,-12,8,4,accent);p(-1,-12,3,2,'#514538');
  if (action === 'sleep') { p(-6,-15,3,1,outline);p(3,-15,3,1,outline); }
  else { p(-5,-16,2,2,outline);p(4,-16,2,2,outline);p(-5,-16,1,1,'#ded1a0');p(4,-16,1,1,'#ded1a0'); }
  p(-9-wide,-13,3,8,fur);p(7+wide,-13,3,8,fur);
  if (action === 'smoke') { p(9,-10,8,2,'#d8cdad');p(16,-10,2,2,'#d97c42');p(8,-11,3,4,fur); }
  if (action === 'drink') { p(9,-9,5,7,'#b6b38d');p(10,-9,3,1,'#dfc99f');p(10,-6,3,3,'#747555'); }
  if (action === 'eat' || action === 'steal') { p(8,-7,7,4,'#e8ce8f');p(9,-8,5,2,'#a66d41'); }
  if (action === 'shop' || action === 'sell') { p(8,-7,8,7,'#b89466');p(10,-9,4,2,'#cfb17e'); }
  if (action === 'stream') { p(-10,-19,2,7,'#393c42');p(8,-19,2,7,'#393c42');p(-8,-21,16,2,'#393c42'); }
  ctx.restore();
}
// Keep the existing small action props for residents whose original art was procedural.
function drawMiniActionProp(ctx,x,y,scale,direction,action){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale*direction,scale);
  const p=(x,y,w,h,color)=>rect(ctx,x,y,w,h,color);
  if(action==='eat'||action==='steal'){p(5,-9,6,3,'#e8ce8f');p(6,-10,4,2,'#a66d41');}
  if(action==='drink'){p(6,-10,4,6,'#b6b38d');p(7,-10,2,1,'#dfc99f');}
  if(action==='shop'||action==='sell'){p(5,-7,7,6,'#b89466');p(7,-9,3,2,'#cfb17e');}
  if(action==='smoke'){p(6,-12,6,1,'#d8cdad');p(11,-12,1,1,'#d97c42');}
  if(action==='stream'){p(6,-12,2,7,'#393c42');p(5,-12,4,2,'#66758a');}
  if(action==='gamble'){p(5,-8,6,4,'#f5e7c8');p(7,-7,1,1,'#b64b42');}
  ctx.restore();
}
export function drawPortrait(canvas, type) {
  const ctx = canvas.getContext('2d'); canvas.width = 64; canvas.height = 68;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  rect(ctx,0,0,64,68,'#e1ded0');
  rect(ctx,9,52,46,5,'#cdcdbb');
  if (CHARACTER_ART[type]?.portrait) {
    ctx.drawImage(CHARACTER_ART[type].portrait, 8, 4, 48, 60);
    return;
  }
  drawSprite(ctx,type,32,56,0,'idle',1.5);
}

// Painted 2D room, ground contacts and moving sticker props. The entire
// composition is derived from presentation time; it never mutates the save.
const hdSpecs={
 cat:{room:101,plate:'assets/rooms/hd2d/tatami-mess.webp',nightPlate:'assets/rooms/hd2d/moku-night.webp',prop:'assets/rooms/hd2d/crt.webp',
      table:'assets/rooms/hd2d/empty-table.webp',sofa:'assets/rooms/hd2d/moku-sofa.webp',x:.748,y:.604,w:.171,h:.281},
 hostess:{room:102,plate:'assets/rooms/hd2d/luna-night.webp',prop:'assets/rooms/hd2d/heart-mirror.webp',
      x:.819,y:.557,w:.119,h:.235}
};
export function warmHD2DRoom(room){
 const spec=room===101?hdSpecs.cat:room===102?hdSpecs.hostess:null;
 if(spec)for(const name of ['plate','prop','sofa','table'])roomDepthImage(spec[name]);
}
const hdRemote=new Map();
let hdArtReady=()=>{};
export function notifyHD2DArtReady(fn){hdArtReady=fn;}
function roomDepthImage(src){
 if(!src||typeof Image!=='function')return null;
 if(!hdRemote.has(src)){
   const image=new Image();image.decoding='async';
   image.onload=()=>hdArtReady();
   image.onerror=()=>hdArtReady();
   hdRemote.set(src,image);image.src=src;
 }
 const image=hdRemote.get(src);return image.complete&&image.naturalWidth?image:null;
}
const hdClamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hdEase=x=>{x=hdClamp(x);return x*x*(3-2*x);};
function roomDepthSpec(type,room){
 const s=hdSpecs[type];return s?.room===room?s:null;
}
function roomStickerBeat(type,age,active=false,reduced=false){
 if(!active)return {angle:0,sx:1,sy:1,dy:0,lit:false,gleam:0,reaction:false};
 const t=Math.max(0,age),isTV=type==='cat',hit=isTV?.48:.40,start=hit-.17;
 const p=t-hit;
 const anticipation=t<start||t>=hit?0:hdEase((t-start)/(hit-start));
 const hitMotion=p<0||p>=.62?0:Math.sin((p/.62)*Math.PI*2.7)*Math.pow(1-p/.62,2);
 const lift=p<0||p>=.39?0:Math.sin(Math.PI*p/.39);
 const pulse=p<0?0:Math.max(0,1-p/.46);
 return {angle:reduced?0:(isTV?-.073:.155)*hitMotion+(isTV?-.018:.105)*anticipation,
   sx:1+(reduced?0:(isTV?.12:.07)*anticipation-(isTV?.076:.14)*hitMotion),
   sy:1+(reduced?0:-(isTV?.12:.045)*anticipation+(isTV?.082:.06)*hitMotion),
   dy:reduced?0:-lift*(isTV?.012:.007),lit:reduced||p>=0,gleam:reduced?0:pulse,
   reaction:p>=(isTV?.18:.14),t};
}
function roomParallax(normalizedX,reduced=false,beat=null,type='cat'){
 if(reduced)return 0;
 // Deliberate, short focus pull on the property cue. No idle camera wobble.
 const focusPull=beat?.lit?hdEase((beat.t-(type==='cat'?.48:.40))/.58):0;
 return hdClamp((normalizedX-.5)*.052+(type==='cat'?-.02:.017)*focusPull,-.031,.031);
}
function pathRoom(ctx,points,r){ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(r.x+r.w*a,r.y+r.h*b):ctx.moveTo(r.x+r.w*a,r.y+r.h*b));ctx.closePath();}
function drawDepthPlate(ctx,image,x,y,w,h,shift=0,reduced=false){
 const overscan=reduced?0:w*.034;
 ctx.drawImage(image,x-overscan+w*shift,y,w+overscan*2,h);
}
function drawHD2DSceneryProp(ctx,img,b,box,shift,darkness){
 if(!img)return;
 const [ax,ay,aw,ah]=box,[x,y,w,h]=[b.x+b.w*(ax+shift),b.y+b.h*ay,b.w*aw,b.h*ah];
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.fillStyle=darkness>.3?'#11112196':'#20111770';
 ctx.beginPath();ctx.ellipse(x+w*.51,y+h*.86,w*.41,h*.13,-.04,0,Math.PI*2);ctx.fill();
 ctx.drawImage(img,x,y,w,h);ctx.restore();
}
const hdContactMasks=new Map();
function drawHD2DContact(ctx,depth,room,x,y,height,compact=false){
 if(depth?.spec.room!==room||(room!==101&&room!==102))return false;
 const cat=room===101, warm=cat&&!depth.night, key=warm?'sunset':cat?'moon':'lamp';
 let mask=hdContactMasks.get(key);
 if(!mask){
  mask=document.createElement('canvas');mask.width=96;mask.height=32;
  const pen=mask.getContext('2d');if(!pen)return false;
  const rgb=warm?'59,32,33':cat?'9,18,42':'29,20,48';
  pen.translate(48,16);pen.scale(46,14);
  const gradient=pen.createRadialGradient(-.42,0,0,0,0,1);
  gradient.addColorStop(0,'rgba('+rgb+',.47)');gradient.addColorStop(.40,'rgba('+rgb+',.24)');
  gradient.addColorStop(.76,'rgba('+rgb+',.07)');gradient.addColorStop(1,'rgba('+rgb+',0)');
  pen.fillStyle=gradient;pen.fillRect(-1.05,-1.12,2.10,2.24);hdContactMasks.set(key,mask);
 }
 const dir=cat?1:-1, w=height*(compact?.39:warm?.57:.44), h=height*(compact?.054:.073);
 ctx.save();ctx.translate(x,y+height*.015);ctx.rotate((compact?.045:warm?.15:.09)*dir);ctx.scale(dir,1);ctx.imageSmoothingEnabled=true;
 ctx.drawImage(mask,-w*.30,-h*.5,w,h);ctx.restore();return true;
}
export function stateAshtray(state,reduced=false){
 const a=state.actOne,o=a?.observation,c=o?.current;
 const show=!!(a?.started&&(a.chapter??1)===1&&a.status==='playing'&&!a.completed?.includes('ash')&&
   (c?.id==='ash-sign'||a.pending?.scene==='ash'||(state.hour>=17&&state.hour<=23)));
 const spill=c?.id==='ash-sign'?(c.index>1?1:c.index===1?(reduced?1:hdEase(((c.elapsed||0)-.32)/.65)):0):
   a.pending?.scene==='ash'&&o?.done?.includes('ash-sign')?1:0;
 return {show,spill};
}
function drawStoryAshtray(ctx,depth,b,state){
 const {show,spill}=stateAshtray(state,depth.reduced);if(!show)return;
 const x=b.x+b.w*(.43+depth.shift*1.72),y=b.y+b.h*.87,w=b.w*.100,h=w*73/115;
 const old=ROOM_ART.cat.image;
 ctx.save();ctx.translate(x,y-h*.36);ctx.rotate(depth.reduced?0:-.13*spill);
 if(old?.naturalWidth===1536&&old.naturalHeight===1024){
  ctx.save();ctx.translate(-w*.5,-h*.5);ctx.scale(w/115,h/73);ctx.beginPath();
  [[3,18],[8,10],[25,5],[43,4],[64,4],[89,8],[101,15],[111,27],[110,53],[100,63],[79,69],[35,69],[15,63],[4,54]].forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
  ctx.closePath();ctx.clip();ctx.drawImage(old,744,699,115,73,0,0,115,73);ctx.restore();
 }else{
  ctx.fillStyle='#312b37';ctx.strokeStyle='#b2a79f';ctx.lineWidth=Math.max(.45,w*.035);ctx.beginPath();ctx.ellipse(0,0,w*.5,h*.40,-.04,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#d6af85';ctx.lineWidth=w*.055;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo((-2+i)*w*.11,-h*.20);ctx.lineTo((-2+i)*w*.11+w*.08,(-.09+i%2*.18)*h);ctx.stroke();}
 }
 ctx.restore();
 if(spill>.06){
  ctx.save();ctx.globalAlpha=hdClamp(spill*2);ctx.lineCap='round';
  for(let i=0;i<3;i++){
   const dx=x+w*(.41+(i*.13+.30)*spill),dy=y-h*(.56+i*.12)+h*.46*spill;
   ctx.strokeStyle=i===1?'#b48159':'#e1c2a2';ctx.lineWidth=Math.max(.38,w*.035);
   ctx.beginPath();ctx.moveTo(dx,dy);ctx.lineTo(dx+w*.13,dy+(i-1)*w*.043);ctx.stroke();
  }
  ctx.restore();
 }
}
const lunaSkyMasks=new WeakMap();
function drawLunaDayWindow(ctx,d,b){
 const hour=d.hour,day=hdEase((hour-5.8)/1.6)*(1-hdEase((hour-15.2)/2.8));
 const eve=hdEase((hour-15.9)/1.1)*(1-hdEase((hour-18)/2));
 const lit=hdClamp(day*.93+eve*.78),warm=eve>day;
 if(lit<.005)return;
 const over=d.reduced?0:b.w*.034;
 ctx.save();ctx.translate(b.x-over+b.w*d.shift,b.y);ctx.scale((b.w+2*over)/1536,b.h/864);
 ctx.beginPath();for(const p of [[[361,83],[492,111],[495,353],[365,341]],[[529,121],[634,145],[633,359],[527,354]]]){ctx.moveTo(...p[0]);for(const pt of p.slice(1))ctx.lineTo(...pt);ctx.closePath();}ctx.clip();
 let patch=lunaSkyMasks.get(d.plate);
 if(!patch){patch=document.createElement('canvas');patch.width=patch.height=78;const pen=patch.getContext('2d');if(pen){pen.drawImage(d.plate,451,119,37,80,0,0,78,78);pen.globalCompositeOperation='destination-in';const edge=pen.createRadialGradient(39,39,19,39,39,39);edge.addColorStop(0,'#000');edge.addColorStop(1,'#0000');pen.fillStyle=edge;pen.fillRect(0,0,78,78);lunaSkyMasks.set(d.plate,patch);}else patch=null;}
 if(patch){ctx.globalAlpha=hdEase(lit/.63);ctx.drawImage(patch,380,95);}
 ctx.globalAlpha=lit*.83;ctx.globalCompositeOperation='screen';const sky=ctx.createLinearGradient(0,84,0,360);
 sky.addColorStop(0,warm?'#686baf':'#4dabef');sky.addColorStop(.48,warm?'#cf805f':'#76bdf0');sky.addColorStop(1,warm?'#f2ab74':'#c0d7ec');ctx.fillStyle=sky;ctx.fillRect(348,75,305,293);ctx.restore();
 ctx.save();ctx.globalCompositeOperation='screen';const glow=ctx.createRadialGradient(b.x+b.w*.35,b.y+b.h*.38,0,b.x+b.w*.35,b.y+b.h*.38,b.w*.55);glow.addColorStop(0,'rgba('+(warm?'255,176,120':'164,204,245')+','+(lit*.20)+')');glow.addColorStop(1,'#0000');ctx.fillStyle=glow;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.restore();
}
function drawHD2DForeground(ctx,depth,b,darkness,state){
 if(!depth?.table||!b)return;
 ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();
 drawHD2DSceneryProp(ctx,depth.table,b,[.13,.733,.535,.413],depth.shift*1.72,darkness);
 drawStoryAshtray(ctx,depth,b,state);
 ctx.restore();
}
// Screen and mirror cutouts are calibrated to the two raster sprites, not
// screen pixels. They transform around the same physical anchor as the prop.
const hdCRT=[[.145,.390],[.635,.383],[.694,.421],[.697,.696],[.664,.763],[.191,.774],[.142,.727],[.123,.467]];
const hdGlass=[[.23,.233],[.33,.16],[.45,.17],[.51,.24],[.57,.16],[.70,.17],[.79,.262],[.78,.40],[.67,.54],[.52,.674],[.38,.55],[.25,.41]];
function drawStickerLight(ctx,depth,r){
 const {spec:s,beat}=depth;if(!beat.lit)return;
 const color=s.room===101?'96,181,255':'255,170,190',x=r.x+r.w*(s.x+depth.shift),y=r.y+r.h*(s.y-s.h*.44);
 const halo=ctx.createRadialGradient(x,y,0,x,y,r.w*(s.room===101?.292:.213));
 halo.addColorStop(0,'rgba('+color+','+(s.room===101?.35+.23*beat.gleam:.25+.27*beat.gleam)+')');halo.addColorStop(1,'rgba('+color+',0)');
 const radius=r.w*(s.room===101?.292:.213);
 ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=halo;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);ctx.restore();
}
function drawRoomAtmosphere(ctx,depth,r,darkness){
 const {x,y,w,h}=r,cat=depth.spec.room===101,pan=depth.shift;
 ctx.save();
 const edge=ctx.createRadialGradient(x+w*.52,y+h*.39,w*.12,x+w*.52,y+h*.45,w*.65);
 edge.addColorStop(0,'rgba(20,12,29,0)');edge.addColorStop(.64,'rgba(20,12,29,.03)');
 edge.addColorStop(1,cat?'rgba(13,13,30,.42)':'rgba(68,24,56,.26)');
 ctx.fillStyle=edge;ctx.fillRect(x,y,w,h);
 const beam=ctx.createLinearGradient(x+w*.51,y+h*.35,x+w*.17,y+h*.9);
 if(cat){beam.addColorStop(0,'#adc9f32c');beam.addColorStop(.55,'#dec0ef16');}
 else {beam.addColorStop(0,'#fff2b75e');beam.addColorStop(.60,'#ffd69842');}
 beam.addColorStop(1,'#ffb47000');
 ctx.globalCompositeOperation='screen';
 ctx.globalAlpha=1-darkness*.6;
 pathRoom(ctx,cat?[[.286+pan,.18],[.526+pan,.205],[.842+pan,.91],[.56+pan,.94],[.39+pan,.73]]:[[.216+pan,.25],[.408+pan,.26],[.68+pan,.915],[.46+pan,.97],[.285+pan,.79]],r);
 ctx.fillStyle=beam;ctx.fill();
 const rim=ctx.createRadialGradient(x+w*(.47+pan),y+h*.28,0,x+w*(.47+pan),y+h*.28,w*.27);
 rim.addColorStop(0,cat?'#ccdbfb42':'#fff3ac6b'); rim.addColorStop(1,'#ffe2b700');
 ctx.fillStyle=rim;ctx.fillRect(x+w*.16,y+h*.03,w*.63,h*.76);
 ctx.restore();
}
function drawRoomSticker(ctx,depth,r){
 const {spec:s,beat}=depth,cat=s.room===101,w=r.w*s.w,h=r.h*s.h;
 const x=r.x+r.w*(s.x+depth.shift*1.38),floor=r.y+r.h*s.y;
 ctx.save();ctx.translate(x,floor);ctx.fillStyle=cat?'#201a253d':'#4023353b';
 ctx.beginPath();ctx.ellipse(0,0,w*.37,h*.051,0,0,Math.PI*2);ctx.fill();
 ctx.translate(0,r.h*beat.dy);ctx.rotate(beat.angle);ctx.scale(beat.sx,beat.sy);
 const local={x:-w/2,y:-h,w,h};
 ctx.drawImage(depth.prop,local.x,local.y,w,h);
 if(beat.lit){
  ctx.save();pathRoom(ctx,cat?hdCRT:hdGlass,local);ctx.clip();
  const g=ctx.createLinearGradient(local.x,local.y,local.x+w,-h*.2);
  if(cat){g.addColorStop(0,'#19304e');g.addColorStop(.62,'#487486');g.addColorStop(1,'#25374e');}
  else {g.addColorStop(0,'#e6c5e8');g.addColorStop(.6,'#796384');g.addColorStop(1,'#d7aebc');}
  ctx.globalAlpha=cat?.89:.60;ctx.fillStyle=g;ctx.fillRect(local.x,local.y,w,h);
  if(cat){
   // A deliberately small, legible TV programme, not another large animation.
   ctx.globalAlpha=.8;ctx.fillStyle='#efce8f';ctx.beginPath();
   ctx.ellipse(w*(-.055+(depth.reduced?0:Math.sin(beat.t*.63)*.06)),-h*.536,w*.048,h*.043,0,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=.57;ctx.fillStyle='#75a3a0';ctx.beginPath();ctx.moveTo(-w*.39,-h*.35);ctx.lineTo(-w*.21,-h*.47);ctx.lineTo(-w*.10,-h*.39);ctx.lineTo(w*.03,-h*.46);ctx.lineTo(w*.20,-h*.30);ctx.closePath();ctx.fill();
  }else if(beat.gleam>0){
   ctx.globalAlpha=beat.gleam*.65;ctx.fillStyle='#fff0f0';ctx.beginPath();ctx.moveTo(-w*.44,-h*.41);ctx.lineTo(w*.24,-h*.85);ctx.lineTo(w*.32,-h*.85);ctx.lineTo(-w*.36,-h*.41);ctx.closePath();ctx.fill();
  }
  ctx.restore();
 }
 if(beat.gleam>.03){
  ctx.globalAlpha=beat.gleam*.94;ctx.lineWidth=Math.min(w*.023,2.8);
  ctx.lineCap='round';ctx.strokeStyle=cat?'#d9f3ff':'#fff2c9';
  if(cat){
   ctx.beginPath();ctx.moveTo(-w*.43,-h*.88);ctx.lineTo(-w*.51,-h*.98);
   ctx.moveTo(w*.41,-h*.85);ctx.lineTo(w*.49,-h*.94);ctx.stroke();
  }else{
   for(const [gx,gy] of [[w*.43,-h*.73],[-w*.40,-h*.94]]){
    ctx.beginPath();ctx.moveTo(gx-w*.044,gy);ctx.lineTo(gx+w*.044,gy);ctx.moveTo(gx,gy-h*.045);ctx.lineTo(gx,gy+h*.045);ctx.stroke();
   }
  }
 }
 ctx.restore();
}
// Read-only connection to live observation state. No story or save mutations.
export const previewRoomSpecs={
 101:{type:'cat',primary:[.403,.816],secondary:[.802,.608]},
 102:{type:'hostess',primary:[.854,.554],secondary:[.364,.455]}
};
const storyRoomEffects=(()=>{
// Presentation-only timings. No changes to the story engine, dialogue, saves, or routes.
const clamp=(v)=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const gate=(t,a,b)=>smooth((t-a)/(b-a));
const pulse=(t,a,b,c)=>gate(t,a,b)*(1-gate(t,b,c));
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
const lunaBeat=(t,reduced=false)=>reduced?{enter:1,looks:1,hand:0,drawer:0,glint:0,settle:1}:{
 enter:gate(t,0,2.18),looks:pulse(t,1.53,2.18,3.18),hand:gate(t,2.92,3.46)*(1-gate(t,5.58,6.14)),
 drawer:gate(t,3.22,4.14)*(1-gate(t,5.15,6.05)),glint:pulse(t,2.91,3.12,3.39),settle:gate(t,5.7,6.5)
};
const mokuLate=(t,reduced=false)=>reduced?{check:0,ashHot:.44,smoke:0}:{
 check:pulse(t,3.54,4.05,4.62),ashHot:gate(t,3.28,4.2),smoke:gate(t,1.9,2.5)
};

const SWEET_NOTE={
 cat:'ちゃぶ台で紙袋の口がほどけ、貝殻形の焼き菓子が見えます。あとからテレビ台のお菓子缶にも光が届きます。',
 hostess:'鏡台で飴の包み紙が左右に広がり、透き通った赤い飴が光ります。窓辺の飴瓶の蓋にも小さな光が残ります。'
};
const SWEET_MARK={
 cat:{set:.31,unwrap:.82,shine:1.26,follow:1.71,box:2.21},
 hostess:{set:.41,unwrap:.99,shine:1.45,follow:1.92,box:2.47}
};
const idle={phase:'idle',tray:0,open:0,shine:0,wiggle:0,box:0,glint:0};
function sweetFeel(p,r,now,reduced=false){
 if(!p||p.room!==r)return idle;
 const t=Math.max(0,(now-p.at)*.001*p.speed),a=SWEET_MARK[r];
 if(t>=6.57)return {...idle,phase:'settled'};
 const fade=1-gate(t,4.51,6.57),d=Math.max(0,t-a.follow);
 return {phase:t<a.set?'quiet':t<a.unwrap?'wrapped':t<a.shine?'unwrap':t<a.follow?'shine':t<a.box?'scent':t<4.51?'keepsake':'settling',
  tray:gate(t,a.set-.1,a.set+.63)*fade,open:gate(t,a.unwrap,a.unwrap+.76),shine:gate(t,a.shine,a.shine+.67)*fade,
  wiggle:reduced?0:gate(t,a.follow,a.follow+.18)*Math.sin(d*7.1)*Math.exp(-d*1.83)*.76,
  box:gate(t,a.box-.23,a.box+.51)*fade,glint:gate(t,a.box,a.box+.91)*fade};
}
const dot=(g,x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,6.284);g.fill();};
function sweetTray(g,s,r,x,y,k){
 if(s.tray<.003)return;
 const cat=r==='cat';
 g.save();g.translate(x,y);g.scale(k,k);g.rotate(cat?-.14:.12);g.globalAlpha*=s.tray;
 dot(g,1,4,36,8,'#44324157');
 if(cat){
  const a=s.open,d=s.wiggle*7;
  g.fillStyle='#b49379';g.strokeStyle='#89685f';g.lineWidth=1.45;g.beginPath();g.moveTo(-36,3);g.lineTo(-35,-14);g.lineTo(-1,-13-a*10);g.lineTo(10,-2);g.lineTo(5,7);g.closePath();g.fill();g.stroke();
  g.fillStyle='#e0bea0';g.beginPath();g.moveTo(-34,-14);g.quadraticCurveTo(-16,-13-a*8,-3,-12-a*15+d);g.lineTo(8,-5+d);g.lineTo(-8,-3);g.closePath();g.fill();g.stroke();
  if(a>.01){
   g.save();g.globalAlpha*=a;g.translate(16,-3);g.rotate(.13+s.wiggle*.08);
   const cake=g.createLinearGradient(-15,-11,17,6);cake.addColorStop(0,'#f1be89');cake.addColorStop(1,'#bb784f');
   g.fillStyle=cake;g.strokeStyle='#9d684f';g.beginPath();g.moveTo(-16,4);g.bezierCurveTo(-22,-5,-12,-15,5,-15);g.bezierCurveTo(22,-13,24,0,15,6);g.quadraticCurveTo(0,12,-16,4);g.fill();g.stroke();
   g.strokeStyle='rgba(250,218,163,'+(.36+s.shine*.47)+')';g.lineWidth=1.12;
   for(let i=0;i<5;i++){const xx=-12+i*5.9;g.beginPath();g.moveTo(0,6);g.quadraticCurveTo(xx*.62,-6,xx,-10+Math.abs(i-2));g.stroke();}
   g.restore();
  }
 }else{
  const d=s.open*13+s.wiggle*5;
  dot(g,0,0,33,9,'#c5a6ac');g.strokeStyle='#907284';g.lineWidth=1.25;g.stroke();
  g.strokeStyle='#b786a0';g.fillStyle='#ddb3c3';g.beginPath();g.moveTo(-8,-4);g.lineTo(-24-d,-9);g.lineTo(-27-d,1);g.lineTo(-16-d,5);
  g.lineTo(-9,3);g.lineTo(10,2);g.lineTo(23+d,3);g.lineTo(25+d,-6);g.lineTo(11,-6);g.closePath();g.fill();g.stroke();
  if(s.open>.005){
   g.globalAlpha*=s.open;const sugar=g.createRadialGradient(-4,-6,0,2,0,14);
   sugar.addColorStop(0,'#f8bdba');sugar.addColorStop(.45,'#d98299');sugar.addColorStop(1,'#ac5e80');
   g.fillStyle=sugar;g.strokeStyle='#9e637e';g.beginPath();g.ellipse(2,-1,14,7,-.2,0,6.284);g.fill();g.stroke();
   dot(g,-2,-4,3.4,1.35,'rgba(255,237,203,'+(.39+s.shine*.53)+')');
  }
 }
 g.restore();
}
function sweetShelf(g,s,r,x,y,k){
 if(s.box<.003)return;
 const cat=r==='cat';
 g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha*=s.box;
 dot(g,1,3,24,6,'#46364957');
 if(cat){
  g.fillStyle='#88928b';g.strokeStyle='#5c5f6d';g.lineWidth=1.4;g.beginPath();g.roundRect(-22,-17,44,19,5);g.fill();g.stroke();
  g.translate(0,s.wiggle*3);dot(g,0,-17,22.5,5.0,'#b4b4a0');g.stroke();
  g.strokeStyle='rgba(251,220,165,'+(.30+s.glint*.61)+')';g.beginPath();g.moveTo(-17,-19);g.quadraticCurveTo(0,-23,16,-18);g.stroke();
 }else{
  const jar=g.createLinearGradient(-16,0,15,0);jar.addColorStop(0,'#998b9e');jar.addColorStop(.47,'#c1aeb9');jar.addColorStop(1,'#947a94');
  g.strokeStyle='#8d6c85';g.lineWidth=1.25;g.fillStyle=jar;g.beginPath();g.roundRect(-16,-33,32,36,8);g.fill();g.stroke();
  for(let i=0;i<8;i++)dot(g,-10+i%3*10,-4-Math.floor(i/3)*7,4.9,3.3,['#e5a5b0','#dbb078','#b2a2c5'][i%3]);
  dot(g,0,-31,15.7,4.3,'#d2a5b1');g.stroke();dot(g,0,-36,4.9,3.1,'#deb6bb');
  g.strokeStyle='rgba(255,229,188,'+(.33+s.glint*.59)+')';g.lineWidth=1.4;g.beginPath();g.moveTo(-11,-33);g.quadraticCurveTo(-4,-35,4,-33);g.stroke();
 }
 g.restore();
}

const HOLD_MS=460;
const MOVE_CANCEL_PX=12;
const SLOW=.61;
const contactTiming={moku:{touch:.44,trailing:.57},luna:{touch:.52,trailing:.68}};
function tapKind(start,end,x0,y0,x1,y1){
 if(Math.hypot(x1-x0,y1-y0)>MOVE_CANCEL_PX)return null;
 return end-start>=HOLD_MS?'hold':'tap';
}
function contactBeat(room,t,reduced=false){
 const {touch,trailing}=contactTiming[room];
 if(t<0)return {lean:0,pressure:0,trail:0,release:0,move:-1};
 if(reduced)return {lean:0,pressure:0,trail:0,release:0,move:t>=trailing?1.7:-1};
 const lean=gate(t,0,touch)*(1-gate(t,1.38,1.92));
 const pressure=pulse(t,touch-.055,touch+.045,touch+.28);
 const spring=t-trailing;
 const trail=spring<0?0:Math.sin(spring*14)*Math.exp(-spring*3.9);
 return {lean,pressure,trail,release:gate(t,1.36,1.94),move:t-trailing};
}
function setContactPhase(canvas,name){
 if(canvas.dataset.contact!==name)canvas.dataset.contact=name;
}

let sharedContext;
const tones=(at,hz,end,dur,gain,attack=.005)=>({type:'tone',at,hz,end,dur,gain,attack});
const brush=(at,hz,dur,gain,attack=.035,q=.81,tailHz=hz*.80)=>({type:'noise',at,hz,end:tailHz,dur,gain,attack,q});
function sweetCues(room,variant=0){
 const k=SWEET_MARK[room],cat=room==='cat',v=variant%2;
 return [
  brush(k.unwrap+.12,cat?558+v*25:891+v*22,.33,.014,.077,.75,cat?338:536),
  brush(k.follow+.18,cat?399:652,.17,.009,.043,.72,cat?236:410),
  tones(k.box+.23,cat?435+v*15:679+v*24,cat?315:449,.11,.010,.016)
 ];
}
let audio=null,active=null,retiring=null,serial=0,noise=null;
const output=.25;
function noiseLayer(ctx){
 const n=ctx.createBuffer(1,Math.round(ctx.sampleRate*1.32),ctx.sampleRate);
 const b=n.getChannelData(0);let seed=4379,slow=0;
 for(let i=0;i<b.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed/0xffffffff*2-1;slow=.77*slow+.23*x;b[i]=.66*x+.66*slow;}
 return n;
}
function scheduleLife(ctx,dest,buffer,cues,speed=1,zero=0){
 const group=ctx.createGain();group.gain.value=output;group.connect(dest);
 const nodes=[],starts=[];
 let tail=0;
 for(const c of cues){
   const t=zero+c.at/speed,rt=Math.min(1.12,1+Math.max(0,1-speed)*.23),duration=c.dur*rt;
   const env=ctx.createGain();
   if(Number.isFinite(c.pan)&&ctx.createStereoPanner){
    const p=ctx.createStereoPanner();p.pan.setValueAtTime(c.pan,t);env.connect(p);p.connect(group);
   }else env.connect(group);
   env.gain.setValueAtTime(.00005,t);
   env.gain.linearRampToValueAtTime(c.gain,t+Math.min(duration*.44,c.attack*rt));
   env.gain.exponentialRampToValueAtTime(.00005,t+duration);
   let node;
   if(c.type==='tone'){
     node=ctx.createOscillator();
     node.type='sine';node.frequency.setValueAtTime(c.hz,t);node.frequency.exponentialRampToValueAtTime(c.end,t+duration*.87);
     node.connect(env);
   }else{
     node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;
     const band=ctx.createBiquadFilter();band.type='bandpass';band.Q.value=c.q;
     band.frequency.setValueAtTime(c.hz,t);band.frequency.exponentialRampToValueAtTime(c.end,t+duration*.88);
     node.connect(band);band.connect(env);
   }
   node.start(t);node.stop(t+duration+.014);nodes.push(node);starts.push(t);
   tail=Math.max(tail,t+duration+.015);
 }
 return {nodes,starts,group,tail};
}
function stopMix(gr,fade=.065){
 if(!gr||!audio)return;
 const now=audio.currentTime;
 try{
   gr.group.gain.cancelScheduledValues(now);
   gr.group.gain.setTargetAtTime(0,now,Math.min(.065,fade*.26));
 }catch{}
 for(const [i,n] of gr.nodes.entries()){try{n.stop(gr.starts[i]>now?now:now+fade);}catch{}}
 setTimeout(()=>{try{gr.group.disconnect()}catch{};if(retiring===gr)retiring=null;},fade*1000+32);
}
function quietRoom(){serial++;stopMix(retiring);retiring=null;stopMix(active);active=null;}
async function playMix(cues,speed,fade=.065){
 const ticket=++serial;
 if(!cues.length){quietRoom();return false;}
 if(!await primeRoomAudio()||ticket!==serial)return false;
 try{
  stopMix(retiring);retiring=active;stopMix(retiring,fade);
  const buffer=noise??(noise=noiseLayer(audio));
  const next=scheduleLife(audio,audio.destination,buffer,cues,speed,audio.currentTime+.017);
  active=next;
  setTimeout(()=>{if(active===next){active=null;next.group.disconnect();}},Math.max(100,(next.tail-audio.currentTime)*1000+100));
  return true;
 }catch{return false;}
}
function primeRoomAudio(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return Promise.resolve(false);
 try{
  if(!audio)audio=sharedContext?.()||new Audio();
  return audio.state==='running'?Promise.resolve(true):audio.resume().then(()=>audio.state==='running').catch(()=>false);
 }catch{return Promise.resolve(false);}
}
function playSweetFoley(speed,room,variant,context){
 sharedContext=context;
 return playMix(sweetCues(room,variant),speed,.15);
}

return {sweetFeel,sweetTray,sweetShelf,quietRoom,playSweetFoley,tapKind,SLOW};
})();
export class StoryRoomLife {
 constructor(button,audioContext){
  this.audioContext=audioContext;
  this.button=button; this.room=null; this.pulse=null; this.arts=new Map();this.warmed=new Set();this.lastInput=null;this.autoShown=new Set();this.roomReadyAt=null;
  this.fx=storyRoomEffects; this.resting=null; this.needsPaint=false;
  button.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   this.lastInput=[e.pointerId,performance.now(),e.clientX,e.clientY];button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointercancel',()=>{this.lastInput=null;});
  button.addEventListener('lostpointercapture',()=>{this.lastInput=null;});
  button.addEventListener('pointerup',e=>{
   const p=this.lastInput;this.lastInput=null;
   if(p?.[0]!==e.pointerId)return;
   const end=button.getBoundingClientRect();
   if(e.clientX<end.left||e.clientX>end.right||e.clientY<end.top||e.clientY>end.bottom)return;
   const kind=this.fx?.tapKind(p[1],performance.now(),p[2],p[3],e.clientX,e.clientY);
   if(kind)this.play(kind);
  });
  button.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0&&!e.pointerType)this.play('tap');});
  button.addEventListener('contextmenu',e=>e.preventDefault());
 }
 update(room,now,muted,storyKey=null,hasScene=false){
  if(this.room!==room){this.room=room;this.pulse=null;this.resting=null;this.needsPaint=true;this.roomReadyAt=null;this.fx.quietRoom();}
  const ready=!!room;
  if(!ready)this.roomReadyAt=null;
  else this.roomReadyAt??=now;
  if(muted&&!this.muted)this.fx?.quietRoom();
  this.muted=muted;
  this.button.hidden=!ready;
  this.button.dataset.room=room||'';
  if(room)this.button.setAttribute('aria-label',(room===101?'モク101号室':'ルナ102号室')+'のお菓子の気配');
  this.now=now;
  if(this.pulse&&this.current(room,now).phase==='settled'){this.pulse=null;this.resting=room;this.needsPaint=true;}
  // First authored observation in each room: show the original visual beat without a gesture or sound.
  if(ready&&storyKey&&!this.autoShown.has(storyKey)&&now-this.roomReadyAt>=240){
   this.autoShown.add(storyKey);
   if(!this.pulse){this.pulse={room:previewRoomSpecs[room].type,at:now,speed:1};this.button.dataset.lastInput='story';}
  }
  this.button.dataset.phase=this.pulse?this.current(room,now).phase:'idle';
 }
 play(kind){
  if(!this.room||!this.fx||this.button.hidden)return;
  const room=previewRoomSpecs[this.room].type,speed=kind==='hold'?this.fx.SLOW:1;
  this.pulse={room,at:performance.now(),speed};this.resting=null;
  this.button.dataset.lastInput=kind;
  if(!this.muted)this.fx.playSweetFoley(speed,room,0,this.audioContext).catch(()=>{});
 }
 current(room,now=this.now){
  const spec=previewRoomSpecs[room];
  if(!spec||room!==this.room)return null;
  const motion=this.fx.sweetFeel(this.pulse,spec.type,now,prefersReducedMotion());
  // Keep a visible keepsake on the actual furniture after the short animation.
  if(this.resting===room)return {...motion,tray:.79,open:1,box:.68,shine:.07,glint:.08};
  if(this.pulse&&motion.open>0)return {...motion,tray:Math.max(motion.tray,.79*motion.open),box:Math.max(motion.box,.68*motion.open)};
  return motion;
 }
 primeSprites(type){
  if(this.warmed.has(type))return;
  this.warmed.add(type);
  const art=CHARACTER_ART[type], refresh=()=>hdArtReady();
  if(!art.image)assignImage(art,'image',art.src,refresh);
  for(const [name,pose] of Object.entries(art.poses)){
   if(!pose.image&&['stand','chat','sit','clean','walk-a','walk-b'].includes(name))assignImage(pose,'image',pose.src,refresh);
  }
  const mini=MINI_EMOTION_ART[type];if(mini&&!mini.image)assignImage(mini,'image',mini.src,refresh);
 }
 draw(ctx,room,b,shift){
  const {x,y,w,h}=b, spec=previewRoomSpecs[room], fx=this.current(room);
  if(!fx||(!this.pulse&&this.resting!==room))return;
  const k=w/750;
  function glow([ax,ay],alpha){
   if(alpha<=0)return;
   const cx=x+w*(ax+shift),cy=y+h*ay,r=w*.107;
   const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
   gradient.addColorStop(0,'rgba(255,218,159,'+(alpha*.28)+')');gradient.addColorStop(1,'rgba(255,218,159,0)');
   ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=gradient;ctx.fillRect(cx-r,cy-r,r*2,r*2);ctx.restore();
  }
  const [px,py]=spec.primary,[sx,sy]=spec.secondary;
  glow(spec.primary,fx.shine);glow(spec.secondary,fx.glint);
  this.fx.sweetTray(ctx,fx,spec.type,x+w*(px+shift),y+h*py,k);
  this.fx.sweetShelf(ctx,fx,spec.type,x+w*(sx+shift),y+h*sy,k*.83);
 }
}

export class WorldRenderer {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.view = 'interior'; this.focus = true; this.focusRoom = 101; this.animTime = 0; this.last = 0; }
  resizeToDisplay(){
    const box=this.canvas.getBoundingClientRect?.();
    if(!box?.width)return false;
    // Match Retina screens without allowing an unbounded full-screen buffer.
    const width=Math.min(2560,Math.max(WORLD_WIDTH,Math.ceil(box.width*(globalThis.devicePixelRatio||1)/16)*16));
    const height=Math.round(width*WORLD_HEIGHT/WORLD_WIDTH);
    if(this.canvas.width===width&&this.canvas.height===height)return false;
    this.canvas.width=width;this.canvas.height=height;return true;
  }
  reset() { this.last = 0; this.managerPosition=null; this.mokuTvStarted=null;this.mokuTV=null;this.miniReactions?.reset(); }
  draw(state, timestamp, paused, bubbles = []) {
    const ctx = this.ctx;
    this.bubbles = bubbles;
    this.observationAnchors={};
    const speechKey = bubbles.map(b => `${b.speaker}:${b.text}`).join('|');
    if (speechKey !== this.speechKey) { this.speechKey = speechKey; this.speechStarted = timestamp; }
    this.speechOpacity = Math.min(1, (timestamp - (this.speechStarted || timestamp)) / 180);
    this.speaking = new Set(bubbles.map(bubble => bubble.speaker));
    const dt = Math.min(.1, Math.max(0, (timestamp - this.last) / 1000)); this.last = timestamp;
    if (!paused) this.animTime += dt;
    const t = this.animTime;
    this.miniReactions??=new MiniReactionState();
    this.miniReactions.update(bubbles,t);
    this.reducedMotion=prefersReducedMotion();
    this.managerTarget=managerTarget(state,bubbles,this.reducedMotion);
    const target=this.managerTarget;
    const directedManager=actTwoObservationPosition(state,'manager',{reduced:this.reducedMotion});
    this.directedManager=directedManager;
    this.managerPosition=directedManager||advanceManager(this.managerPosition,target,paused?0:dt);
    this.managerMoving=this.managerPosition.moving;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    ctx.setTransform(this.canvas.width/1200,0,0,this.canvas.height/675,0,0);ctx.imageSmoothingEnabled = false;
    const h = dateAt(state.hour).hour + state.hour % 1;
    const darkness = h >= 20 || h < 5 ? .57 : h >= 18 ? (h - 18) * .25 : h < 7 ? (7 - h) * .19 : 0;
    const selected = state.residents.find(r => r.room === state.selected);
    const selectedPos = selected ? actTwoObservationPosition(state,selected.type,{reduced:this.reducedMotion})||sampleJourney(selected, state.hour, ACTIONS[selected.action].place) : null;
    this.followCharacterX = null;
    this.focusRoom = this.focus ? (selectedPos?.zone === 'room' ? selectedPos.room : state.selected) : null;
    this.storyDepth=null;this.storyHD2DTarget=null;
    if (this.view === 'exterior') { this.drawExterior(state,selectedPos,t,darkness); return; }
    const hdRoom=this.focusRoom??state.selected;
    const residentHD=state.residents.find(r=>r.room===hdRoom);
    const spec=state.actOne?.started&&(state.actOne.chapter??1)<=2?roomDepthSpec(residentHD?.type,hdRoom):null;
    if(spec){
       this.storyHD2DTarget=hdRoom;this.storyLife.primeSprites(residentHD.type);
       const n=!!(spec.nightPlate&&(h>=20||h<5));
       const src=spec.plate, dayPlate=roomDepthImage(src), nightPlate=n?roomDepthImage(spec.nightPlate):null;
       const plate=nightPlate||dayPlate,prop=roomDepthImage(spec.prop);
       // Only the approved diorama plate controls readiness; optional furniture cannot send the room back to the legacy art.
       if(plate){
        const p=this.interiorResidentPosition(state,residentHD,t),base=exteriorRoomBounds(spec.room);
        const watching=p.zone==='room'&&!p.moving&&((p.action||residentHD.action)==='tv'||observationComedy(state,residentHD,{reduced:this.reducedMotion})?.id==='tv-late');
        const active=spec.room===101?watching:p.zone==='room'&&!p.moving&&(p.action||residentHD.action)==='idle'&&!this.speaking.has(residentHD.type)&&!state.actOne?.observation?.current;
        if(active&&this.storyPropRoom===hdRoom)this.storyPropStart??=t;else this.storyPropStart=active?t:null;
        this.storyPropRoom=hdRoom;
        const beat=roomStickerBeat(residentHD.type,active?t-this.storyPropStart:0,active,this.reducedMotion);
        this.storyDepth={spec,plate,prop,beat,active,night:!!nightPlate,hour:h,art:nightPlate?spec.nightPlate:src,
          table:roomDepthImage(spec.table),sofa:roomDepthImage(spec.sofa),
          shift:roomParallax(Number.isFinite(p.x)?(p.x-base.x)/base.w:.5,this.reducedMotion,beat,residentHD.type),reduced:this.reducedMotion};
       }
    }else{this.storyPropStart=null;this.storyPropRoom=null;}
    rect(ctx,0,0,1200,675,'#100d15');
    const moku=state.residents.find(r=>r.type==='cat'&&r.room===101);
    const observed=moku?observationComedy(state,moku,{reduced:this.reducedMotion}):null;
    const mokuPos=moku?this.interiorResidentPosition(state,moku,t):null;
    const watching=mokuPos?.zone==='room'&&mokuPos.room===101&&!mokuPos.moving
      &&!!CHARACTER_ART.cat.poses.sit?.image&&!!ROOM_ART.cat.image
      &&(observed?.id==='tv-late'||(!observed&&((mokuPos.action||moku.action)==='tv')));
    if(watching){this.mokuTvStarted??=t;this.mokuTV=mokuTVBeat(t-this.mokuTvStarted,this.reducedMotion);}
    else {this.mokuTvStarted=null;this.mokuTV=null;}
    for (const room of ROOMS) {
      const b = roomBounds(room, this.focusRoom); if (!b) continue;
      const base = exteriorRoomBounds(room), r = state.residents.find(r => r.room === room);
      ctx.save(); ctx.beginPath(); ctx.rect(b.x,b.y,b.w,b.h); ctx.clip();
      ctx.translate(b.x,b.y); ctx.scale(b.w/base.w,b.h/base.h); ctx.translate(-base.x,-base.y);
      this.drawRoom(room,r,t,darkness); ctx.restore();
      const current = r ? actTwoObservationPosition(state,r.type,{reduced:this.reducedMotion})||sampleJourney(r,state.hour,ACTIONS[r.action].place) : null;
      const status = !r ? '空室' : current.zone === 'away' ? '外出中' : current.zone !== 'room' ? '移動中' : ACTIONS[r.action].label;
      rect(ctx,b.x,b.y-23,b.w,23,'#17111d');
      rect(ctx,b.x,b.y-23,4,23,r?'#e43250':'#665368');
      ctx.font='12px "Yu Gothic UI",sans-serif';ctx.fillStyle='#f0e7ca';ctx.textAlign='left';
      ctx.fillText(`${room}  ${r ? CHARACTERS[r.type].name : '次の住人を待っている部屋'}`,b.x+12,b.y-7);
      ctx.textAlign='right';ctx.fillStyle='#d4bec9';ctx.fillText(status,b.x+b.w-12,b.y-7);ctx.textAlign='left';
      if(r && current.zone !== 'room') {
        ctx.font=`${this.focus?22:14}px "Yu Gothic UI",sans-serif`;ctx.fillStyle='#e9dfbd';ctx.textAlign='center';
        ctx.fillText(current.zone==='away'?'外出中。帰りを待っている。':'今は部屋の外にいる。',b.x+b.w/2,b.y+b.h*.52);
        ctx.font=`${this.focus?15:11}px "Yu Gothic UI",sans-serif`;ctx.fillStyle='#bbb897';ctx.fillText('外観モードで廊下・階段・道を見られます',b.x+b.w/2,b.y+b.h*.52+27);ctx.textAlign='left';
      }
    }
    if (!this.focus) for (const y of [313,643]) { rect(ctx,8,y,1184,16,'#17111d');rect(ctx,8,y+1,1184,2,'#b32a43');ctx.fillStyle='#e0cbbd';ctx.font='10px "Yu Gothic UI",sans-serif';ctx.fillText('共用廊下',16,y+12);ctx.textAlign='right';ctx.fillText('階段・屋外へ →',1180,y+12);ctx.textAlign='left'; }
    for (const r of state.residents) this.drawInteriorResident(state,r,t);
    this.drawInteriorManager(state,t);
    if(this.storyDepth){
      const b=roomBounds(this.storyDepth.spec.room,this.focusRoom);
      drawHD2DForeground(ctx,this.storyDepth,b,darkness,state);
      if(b&&this.storyDepth.table)this.storyLife.draw(ctx,this.storyDepth.spec.room,b,this.storyDepth.shift*1.72);
    }
  }
  exteriorCamera(selectedPos) {
    const zoom = this.focus ? 1.65 : 1, width = 1000 / zoom, height = 562.5 / zoom;
    const target = selectedPos?.zone === 'away' ? null : selectedPos?.cameraTarget||selectedPos;
    const cx = this.focus ? Math.max(width / 2, Math.min(1000 - width / 2, target?.x ?? 740)) : 500;
    const cy = this.focus ? Math.max(height / 2, Math.min(562.5 - height / 2, (target?.y ?? 420) - 60)) : 281.25;
    return { zoom, ox: cx - width / 2, oy: cy - height / 2 };
  }
  miniReaction(type,t,resident={}) {
    if(this.miniPreview?.type===type)return {emotion:this.miniPreview.emotion,emotionActive:true,reduced:this.reducedMotion};
    const active=this.speaking?.has(type)||false;
    return {emotion:this.miniReactions?.emotion(type,t,active)??miniDailyEmotion(resident),emotionActive:active,reduced:this.reducedMotion};
  }
  drawExterior(state,selectedPos,t,darkness) {
    const ctx=this.ctx, cam=this.exteriorCamera(selectedPos);
    const proj=1.2*cam.zoom;
    const anchor=(type,x,y,angle=0,stretch=1,dir=1)=>this.recordObservationAnchor(type,(x-cam.ox)*proj,(y-cam.oy)*proj,
      OBSERVATION_CHARACTER_SIZE.exterior*proj*((CHARACTER_ART[type]?.displayHeight||44)/44),angle,stretch,false,dir);
    ctx.save();ctx.scale(1.2*cam.zoom,1.2*cam.zoom);ctx.translate(-cam.ox,-cam.oy);
    if(SCENE_ART.image)ctx.drawImage(SCENE_ART.image,0,0,1000,562.5);else rect(ctx,0,0,1000,562.5,'#494d42');
    rect(ctx,0,0,1000,562.5,`rgba(16,27,49,${darkness})`);
    if(darkness>.3)for(let i=0;i<36;i++)rect(ctx,noise(i,2,1)*1000,noise(i,3,2)*115,1,1,'#e9dcc277');
    const caretaker=this.managerPosition||{x:650,y:513,zone:'street'},caretakerPose=this.managerPreviewPose||(this.directedManager&&!this.managerMoving?caretaker.pose:managerFrame(this.managerTarget||managerTarget(state,this.bubbles),t,this.managerMoving,this.managerPosition?.walkDistance??0));
    const people=state.residents.map(r=>({r,p:exteriorFeet(actTwoObservationPosition(state,r.type,{reduced:this.reducedMotion})||sampleJourney(r,state.hour,ACTIONS[r.action].place))}));
    people.push({r:null,p:exteriorFeet(caretaker)});
    people.sort((a,b)=>a.p.y-b.p.y);
    for(const {r,p} of people) {
      if(!r){
        if(p.visible===false||p.zone==='away'||p.zone==='room')continue;
        if(CHARACTER_ART.manager?.image){
          rect(ctx,p.x-13,p.y+1,26,3,'#17211b66');
          drawSprite(ctx,'manager',p.x,p.y+(p.dy||0),t,'idle',OBSERVATION_CHARACTER_SIZE.exterior/44,this.managerMoving?p.direction:(this.managerTarget?.direction||1),{pose:caretakerPose,rotate:p.rotate||0,...this.miniReaction('manager',t),poseLocked:!!this.directedManager});
          anchor('manager',p.x,p.y+(p.dy||0),p.rotate||0,1,p.direction);
          ctx.save();ctx.beginPath();ctx.rect(p.x-70,p.y-115,140,120);ctx.clip();
          drawExteriorForeground(ctx,SCENE_ART.image,p,darkness);ctx.restore();
        }
        continue;
      }
      if(p.zone==='room'||p.zone==='away'||p.x<-45||p.x>1045)continue;
      const baseHeight=CHARACTER_ART[r.type]?.image?44:26;
      const scale=OBSERVATION_CHARACTER_SIZE.exterior/baseHeight;
      rect(ctx,p.x-13,p.y+1,26,3,'#17211b66');
      const action=p.moving?'outing':p.action||r.action, pose=!p.moving&&p.pose||resolvePose(r.type,action,p.moving,t,state.hour), motion=spriteMotion(action,p.moving,r.needs,t,pose);
      motion.rotate=(motion.rotate||0)+(p.rotate||0);
      const fy=p.y+(p.dy||0)+(p.moving?Math.sin(t*11)*1.1:0);
      ctx.save();ctx.translate(p.x+motion.dx,fy);if(motion.rotate)ctx.rotate(motion.rotate);ctx.scale(1,motion.sy);
      drawSprite(ctx,r.type,0,0,t,action,scale,p.direction,{pose,tint:motion.tint,...this.miniReaction(r.type,t,r)});ctx.restore();
      anchor(r.type,p.x+motion.dx,fy,motion.rotate,motion.sy,p.direction);
      drawCharacterEffects(ctx,{type:r.type,x:p.x,y:fy,u:80/128,dir:p.direction,t,action,pose,moving:p.moving,needs:r.needs,trash:0,seed:r.room%7,speaking:this.speaking?.has(r.type),tip:CHARACTER_ART[r.type]?.smokeTip?.[pose],bakedSmoke:r.type==='cat'&&!!CHARACTER_ART.cat.image,reduced:this.reducedMotion});
      // Repaint foreground through its actual silhouette after the sprite and effects.
      // Limit restoration to this person's footprint so it cannot erase another resident.
      ctx.save();ctx.beginPath();ctx.rect(p.x-70,fy-115,140,120);ctx.clip();
      drawExteriorForeground(ctx,SCENE_ART.image,p,darkness);ctx.restore();
      const companion = sampleCompanion(r, state.hour);
      if (companion) {
        rect(ctx,companion.x-15,companion.y+1,30,3,'#17211b66');
        drawSprite(ctx,'patron',companion.x,companion.y+Math.sin(t*11+1)*1.1,t,'outing',OBSERVATION_CHARACTER_SIZE.exterior/44,companion.direction,{...this.miniReaction('patron',t),emotion:this.miniReactions?.emotion('patron',t)||'happy'});
      }
    }
    ctx.restore();
  }
  interiorResidentPosition(state,r,t=this.animTime||0) {
    const directed=actTwoObservationPosition(state,r.type,{reduced:this.reducedMotion});
    if(directed)return directed;
    const comedy=observationComedy(state,r,{reduced:this.reducedMotion});
    let base=sampleJourney(r,state.hour,ACTIONS[r.action].place);
    // Align settled sleep (including old saved routes) with the painted mattress.
    // A character merely pretending to sleep during tea stays in her current seat.
    if(r.action==='sleep'&&!base.moving&&base.zone==='room'&&ROOM_LAYOUTS[r.type]){
      const room=exteriorRoomBounds(base.room||r.room),[bx,by]=ROOM_LAYOUTS[r.type].spots.bed;
      base={...base,x:room.x+bx,y:room.y+by,direction:1};
    }
    const p=phoneSearchWalk(state,r,comedy?base:firstEveningCleanup(state,r,base,t),t,this.reducedMotion);
    if(!comedy||p.zone!=='room'||p.moving)return p;
    return {...p,x:p.x+comedy.dx,y:p.y+comedy.dy,direction:comedy.direction};
  }
  drawInteriorResident(state,r,t) {
    const p=this.interiorResidentPosition(state,r,t);
    if(p.visible===false||p.zone==='away'||p.zone==='street'||p.zone==='stairs')return;
    // A corridor must never be projected onto a room's painted floor.
    if(actTwoObservationFrame(state)&&p.zone!=='room')return;
    const base=exteriorRoomBounds(p.room||r.room), b=roomBounds(p.room||r.room,this.focusRoom);if(!b)return;
    const ctx=this.ctx,x=b.x+(p.x-base.x)/base.w*b.w,y=p.zone==='hall'?b.y+b.h+16:b.y+(p.y-base.y)/base.h*b.h;
    const tv=r.type==='cat'&&p.zone==='room'&&p.room===101&&!p.moving?this.mokuTV:null;
    const tvX=b.x+b.w*.705;
    if(this.focus && p.zone==='room' && r.room===state.selected)this.followCharacterX=tv?(x+tvX)*.5:x;
    const height=this.focus?(p.height||OBSERVATION_CHARACTER_SIZE.interior):OBSERVATION_CHARACTER_SIZE.overview,baseHeight=CHARACTER_ART[r.type]?.image?44:26,scale=height/baseHeight;
    let comedy=p.zone==='room'?observationComedy(state,r,{reduced:this.reducedMotion}):null;
    const phoneBeat=state.actOne?.observation?.current;
    if(comedy?.id==='phone-search'&&!phoneBeat)comedy={...comedy,reaction:null};
    else if(comedy?.id==='phone-search'&&phoneBeat?.index===2&&!this.reducedMotion){
      const settle=(phoneBeat.elapsed||0)-PHONE_SEARCH_WALK_SECONDS, reveal=settle-PHONE_REVEAL_BEAT_SECONDS;
      const lean=p.moving?0:.028*(mokuEase(settle/PHONE_REVEAL_BEAT_SECONDS)-mokuEase(reveal/.28))*(p.direction||1);
      comedy={...comedy,reaction:p.moving||reveal<0?null:comedy.reaction,elapsed:Math.max(0,reveal),rotate:comedy.rotate+lean};
    }
    const u=height/128, action=p.moving?'outing':p.action||comedy?.action||r.action;
    const sleeping=action==='sleep'&&!p.moving&&p.zone==='room';
    const preferred=!p.moving&&(p.pose||comedy?.pose);
    const pose=preferred&&CHARACTER_ART[r.type]?.poses?.[preferred]?.image?preferred:resolvePose(r.type,action,p.moving,t,state.hour);
    const motion=spriteMotion(action,p.moving,r.needs,this.reducedMotion?0:t,pose);
    const grounded=r.type==='cat'&&p.zone==='room';
    let pivot=0,direction=p.direction;
    if(grounded){
      // Keep the pose's proportions intact. Weight shifts are rigid moves, not squash.
      motion.sy=1;
      if(tv){
        direction=x<=tvX?1:-1;
        pivot=-height*.26;
        motion.dx=tv.tap*2.25*direction;
        motion.rotate=tv.tap*.051*direction;
        motion.tint=tv.on?'@tv:right:'+tv.tint:null;
      }else if(action==='clean'&&!p.moving){
        const sweep=mokuSweep(t,this.reducedMotion);
        pivot=-height*.20;
        motion.dx=sweep.push*(direction||1);
        motion.rotate=sweep.angle*(direction||1);
      }
    }
    if(comedy&&!p.moving)motion.rotate=(motion.rotate||0)+comedy.rotate;
    motion.rotate=(motion.rotate||0)+(p.rotate||0);
    if(this.storyDepth?.spec.room===r.room&&p.zone==='room'&&!p.moving&&!sleeping&&!this.speaking.has(r.type)){
      const delayed=this.storyLife.current(r.room)?.wiggle||0;
      motion.rotate+=delayed*.031;
    }
    const fy=y+(p.dy||0)*u+(p.moving&&!grounded&&!this.reducedMotion?Math.sin(t*11)*2:0);
    this.recordObservationAnchor(r.type,x+motion.dx*u,fy,height,motion.rotate,motion.sy,sleeping,direction);
    ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h+27);ctx.clip();
    if(p.zone!=='room'||!drawHD2DContact(ctx,this.storyDepth,p.room||r.room,x,y,height,sleeping||!!p.seat||!!tv))
      rect(ctx,x-height*(pose==='sleep'?.26:.18),y+3,height*(pose==='sleep'?.52:.36),5,'#23302255');
    if(p.seat){
      // Seat the crossed-leg pose on a stool rather than suspending it in mid-air.
      const sx=x-5*u;ctx.fillStyle='#805739';ctx.fillRect(sx-20*u,y-39*u,5*u,39*u);ctx.fillRect(sx+15*u,y-39*u,5*u,39*u);
      ctx.fillStyle='#ad7952';ctx.fillRect(sx-23*u,y-42*u,46*u,8*u);
      ctx.fillStyle='#dfbca8';ctx.beginPath();ctx.ellipse(sx,y-42*u,25*u,6*u,0,0,Math.PI*2);ctx.fill();
    }
    if(sleeping&&pose!=='sleep'){
      // 寝姿の差分がないキャラは、従来どおり立ち絵を倒して表現
      ctx.save();ctx.translate(x-12,y-2);ctx.rotate(-Math.PI/2);ctx.scale(motion.sy,1);drawSprite(ctx,r.type,0,0,t,'sleep',scale*.72);ctx.restore();
    } else {
      ctx.save();ctx.translate(x+motion.dx*u,fy+pivot);if(motion.rotate)ctx.rotate(motion.rotate);ctx.translate(0,-pivot);ctx.scale(1,motion.sy);
      drawSprite(ctx,r.type,0,0,t,action,scale,direction,{pose,tint:motion.tint,...this.miniReaction(r.type,t,r),stillPose:grounded,poseLocked:p.lockPose||!!tv||!!comedy&&!comedy.conversation});ctx.restore();
    }
    const tip=CHARACTER_ART[r.type]?.image?CHARACTER_ART[r.type].smokeTip?.[pose]:[72,-50];
    drawCharacterEffects(ctx,{type:r.type,x:x+motion.dx*u,y:fy,u,dir:p.direction,t,action,pose,moving:p.moving,needs:r.needs,trash:p.zone==='room'?r.trash:0,seed:r.room%7,speaking:this.speaking?.has(r.type)||!!comedy?.reaction,tip,bakedSmoke:r.type==='cat'&&!!CHARACTER_ART.cat.image,reduced:this.reducedMotion});
    drawObservationComedy(ctx,comedy,x,fy,u,{reduced:this.reducedMotion});
    if(['stream','sell','gamble','shop','collect'].includes(r.action)&&!p.moving&&!this.speaking?.has(r.type)){ctx.fillStyle='#efe3c3';ctx.font=`${this.focus?32:20}px monospace`;ctx.fillText(ACTIONS[r.action].icon,x+height*.15,y-height);}
    ctx.restore();
  }
  drawInteriorManager(state,t){
    const p=actTwoObservationPosition(state,'manager',{reduced:this.reducedMotion});
    if(!p||p.visible===false||p.zone!=='room')return;
    const b=roomBounds(p.room,this.focusRoom),base=exteriorRoomBounds(p.room);if(!b)return;
    const height=this.focus?(p.height||OBSERVATION_CHARACTER_SIZE.interior):OBSERVATION_CHARACTER_SIZE.overview,u=height/128;
    const x=b.x+(p.x-base.x)/base.w*b.w,y=b.y+(p.y-base.y)/base.h*b.h;
    const pose=p.moving?managerFrame(p,t,true,p.walkDistance):p.pose;
    this.recordObservationAnchor('manager',x,y+(p.dy||0)*u,height,p.rotate,1,false,p.direction);
    const ctx=this.ctx;ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h+27);ctx.clip();
    rect(ctx,x-height*.18,y+3,height*.36,5,'#23302255');
    drawSprite(ctx,'manager',x,y+(p.dy||0)*u,t,p.moving?'outing':'idle',height/44,p.direction,{pose,rotate:p.rotate||0,...this.miniReaction('manager',t),poseLocked:true});ctx.restore();
  }
  drawRoom(room,r,t,darkness) {
    const ctx = this.ctx, b = exteriorRoomBounds(room), {x,y,w,h} = b;
    const type = r?.type;
    const awake = r && (r.action !== 'sleep'||(type==='cat'&&!!this.mokuTV));
    const hasStoryDepth=this.storyDepth?.spec.room===room;
    if(this.storyHD2DTarget===room&&!hasStoryDepth){
      rect(ctx,x,y,w,h,'#211922');
      const missing=hdRemote.get(roomDepthSpec(type,room)?.plate);
      ctx.fillStyle='#fff0df';ctx.textAlign='center';ctx.font='5px sans-serif';
      ctx.fillText(missing?.complete&&!missing.naturalWidth?'HD2Dを読み込めませんでした':'HD2Dの部屋を読み込み中…',x+w/2,y+h/2);ctx.textAlign='left';
      return;
    }
    if (hasStoryDepth||ROOM_ART[type]?.image) {
      ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      const storyDepth=this.storyDepth?.spec.room===room?this.storyDepth:null;
      if(storyDepth){drawDepthPlate(ctx,storyDepth.plate,x,y,w,h,storyDepth.shift,storyDepth.reduced);if(storyDepth.spec.room===102)drawLunaDayWindow(ctx,storyDepth,{x,y,w,h});}
      else ctx.drawImage(ROOM_ART[type].image,x,y,w,h);
      ctx.restore();
      // The painted screen stays dark until this resident is actually watching.
      const paintedMokuTV=type==='cat'&&room===101;
      if (!storyDepth&&!paintedMokuTV&&awake&&['tv','stream'].includes(r.action)) {
        const [sx,sy,sw,sh]=ROOM_LAYOUTS[type]?.screen||[114,54,22,18];
        rect(ctx,x+sx,y+sy,sw,sh,Math.sin(t*3)>0?'#a5b9b8':'#596a79');
      }
      // The illustrated floor already includes the scene's litter.
      if(storyDepth?.night||storyDepth?.spec.room===102){/* Night lighting is already painted into the approved backdrop. */}
      else if (!awake) rect(ctx, x, y, w, h, 'rgba(22,35,45,.45)');
      else if (darkness > 0) rect(ctx, x, y, w, h, `rgba(16,27,49,${darkness})`);
      else {
        const gradient = ctx.createRadialGradient(x+w/2, y+15, 0, x+w/2, y+15, 130);
        gradient.addColorStop(0, '#ffe8a320'); gradient.addColorStop(1, '#ffb45000');
        ctx.fillStyle = gradient; ctx.fillRect(x, y, w, h);
      }
      // A lit CRT emits light; do not darken it twice with the room overlay.
      if(storyDepth){
        const b={x,y,w,h};drawRoomAtmosphere(ctx,storyDepth,b,darkness);
        drawHD2DSceneryProp(ctx,storyDepth.sofa,b,[.622,.576,.282,.307],storyDepth.shift*.65,darkness);
        if(storyDepth.prop){drawStickerLight(ctx,storyDepth,b);drawRoomSticker(ctx,storyDepth,b);}
      }else if(paintedMokuTV&&this.mokuTV)drawMokuTV(ctx,x,y,w,h,this.mokuTV);
      if(!storyDepth?.table)this.storyLife?.draw(ctx,room,{x,y,w,h},storyDepth?.shift??0);
      rect(ctx, x, y, w, 2, '#e6d6bd'); rect(ctx, x, y, 2, h, '#19111e'); rect(ctx, x+w-2, y, 2, h, '#19111e');
      return;
    }
    const palettes = { cat:['#827452','#a18b5e','#b39e6b'],rabbit:['#987573','#b9957c','#c3a68b'],fox:['#736555','#9b8061','#b59871'],wolf:['#596575','#7a7a77','#9f9279'],bear:['#7e7555','#a18b5f','#b69b6d'],mouse:['#697359','#8c8962','#a3a16e'],tanuki:['#82735e','#9c8062','#b49b75'] };
    const p = palettes[type] || ['#444a42','#62664f','#6f7256'];
    rect(ctx,x-3,y-3,w+6,h+6,'#17111d');rect(ctx,x,y,w,h,p[0]);
    rect(ctx,x+3,y+3,w-6,73,p[1]);
    for(let i=0;i<34;i++){const px=x+4+Math.floor(noise(i,room,1)*(w-10));const py=y+5+Math.floor(noise(i,room,2)*65);rect(ctx,px,py,1,2,p[0]);}
    rect(ctx,x+2,y+3,4,74,'#73684c');rect(ctx,x+w-7,y+3,4,75,'#544f40');
    rect(ctx,x+4,y+73,w-8,3,'#4c4d3c');rect(ctx,x+3,y+76,w-6,h-80,p[2]);
    for(let k=0;k<5;k++){rect(ctx,x+4,y+80+k*7,w-8,1,'#7d735566');for(let j=0;j<5;j++)rect(ctx,x+13+j*37+(k%2)*18,y+76+k*7,1,7,'#7d735544');}
    // Window with a tiny view of the same neighborhood.
    rect(ctx,x+60,y+13,38,38,'#464b43');rect(ctx,x+63,y+16,32,30,darkness>.2?'#41495a':'#b59c81');rect(ctx,x+64,y+33,11,12,'#777c72');rect(ctx,x+81,y+27,13,18,'#697071');rect(ctx,x+77,y+16,2,30,'#504c3d');rect(ctx,x+62,y+46,35,3,'#b1a27b');
    rect(ctx,x+56,y+12,7,39,type==='rabbit'?'#ad7b78':'#858167');rect(ctx,x+95,y+12,6,39,type==='rabbit'?'#ad7b78':'#858167');
    // Bed, mattress and rumpled blanket.
    rect(ctx,x+10,y+76,40,20,'#494d3f');rect(ctx,x+12,y+73,37,16,'#dad0a1');rect(ctx,x+12,y+80,29,11,type==='wolf'?'#686c88':'#76806a');rect(ctx,x+14,y+74,10,6,'#ded5b4');rect(ctx,x+11,y+92,3,6,'#393f35');rect(ctx,x+44,y+92,3,6,'#393f35');
    // Fridge and stickers.
    rect(ctx,x+w-27,y+38,19,42,'#464c42');rect(ctx,x+w-26,y+37,17,39,'#b0b19b');rect(ctx,x+w-25,y+38,14,13,'#c4c1a7');rect(ctx,x+w-25,y+53,14,22,'#b9b9a2');rect(ctx,x+w-23,y+46,2,4,'#535c4a');rect(ctx,x+w-23,y+57,2,6,'#535c4a');rect(ctx,x+w-18,y+60,4,4,'#b78e68');
    // TV stand and screen, flickering while being watched.
    rect(ctx,x+111,y+78,25,14,'#53513e');rect(ctx,x+114,y+56,22,20,'#343b33');rect(ctx,x+116,y+58,18,14,awake&&['tv','stream'].includes(r.action)?(Math.sin(t*3)>0?'#8bb4a4':'#9ca9b0'):'#505b4e');rect(ctx,x+121,y+76,7,2,'#b1a579');rect(ctx,x+116,y+90,2,7,'#3e4336');rect(ctx,x+132,y+90,2,7,'#3e4336');
    if(type==='wolf'){rect(ctx,x+109,y+48,4,6,'#4f515f');rect(ctx,x+135,y+60,2,14,'#343f3b');rect(ctx,x+138,y+58,3,4,'#b38b82');}
    // Low table, can, ashtray and a perpetually unfinished meal.
    rect(ctx,x+66,y+87,33,4,'#c0a477');rect(ctx,x+68,y+91,3,8,'#62533d');rect(ctx,x+94,y+91,3,8,'#62533d');rect(ctx,x+74,y+83,5,4,'#879777');rect(ctx,x+86,y+85,7,2,'#d2c7a1');
    if(type==='cat'){rect(ctx,x+82,y+82,4,3,'#5e6454');rect(ctx,x+84,y+80,3,1,'#d3be93');}
    if(type==='fox'){rect(ctx,x+74,y+76,5,9,'#2c3034');rect(ctx,x+75,y+77,3,2,'#d6b15a');rect(ctx,x+82,y+78,5,8,'#3a342f');rect(ctx,x+83,y+79,3,1,'#c9a15a');}
    if(type==='rabbit'){rect(ctx,x+7,y+27,24,27,'#4a483e');rect(ctx,x+9,y+29,20,23,'#b7aca0');rect(ctx,x+12,y+31,12,18,'#8b8382');}
    if(type==='bear'){rect(ctx,x+100,y+86,8,6,'#a2663f');rect(ctx,x+101,y+84,6,3,'#d6b96e');}
    if(r){const count=Math.floor(r.trash/6);for(let i=0;i<count;i++){const gx=x+12+Math.floor(noise(i,room,7)*(w-30));const gy=y+86+Math.floor(noise(i,room,8)*17);const col=['#9d8b63','#787e61','#b29b6d','#b28c76'][i%4];rect(ctx,gx,gy,5+i%4,3+i%3,col);rect(ctx,gx+1,gy-1,3,1,'#c6b38a');}if(type==='mouse'){for(let i=0;i<Math.floor(r.trash/12);i++){rect(ctx,x+5+(i%3)*9,y+66-Math.floor(i/3)*8,9,8,'#927849');rect(ctx,x+9+(i%3)*9,y+66-Math.floor(i/3)*8,1,8,'#b09968');}}}
    // Warm room light, with cooler unoccupied rooms.
    if(awake){const gradient=ctx.createRadialGradient(x+w/2,y+15,0,x+w/2,y+15,130);gradient.addColorStop(0,'#ffe8a320');gradient.addColorStop(1,'#ffb45000');ctx.fillStyle=gradient;ctx.fillRect(x,y,w,h);rect(ctx,x+w/2-10,y+5,20,3,'#f4da91');}
    else rect(ctx,x,y,w,h,r?'rgba(22,35,45,.45)':'rgba(20,29,29,.52)');
    rect(ctx,x,y,w,3,'#b39a6d');rect(ctx,x,y,3,h,'#4b4d3d');rect(ctx,x+w-3,y,3,h,'#4b4d3d');
    if(!r){ctx.font='9px "Yu Gothic UI",sans-serif';ctx.fillStyle='#c4b78c';ctx.textAlign='center';ctx.fillText('空 室',x+w/2,y+69);ctx.textAlign='left';}
  }
  projectExterior(x, y, selectedPos) {
    const cam = this.exteriorCamera(selectedPos), Z = 1.2 * cam.zoom, S = WORLD_WIDTH / 1200;
    return { x: (x - cam.ox) * Z * S, y: (y - cam.oy) * Z * S };
  }
  // 外観スプライトの身長は80。吹き出しは内装と同じく、その86%上（頭）へ付ける。
  speechAnchor(state, type) {
    const directed=actTwoObservationPosition(state,type,{reduced:this.reducedMotion});
    if(directed&&this.view==='interior'&&directed.zone!=='room'){
      return {x:WORLD_WIDTH*.60,y:WORLD_HEIGHT*.32,tail:false,source:directed.zone==='hall'?'廊下から':'外から'};
    }
    if(directed?.zone==='room'&&type==='manager'&&this.view==='interior'){
      const b=roomBounds(directed.room,this.focusRoom),base=exteriorRoomBounds(directed.room),S=WORLD_WIDTH/1200;
      if(b)return {x:(b.x+(directed.x-base.x)/base.w*b.w)*S,y:(b.y+(directed.y-base.y)/base.h*b.h-(this.focus?(directed.height||OBSERVATION_CHARACTER_SIZE.interior):OBSERVATION_CHARACTER_SIZE.overview)*.86)*S,tail:true,source:''};
    }
    const resident = state.residents.find(person => person.type === type);
    if (!resident) {
      if(type!=='manager'||this.view!=='exterior'||!this.managerPosition)return null;
      const selected=state.residents.find(r=>r.room===state.selected),p=selected?actTwoObservationPosition(state,selected.type,{reduced:this.reducedMotion})||sampleJourney(selected,state.hour,ACTIONS[selected.action].place):null;
      return {...this.projectExterior(this.managerPosition.x,exteriorFeet(this.managerPosition).y-OBSERVATION_CHARACTER_SIZE.exterior*.86,p),tail:true,source:''};
    }
    const selected = state.residents.find(person => person.room === state.selected);
    const selectedPos = selected ? actTwoObservationPosition(state,selected.type,{reduced:this.reducedMotion})||sampleJourney(selected, state.hour, ACTIONS[selected.action].place) : null;
    const p = this.view==='interior'?this.interiorResidentPosition(state,resident):actTwoObservationPosition(state,resident.type,{reduced:this.reducedMotion})||sampleJourney(resident, state.hour, ACTIONS[resident.action].place);
    const S = WORLD_WIDTH / 1200;
    const absent = p.zone === 'away' || p.zone === 'street' || p.zone === 'stairs';
    if (this.view === 'exterior') {
      if (p.zone === 'room') {
        const room = p.room || resident.room;
        const b = exteriorRoomBounds(room);
        const at = this.projectExterior(b.x + 113, (room >= 200 ? 300 : 440) - 28, selectedPos);
        const visible = at.x >= 0 && at.x <= WORLD_WIDTH && at.y >= 0 && at.y <= WORLD_HEIGHT;
        return { ...at, tail: false, source: `${resident.room}号室の声` };
      }
      if (p.zone === 'away' || p.x < -45 || p.x > 1045) {
        const side = p.x < 500 ? -1 : 1;
        const at = this.projectExterior(side < 0 ? 0 : 1000, p.y - OBSERVATION_CHARACTER_SIZE.exterior * 0.86, selectedPos);
        return { x: side < 0 ? 72 : WORLD_WIDTH - 72, y: at.y, tail: true, source: '外出中の声' };
      }
      return { ...this.projectExterior(p.x, exteriorFeet(p).y - OBSERVATION_CHARACTER_SIZE.exterior * ((CHARACTER_ART[type]?.displayHeight||44)/44) * 0.86, selectedPos), tail: true, source: '' };
    }
    if (!absent) {
      const b = roomBounds(p.room || resident.room, this.focusRoom);
      if (!b) return { x: 1510, y: 230, tail: false, source: p.zone === 'hall' ? '廊下の声' : `${resident.room}号室の声` };
      const base = exteriorRoomBounds(p.room || resident.room);
      const x = b.x + (p.x - base.x) / base.w * b.w;
      const feet = p.zone === 'hall' ? b.y + b.h + 16 : b.y + (p.y - base.y) / base.h * b.h;
      const height = (this.focus ? (p.height||OBSERVATION_CHARACTER_SIZE.interior) : OBSERVATION_CHARACTER_SIZE.overview) * ((CHARACTER_ART[type]?.displayHeight||44)/44);
      return { x: x * S, y: (feet - height * 0.86) * S, tail: true, source: '' };
    }
    const source = p.zone === 'stairs' ? '階段の声' : p.zone === 'street' ? '道の声' : '外出中の声';
    const b = roomBounds(resident.room, this.focusRoom);
    if (!b) return { x: 1510, y: 230, tail: false, source };
    return { x: (b.x + b.w * 0.5) * S, y: (b.y + b.h * 0.4) * S, tail: false, source };
  }
  recordObservationAnchor(type,x,y,height,rotate=0,stretch=1,sleeping=false,direction=1){
    const S=WORLD_WIDTH/1200,ey=height*1.01*(stretch||1);
    const ax=sleeping?x+(direction||1)*height*.24:x+Math.sin(rotate||0)*ey;
    const ay=sleeping?y-height*.32:y-Math.cos(rotate||0)*ey;
    (this.observationAnchors||={})[type]={x:ax*S,y:ay*S,tail:true,source:'',
      radius:height*(sleeping?.27:.255)*S,faceH:height*.34*S,bodyH:height*1.01*S};
  }
}

// Draw the observation dialogue in CSS pixels, after the camera has settled.
// Story, voice playback and portrait conversation windows never use this UI.
const obClamp=(v,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),v));
const obArea=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
const obBox=(x,y,w,h)=>({x,y,w,h});
const obGap=(view)=>obClamp(Math.min(view.w,view.h)*.075+8,27,42);
const obDistance=(a,b)=>Math.hypot(Math.max(0,b.x-a.x-a.w,a.x-b.x-b.w),Math.max(0,b.y-a.y-a.h,a.y-b.y-b.h));
export function chooseObservationCard(anchor,w,h,view,avoid,portrait,preferred){
 const pad=view.w<=440?12:16,g=anchor.tail?obGap(view):12;
 const x=anchor.x,y=anchor.y,radius=anchor.radius||16,face=anchor.faceH||22;
 const actor=anchor.tail?obBox(x-radius,y-4,radius*2,Math.max(face,anchor.bodyH||face)+4):null;
 const sideY=y+face*.28-h*.39,topY=y-g-h-4;
 const options=anchor.tail?[
  ['above',x-w*.5,topY,0],['left',x-radius-g-w,sideY,portrait?6:4],['right',x+radius+g,sideY,portrait?6:4],
  ['above-left',x-w*.82,topY,4],['above-right',x-w*.18,topY,4],['low-left',x-radius-g-w,y+face*.35,20],
  ['low-right',x+radius+g,y+face*.35,20],['below',x-w*.5,actor.y+actor.h+g,26]
 ]:[['away',x-w*.76,y-h*.47,0],['away-right',x-w*.16,y-h*.47,10],['away-above',x-w*.6,y-h-16,12],['away-below',x-w*.58,y+11,5],['away-center',(view.w-w)/2,y-8,17]];
 for(const [j,dy] of [pad,(view.h-h)*.5,view.h-h-pad].entries()){
  for(const [i,dx] of [pad,(view.w-w)*.5,view.w-w-pad].entries())options.push(['edge-'+j+'-'+i,dx,dy,28]);
 }
 let best=null;
 const assess=([mode,rawX,rawY,bias])=>{
  const left=obClamp(rawX,pad,view.w-pad-w),top=obClamp(rawY,pad,view.h-pad-h),r=obBox(left,top,w,h);
  let collision=0,soft=0;
  for(const a of avoid){const area=obArea(r,a)*(a.cost??1);if(a.critical)collision+=area;else soft+=area;}
  if(actor)collision+=obArea(r,actor)*8;
  const dist=actor?obDistance(r,actor):obDistance(r,obBox(x,y,0,0)),tight=actor&&dist<g-2;
  const score=soft+dist*.4+(tight?(g-dist)*11:0)+Math.hypot(left-rawX,top-rawY)*.9+bias+(preferred&&mode!==preferred?12:0);
  const tier=collision>0?2:tight?1:0;
  if(!best||tier<best.tier||(tier===best.tier&&(collision<best.collision||(collision===best.collision&&score<best.score))))best={...r,mode,score,tier,collision};
 };
 options.forEach(assess);
 if(best.tier>0){
  for(const [j,a] of avoid.entries()){
   if(!a.critical)continue;
   [a.y-h-8,a.y+a.h+8].forEach((oy,s)=>{
    if(oy<pad||oy+h>view.h-pad)return;
    [pad,x-w/2,view.w-w-pad].forEach((ox,i)=>assess(['loose-'+j+'-'+s+'-'+i,ox,oy,34]));
   });
  }
 }
 return best;
}
function obTailCrosses(a,b,r){
 let enter=0,exit=1;
 for(const k of ['x','y']){
  const end=r[k]+(k==='x'?r.w:r.h),delta=b[k]-a[k];
  if(Math.abs(delta)<.001){if(a[k]<r[k]||a[k]>end)return false;continue;}
  const u=(r[k]-a[k])/delta,v=(end-a[k])/delta;
  enter=Math.max(enter,Math.min(u,v));exit=Math.min(exit,Math.max(u,v));if(enter>exit)return false;
 }
 return true;
}
export function observationTail(card,p,avoid){
 const {x,y,w,h}=card,t={x:p.x,y:p.y};let a,b,mid;
 if(t.y>=y+h){mid={x:obClamp(t.x,x+12,x+w-12),y:y+h-1};a=[mid.x-5,mid.y];b=[mid.x+5,mid.y];}
 else if(t.y<=y){mid={x:obClamp(t.x,x+12,x+w-12),y:y+1};a=[mid.x+5,mid.y];b=[mid.x-5,mid.y];}
 else if(t.x<x){mid={x:x+1,y:obClamp(t.y,y+12,y+h-12)};a=[mid.x,mid.y+5];b=[mid.x,mid.y-5];}
 else if(t.x>x+w){mid={x:x+w-1,y:obClamp(t.y,y+12,y+h-12)};a=[mid.x,mid.y-5];b=[mid.x,mid.y+5];}
 else return '';
 const headY=p.y+(p.faceH||22)/2,vx=p.x-mid.x,vy=headY-mid.y,d=Math.hypot(vx,vy);
 if(d<1)return '';
 const ux=vx/d,uy=vy/d;
 const headEdge=Math.min((p.radius||16)/Math.max(.001,Math.abs(ux)),((p.faceH||22)/2)/Math.max(.001,Math.abs(uy)));
 const length=d-headEdge-10;
 if(length<7||length>72)return '';
 const tip={x:mid.x+ux*length,y:mid.y+uy*length};
 if(avoid.some(r=>r.critical&&obTailCrosses(mid,tip,r)))return '';
 return 'M '+a.join(' ')+' Q '+((a[0]+tip.x)*.5)+' '+((a[1]+tip.y)*.5)+' '+tip.x+' '+tip.y+' Q '+((b[0]+tip.x)*.52)+' '+((b[1]+tip.y)*.52)+' '+b.join(' ')+' Z';
}
const obNS='http://www.w3.org/2000/svg';
export class ObservationBubbles {
 constructor(root,canvas){
   this.root=root;this.canvas=canvas;this.nodes=[];this.key='';this.drawKey='';
   if(document.fonts)document.fonts.ready.then(()=>{this.drawKey='';});
   this.svg=document.createElementNS(obNS,'svg');
   this.svg.setAttribute('aria-hidden','true');root.append(this.svg);
   this.guards=[...document.querySelectorAll('.masthead,.scene-caption,.camera-toggle,.playback,#story-room-life,#story-hd2d-label,.act-objective,#continue-observation,#scene-notice,#request-notice,.camera-bar,.room-strip,.observation-options')];
 }
 reset(){
  if(this.root.hidden)return;
  this.root.hidden=true;this.key='';this.drawKey='';
 }
 render(state,renderer,active){
  if(!active||!renderer.bubbles?.length){this.reset();return;}
  const area=this.root.parentElement.getBoundingClientRect(),canvas=this.canvas.getBoundingClientRect();
  if(!area.width||!area.height||!canvas.width||!canvas.height){this.reset();return;}
  const view={w:area.width,h:area.height}, portrait=view.w<=700&&view.h>view.w;
  const sx=canvas.width/WORLD_WIDTH,sy=canvas.height/WORLD_HEIGHT;
  const originX=canvas.left-area.left,originY=canvas.top-area.top;
  const world=renderer.observationAnchors||{};
  const fromWorld=(p)=>({x:originX+p.x*sx,y:originY+p.y*sy,radius:(p.radius||30)*sx,
                         faceH:(p.faceH||52)*sy,bodyH:(p.bodyH||160)*sy});
  const onScreen=(p)=>p.x>=8&&p.x<=view.w-8&&p.y>=7&&p.y<=view.h-7;
  const lines=renderer.bubbles.filter(b=>typeof b.text==='string'&&b.text.length).slice(0,3).map(line=>{
   const actual=world[line.speaker];
   const original=actual||renderer.speechAnchor(state,line.speaker);
   const p=original?fromWorld(original):{x:view.w*.74,y:view.h*(portrait?.36:.44)};
   // A voice behind a wall or beyond the crop must not point at whoever is on screen.
   const tail=!!original?.tail&&!original?.source&&onScreen(p);
   const r=state.residents.find(q=>q.type===line.speaker);
   return {line,p:tail?{...p,tail:true}:{...p,tail:false,x:obClamp(p.x,30,view.w-30),
      y:portrait?obClamp(p.y,view.h*.32,view.h*.54):obClamp(p.y,64,view.h*.78)},
     source:tail?'':original?.source||(line.speaker==='manager'&&renderer.view==='interior'?'部屋の外から':r?roomVoice(r.room):'画面の外から')};
  });
  if(!lines.length){this.reset();return;}
  this.root.hidden=false;
  const key=JSON.stringify(lines.map(({line,source})=>[line.speaker,line.name,line.text,source,!!line.innerVoice,!!line.memoryVoice]));
  if(key!==this.key){
   this.nodes.forEach(n=>{n.card.remove();n.tail.remove();});this.nodes=[];
   this.key=key;this.drawKey='';
   for(const {line,source} of lines){
    const card=document.createElement('article');card.className='ob-speech';
    card.dataset.speaker=line.speaker||'narrator';card.dataset.source=source;card.dataset.voice=source?'offstage':'onscreen';
    const [light,dark]=speakerColors(line);
    card.style.setProperty('--ob-light',light);card.style.setProperty('--ob-ink',dark);
    const top=document.createElement('div');top.className='ob-name-line';
    const name=document.createElement('b');name.className='ob-name';name.textContent=line.name||'記録';
    top.append(name);
    if(source){const zone=document.createElement('span');zone.className='ob-source';zone.textContent=source;top.append(zone);}
    const text=document.createElement('p');text.textContent=line.text;
    card.append(top,text);
    const tail=document.createElementNS(obNS,'path');tail.setAttribute('class','ob-tail');this.svg.append(tail);
    this.root.append(card);this.nodes.push({card,tail,mode:null});
   }
  }
  const layoutKey=[Math.round(view.w),Math.round(view.h),portrait?'p':'l'].join(':');
  if(this.drawKey!==layoutKey){
   for(let i=0;i<this.nodes.length;i++){
    const node=this.nodes[i],long=Array.from(lines[i].line.text).length;
    const min=Math.min(view.w-24,portrait?158:163);
    const max=Math.max(min,Math.min(view.w-24,portrait?Math.floor(view.w*.79):view.w<=640?252:330));
    node.card.style.width=obClamp(113+long*(long>28?5.7:4.35),min,max)+'px';
    node.w=node.card.offsetWidth;node.h=node.card.offsetHeight;
   }
   this.drawKey=layoutKey;
  }
  const obstacles=[];
  for(const e of this.guards){
   const r=e.getBoundingClientRect();if(!r.width||!r.height||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
   obstacles.push({...obBox(r.left-area.left-5,r.top-area.top-5,r.width+10,r.height+10),cost:3.5,critical:true});
  }
  for(const a of Object.values(world)){
   const p=fromWorld(a);if(!onScreen(p))continue;
   obstacles.push({...obBox(p.x-p.radius-5,p.y-5,2*p.radius+10,p.faceH+5),cost:5.3,critical:true});
   obstacles.push({...obBox(p.x-p.radius,p.y+p.faceH,2*p.radius,Math.max(0,p.bodyH-p.faceH)),cost:2.5,critical:true});
  }
  for(let i=0;i<lines.length;i++){
   const p=lines[i].p,n=this.nodes[i];
   const card=chooseObservationCard(p,n.w,n.h,view,obstacles,portrait,n.mode);n.mode=card.mode;
   n.card.style.transform='translate3d('+Math.round(card.x)+'px,'+Math.round(card.y)+'px,0)';
   n.card.dataset.anchor=p.tail?'speaker':'offstage';
   if(p.tail){
    n.card.dataset.anchorX=Math.round(p.x);n.card.dataset.anchorY=Math.round(p.y);
    const d=observationTail(card,p,obstacles);
    if(d){n.tail.removeAttribute('display');n.tail.setAttribute('d',d);}
    else n.tail.setAttribute('display','none');
   }else{n.tail.setAttribute('display','none');delete n.card.dataset.anchorX;delete n.card.dataset.anchorY;}
   obstacles.push({...card,cost:6,critical:true});
  }
 }
}
function roomVoice(room){return room+'号室から';}

export function wrapSpeechText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  const noStart = '、。，．！？!?：；)]）】』」〉》…ー';
  const noEnd = '([（【『「〈《';
  for (const glyph of text) {
    if (glyph === '\n') { lines.push(line); line = ''; continue; }
    const next = line + glyph;
    if (line && ctx.measureText(next).width > maxWidth && !noStart.includes(glyph)) {
      const last = Array.from(line).at(-1);
      if (noEnd.includes(last) && line.length > 1) { lines.push(line.slice(0, -last.length)); line = last + glyph; }
      else { lines.push(line); line = glyph; }
    }
    else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}
