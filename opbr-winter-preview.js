
(() => {
 'use strict';
 const root=document.documentElement, q='winter-preview', ids=['alpine','aurora','harbor','garden'];
 const title={alpine:['Альпийское Рождество','Alpine Christmas'],aurora:['Северное сияние','Northern Lights'],harbor:['Рождественская гавань','Christmas Harbor'],garden:['Лавандовый сад','Lavender Garden']};
 const lamps={
  alpine:[[21.5,26.6,13],[7,35,14],[38.4,41.2,8],[94.5,55,12],[96,80,15]],
  aurora:[[8,66,17],[9.3,25.2,8],[85.6,27.5,11],[92.2,40,12],[89,73,11]],
  harbor:[[13.4,57,17],[9,18,8],[35,21,11],[69.5,47,10],[96.5,61.5,14]],
  garden:[[25.1,26.4,14],[10,38,11],[69,55,9],[83,43,12],[94,65,13]]
 };
 const header=document.querySelector('.review');
 if(!header||!location.pathname.endsWith('/')&&!location.pathname.endsWith('/index.html'))return;
 const make=(tag,klass)=>Object.assign(document.createElement(tag),{className:klass});
 const button=klass=>Object.assign(make('button',klass),{type:'button'});
 const launch=button('winter-launch'), chooser=make('section','winter-chooser');
 launch.dataset.noL10n=chooser.dataset.noL10n='';
 chooser.hidden=true;
 const label=make('strong',''), tabs=make('div','winter-tabs'), exit=button('winter-exit');
 tabs.setAttribute('role','group');chooser.append(label,tabs,exit);header.after(launch,chooser);
 const scene=make('div','winter-scene');scene.hidden=true;scene.setAttribute('aria-hidden','true');document.body.prepend(scene);
 const poster=make('div','winter-full'), snow=make('div','winter-snow'), glow=make('div','winter-lights');
 scene.append(poster,glow,snow);
 const put=(el,obj)=>Object.entries(obj).forEach(([k,v])=>el.style.setProperty('--'+k,v));
 let current='';
 const tr=(ru,en)=>root.lang==='en'?en:ru;
 const byId={};
 for(const id of ids){
  const b=button('');byId[id]=b;tabs.append(b);
  b.addEventListener('click',()=>choose(id,true));
 }
 function labels(){
  label.textContent=tr('Новогодние оформления · тест','Christmas theme previews');
  launch.textContent=tr('4 новогодних оформления · посмотреть','Preview 4 Christmas themes');
  exit.textContent=tr('Закрыть предпросмотр','Close preview');
  tabs.setAttribute('aria-label',tr('Выбор новогодней темы','Choose a Christmas theme'));
  for(const id of ids)byId[id].textContent=tr(...title[id]);
 }
 function fillSnow(target,count){
  for(let i=0;i<count;i++){
     const f=make('i','winter-flake'+(i%9===0?' is-crystal':''));
     if(i%9===0)f.textContent='❄';
     put(f,{x:(i*37%101)+'%',size:(i%9===0?9+i%5:1.4+i*7%9/2.5)+'px',time:(11+i*7%17)+'s',delay:(-(i*5%24))+'s',blur:(i%5)+'px',opacity:(.32+(i*3%5)/10),sway:(i%2?1:-1)*(14+i%30)+'px',drift:(i%2?1:-1)*(25+i%47)+'px'});
     target.append(f);
  }
 }
function glimmers(id){
 return lamps[id].map(([x,y,s],i)=>{
   const d=make('i','winter-glow');put(d,{x:x+'%',y:y+'%',s:s+'vmin',time:(6+i%3*2)+'s',delay:-(i*1.7)+'s'});return d;
 });
}
 function mountHero(){
  const hero=document.querySelector('.hero.home-hero');
  const fx=hero?.querySelector('.winter-hero-fx');
  if(!current){fx?.remove();return;}
  if(!hero)return;
  if(fx){if(fx.dataset.theme!==current){fx.dataset.theme=current;fx.firstElementChild.replaceChildren(...glimmers(current));}return;}
  const layer=make('div','winter-hero-fx');layer.setAttribute('aria-hidden','true');layer.dataset.theme=current;
  const lights=make('div','winter-hero-light-map');lights.append(...glimmers(current));layer.append(lights);
  layer.classList.toggle('paused',document.hidden);fillSnow(layer,16);hero.append(layer);
 }
 function choose(next,rewrite=false,focus=false){
  const id=ids.includes(next)?next:'';
  if(rewrite){
   const url=new URL(location.href);
   if(id)url.searchParams.set(q,id);else url.searchParams.delete(q);
   history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }
  if(id){
   root.dataset.winterPreview=id;
   if(!current)fillSnow(snow,36);
   if(id!==current)glow.replaceChildren(...glimmers(id));
  }else{
   delete root.dataset.winterPreview;
   snow.replaceChildren();glow.replaceChildren();
  }
  current=id;mountHero();scene.hidden=chooser.hidden=!id;launch.hidden=!!id;
  for(const k of ids)byId[k].setAttribute('aria-pressed',String(k===id));
  if(focus)(id?byId[id]:launch).focus();
 }
 const pause=()=>{scene.classList.toggle('paused',document.hidden||root.dataset.arcadePaused==='true');document.querySelector('.winter-hero-fx')?.classList.toggle('paused',document.hidden||root.dataset.arcadePaused==='true');};
 const page=document.querySelector('#page');if(page)new MutationObserver(mountHero).observe(page,{childList:true});
 launch.addEventListener('click',()=>choose(ids[0],true,true));
 exit.addEventListener('click',()=>choose('',true,true));
 header.querySelector('.theme-menu')?.addEventListener('click',e=>{if(current&&e.target.closest('[data-theme-option]:not([disabled])'))choose('',true);},{capture:true});
 window.addEventListener('popstate',()=>choose(new URLSearchParams(location.search).get(q)));
 new MutationObserver(()=>{labels();pause();}).observe(root,{attributes:true,attributeFilter:['lang','data-arcade-paused']});
 document.addEventListener('visibilitychange',pause);
 labels();pause();choose(new URLSearchParams(location.search).get(q));
})();
