(() => {
 'use strict';
 const en=()=>globalThis.OPBRLang?.language==='en';
 const tr=(ru,eng)=>en()?eng:ru;
 const choice=value=>value==='gunko'?'gunko':'off';
 const arrow='<svg viewBox="0 0 760 370" preserveAspectRatio="xMidYMid slice" fill="none"><path d="M-45 301C128 330 308 193 406 113S619 124 790 66"/><path d="M682 56l77 14-60 52"/></svg>';
 function scene(){
  return '<div class="motion-card" data-motion-scene><div class="motion-stage"><div class="motion-grid"></div><div class="motion-halo"></div><div class="motion-back" aria-hidden="true">'+arrow+'</div><img class="motion-gunko" src="images/db/365-motion.webp" width="512" height="512" alt="" loading="lazy" decoding="async" draggable="false"><div class="motion-front" aria-hidden="true">'+arrow+'</div><div class="motion-copy"><span class="motion-type">EX <i></i> '+tr('РАННЕР','RUNNER')+'</span><strong>'+tr('Святая<br>Гунко','St. Gunko')+'</strong><small>'+tr('Святой рыцарь','Holy Knight')+'</small></div><span class="motion-serial" aria-hidden="true">2.5D / 01</span></div></div>';
 }
 function panel(value){
  return '<section id="player-tab-motion" data-editor-panel="motion" hidden class="motion-panel" data-no-l10n><h2>2.5D</h2><p class="meta">'+tr('Опробуй анимированную карточку Гунко. Если включишь её и сохранишь, карточка появится в твоём профиле.','Try Gunko’s animated card. Enable it and save to show it on your profile.')+'</p>'+scene()+'<div class="motion-controls"><label><input type="checkbox" name="motionCard" value="gunko" '+(choice(value)==='gunko'?'checked':'')+'>'+tr('Показывать в профиле','Show on profile')+'</label>'+replay()+'</div><span class="meta motion-reduced">'+tr('Анимация отключена в настройках устройства.','Motion is turned off in your device settings.')+'</span></section>';
 }
 function replay(){return '<button type="button" class="chip motion-replay" data-motion-play>▷ '+tr('Проиграть','Play animation')+'</button>';}
 function showcase(value){return choice(value)==='gunko'?'<section class="motion-panel motion-showcase" data-no-l10n><div class="motion-head"><h2>2.5D</h2>'+replay()+'</div>'+scene()+'<span class="meta motion-reduced">'+tr('Анимация отключена в настройках устройства.','Motion is turned off in your device settings.')+'</span></section>':'';}
 function bind(root){
  for(const host of root.querySelectorAll('.motion-panel')){
   const scene=host.querySelector('[data-motion-scene]'), button=host.querySelector('[data-motion-play]');
   if(!scene||!button||button.dataset.motionBound)continue;
   button.dataset.motionBound='1';
   let sequence=0;
   const settle=()=>{++sequence;scene.classList.remove('is-playing');};
   scene.addEventListener('animationend',e=>{if(e.animationName==='motion-camera')settle();});
   button.addEventListener('click',async()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const current=++sequence;scene.classList.remove('is-playing');
    const art=scene.querySelector('img');if(art&&!art.complete)try{await art.decode();}catch{}
    if(current!==sequence||!scene.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    void scene.offsetWidth;scene.classList.add('is-playing');
    setTimeout(()=>{if(current===sequence)settle();},1600);
   });
  }
 }
 globalThis.OPBRMotionCard=Object.freeze({choice,panel,showcase,bind});
})();
