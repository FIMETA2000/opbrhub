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
  return '<span class="motion-cover-paint" data-motion-cover aria-hidden="true"><img class="motion-cover-art" src="images/db/365-motion.webp?v=2" width="980" height="980" alt="" loading="lazy" decoding="async" draggable="false"></span>';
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
 function panel(value){
  return '<section id="player-tab-motion" data-editor-panel="motion" hidden class="motion-panel" data-no-l10n><h2>2.5D</h2><p class="meta">'+tr('Гунко плавно приближается и отдаляется на обложке. Ник, аватар и текст остаются на месте.','Gunko gently zooms in and out on your cover. Your name, avatar and text stay still.')+'</p><div class="motion-controls"><label><input type="checkbox" name="motionCard" value="gunko" '+(choice(value)==='gunko'?'checked':'')+'>'+tr('Гунко на обложке','Gunko on the cover')+'</label></div><span class="meta motion-reduced">'+tr('Движение отключено в настройках устройства.','Motion is disabled in your device settings.')+'</span></section>';
 }
 function paint(s){s.hero.classList.toggle('cover-visible',s.visible&&!document.hidden&&!reduced());}
 function clear(s){s.io?.disconnect();s.hero.classList.remove('cover-visible');active.delete(s.hero);scenes.delete(s);}
 function sweep(){for(const s of scenes)if(!s.hero.isConnected)clear(s);else paint(s);}
 function bind(root){
  sweep();
  for(const hero of root.querySelectorAll('[data-animated-cover]')){
   if(active.has(hero))continue;
   const s={hero,visible:false,io:null};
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
