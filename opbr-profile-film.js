
(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const choice=value=>value==='night-deck'?value:'off';
 function panel(value){
  const tile=(id,label,art)=>'<label class="profile-film-option"><input type="radio" name="motionBackground" value="'+id+'" '+(choice(value)===id?'checked ':'')+'><span class="profile-film-swatch'+(art?' is-deck':'')+'">'+label+'</span></label>';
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
