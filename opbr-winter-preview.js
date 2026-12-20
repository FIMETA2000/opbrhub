
(() => {
 'use strict';
 const root=document.documentElement, q='winter-preview', ids=['alpine','aurora','harbor','garden'];
 const title={alpine:['Альпийское Рождество','Alpine Christmas'],aurora:['Северное сияние','Northern Lights'],harbor:['Рождественская гавань','Christmas Harbor'],garden:['Лавандовый сад','Lavender Garden']};
 const pixelSources={"alpine":{"chimney":[[16.88,37.5],[80.42,30.63],[92.29,37.19]],"light":[[25.62,58.13],[76.04,62.81],[91.04,70.62],[20.83,75.94],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},"aurora":{"chimney":[[22.92,39.38],[88.54,36.56]],"light":[[18.12,64.38],[22.5,73.44],[80.21,60.94],[88.54,72.5],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},"harbor":{"chimney":[[17.5,35],[31.25,41.56]],"light":[[67.92,73.44],[82.29,69.69],[93.96,71.88],[19.38,74.69],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},"garden":{"chimney":[[19.38,37.19],[38.75,41.25]],"light":[[24.38,62.5],[71.88,63.12],[83.33,69.06],[93.75,72.81],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]}};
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
 const byId={}; const mobile=make('select','winter-mobile-select');
 for(const id of ids){
  const opt=document.createElement('option');opt.value=id;mobile.append(opt);
  const b=button('');byId[id]=b;tabs.append(b);
  b.addEventListener('click',()=>choose(id,true));
 }
 tabs.prepend(mobile);mobile.addEventListener('change',()=>choose(mobile.value,true));
 function labels(){
  label.textContent=tr('Новогодние оформления · тест','Christmas theme previews');
  launch.textContent=tr('4 новогодних оформления · посмотреть','Preview 4 Christmas themes');
  exit.textContent=tr('Закрыть предпросмотр','Close preview');exit.title=exit.textContent;
  tabs.setAttribute('aria-label',tr('Выбор новогодней темы','Choose a Christmas theme'));
  mobile.setAttribute('aria-label',tr('Новогоднее оформление','Christmas theme'));
  for(const id of ids){byId[id].textContent=tr(...title[id]);mobile.querySelector('[value='+id+']').textContent=tr(...title[id]);}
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
 const src=pixelSources[id];
 const sparks=src.light.map(([x,y],i)=>{
  const d=make('i','winter-glow');
  put(d,{x:x+'%',y:y+'%',s:(i<4?4:2)+'px',time:(4+i%3*2)+'s',delay:-(i*1.37)+'s'});return d;
 });
 const smoke=src.chimney.flatMap(([x,y],i)=>Array.from({length:4},(_,j)=>{
  const d=make('i','winter-smoke');
  put(d,{x:x+'%',y:y+'%',time:(6+i*.9)+'s',delay:-(j*1.67+i*.63)+'s'});return d;
 }));
 return [...sparks,...smoke];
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
  if(id)mobile.value=id;
  if(focus)(id?(matchMedia('(max-width:640px)').matches?mobile:byId[id]):launch).focus();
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
