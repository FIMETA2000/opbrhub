const LiveTabs=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const heading={
  medals:['КОНСТРУКТОР','Медали','Собери сет из трёх медалей, проверь общие теги и сохрани свою сборку.'],
  tier:['СВОЙ РЕЙТИНГ','Тир-лист','Разложи персонажей по рангам. Перетаскивай за арт или нажми на карточку, чтобы выбрать ранг.'],
  news:['ONE PIECE BOUNTY RUSH','Новости','Официальные новости и анонсы от разработчиков игры.'],
  updates:['ЖУРНАЛ OPBRBASE','Обновления сайта','Обновления базы, новые функции и история проекта.']
 };
 function page(key){const [eyebrow,title,desc]=heading[key];return '<section class="cat-head tool-heading tool-heading-'+key+'"><p class="eyebrow">'+eyebrow+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p></section><div class="tool-surface tool-'+key+'" data-tool="'+key+'"><p role="status" class="meta">Загрузка…</p></div>';}
 const uiLang=s=>globalThis.OPBRLang?.t(s)||s;
 function releaseBody(body){
  let open=false,html='';
  for(const line of String(body||'').split('\n')){
   const value=line.trim();
   if(/^[•-]\s+/.test(value)){if(!open){html+='<ul>';open=true}html+='<li>'+esc(uiLang(value.slice(2)))+'</li>'}
   else{if(open){html+='</ul>';open=false}if(value)html+=/^(Что нового|Исправлено|Удалено)$/iu.test(value)?'<h3 class="opbr-update-subtitle">'+esc(uiLang(value))+'</h3>':'<p>'+esc(uiLang(value))+'</p>';}
  }
  return html+(open?'</ul>':'');
 }
 async function renderUpdates(root,selected){
  const [entries,owner]=await Promise.all([
   globalThis.OPBRUpdatesAPI.list(),
   globalThis.OPBRMailAPI?.owner().catch(()=>false)
  ]);
  await globalThis.OPBRLang?.ready;
  if(!root.isConnected)return;
  root.innerHTML='<div class="news-timeline">'+entries.map((item,i)=>'<article class="news-entry" data-update-id="'+esc(item.id)+'"><time datetime="'+esc(item.date)+'">'+esc(item.date.split('-').reverse().join('.'))+'</time><details'+((selected?item.id===selected:i===0)?' open':'')+'><summary><h2>'+esc(uiLang(item.title))+'</h2></summary><div class="news-contents">'+releaseBody(item.body)+'</div></details></article>').join('')+'</div>';
  if(globalThis.OPBRLang?.english){
   for(const article of root.querySelectorAll('.news-entry')){
    const content=article.querySelector('.news-contents'),entry=entries.find(x=>x.id===article.dataset.updateId);
    if(content&&entry&&/[А-Яа-яЁё]/u.test(content.textContent)){
     const control=globalThis.OPBRCommentTranslation?.control(entry.body);
     if(control)content.append(control);
    }
   }
  }
  if(selected){
   const entry=[...root.querySelectorAll('[data-update-id]')].find(el=>el.dataset.updateId===selected);
   if(entry){entry.tabIndex=-1;entry.focus({preventScroll:true});entry.scrollIntoView({block:'start'});}
  }
  if(owner===true)globalThis.OPBRUpdatesEditor?.mount(root,{entries,owner:true,onSave:async input=>{
   const result=await globalThis.OPBRUpdatesAPI.save(input);
   setTimeout(()=>{if(root.isConnected)void renderUpdates(root).catch(()=>{})},150);
   return result;
  }});
 }
 async function boot(key,selected){
  const root=document.querySelector('[data-tool="'+key+'"]');
  if(root)window.OPBRExperience?.tool(root);
  try{
   if(key==='news'){
    const {mountGameNews}=await import('./opbr-news-view.js?v=6');if(root.isConnected)await mountGameNews(root);
   }else if(key==='updates'){
    await renderUpdates(root,selected);
   }else if(key==='medals'){
    const {mountMedals}=await import('./medals-view.js?v=11');
    if(root.isConnected)await mountMedals(root);
   }else{
    const {mountTier}=await import('./tier-view.js?v=15');if(root.isConnected)await mountTier(root);
   }
  }catch(e){if(root?.isConnected)root.innerHTML='<p role="alert">Не удалось загрузить раздел. Обнови страницу.</p>';console.error(e);}
 }
 return {page,boot};
})();
