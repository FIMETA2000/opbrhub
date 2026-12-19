
(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const choice=value=>value==='night-deck'?value:'off';
 function panel(value,allowed=false){
  const tile=(id,label,art)=>{const locked=art&&!allowed;return '<label class="profile-film-option'+(locked?' is-locked':'')+'"><input type="radio" name="motionBackground" value="'+id+'" '+(choice(value)===id&&!locked?'checked ':'')+(locked?'disabled ':'')+'aria-label="'+label+(locked?' · '+tr('Закрыто','Locked'):'')+'"><span class="profile-film-swatch'+(art?' is-deck':'')+'">'+label+(locked?'<small class="profile-film-lock"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>'+tr('Закрыто','Locked')+'</small>':'')+'</span></label>';};
  return '<section id="player-tab-backdrop" class="profile-film-panel" data-editor-panel="backdrop" data-no-l10n hidden><h2>'+tr('Анимированный фон','Animated background')+'</h2><div class="profile-film-options">'+tile('off',tr('Без анимации','No animation'),false)+tile('night-deck',tr('Ночная палуба','Night Deck'),true)+'</div></section>';
 }
 function layer(value){
  if(choice(value)!=='night-deck')return '';
  return '<span class="profile-film" aria-hidden="true"><video data-profile-video poster="assets/profile/night-deck.webp" preload="none" muted loop playsinline disablepictureinpicture tabindex="-1"></video></span>';
 }
 function setPlayback(video,play){
  if(!video)return;
  if(!play){video.pause();return;}
  if(!video.querySelector('source')){
   for(const [ext,type] of [['webm','video/webm'],['mp4','video/mp4']]){
    const source=document.createElement('source');source.src='assets/profile/night-deck.'+ext;source.type=type;video.append(source);
   }
   video.muted=true;video.load();
   video.addEventListener('playing',()=>video.setAttribute('data-playing',''));
  }
  if(video.paused)video.play().catch(()=>{});
 }
 globalThis.OPBRProfileFilm=Object.freeze({choice,panel,layer,setPlayback});
})();
