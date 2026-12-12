// Raster frames exported from Moku's existing rig; no renderer or model assets shipped.
const mokuIdleSheets = ['assets/events/moku-motion/idle-0.webp','assets/events/moku-motion/idle-1.webp','assets/events/moku-motion/idle-2.webp'];
const mokuMouthSheet = 'assets/events/moku-motion/mouth.webp';
const mokuFrameSize=320,mokuFrameCount=108;
const mokuPortraits=new WeakMap();
let mokuSheetPromise;
function loadMokuMotionImage(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);img.onerror=reject;img.src=url;
  });
}

export function mokuMouthFrame(level,previous=0){
  if(!Number.isFinite(level)||level<.012)return 0;
  if(level>(previous===3?.095:.112))return 3;
  if(level>(previous>=2?.046:.054))return 2;
  return level>(previous>=1?.013:.018)?1:0;
}

export function mountMokuDialogueMotion(root,voice){
  let view=mokuPortraits.get(root);
  if(!view){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=mokuFrameSize;
    canvas.className='moku-dialogue-motion';
    canvas.setAttribute('aria-hidden','true');
    view={canvas,ctx:canvas.getContext('2d'),media:window.matchMedia('(prefers-reduced-motion: reduce)'),raf:0,elapsed:0,last:null,target:null,ready:false,started:false,drawn:-1,shownMouth:0};
    mokuPortraits.set(root,view);
    root.addEventListener('close',()=>mountMokuDialogueMotion(root,voice));
    document.addEventListener('visibilitychange',()=>mountMokuDialogueMotion(root,voice));
    view.media.addEventListener?.('change',()=>mountMokuDialogueMotion(root,voice));
  }
  cancelAnimationFrame(view.raf);view.raf=0;view.last=null;
  view.target?.classList.remove('moku-motion-ready');
  const target=root.open===false?null:root.querySelector('[data-moku-live]');
  if(view.target!==target){view.drawn=-1;if(!view.target||!target)view.elapsed=0;}
  view.target=target;
  if(!target||view.media.matches||document.hidden||!view.ctx){view.canvas.remove();return;}
  if(!view.started){
    view.started=true;
    mokuSheetPromise ||= Promise.all([...mokuIdleSheets,mokuMouthSheet].map(loadMokuMotionImage));
    mokuSheetPromise.then(sheets=>{
      if(sheets.slice(0,3).some(s=>s.naturalWidth!==1920||s.naturalHeight!==1920)||sheets[3].naturalWidth!==1044||sheets[3].naturalHeight!==576)return;
      view.sheets=sheets;view.ready=true;mountMokuDialogueMotion(root,voice);
    }).catch(()=>{}); // Keep the original PNG if an atlas is unavailable.
  }
  if(!view.ready)return;
  if(view.canvas.parentNode!==target)target.prepend(view.canvas);
  const draw=now=>{
    if(!target.isConnected||root.open===false||document.hidden||view.media.matches)return;
    if(view.last!==null)view.elapsed+=Math.min(now-view.last,100);
    view.last=now;
    const frame=Math.floor(view.elapsed*15/1000)%mokuFrameCount;
    // The scoped meter reports only this existing voice, never BGM or effects.
    const mouth=target.classList.contains('speaking')?mokuMouthFrame(voice.speechLevel('cat'),view.shownMouth):0;
    if(view.drawn!==frame||view.shownMouth!==mouth){
      const local=frame%36, {ctx}=view;
      ctx.clearRect(0,0,320,320);
      ctx.drawImage(view.sheets[Math.floor(frame/36)],local%6*320,Math.floor(local/6)*320,320,320,0,0,320,320);
      if(mouth){
        const tile=frame*3+mouth-1;
        ctx.clearRect(162,124,58,32);
        ctx.drawImage(view.sheets[3],tile%18*58,Math.floor(tile/18)*32,58,32,162,124,58,32);
      }
      view.drawn=frame;view.shownMouth=mouth;
    }
    target.classList.add('moku-motion-ready');
    view.raf=requestAnimationFrame(draw);
  };
  draw(performance.now());
}
