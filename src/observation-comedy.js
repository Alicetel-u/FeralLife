// Short visual punchlines tied to the existing voiced observation lines.
// No RNG, timers, input, gameplay changes, or new save fields.
const gagClamp=n=>Math.max(0,Math.min(1,n));
const gagEase=n=>{n=gagClamp(n);return n*n*(3-2*n);};
const gagMix=(a,b,p)=>a+(b-a)*gagEase(p);
export const OBSERVATION_GAGS=['seat','ash-sign','phone-search','tv-late','before-dinner','blanket','wake-up','last-morning'];
export function observationComedy(state,resident,{reduced=false}={}){
 const act=state.actOne,o=act?.observation;
 if(!act?.started||act.status!=='playing'||act.pending||act.rewindIntroPending||act.prologuePending||!o)return null;
 let c=o.current;
 // Let a punchline settle during the existing inter-scene pause.
 if(!c&&o.gap>0&&o.done?.length)c={id:o.done.at(-1),index:99,elapsed:3};
 if(!c&&resident.type==='cat'&&resident.lifeBeat===17&&o.done?.includes('seat'))c={id:'seat',index:4,elapsed:3};
 if(!c&&resident.type==='cat'&&resident.lifeBeat===55&&o.done?.includes('wake-up'))c={id:'wake-up',index:1,elapsed:3};

 if(!c||!OBSERVATION_GAGS.includes(c.id))return null;
 const i=c.index||0,e=Math.max(0,c.elapsed||0),p=reduced?1:gagEase(e/.65),late=reduced?1:gagEase((e-.45)/.65);
 const d={id:c.id,action:'idle',pose:'stand',dx:0,dy:0,rotate:0,direction:1,props:[],reaction:null,elapsed:0};
 const prop=(kind,x,y=0,extra={})=>d.props.push({kind,x,y,...extra});
 const cat=resident.type==='cat',luna=resident.type==='hostess';
 switch(c.id){
 case 'seat':
  if(!cat)return null;
  d.pose=i>=4?'sit':i===2?'stand':'clean';d.action=i>=4?'idle':i===2?'idle':'clean';
  d.dx=i===1?gagMix(0,-14,p):i===2?-14:i===3?gagMix(-14,10,p):i>=4?10:0;
  d.direction=i===1?-1:1;d.rotate=reduced?0:i===1||i===3?-.045*Math.sin(p*Math.PI):0;
  prop('can',i===0?-17:i===1?gagMix(-17,-43,late):-43,0,{angle:i===1?late*4.7:i>1?4.7:0});
  prop('can',i<3?20:i===3?gagMix(20,46,late):46,0,{angle:i===3?late*4.7:i>3?4.7:0});
  if(i===2)d.reaction='discover';if(i>=4)d.reaction='proud';break;
 case 'ash-sign':
  if(!cat)return null;
  d.pose=i===0?'stand':'chat';d.action='idle';
  prop('ashtray',25,-30);
  if(i===1){d.rotate=reduced?0:-.07*Math.sin(p*Math.PI);for(let n=0;n<4;n++)prop('stub',25+(n-1.5)*12*late,-30+30*late,{angle:late*(n-1)});d.reaction=late>.5?'oops':null;}
  if(i>=2)d.reaction='call';break;
 case 'phone-search':
  if(!cat)return null;
  // The phone was in her hand all along; do not spawn a second one at the reveal.
  d.pose=i>=2?'chat':'stand';d.direction=i===0?-1:1;d.rotate=!reduced&&i<2?-.07*p:0;
  prop('phone',i>=2?gagMix(-18,24,p):-18,i>=2?gagMix(-34,-66,p):-34);
  d.reaction=i>=2?'discover':i===1?'question':null;break;
 case 'tv-late':
  if(!cat)return null;d.pose='sit';d.action='tv';prop('remote',23,-37,{angle:i===0?gagMix(-.4,.2,p):.2});
  d.reaction=null;break;
 case 'before-dinner':
  if(!cat)return null;d.pose=i===0?'sit':i===1?'stand':'eat';d.action=i>=2?'eat':'idle';
  d.reaction=i===1?'hungry':null;d.rotate=!reduced&&i===1?-.045*p:0;break;
 case 'blanket':
  if(!cat)return null;d.pose='sleep';d.action='sleep';
  d.rotate=0;
  d.reaction=i===1?'sleepy':null;break;
 case 'wake-up':
  if(!cat)return null;d.pose=i===0?'sit':'stand';d.action='idle';
  if(i>=1){d.dx=10*p;d.dy=23*p;}d.reaction=i===0?'sleepy':null;break;
 case 'last-morning':
  if(!cat)return null;d.pose=i===0?'drink':i===1?'stand':'sit';d.action=i===0?'drink':'idle';
  prop('can',35,0);if(i===1)d.reaction='discover';if(i>=2)d.reaction='proud';break;

 }
 if(d.reaction&&!reduced)d.elapsed=e;
 return d;
}

// The room and resident art already carry their props. Draw only the reaction;
// keep the choreographed prop data for timing and movement.
export function drawObservationComedy(ctx,d,x,y,u,{reduced=false}={}){
 if(!d?.reaction)return;
 const enter=reduced?1:gagEase((d.elapsed||0)/.25);
 const faded=reduced?1:1-.6*gagEase(((d.elapsed||0)-1.55)/.5);
 const side=d.direction||1;
 ctx.save();ctx.translate(x+side*40*u,y-(108+4*enter)*u);
 const size=u*(.8+.2*enter);
 ctx.scale(size,size);ctx.globalAlpha=faded;ctx.lineWidth=3.6;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle='#241724';ctx.fillStyle='#fff0bf';
 // One readable expression beside the ears, not a trail of UI-like icons.
 if(['question','oops','call'].includes(d.reaction)){
  const mark=d.reaction==='question'?'?':'!';
  ctx.rotate(side*.11);ctx.font='900 26px sans-serif';ctx.textAlign='center';
  ctx.strokeText(mark,0,0);ctx.fillText(mark,0,0);
 }else if(d.reaction==='hungry'){
  ctx.beginPath();ctx.moveTo(-11,35);ctx.quadraticCurveTo(-7,28,-3,35);ctx.quadraticCurveTo(1,42,6,35);
  ctx.stroke();ctx.strokeStyle='#f0c172';ctx.lineWidth=1.7;ctx.stroke();
 }else if(d.reaction==='sleepy'){
  // The regular sleep effect already draws the head-side breath.
 }else {
  ctx.beginPath();ctx.moveTo(0,-15);ctx.quadraticCurveTo(1,-6,8,-5);ctx.quadraticCurveTo(1,-4,0,4);
  ctx.quadraticCurveTo(-1,-4,-8,-5);ctx.quadraticCurveTo(-1,-6,0,-15);ctx.closePath();ctx.stroke();ctx.fill();
 }
 ctx.restore();
}
