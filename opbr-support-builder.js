(()=>{
'use strict';
const g=globalThis, en=()=>g.OPBRLang?.language==='en', tr=(ru,eng)=>en()?eng:ru;
const key='opbr.support.builder.v1', max=10, D=()=>g.OPBRSupportData;
const els=['Red','Blue','Green','Light','Dark'], colors={Red:['Красный','Red'],Blue:['Синий','Blue'],Green:['Зелёный','Green'],Light:['Светлый','Light'],Dark:['Тёмный','Dark']};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chars=()=>typeof REAL_OPBR==='object'?REAL_OPBR.characters:[];
const charMap=()=>new Map(chars().filter(c=>Number.isInteger(c.id)).map(c=>[c.id,c]));
const norm=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const loc=c=>g.OPBRLocale?.name(c)||c.ru||c.name;
const version=c=>g.OPBRLocale?.version(c.version)||c.version;
const colorName=c=>colors[c]?.[en()?1:0]||c;
const colorOf=c=>String(c.color||'').split('-').filter(x=>els.includes(x));
const safeImage=c=>/^(images|assets)\/[a-z0-9_.\/ -]+\.(webp|png|jpe?g|avif)(?:\?v=[0-9]+)?$/i.test(c.img||'')&&!c.img.includes('..')?c.img:'';
const art=c=>safeImage(c)?'<img class="sb-portrait" draggable="false" src="'+esc(safeImage(c))+'" loading="lazy" decoding="async" alt="" width="74" height="62">':'<span class="sb-artblank" aria-hidden="true">'+esc(loc(c).slice(0,2))+'</span>';
const colorMark=c=>colorOf(c).map(s=>'<i data-element="'+s.toLowerCase()+'" title="'+esc(colorName(s))+'"></i>').join('');
const colorAttr=c=>colorOf(c)[0]?.toLowerCase()||'';
const button=(a,label)=>'<button type="button" class="btn alt" data-sb-action="'+a+'">'+label+'</button>';
const tagLangKey='opbr.support.tags.language.v1';
const readTagLang=()=>{try{return localStorage.getItem(tagLangKey)==='ru'?'ru':'en';}catch{return 'en';}};
function clean(raw,index=charMap()){
 const seen=new Set(),slots=new Set();return (Array.isArray(raw)?raw:[]).slice(0,120).flatMap(x=>{
  const id=Number(x?.id),lv=Number(x?.lv);
  if(!index.has(id)||seen.has(id)||!Number.isInteger(lv)||lv<1||lv>100||seen.size>=max)return [];
  let at=x?.slot;
  if(!Number.isInteger(at)||at<0||at>=max||slots.has(at))at=Array.from({length:max},(_,i)=>i).find(i=>!slots.has(i));
  if(at===undefined)return [];seen.add(id);slots.add(at);return [{id,lv,slot:at}];
 }).sort((a,b)=>a.slot-b.slot);
}
function storage(){try{return clean(JSON.parse(localStorage.getItem(key)||'[]'));}catch{return [];}}
function save(rows){try{localStorage.setItem(key,JSON.stringify(rows));}catch{}}
function importRows(raw){
 if(typeof raw!=='string'||!/^\d{1,9}\.\d{1,3}(?:\.[0-9])?(,\d{1,9}\.\d{1,3}(?:\.[0-9])?){0,9}$/.test(raw))return null;
 const items=raw.split(',').map(s=>{const [id,lv,slot]=s.split('.').map(Number);return {id,lv,slot};});
 const valid=clean(items);return valid.length===items.length?valid:null;
}
const toLink=rows=>rows.map((r,i)=>r.id+'.'+r.lv+(r.slot!==i?'.'+r.slot:'')).join(',');
const tagGroups=()=>[['class',tr('Классы','Classes')],['sea',tr('Регионы','Regions')],['fruit',tr('Дьявольские плоды','Devil Fruits')],['crew',tr('Команды и фракции','Crews and factions')],['other',tr('Другие','Other')]];
function reference(){
 return '<details class="sb-reference sb-panel" data-sb-reference><summary><div><h2>'+tr('Справочник тегов саппорта','Support tag guide')+'</h2><p class="meta">'+tr('Английские названия, переводы и эффекты по уровням','English names, Russian translations and effects by level')+'</p></div><span>'+Object.keys(D().mark).length+' '+tr('тегов','tags')+'</span></summary><div class="sb-reference-body"><div class="sb-rulebox"><h3>'+tr('Как считается полный тег','How to max a tag')+'</h3><p>'+tr('Полная сборка — 10 персонажей. Для каждого тега складываются уровни только тех персонажей, у которых он есть. Например, 6 персонажей 100-го уровня с одним тегом дают 600: это максимум его эффекта. Если общий уровень 650, бонус остаётся таким же, как на 600. Остальные слоты можно использовать для других тегов.','A full build has 10 characters. Each tag adds the levels of only the characters who have it. Six Lv. 100 characters with the same tag give a tag level of 600, its maximum. A total of 650 gives the same effect as 600. Use the other slots to build different tags.')+'</p><p>'+tr('В таблице ниже показан бонус на максимуме. Раскрой тег, чтобы увидеть, когда он включается и как меняется на каждой ступени. Это не общий процент саппорта.','The table below shows each maxed bonus. Expand a tag to see when it activates and how it changes at each threshold. This is not the overall support percentage.')+'</p></div><div class="sb-reference-controls"><label>'+tr('Поиск по тегам','Search tags')+'<input type="search" data-sb-reference-search placeholder="New World / Новый мир"></label><label>'+tr('Категория','Category')+'<select data-sb-reference-group><option value="">'+tr('Все категории','All categories')+'</option>'+tagGroups().map(([key,label])=>'<option value="'+key+'">'+esc(label)+'</option>').join('')+'</select></label></div><p class="meta" role="status" data-sb-reference-count></p><div data-sb-reference-results class="sb-reference-results"></div></div></details>';
}
function mountReference(page){
 const wrap=page.querySelector('[data-sb-reference]'), search=wrap.querySelector('[data-sb-reference-search]'), group=wrap.querySelector('[data-sb-reference-group]'), results=wrap.querySelector('[data-sb-reference-results]'), count=wrap.querySelector('[data-sb-reference-count]');
 const tags=Object.entries(D().mark).sort((a,b)=>a[1].en.localeCompare(b[1].en)), defs=new Map(tagGroups());
 let ready=false;
 function paint(){
  ready=true;const q=norm(search.value), lang=en()?1:0;
  const found=tags.filter(([key,t])=>(!group.value||group.value===t.kind)&&q.split(' ').every(w=>norm([key,t.ru,t.en].join(' ')).includes(w)));
  count.textContent=tr('Тегов: ','Tags: ')+found.length;
  results.innerHTML=found.map(([key,t])=>{
   const full=t.steps.at(-1);
   const head='<span class="sb-ref-name"><strong lang="en">'+esc(t.en)+'</strong><small lang="ru">'+esc(t.ru)+'</small></span><span class="sb-ref-max">'+(full?'Lv. '+full.lv:esc(defs.get(t.kind)||''))+'</span><span class="sb-ref-effect">'+(full?esc(full.text[lang]):tr('Тег есть в каталоге; бонус не подтверждён.','Catalogue tag; no verified gameplay bonus.'))+'</span>';
   if(!full)return '<article class="sb-ref-tag">'+head+'</article>';
   return '<details class="sb-ref-tag"><summary>'+head+'</summary><ol>'+t.steps.map(v=>'<li'+(v===full?' data-sb-max-step':'')+'><b>Lv. '+v.lv+'</b><span>'+esc(v.text[lang])+'</span></li>').join('')+'</ol></details>';
  }).join('')||'<p class="meta">'+tr('Теги не найдены.','No tags found.')+'</p>';
 }
 search.addEventListener('input',paint);group.addEventListener('change',paint);
 wrap.addEventListener('toggle',()=>{if(wrap.open&&!ready)paint();});
 page.querySelector('[data-sb-open-reference]').onclick=()=>{wrap.open=true;if(!ready)paint();wrap.querySelector('summary').focus({preventScroll:true});wrap.scrollIntoView({block:'start'});};
}
function template(){
 return '<section class="sb" data-no-l10n><header class="sb-top"><p class="eyebrow">OPBRBase / '+tr('Инструменты','Tools')+'</p><h1>'+tr('Собрать саппорт','Support Builder')+'</h1><p>'+tr('Подбери до 10 персонажей и сразу посмотри, какие эффекты дают их общие теги.','Pick up to 10 characters and see which bonuses their shared tags unlock.')+'</p></header>'+
  '<div class="sb-board"><section class="sb-panel sb-team" aria-labelledby="sb-team-title"><div class="sb-head"><div><h2 id="sb-team-title">'+tr('Твой саппорт','Your support')+'</h2><p class="meta">'+tr('Перетащи персонажа в слот или выбери слот и нажми на карточку.','Drag a character to a slot, or select a slot and tap their card.')+'</p></div><b class="sb-count" data-sb-count role="status">0/10</b></div><div class="sb-slots" data-sb-slots></div><div class="sb-actions">'+button('copy',tr('Скопировать ссылку','Copy build link'))+button('clear',tr('Сбросить всё','Clear all'))+'<span data-sb-feedback role="status"></span></div></section>'+
  '<section class="sb-panel sb-catalog" aria-labelledby="sb-catalog-title"><h2 id="sb-catalog-title">'+tr('Выбрать персонажей','Choose characters')+'</h2><div class="sb-controls"><label>'+tr('Имя или версия','Name or version')+'<input data-sb-search type="search" placeholder="Луффи / Luffy" autocomplete="off"></label><label>'+tr('Стартовый элемент','Starting element')+'<select data-sb-color><option value="">'+tr('Все элементы','All elements')+'</option>'+els.map(c=>'<option value="'+c+'">'+colorName(c)+'</option>').join('')+'</select></label><label>'+tr('Редкость','Rarity')+'<select data-sb-rarity><option value="">'+tr('Любая редкость','All rarities')+'</option>'+['EX','BF','SP','2–3★'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>'+tr('Добавить фильтр по тегу','Filter by tag')+'<select data-sb-tags><option value="">'+tr('Выбери тег','Choose a tag')+'</option></select></label></div><div class="sb-tag-language" role="group" aria-label="'+tr('Язык названий тегов','Tag name language')+'"><span>'+tr('Язык тегов','Tag language')+'</span><button type="button" data-sb-tag-lang="en" lang="en">EN</button><button type="button" data-sb-tag-lang="ru" lang="ru">RU</button></div><div class="sb-tagbar" data-sb-tagbar></div><p class="meta" data-sb-results role="status"></p><div class="sb-catalog-scroll"><div data-sb-results-grid class="sb-grid"></div><div data-sb-more class="sb-more"></div></div></section>'+
  '<section class="sb-panel sb-effects" aria-labelledby="sb-effect-title"><div class="sb-head"><div><h2 id="sb-effect-title">'+tr('Эффекты тегов','Tag effects')+'</h2><p class="meta">'+tr('Уровни персонажей с одинаковым тегом складываются. Максимальный порог эффекта — 600.','Levels from characters sharing a tag add up. The highest effect threshold is 600.')+'</p><button class="chip sb-reference-link" type="button" data-sb-open-reference>'+tr('Все теги и эффекты','All tags and effects')+'</button></div><span class="sb-filter-tick"><label><input type="checkbox" data-sb-active> '+tr('Только активные','Active only')+'</label></span></div><div data-sb-effects class="sb-effect-list"></div><p class="sb-note meta">'+tr('Это расчёт эффектов тегов, а не общего процента саппорта. Процент в игре зависит также от элементов боевых персонажей, навыков, буста и медалей.','This calculates tag effects, not the overall support percentage. The in-game percentage also depends on your battle characters’ elements, skills, boosts and medals.')+'</p></section>'+'</div>'+reference()+'</section>';
}
function mount(root,raw){
 const page=root.querySelector('.sb');if(!page)return;
 mountReference(page);
 const q=s=>page.querySelector(s), ix=charMap(), catalog=[...ix.values()];
 const filterKeys=[...new Set(catalog.flatMap(c=>D().catalogTags(c)))];
 const tags=q('[data-sb-tags]'), chips=q('[data-sb-tagbar]'), search=q('[data-sb-search]'), color=q('[data-sb-color]'), rare=q('[data-sb-rarity]'), filterActive=q('[data-sb-active]');
 const count=q('[data-sb-count]'), slotList=q('[data-sb-slots]'), effects=q('[data-sb-effects]'), results=q('[data-sb-results]'), grid=q('[data-sb-results-grid]'), more=q('[data-sb-more]'), feedback=q('[data-sb-feedback]');
 const copy=q('[data-sb-action=copy]'), reset=q('[data-sb-action=clear]');
 const selected=new Set();let size=36, rows=storage(), target=null, transfer=null, over=null, touch=null, ignoreUntil=0, tagLang=readTagLang();
 const tagName=k=>D().mark[k]?.[tagLang]||k;
 const languageButtons=[...page.querySelectorAll('[data-sb-tag-lang]')];
 const paintTagLanguage=()=>languageButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sbTagLang===tagLang)));
 for(const b of languageButtons)b.addEventListener('click',()=>{tagLang=b.dataset.sbTagLang;try{localStorage.setItem(tagLangKey,tagLang);}catch{}paintTagLanguage();renderTagPicker();renderEffects();renderCatalog();});
 paintTagLanguage();
 const imported=raw?importRows(raw):null;
 if(imported){rows=imported;save(rows);}else if(raw)feedback.textContent=tr('Не удалось прочитать сборку по ссылке.','Could not read this build link.');

 const groups=tagGroups();
 const data=catalog.map(c=>({c,ts:D().catalogTags(c),baseColor:colorOf(c)[0]||'',group:c.stars<4?'2–3★':c.category==='Extreme'?'EX':c.category==='Bounty Festival'?'BF':'SP',token:norm([c.name,c.ru,c.aliases,c.version,loc(c),version(c)].join(' '))}));
 function renderTagPicker(){
  chips.innerHTML=[...selected].map(k=>'<button class="sb-tagchip" type="button" data-sb-untag="'+esc(k)+'">'+esc(tagName(k))+' <span aria-hidden="true">×</span></button>').join('');
  if(selected.size)chips.insertAdjacentHTML('beforeend',button('tag-reset',tr('Сбросить теги','Clear tags')));
  tags.options.length=1;
  for(const [kind,label] of groups){
   const list=filterKeys.filter(k=>(D().mark[k]?.kind||'other')===kind&&!selected.has(k)).sort((a,b)=>tagName(a).localeCompare(tagName(b),tagLang));
   if(!list.length)continue;const grp=document.createElement('optgroup');grp.label=label;
   for(const k of list)grp.append(new Option(tagName(k),k));tags.append(grp);
  }
 }
 function renderTeam(){
  count.textContent=rows.length+'/'+max;copy.disabled=!rows.length;reset.disabled=!rows.length;
  slotList.innerHTML=Array.from({length:max},(_,i)=>{
   const r=rows.find(x=>x.slot===i), c=ix.get(r?.id), attrs=' data-sb-slot="'+i+'"'+(target===i?' data-sb-current="true"':'');
   if(!c)return '<button class="sb-slot sb-empty" type="button" data-sb-action="choose"'+attrs+' aria-label="'+tr('Выбрать персонажа для слота ','Pick a character for slot ')+(i+1)+'"><span>'+(i+1)+'</span><strong aria-hidden="true">+</strong></button>';
   return '<article class="sb-slot"'+attrs+' data-element="'+colorAttr(c)+'"><button class="sb-slot-no" type="button" data-sb-action="choose" aria-label="'+esc(tr('Выбрать слот ','Select slot ')+(i+1))+'">'+(i+1)+'</button><button type="button" class="sb-remove" data-sb-remove="'+r.id+'" aria-label="'+esc(tr('Убрать ','Remove ')+loc(c))+'">×</button>'+art(c)+'<strong title="'+esc(loc(c)+' · '+version(c))+'">'+esc(loc(c))+'</strong><span class="sb-grip" data-sb-touch="'+r.id+'" data-sb-drag="'+r.id+'" draggable="true" title="'+tr('Перетащить','Drag')+'" aria-hidden="true">⠿</span><label><span>Lv.</span><input aria-label="'+esc(tr('Уровень: ','Level: ')+loc(c))+'" type="number" min="1" max="100" step="1" inputmode="numeric" data-sb-level="'+r.id+'" value="'+r.lv+'"></label></article>';
  }).join('');
 }
 function renderEffects(){
  const active=D().evaluate(rows.map(r=>({character:ix.get(r.id),lv:r.lv})));
  const display=filterActive.checked?active.filter(t=>t.reached):active;
  const language=en()?1:0;
  if(!display.length){effects.innerHTML='<p class="sb-none">'+(rows.length?tr('Пока нет активных эффектов.','No active effects yet.'):tr('Добавь персонажа, чтобы увидеть теги и пороги.','Add a character to see tags and thresholds.'))+'</p>';return;}
  const open=new Set([...effects.querySelectorAll('details[open]')].map(x=>x.dataset.sbEffect));
  effects.innerHTML=display.map(t=>{
   const reached=t.reached, sum=t.sum, label=esc(tagName(t.key))+'<small>'+t.count+' ×</small>';
   const meta=t.steps.length?'<span class="sb-taglv">Lv. '+sum+(sum>600?' → 600':' / 600')+'</span>':'<span class="sb-taglv">'+tr('Тег','Tag')+'</span>';
   const line=reached?esc(reached.text[language]):!t.steps.length?tr('Игровой бонус для этого тега не подтверждён.','No verified gameplay bonus for this tag.') :tr('Пока не активирован.','Not active yet.');
   const next=t.next?'<span class="sb-next">'+tr('Следующий порог: ','Next threshold: ')+'Lv. '+t.next.lv+'</span>':'';
   return '<details class="sb-effect'+(reached?' sb-on':'')+'" data-sb-effect="'+esc(t.key)+'"'+(open.has(t.key)?' open':'')+'><summary><span class="sb-effect-title">'+label+'</span>'+meta+'<span class="sb-current">'+line+next+'</span></summary>'+(t.steps.length?'<ol>'+t.steps.map(l=>'<li'+(l.lv===reached?.lv?' aria-current="step"':'')+'><b>Lv. '+l.lv+'</b><span>'+esc(l.text[language])+'</span></li>').join('')+'</ol>':'<p class="meta">'+tr('Тег можно использовать для фильтрации, но он не учитывается как активный эффект.','Use this tag to filter the roster; it does not count as an active effect.')+'</p>')+'</details>';
  }).join('');
 }
 function renderCatalog(){
  const query=norm(search.value).split(' ').filter(Boolean);
  const entries=data.filter(x=>query.every(t=>x.token.includes(t)||String(x.c.id)===t)&&(!color.value||x.baseColor===color.value)&&(!rare.value||x.group===rare.value)&&[...selected].every(k=>x.ts.includes(k)));
  const picked=new Set(rows.map(x=>x.id));
  results.textContent=tr('Найдено: ','Found: ')+entries.length;
  grid.innerHTML=entries.slice(0,size).map(({c,ts,group})=>{
   const on=picked.has(c.id);
   return '<button type="button" data-sb-unit="'+c.id+'" data-sb-drag="'+c.id+'" draggable="true" data-element="'+colorAttr(c)+'" aria-pressed="'+on+'"><span class="sb-card-picture">'+art(c)+'<span class="sb-rarity">'+group+'</span><span class="sb-colors">'+colorMark(c)+'</span></span><strong>'+esc(loc(c))+'</strong><small>'+esc(version(c))+'</small><span class="sb-card-tags">'+ts.slice(0,4).map(t=>'<span>'+esc(tagName(t))+'</span>').join('')+(ts.length>4?'<span title="'+esc(ts.slice(4).map(tagName).join(', '))+'">+'+(ts.length-4)+'</span>':'')+'</span><span class="sb-card-add" aria-hidden="true">'+(on?'✓':'+')+'</span><span class="sb-grip" data-sb-touch="'+c.id+'" title="'+tr('Перетащить','Drag')+'" aria-hidden="true">⠿</span></button>';
  }).join('');
  if(!entries.length)grid.innerHTML='<p class="sb-none">'+tr('По этим фильтрам никого не нашли.','No characters match these filters.')+'</p>';
  more.innerHTML=entries.length>size?button('more',tr('Показать ещё','Show more')):'';
 }
 const edit=()=>{save(rows);renderTeam();renderEffects();renderCatalog();};
 const refilter=()=>{size=36;renderCatalog();};
 const clearHover=()=>{over?.classList.remove('sb-drop-hover');over=null;};
 const slotAt=(x,y)=>{const el=document.elementFromPoint(x,y)?.closest('[data-sb-slot]');return el&&slotList.contains(el)?el:null;};
 function highlight(el){if(el===over)return;clearHover();over=el;over?.classList.add('sb-drop-hover');}
 function place(id,to){
  if(!ix.has(id)||!Number.isInteger(to)||to<0||to>=max)return false;
  const old=rows.find(r=>r.id===id), other=rows.find(r=>r.slot===to);
  if(old?.slot===to)return false;
  if(old){if(other)other.slot=old.slot;old.slot=to;}
  else{if(other)rows=rows.filter(r=>r!==other);rows.push({id,lv:100,slot:to});}
  rows.sort((a,b)=>a.slot-b.slot);target=null;edit();
  feedback.textContent=loc(ix.get(id))+' · '+tr('слот ','slot ')+(to+1);return true;
 }
 function dragEnd(){transfer=null;clearHover();page.classList.remove('sb-dragging');}
 page.addEventListener('dragstart',e=>{
  const el=e.target.closest('[data-sb-drag]'),id=Number(el?.dataset.sbDrag);
  if(!ix.has(id)||e.target.closest('input')||!e.dataTransfer)return;
  transfer=id;e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='copyMove';page.classList.add('sb-dragging');
 });
 page.addEventListener('dragend',dragEnd);
 slotList.addEventListener('dragover',e=>{
  if(transfer===null)return;const el=e.target.closest('[data-sb-slot]');if(!el)return;
  e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';highlight(el);
 });
 slotList.addEventListener('dragleave',e=>{if(!slotList.contains(e.relatedTarget))clearHover();});
 slotList.addEventListener('drop',e=>{
  const el=e.target.closest('[data-sb-slot]');if(!el||transfer===null)return;e.preventDefault();
  const id=transfer;dragEnd();place(id,Number(el.dataset.sbSlot));
 });
 page.addEventListener('pointerdown',e=>{
  const grip=e.target.closest('[data-sb-touch]');
  if(!grip||e.pointerType!=='touch'||!e.isPrimary||touch)return;
  touch={pid:e.pointerId,id:Number(grip.dataset.sbTouch),x:e.clientX,y:e.clientY,grip,ghost:null};
  grip.setPointerCapture?.(e.pointerId);
 });
 page.addEventListener('pointermove',e=>{
  if(touch?.pid!==e.pointerId)return;
  if(!touch.ghost){
   if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<7)return;
   const ghost=document.createElement('div'), c=ix.get(touch.id);
   ghost.className='sb-ghost';ghost.dataset.element=colorAttr(c);ghost.innerHTML=art(c)+'<strong>'+esc(loc(c))+'</strong>';ghost.setAttribute('aria-hidden','true');
   page.append(ghost);touch.ghost=ghost;page.classList.add('sb-dragging');
  }
  touch.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-55%)';
  highlight(slotAt(e.clientX,e.clientY));
 });
 function touchEnd(e,commit){
  if(touch?.pid!==e.pointerId)return;
  const move=touch, el=commit?slotAt(e.clientX,e.clientY):null;touch=null;
  if(move.ghost){ignoreUntil=Date.now()+400;move.ghost.remove();dragEnd();if(el)place(move.id,Number(el.dataset.sbSlot));}
 }
 page.addEventListener('pointerup',e=>touchEnd(e,true));
 page.addEventListener('pointercancel',e=>touchEnd(e,false));
 page.addEventListener('lostpointercapture',e=>touchEnd(e,false));
 search.addEventListener('input',refilter);[color,rare].forEach(x=>x.addEventListener('change',refilter));filterActive.addEventListener('change',renderEffects);
 tags.addEventListener('change',()=>{if(filterKeys.includes(tags.value)){selected.add(tags.value);renderTagPicker();refilter();}});
 slotList.addEventListener('input',e=>{
  const input=e.target.closest('[data-sb-level]'), item=rows.find(x=>x.id===Number(input?.dataset.sbLevel));
  if(!item)return;const val=input.valueAsNumber;
  if(!Number.isInteger(val)||val<1||val>100)return;item.lv=val;save(rows);renderEffects();
 });
 slotList.addEventListener('change',e=>{
  const input=e.target.closest('[data-sb-level]'), item=rows.find(x=>x.id===Number(input?.dataset.sbLevel));
  if(!item)return;const val=input.valueAsNumber;item.lv=Number.isFinite(val)?Math.max(1,Math.min(100,Math.round(val))):item.lv;input.value=item.lv;save(rows);renderEffects();
 });
 page.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||Date.now()<ignoreUntil)return;
  const id=Number(b.dataset.sbUnit||b.dataset.sbRemove);
  if(ix.has(id)){
   const old=rows.find(r=>r.id===id);
   if(b.dataset.sbRemove||old&&target===null){rows=rows.filter(x=>x.id!==id);feedback.textContent='';edit();}
   else{
    const at=target??Array.from({length:max},(_,i)=>i).find(i=>!rows.some(r=>r.slot===i));
    if(at===undefined){feedback.textContent=tr('Выбери слот для замены или перетащи карточку в него.','Select a slot to replace or drag a card onto it.');return;}
    if(!place(id,at)){target=null;renderTeam();}
   }
   (grid.querySelector('[data-sb-unit="'+id+'"]')||search).focus({preventScroll:true});return;
  }
  if(b.dataset.sbUntag){selected.delete(b.dataset.sbUntag);renderTagPicker();refilter();tags.focus();return;}
  let u;
  switch(b.dataset.sbAction){
   case 'choose':{const i=Number(b.closest('[data-sb-slot]')?.dataset.sbSlot);if(!Number.isInteger(i))break;target=i;renderTeam();feedback.textContent=tr('Выбран слот ','Selected slot ')+(i+1);if(matchMedia('(max-width: 920px)').matches)q('.sb-catalog-scroll').scrollIntoView({block:'center'});else search.focus({preventScroll:true});break;}
   case 'tag-reset':selected.clear();renderTagPicker();refilter();tags.focus();break;
   case 'more':{const first=grid.children.length;size+=36;renderCatalog();grid.children[first]?.focus({preventScroll:true});break;}
   case 'clear':if(rows.length&&confirm(tr('Убрать всех персонажей из этой сборки?','Clear every character from this build?'))){rows=[];target=null;edit();history.replaceState(null,'','#support');feedback.textContent=tr('Сборка сброшена.','Build cleared.');}break;
   case 'copy':
    if(!rows.length)return;u=new URL(location.href);u.hash='support/'+toLink(rows);
    try{await navigator.clipboard.writeText(u.href);feedback.textContent=tr('Ссылка скопирована.','Build link copied.');}
    catch{feedback.replaceChildren();const label=document.createElement('label'), field=document.createElement('input');label.textContent=tr('Ссылка: ','Build link: ');field.readOnly=true;field.value=u.href;label.append(field);feedback.append(label);field.select();}
  }
 });
 renderTagPicker();renderTeam();renderEffects();renderCatalog();
}
g.OPBRSupportBuilder=Object.freeze({template,mount,savedLineup:()=>storage().map(x=>x.id),linkFor:ids=>'#support/'+toLink(clean((Array.isArray(ids)?ids:[]).map(id=>({id,lv:100}))))});
})();
