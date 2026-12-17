(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const norm=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
 const fmt=new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
 const icon=k=>globalThis.OPBRIcons?.icon(k)||'';
 const label=c=>globalThis.OPBRLocale?.name(c)||c.ru||c.name;
 const variant=c=>globalThis.OPBRLocale?.version?.(c)||c.version;
 const tier={'Extreme':'EX','Bounty Festival':'BF','Step Up':'SP'};
 const art=p=>/^images\/[\w/.-]+\.(webp|png|jpe?g)(\?v=\d+)?$/i.test(p||'')?p:'';
 const link=p=>typeof p==='string'&&/^https:\/\/(?:(?:x|twitter)\.com\/OPBR_(?:global|official)\/status\/\d+|store\.steampowered\.com\/news\/app\/2918150\/view\/\d+|game8\.jp\/opbr\/\d+|gamerch\.com\/onepiece-bountyrush\/\d+|opbr-matome\.blog\.jp\/archives\/\d+\.html|kamigame\.jp\/onepiece-bountyrush\/page\/\d+\.html|gamersfount\.com\/bountyrush\/balance-changes\/[a-z0-9-]+\/)$/.test(p)?p:'';
 function card(x){
  const {c,name,version,details}=x;
  const image=art(c?.img);
  const text='<span class="buff-character-copy"><strong>'+esc(name)+'</strong>'+(version?'<small>'+esc(version)+'</small>':'')+'</span>';
  const visual=(image?'<img src="'+esc(image)+'" alt="" loading="lazy" decoding="async">':'')+text+(tier[c?.category]?'<span class="buff-rarity">'+tier[c.category]+'</span>':'');
  return '<li>'+(c?'<a class="buff-character" href="#profile/'+Number(c.id)+'">'+visual+'</a>':'<div class="buff-character">'+visual+'</div>')+
   (details.length?'<details class="buff-changes"><summary>Что изменилось</summary><ul>'+details.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul></details>':'')+'</li>';
 }
 function wave(w,newest){
  const source=link(w.url);
  return '<article class="buff-wave'+(newest?' buff-wave-latest':'')+'"><div class="buff-wave-head"><div><h2><time datetime="'+w.date+'">'+esc(fmt.format(new Date(w.date+'T00:00:00Z')).replace(/\sг\.$/,''))+'</time></h2><p>Версий: '+w.units.length+(w.note?' · '+esc(w.note):'')+'</p></div>'+(source?'<a class="chip buff-source" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+icon('external')+'Источник</a>':'')+'</div><ul class="buff-characters">'+w.units.map(card).join('')+'</ul></article>';
 }
 async function mount(root){
  const load=root.querySelector('[data-buff-results]'), search=root.querySelector('[data-buff-search]'), years=root.querySelector('[data-buff-years]');
  if(!load||!search||!years)return;
  try{
   const response=await fetch('data/buffs.json?v=1');
   if(!response.ok)throw Error('archive unavailable');
   const raw=await response.json();
   if(!load.isConnected)return;
   const catalog=new Map(REAL_OPBR.characters.map(c=>[Number(c.id),c]));
   const waves=raw.map(w=>({...w,units:w.units.map(a=>{
    const c=catalog.get(Number(typeof a==='number'?a:a.id));const v=typeof a==='number'?{}:a;
    return {c,name:v.name||(c?label(c):''),version:v.version||(c?variant(c):''),details:Array.isArray(v.details)?v.details:[]};
   }).filter(x=>x.name)})).filter(w=>w.units.length&&/^\d{4}-\d{2}-\d{2}$/.test(w.date)).sort((a,b)=>b.date.localeCompare(a.date));
   const allYears=[...new Set(waves.map(w=>w.date.slice(0,4)))];
   let year='';
   years.innerHTML=[['','Все годы'],...allYears.map(y=>[y,y])].map(([k,n])=>'<button type="button" class="chip" data-year="'+k+'" aria-pressed="'+String(k==='')+'">'+n+'</button>').join('');
   const paint=()=>{
    const needle=norm(search.value);
    const items=waves.filter(w=>!year||w.date.startsWith(year)).map(w=>({...w,units:needle?w.units.filter(x=>norm([x.name,x.version,x.c?.name,x.c?.aliases].filter(Boolean).join(' ')).includes(needle)):w.units})).filter(w=>w.units.length);
    const stats=root.querySelector('[data-buff-summary]');if(stats)stats.textContent='Дат: '+items.length+' · Записей: '+items.reduce((n,w)=>n+w.units.length,0);
    load.innerHTML=items.length?items.map((w,i)=>wave(w,i===0&&!needle&&!year)).join(''):'<p class="buff-empty">Ничего не найдено. Попробуй изменить имя или выбрать другой год.</p>';
   };
   years.addEventListener('click',e=>{const b=e.target.closest('[data-year]');if(!b)return;year=b.dataset.year;years.querySelectorAll('[data-year]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()});
   search.addEventListener('input',paint);paint();
  }catch{
   if(!load.isConnected)return;load.innerHTML='<p class="buff-empty">Не удалось загрузить архив. <button type="button" class="chip">Повторить</button></p>';load.querySelector('button').onclick=()=>mount(root);
  }
 }
 const template=()=>'<section class="cat-head buff-intro"><p class="eyebrow">OPBRBase · Архив баланса</p><h1>Баффы</h1><p class="sub">Хронология изменений персонажей. Выбери год или найди нужную версию по имени.</p></section><section class="buff-tools" aria-label="Фильтры архива"><div data-buff-years class="buff-years" role="group" aria-label="Год"></div><label>'+icon('search')+'Персонаж<input data-buff-search type="search" placeholder="Например, Дорри или Луффи"></label><p role="status" class="buff-count" data-buff-summary></p></section><p class="buff-coverage">В архиве даты из хронологии и доступных анонсов. Дата публикации может отличаться от дня вступления правок в силу. Если точные изменения не подтверждены, показаны только дата и версии персонажей.</p><div data-buff-results aria-label="Хронология баффов"><p class="buff-empty">Загружаю архив…</p></div>';
 globalThis.OPBRBuffs={template,mount};
})();