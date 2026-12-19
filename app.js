const $=s=>document.querySelector(s), glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
const tabs=[['home','Главная'],['catalog','Персонажи'],['medals','Медали'],['tier','Тир-лист'],['buffs','Баффы'],['news','Новости'],['glossary',globalThis.OPBRLang?.english?'Glossary':'Словарь'],['updates','Обновления сайта'],['support',globalThis.OPBRLang?.english?'Support':'Саппорт']];
const titles={ocean:'Океан',violet:'Неон',red:'Красный',orange:'Оранжевый с чёрным',green:'Зелёный с чёрным'};
const img=(n,cls='')=>'<img class="'+cls+'" src="assets/'+n+'.webp" alt="">';
const button=(to,label,alt=false)=>'<a class="btn'+(alt?' alt':'')+'" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
async function showLatestUpdate(root){
 if(!root)return;
 const api=globalThis.OPBRUpdatesAPI;
 try{
  const item=await api?.latest?.();
  if(!root.isConnected)return;
  if(!item){root.querySelector('[data-home-release-title]').textContent='Все обновления сайта';return;}
  const title=root.querySelector('[data-home-release-title]'),time=root.querySelector('time'),text=root.querySelector('[data-home-release-text]'),link=root.querySelector('a');
  title.textContent=item.title;time.dateTime=item.date;time.textContent=item.date.split('-').reverse().join('.');
  time.hidden=false;link.href='#updates/'+encodeURIComponent(item.id);
  const lines=String(item.body||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const bullets=lines.filter(s=>/^[•-]\s/.test(s)).map(s=>s.replace(/^[•-]\s+/, ''));
  const summary=bullets.length?bullets.slice(0,2).join(' · '):lines.filter(s=>!/^(Что нового|Исправлено|Удалено)$/i.test(s)).slice(0,1).join('');
  text.textContent=Array.from(summary).length>145?Array.from(summary).slice(0,142).join('').trimEnd()+'…':summary;
 }catch{if(root.isConnected)root.querySelector('[data-home-release-title]').textContent='Все обновления сайта';}
}
function render(){
 const [route,id,...pathParts]=(location.hash.slice(1)||'home').split('/');
 const view=route==='logos'?'home':route;
 const active=['akainu','profile','catalog'].includes(view)?'catalog':view;
 $('.shell>header nav').innerHTML=tabs.map(([route,label])=>'<a '+(route===active?'aria-current="page" ':'')+'href="#'+route+'">'+glyph(route==='buffs'?'up':route)+label+'</a>').join('');
 let markup='';
 if(view==='support'){
 markup=globalThis.OPBRSupportBuilder.template();
 }else if(view==='home'){
 markup='<section class="hero home-hero"><div>'+intro('Фан-база One Piece Bounty Rush','Всё для твоей команды','Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.')+'<div class="row">'+button('catalog','Найти персонажа')+'<a class="btn alt support-cta" href="support.html">'+glyph('heart')+'Поддержать проект</a>'+'</div></div>'+img(351,'art')+'</section>'+

 '<div class="home-overview"><section class="home-dock" aria-labelledby="home-dock-title"><div class="home-dock-head"><h2 id="home-dock-title">Инструменты и новости</h2></div>'+
 '<div class="home-dock-grid">'+[['medals','Конструктор медалей','Собери набор из трёх медалей и посмотри его бонусы.'],['support','Собрать саппорт','Выбери до 10 персонажей и проверь эффекты саппорта.'],['tier','Тир-лист','Расставь персонажей по рангам и сохрани результат в PNG.'],['news','Новости игры','Анонсы разработчиков на русском.']].map(([id,title,desc])=>'<a class="home-tool" data-home-tool="'+id+'" href="#'+id+'"><span class="home-tool-mark">'+glyph(id)+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="home-tool-arrow">'+glyph('chevron')+'</span></a>').join('')+'</div></section><aside class="home-release" data-home-release aria-label="Последнее обновление сайта">'+
 '<div class="home-release-meta"><span class="eyebrow">Последнее обновление</span><time hidden></time></div><h2 data-home-release-title>Обновления OPBRBase</h2><p data-home-release-text></p><a class="home-release-link" href="#updates">Что изменилось '+glyph('chevron')+'</a></aside></div>';
 }else if(view==='catalog'){
 markup=OPBRPreview.catalog(id);
 }else if(view==='akainu'||(view==='profile'&&id==='178')){
 markup=OPBRPreview.profile();
 }else if(view==='profile'){
 markup=OPBRPreview.profileView(id);
 }else if(['medals','tier','news','updates'].includes(view)){
 markup=LiveTabs.page(view);
 }else if(view==='glossary'){markup=globalThis.OPBRGlossary.template();}else if(view==='buffs'){markup=OPBRBuffs.template();}else if(view==='player'){markup='';}else { location.hash='home';return; }
 window.OPBRExperience?.route(view);
 $('#page').querySelector('[data-character-reviews]')?.opbrReviewDispose?.();
 $('#page').querySelector('[data-player-medal-sets]')?.opbrMedalSetsDispose?.();
 $('#page').querySelector('[data-community-support], .cs-moderation')?.opbrSupportDispose?.();
 $('#page').innerHTML=markup;
 globalThis.OPBRBackdrop?.update(view);
 if(view==='glossary')globalThis.OPBRGlossary.mount($('#page'));
 if(view==='buffs')OPBRBuffs.mount($('#page'));
 if(view==='player')globalThis.OPBRPlayer?.mount($('#page'),[id||'',...pathParts].join('/'));
 if(view==='catalog')OPBRPreview.bootCatalog(id);
 if(view==='akainu'||(view==='profile'&&id==='178')){OPBRPreview.bootProfile();OPBRPreview.mountLegacyGuide();}
 if(view==='profile'&&id!=='178')OPBRPreview.mountProfile(id);
 if(view==='support')globalThis.OPBRSupportBuilder.mount($('#page'),id);
 if(view==='home')void showLatestUpdate($('[data-home-release]'));
 if(['medals','tier','news','updates'].includes(view))LiveTabs.boot(view,id);
 document.title=(view==='support'?(globalThis.OPBRLang?.language==='en'?'Support Builder':'Собрать саппорт'):view==='akainu'?'Акаину · Fleet Admiral':tabs.find(x=>x[0]===active)?.[1]||(view==='player'?'Мой профиль':'Превью'))+' · OPBRBase';
}
function theme(t){if(!Object.hasOwn(titles,t))t='ocean';document.documentElement.dataset.theme=t;document.querySelectorAll('[data-theme-option]').forEach(b=>{const on=b.dataset.themeOption===t;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});try{localStorage.setItem('opbr.theme.palette',t)}catch{}}
let saved;try{saved=localStorage.getItem('opbr.theme.palette')}catch{} theme(saved);
document.querySelectorAll('[data-theme-option]').forEach(b=>b.onclick=()=>theme(b.dataset.themeOption));addEventListener('hashchange',()=>{render();if(location.hash!=='#logos')scrollTo(0,0)});render();

globalThis.OPBRPlayer?.init();
