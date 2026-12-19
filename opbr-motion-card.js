(() => {
 'use strict';
 const en=()=>globalThis.OPBRLang?.language==='en';
 const tr=(ru,eng)=>en()?eng:ru;
 const setting=()=>matchMedia('(prefers-reduced-motion: reduce)');
 const choice=value=>value==='gunko'?'gunko':'off';
 const scenes=new WeakMap();
 const cleanup=new Set();
 function layers(value,preview=false){
  if(choice(value)!=='gunko')return '';
  const title=tr('Повторить движение Гунко','Replay Gunko cover animation');
  return '<span class="motion-cover-paint" data-motion-cover aria-hidden="true"><img class="motion-cover-art" src="images/db/365-motion.webp" width="512" height="512" alt="" loading="lazy" decoding="async" draggable="false"></span>'+
   (preview?'':'<button type="button" class="motion-cover-replay" title="'+title+'" aria-label="'+title+'" data-motion-play><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 4v5h5M7.7 8.8a6 6 0 1 1-1.5 6.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>');
 }
 function panel(value){
  return '<section id="player-tab-motion" data-editor-panel="motion" hidden class="motion-panel" data-no-l10n><h2>2.5D</h2><p class="meta">'+tr('Гунко плавно смещается и приближается на обложке. Имя, аватар и текст остаются на своих местах.','Gunko slowly drifts and zooms on the cover. Your name, avatar and text stay in place.')+'</p><div class="motion-controls"><label><input type="checkbox" name="motionCard" value="gunko" '+(choice(value)==='gunko'?'checked':'')+'>'+tr('Гунко на обложке','Gunko on the cover')+'</label><button type="button" class="chip motion-preview-play" data-motion-preview>'+tr('Посмотреть движение','Preview motion')+'</button></div><span class="meta motion-reduced">'+tr('Движение отключено в настройках устройства. Обложка останется статичной.','Motion is disabled in your device settings. The cover stays still.')+'</span></section>';
 }
 const frames=[
  {transform:'translate3d(0,0,0) scale(1)',offset:0,easing:'cubic-bezier(.35,0,.52,1)'},
  {transform:'translate3d(var(--motion-drift-near),1%,0) scale(1.09)',offset:.35,easing:'cubic-bezier(.35,0,.52,1)'},
  {transform:'translate3d(var(--motion-drift-far),-1%,0) scale(1.025)',offset:.73,easing:'cubic-bezier(.35,0,.52,1)'},
  {transform:'translate3d(0,0,0) scale(1)',offset:1}
 ];
 function bind(root,{autoplay=true}={}){
  for(const old of cleanup)if(!old.cover.isConnected){old.clear();cleanup.delete(old);}
  for(const cover of root.querySelectorAll('[data-motion-cover]')){
   if(scenes.has(cover))continue;
   const art=cover.querySelector('img'), trigger=cover.parentElement.querySelector('[data-motion-play]');
   if(!art)continue;
   const reduced=setting();
   let wanted=autoplay,inView=false,animation=null,revision=0,io=null;
   const abort=()=>{
    ++revision;wanted=false;if(animation){animation.cancel();animation=null;}cover.classList.remove('is-playing');
   };
   const allowed=()=>!document.hidden&&inView&&cover.isConnected&&!reduced.matches;
   const update=()=>{
    if(!cover.isConnected){state.clear();cleanup.delete(state);return;}
    if(reduced.matches){abort();return;}
    if(!allowed()){
     if(animation&&animation.playState==='running')animation.pause();
     return;
    }
    if(animation){if(animation.playState==='paused')animation.play();return;}
    if(!wanted||typeof art.animate!=='function')return;
    if(!art.complete){art.loading='eager';return;}
    if(art.naturalWidth<1)return;
    wanted=false;
    const turn=++revision;
    cover.classList.add('is-playing');
    animation=art.animate(frames,{duration:8200,iterations:1});
    animation.onfinish=()=>{if(turn===revision){animation=null;cover.classList.remove('is-playing');}};
   };
   const play=()=>{abort();if(!reduced.matches){wanted=true;update();}};
   const geometry=()=>{const r=cover.getBoundingClientRect();inView=r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;update();};
   const state={cover,play,clear(){
    abort();io?.disconnect();
    art.removeEventListener('load',update);
    reduced.removeEventListener('change',update);
    document.removeEventListener('visibilitychange',update);
    if(!io)window.removeEventListener('scroll',geometry);
   }};
   scenes.set(cover,state);cleanup.add(state);art.addEventListener('load',update);reduced.addEventListener('change',update);
   document.addEventListener('visibilitychange',update);
   if(typeof IntersectionObserver==='function'){
    io=new IntersectionObserver(([entry])=>{inView=Boolean(entry?.isIntersecting&&entry.intersectionRatio>=.18);update();},{threshold:[0,.18]});
    io.observe(cover);
   }else {window.addEventListener('scroll',geometry,{passive:true});geometry();}
   if(trigger)trigger.onclick=play;
  }
 }
 function dispose(root){for(const state of cleanup)if(root.contains(state.cover)){state.clear();cleanup.delete(state);scenes.delete(state.cover);}}
 function play(root){const cover=root.querySelector('[data-motion-cover]');if(cover)scenes.get(cover)?.play();}
 globalThis.OPBRMotionCard=Object.freeze({choice,panel,layers,bind,dispose,play});
})();
