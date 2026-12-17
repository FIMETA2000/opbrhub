const LiveTabs=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const heading={
  medals:['КОНСТРУКТОР','Медали','Собери сет из трёх медалей, проверь общие теги и сохрани свою сборку.'],
  tier:['СВОЙ РЕЙТИНГ','Тир-лист','Разложи персонажей по рангам. Перетаскивай на ПК или выбирай ранг из списка на телефоне.'],
  news:['ЖУРНАЛ OPBRBASE','Новости','Обновления базы, новые карточки и история проекта.']
 };
 function page(key){const [eyebrow,title,desc]=heading[key];return '<section class="cat-head tool-heading tool-heading-'+key+'"><p class="eyebrow">'+eyebrow+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p></section><div class="tool-surface tool-'+key+'" data-tool="'+key+'"><p role="status" class="meta">Загрузка…</p></div>';}
 async function boot(key){
  const root=document.querySelector('[data-tool="'+key+'"]');
  if(root)window.OPBRExperience?.tool(root);
  try{
   if(key==='news'){
    const entries=await fetch('data/news.json').then(r=>{if(!r.ok)throw Error();return r.json()});if(!root.isConnected)return;
    root.innerHTML='<div class="news-timeline">'+entries.map((item,i)=>'<article class="news-entry"><time datetime="'+esc(item.date)+'">'+esc(item.date.split('-').reverse().join('.'))+'</time><details'+(i===0?' open':'')+'><summary><h2>'+esc(item.title)+'</h2></summary><div class="news-contents">'+(item.body?'<p>'+esc(item.body)+'</p>':'')+(item.sections||[]).map(s=>'<section><h3>'+esc(s.title)+'</h3><ul>'+s.lines.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul></section>').join('')+'</div></details></article>').join('')+'</div><p class="news-archive"><a class="crumb" href="news.html?classic=1">Архив новостей →</a></p>';
   }else{
    const views=await fetch('tool-views.json').then(r=>{if(!r.ok)throw Error();return r.json()});if(!root.isConnected)return;
    root.innerHTML=views[key];
    if(key==='medals'){
     root.querySelector('#build').before(Object.assign(document.createElement('h2'),{textContent:'Мой набор',className:'tool-subtitle'}));
     root.querySelector('form').before(Object.assign(document.createElement('h2'),{textContent:'Каталог медалей',className:'tool-subtitle'}));
     const {mountMedals}=await import('./medals-view.js?v=2');if(root.isConnected)await mountMedals(root);
    }else{
     root.querySelector('#pool').before(Object.assign(document.createElement('h2'),{textContent:'Выбрать персонажей',className:'tool-subtitle'}));
     const {mountTier}=await import('./tier-view.js?v=2');if(root.isConnected)await mountTier(root);
    }
   }
  }catch(e){if(root?.isConnected)root.innerHTML='<p role="alert">Не удалось загрузить раздел. Обнови страницу.</p>';console.error(e);}
 }
 return {page,boot};
})();
