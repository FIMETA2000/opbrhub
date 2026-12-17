const $=s=>document.querySelector(s), glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
const tabs=[['home','Главная'],['catalog','Персонажи'],['medals','Медали'],['tier','Тир-лист'],['news','Новости'],['updates','Обновления сайта']];
const titles={ocean:'Океан',violet:'Неон',red:'Красный флаг'};
const img=(n,cls='')=>'<img class="'+cls+'" src="assets/'+n+'.webp" alt="">';
const button=(to,label,alt=false)=>'<a class="btn'+(alt?' alt':'')+'" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
function render(){
 const [route,id]=(location.hash.slice(1)||'home').split('/');
 const view=route==='logos'?'home':route;
 const active=['akainu','profile','catalog'].includes(view)?'catalog':view;
 $('nav').innerHTML=tabs.map(([route,label])=>'<a '+(route===active?'aria-current="page" ':'')+'href="#'+route+'">'+glyph(route)+label+'</a>').join('');
 let markup='';
 if(view==='home'){
 markup='<section class="hero"><div>'+intro('Фан-база One Piece Bounty Rush','Всё для твоей команды','Найди нужную версию персонажа, подбери медали и собери свой тир-лист.')+'<div class="row">'+button('catalog','Найти персонажа')+'<a class="btn alt support-cta" href="support.html">'+glyph('heart')+'Поддержать проект</a>'+'</div></div>'+img(351,'art')+'</section><div class="arcade-showcase" data-opbr-parade="home" aria-hidden="true"></div><div class="section-head"><h2>Персонажи</h2><a href="#catalog">Весь каталог</a></div><div class="real-grid featured-roster">'+OPBRPreview.featured()+'</div><div class="section-head"><h2>Инструменты</h2></div><div class="grid">'+[['medals','Конструктор медалей','Собери набор из трёх медалей.'],['tier','Мой тир-лист','Разложи персонажей по рангам.'],['news','Новости','Публикации разработчиков.'],['updates','Обновления сайта','Что изменилось в OPBRBase.']].map(([i,t,d])=>'<a class="tile" href="#'+i+'"><h3>'+glyph(i)+t+'</h3><p class="meta">'+d+'</p></a>').join('')+'</div>';
 }else if(view==='catalog'){
 markup=OPBRPreview.catalog(id);
 }else if(view==='akainu'||(view==='profile'&&id==='178')){
 markup=OPBRPreview.profile();
 }else if(view==='profile'){
 markup=OPBRPreview.profileView(id);
 }else if(['medals','tier','news','updates'].includes(view)){
 markup=LiveTabs.page(view);
 }else { location.hash='home';return; }
 window.OPBRExperience?.route(view);
 $('#page').innerHTML=markup;
 globalThis.OPBRBackdrop?.update(view);
 if(view==='catalog')OPBRPreview.bootCatalog(id);
 if(view==='akainu'||(view==='profile'&&id==='178'))OPBRPreview.bootProfile();
 if(view==='profile'&&id!=='178')OPBRPreview.mountProfile(id);
 if(['medals','tier','news','updates'].includes(view))LiveTabs.boot(view);
 document.title=(view==='akainu'?'Акаину · Fleet Admiral':tabs.find(x=>x[0]===active)?.[1]||'Превью')+' · OPBRBase';
}
function theme(t){if(!titles[t])t='ocean';document.documentElement.dataset.theme=t;document.querySelectorAll('[data-theme-option]').forEach(b=>{const on=b.dataset.themeOption===t;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});try{localStorage.setItem('opbr.theme.palette',t)}catch{}}
let saved;try{saved=localStorage.getItem('opbr.theme.palette')}catch{} theme(saved);
document.querySelectorAll('[data-theme-option]').forEach(b=>b.onclick=()=>theme(b.dataset.themeOption));addEventListener('hashchange',()=>{render();if(location.hash!=='#logos')scrollTo(0,0)});render();
