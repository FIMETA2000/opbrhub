
(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const backgrounds=Object.freeze({'night-deck':'assets/profile/night-deck','demonic-eyes':'assets/profile/demonic-eyes'});
 const choice=value=>Object.hasOwn(backgrounds,value)?value:'off';
 const scenes=Object.freeze({...backgrounds,'gunko-scene':'assets/profile/gunko-scene'});
 function panel(value,allowed=false){
  const rarity=globalThis.OPBRProfileRarity;
  const tile=(id,label,art)=>{
   const locked=art&&!allowed;
   const body='<span class="profile-film-swatch'+(art?' is-deck':'')+'" data-film-swatch="'+id+'">'+(rarity?.badge('backdrop',id)||'')+label+(locked?'<span class="profile-film-lock" title="'+tr('Только просмотр','Preview only')+'" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></span>':'')+'</span>';
   const tag=rarity?.attr('backdrop',id)||'';
   if(locked)return '<button type="button" class="profile-film-option is-locked"'+tag+' data-try-style="motionBackground" data-try-value="'+id+'" aria-pressed="false" aria-label="'+tr('Посмотреть: ','Preview: ')+label+'">'+body+'</button>';
   return '<label class="profile-film-option"'+tag+'><input type="radio" name="motionBackground" value="'+id+'" '+(choice(value)===id?'checked ':'')+'aria-label="'+label+'">'+body+'</label>';
  };
  return '<section id="player-tab-backdrop" class="profile-film-panel" data-editor-panel="backdrop" data-no-l10n hidden><h2>'+tr('Анимированный фон','Animated background')+'</h2><p class="meta" data-live-cover-note hidden>'+tr('У живой карточки свой фон. Выбранный здесь фон вернётся, если её выключить.','The living card comes with its own background. This setting applies again when you turn it off.')+'</p>'+(rarity?.toolbar('backdrop')||'')+'<div class="profile-film-options">'+tile('off',tr('Без анимации','No animation'),false) +tile('night-deck',tr('Ночная палуба','Night Deck'),true)+tile('demonic-eyes',tr('Демонические глаза','Demonic Eyes'),true)+'</div></section>';
 }
 function layer(value){
  if(!Object.hasOwn(scenes,value))return '';
  return '<span class="profile-film" data-film="'+value+'" aria-hidden="true"><video data-profile-video="'+value+'" poster="'+scenes[value]+'.webp" preload="none" muted loop playsinline disablepictureinpicture tabindex="-1"></video></span>';
 }
 function setPlayback(video,play){
  if(!video)return;
  if(!play){video.pause();return;}
  if(!video.querySelector('source')){
   const key=video.dataset.profileVideo;if(!Object.hasOwn(scenes,key))return;
   for(const [ext,type] of [['webm','video/webm'],['mp4','video/mp4']]){
    const source=document.createElement('source');source.src=scenes[key]+'.'+ext;source.type=type;video.append(source);
   }
   video.muted=true;video.load();
   video.addEventListener('playing',()=>video.setAttribute('data-playing',''));
  }
  if(video.paused)video.play().catch(()=>{});
 }
 globalThis.OPBRProfileFilm=Object.freeze({choice,panel,layer,setPlayback});
})();
