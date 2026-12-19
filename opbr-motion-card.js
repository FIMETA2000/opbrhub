(() => {
 'use strict';
 const en=()=>globalThis.OPBRLang?.english===true;
 const tr=(ru,eng)=>en()?eng:ru;
 const choice=value=>value==='gunko'?'gunko':'off';
 const effects=new Set(['snow','rain','cracks']);
 const active=new WeakMap(), scenes=new Set();
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layers(value){
  if(choice(value)!=='gunko')return '';
  return '<span class="motion-cover-paint" data-motion-cover aria-hidden="true"><img class="motion-cover-art" src="assets/profile/gunko-close.png" width="512" height="512" alt="" loading="lazy" decoding="async" draggable="false"><img class="motion-cover-art motion-cover-echo" src="assets/profile/gunko-close.png" width="512" height="512" alt="" loading="lazy" decoding="async" draggable="false"></span>';
 }
 function fx(value){
  if(!effects.has(value))return '';
  let content;
  if(value==='cracks'){
   content='<svg class="cover-crack-svg" viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid slice" fill="none"><g class="cover-crack-main">'+
   '<path pathLength="1" d="M934 187 916 158 925 138 876 102 857 71 824 41 814 -8"/><path pathLength="1" d="M934 187 949 158 970 148 987 106 1010 100"/><path pathLength="1" d="M934 187 912 206 920 225 854 279 833 324"/><path pathLength="1" d="M934 187 950 213 970 228 966 263 1004 289"/><path pathLength="1" d="M934 187 886 180 870 164 836 162 809 142 764 155 723 136 681 128"/>'+
   '</g><g class="cover-crack-fine"><path pathLength="1" d="M876 102 836 113 815 100 759 99 740 73 692 60"/><path pathLength="1" d="M949 158 960 121 948 103 957 70 948 36 980 1"/><path pathLength="1" d="M870 164 872 193 853 210 814 221 801 257 773 268 743 306"/><path pathLength="1" d="M920 225 903 247 916 270 902 308 908 327"/><path pathLength="1" d="M987 106 982 79 1007 52"/><path pathLength="1" d="M809 142 789 114 763 107"/><path pathLength="1" d="M854 279 845 253 857 231"/><path pathLength="1" d="M970 228 992 212 1009 218"/></g></svg>';
  }else{
   content=Array.from({length:value==='snow'?21:16},(_,i)=>{
    const x=(i*137+173)%1000/10, dur=value==='snow'?6+(i%7)*.72:2.4+(i%6)*.57, phase=-(i*31%100)/12, size=value==='snow'?3+(i*17%11):3+(i*7%6);
    return '<i style="--x:'+x+'%;--dur:'+dur.toFixed(2)+'s;--phase:'+phase.toFixed(2)+'s;--size:'+size+'px;--start:'+((i*23)%110)+'%;--drift:'+((i*17)%68-34)+'px">'+(value==='snow'&&i%3===0?'✶':'')+'</i>';
   }).join('');
  }
  return '<span class="cover-decoration cover-decoration-'+value+'" data-cover-effect="'+value+'" aria-hidden="true">'+content+'</span>';
 }
 function panel(value,allowed=false){
  const rarity=globalThis.OPBRProfileRarity;
  const checked=allowed&&choice(value)==='gunko';
  const lockIcon="<svg width=\"13\" height=\"13\" viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" aria-hidden=\"true\"><rect x=\"3\" y=\"7\" width=\"10\" height=\"7\" rx=\"1.7\"/><path d=\"M5 7V5a3 3 0 0 1 6 0v2\"/></svg>";
  const shell=allowed?'label':'button';
  return '<section id="player-tab-motion" data-editor-panel="motion" hidden class="motion-panel" data-no-l10n><h2>2.5D</h2>'+(rarity?.toolbar('motion')||'')+'<'+shell+(rarity?.attr('motion','gunko')||'')+' class="motion-card-choice'+(allowed?'':' motion-card-locked')+'"'+(allowed?'':' type="button" data-try-style="motionCard" data-try-value="gunko" aria-pressed="false" aria-label="'+tr('Посмотреть Гунко','Preview Gunko')+'"')+'>'+
   (allowed?'<input type="checkbox" name="motionCard" value="gunko" '+(checked?'checked ':'')+'aria-label="'+tr('Гунко: анимированная обложка','Gunko: animated cover')+'">':'')+
   '<span class="motion-card-face"><img src="assets/profile/gunko-close.png" width="512" height="512" alt="" loading="lazy" decoding="async"><span class="motion-card-mark">'+tr('Анимация и фон','Animation & background')+'</span>'+(rarity?.badge('motion','gunko')||'')+'<strong>'+tr('Гунко','Gunko')+'</strong>'+(allowed?'<span class="motion-card-check" aria-hidden="true">✓</span>':'<span class="motion-card-lock" title="'+tr('Только просмотр','Preview only')+'" aria-hidden="true">'+lockIcon+'</span>')+'</span></'+shell+'></section>';
 }
 function paint(s){const play=s.visible&&!document.hidden&&!reduced();s.hero.classList.toggle('cover-visible',play);globalThis.OPBRProfileFilm?.setPlayback(s.video,play);}
 function clear(s){globalThis.OPBRProfileFilm?.setPlayback(s.video,false);s.io?.disconnect();s.hero.classList.remove('cover-visible');active.delete(s.hero);scenes.delete(s);}
 function sweep(){for(const s of scenes)if(!s.hero.isConnected)clear(s);else paint(s);}
 function bind(root){
  sweep();
  for(const hero of root.querySelectorAll('[data-animated-cover]')){
   if(active.has(hero))continue;
   const s={hero,visible:false,io:null,video:hero.querySelector('[data-profile-video]')};
   if(typeof IntersectionObserver==='function'){
    s.io=new IntersectionObserver(([entry])=>{if(!hero.isConnected){clear(s);return;}s.visible=!!entry?.isIntersecting;paint(s);});
    s.io.observe(hero);
   }
   active.set(hero,s);scenes.add(s);
  }
 }
 function dispose(root){for(const s of scenes)if(root.contains(s.hero))clear(s);}
 document.addEventListener('visibilitychange',sweep);
 if(typeof matchMedia==='function')matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',sweep);
 window.addEventListener('hashchange',()=>queueMicrotask(sweep));
 globalThis.OPBRMotionCard=Object.freeze({choice,panel,layers,fx,bind,dispose});
})();
