const $=s=>document.querySelector(s), glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
const tabs=[['home','Главная'],['catalog','Персонажи'],['medals','Медали'],['tier','Тир-лист'],['buffs','Баффы'],['news','Новости'],['updates','Обновления сайта']];
const titles={ocean:'Океан',violet:'Неон',red:'Красный',orange:'Оранжевый с чёрным',green:'Зелёный с чёрным'};
const img=(n,cls='')=>'<img class="'+cls+'" src="assets/'+n+'.webp" alt="">';
const button=(to,label,alt=false)=>'<a class="btn'+(alt?' alt':'')+'" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
function render(){
 const [route,id,...pathParts]=(location.hash.slice(1)||'home').split('/');
 const view=route==='logos'?'home':route;
 const active=['akainu','profile','catalog'].includes(view)?'catalog':view;
 $('.shell>header nav').innerHTML=tabs.map(([route,label])=>'<a '+(route===active?'aria-current="page" ':'')+'href="#'+route+'">'+glyph(route==='buffs'?'up':route)+label+'</a>').join('');
 let markup='';
 if(view==='home'){
 markup='<section class="hero home-hero"><div>'+intro('Фан-база One Piece Bounty Rush','Всё для твоей команды','Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.')+'<div class="row">'+button('catalog','Найти персонажа')+'<a class="btn alt support-cta" href="support.html">'+glyph('heart')+'Поддержать проект</a>'+'</div></div>'+img(351,'art')+'</section>'+

 '<section class="home-dock" aria-labelledby="home-dock-title"><div class="home-dock-head"><h2 id="home-dock-title">Инструменты и новости</h2><a class="home-updates" href="#updates">'+glyph('updates')+'Обновления сайта</a></div>'+
 '<div class="home-dock-grid">'+[['medals','Конструктор медалей','Собери набор из трёх медалей и посмотри его бонусы.'],['tier','Тир-лист','Расставь персонажей по рангам и сохрани результат в PNG.'],['news','Новости игры','Анонсы разработчиков на русском.']].map(([id,title,desc])=>'<a class="home-tool" data-home-tool="'+id+'" href="#'+id+'"><span class="home-tool-mark">'+glyph(id)+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="home-tool-arrow">'+glyph('chevron')+'</span></a>').join('')+'</div></section>';
 }else if(view==='catalog'){
 markup=OPBRPreview.catalog(id);
 }else if(view==='akainu'||(view==='profile'&&id==='178')){
 markup=OPBRPreview.profile();
 }else if(view==='profile'){
 markup=OPBRPreview.profileView(id);
 }else if(['medals','tier','news','updates'].includes(view)){
 markup=LiveTabs.page(view);
 }else if(view==='buffs'){markup=OPBRBuffs.template();}else if(view==='player'){markup='';}else { location.hash='home';return; }
 window.OPBRExperience?.route(view);
 $('#page').querySelector('[data-character-reviews]')?.opbrReviewDispose?.();
 $('#page').innerHTML=markup;
 globalThis.OPBRBackdrop?.update(view);
 if(view==='buffs')OPBRBuffs.mount($('#page'));
 if(view==='player')globalThis.OPBRPlayer?.mount($('#page'),[id||'',...pathParts].join('/'));
 if(view==='catalog')OPBRPreview.bootCatalog(id);
 if(view==='akainu'||(view==='profile'&&id==='178')){OPBRPreview.bootProfile();OPBRPreview.mountLegacyGuide();}
 if(view==='profile'&&id!=='178')OPBRPreview.mountProfile(id);
 if(['medals','tier','news','updates'].includes(view))LiveTabs.boot(view);
 document.title=(view==='akainu'?'Акаину · Fleet Admiral':tabs.find(x=>x[0]===active)?.[1]||(view==='player'?'Мой профиль':'Превью'))+' · OPBRBase';
}
function theme(t){if(!Object.hasOwn(titles,t))t='ocean';document.documentElement.dataset.theme=t;document.querySelectorAll('[data-theme-option]').forEach(b=>{const on=b.dataset.themeOption===t;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});try{localStorage.setItem('opbr.theme.palette',t)}catch{}}
let saved;try{saved=localStorage.getItem('opbr.theme.palette')}catch{} theme(saved);
document.querySelectorAll('[data-theme-option]').forEach(b=>b.onclick=()=>theme(b.dataset.themeOption));addEventListener('hashchange',()=>{render();if(location.hash!=='#logos')scrollTo(0,0)});render();

globalThis.OPBRPlayer?.init();
