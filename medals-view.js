import {medalData,read} from './preview-db.js?v=2';
import {parseSlots,placeMedal,slotQuery,SLOT_COUNT} from './medal-slots.js?v=1';
import {blankFilters,effectGroups,tagGroups,medalTraits,matchMedalFilters} from './medal-filters.js?v=2';
import {filterLocale,englishEffects,englishGroups,filterConditionLabel,filterTagLabel} from './medal-filter-language.js?v=1';

import {medalEffectRussian,medalTagCounts} from './medal-effect-text.js?v=1';


const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const keyFor={fav:'opbr.medals',owned:'opbr.medals.owned',saved:'opbr.sets'};
const restore=key=>{try{const v=JSON.parse(localStorage.getItem(key));return Array.isArray(v)?v:[]}catch{return []}};
const medalPlural=new Intl.PluralRules('ru');
const panels={catalog:'Каталог',fav:'Избранное',saved:'Мои наборы'};
const normalize=s=>String(s).toLowerCase().replaceAll('ё','е').replace(/[\p{P}]+/gu,' ').replace(/\s+/g,' ').trim();
export async function mountMedals(root){
 const glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
 const [{items,tags},originalImages,colourImages]=await Promise.all([medalData(),read('medal-images'),read('medal-colors').catch(()=>({}))]);
 const images={...originalImages,...colourImages};
 if(!root.isConnected)return;
 const $=s=>root.querySelector(s),byId=new Map(items.map(m=>[m.id,m]));
 const parse=ids=>parseSlots(ids,id=>byId.has(id));
 const name=id=>byId.get(id)?.name||'';
 const icon=(id,lazy=true)=>images[id]?'<img'+(lazy?' loading="lazy"':'')+' decoding="async" draggable="false" src="'+esc(images[id])+'" alt="">':'';
 const tagNames=(medal,language='en')=>medal.tags.flatMap(id=>tags[id]?[filterTagLabel(id,tags[id].name,language)]:[]);
 const ruEffects=new Map();
 const translateEffect=source=>{
  if(!ruEffects.has(source))ruEffects.set(source,medalEffectRussian(source,tags));
  return ruEffects.get(source);
 };
 const ruSearch=new Map();
 const translatedSearch=m=>{
  if(!ruSearch.has(m.id))ruSearch.set(m.id,normalize([translateEffect(m.trait).text,...tagNames(m,'ru')].join(' ')));
  return ruSearch.get(m.id);
 };
 const searchable=items.map(m=>[m,normalize([m.name,m.trait,...tagNames(m),...(m.variants||[])].join(' ')),medalTraits(m.trait)]);
 const catalogConditions=[...new Set(searchable.flatMap(([, ,t])=>[...t.conditions]))].sort((a,b)=>filterConditionLabel(a,'en').localeCompare(filterConditionLabel(b,'en'),'en'));
 const usedEffects=effectGroups;
 const usedTags=Object.entries(tags).filter(([id])=>items.some(m=>m.tags.includes(+id)));
 const isEvent=m=>String(m.id).startsWith('3102');
 let filters=blankFilters(),modalDraft=blankFilters(),filterLanguage='en',effectLanguage='en',catalogLanguage='en';
 const catalogLabels=globalThis.OPBRLang?.english?{heading:'Descriptions and tags',en:'English',ru:'Russian'}:{heading:'Описания и теги',en:'Английский',ru:'Русский'};
 let advancedOpen=false,activeGroup='conditions',optionQuery='';
 const quickOptions=[
  ['effects','cooldown-skill1','Skill 1 cooldown','Откат навыка 1'],
  ['effects','cooldown-skill2','Skill 2 cooldown','Откат навыка 2'],
  ['effects','capture','Capture speed','Скорость захвата'],
  ['effects','damage-up','Damage ↑','Урон ↑'],
  ['effects','damage-down','Damage ↓','Урон ↓'],
  ['types','color','No event medals','Без ивентовых']
 ];
 const uiText={
  en:{quick:'Quick filters',advanced:'Advanced filters',search:'Search this group…',empty:'No matching filters.',selected:'Selected filters',choose:'Choose a group to see its options.'},
  ru:{quick:'Быстрые фильтры',advanced:'Все фильтры',search:'Поиск по группе…',empty:'В этой группе ничего не найдено.',selected:'Выбранные фильтры',choose:'Выбери группу, чтобы увидеть её параметры.'}
 };
 try{
  if(localStorage.getItem('opbr.medals.filter-language')==='ru')filterLanguage='ru';
  if(localStorage.getItem('opbr.medals.effect-language')==='ru')effectLanguage='ru';
  if(localStorage.getItem('opbr.medals.catalog-language')==='ru')catalogLanguage='ru';
 }catch{}
 if(globalThis.OPBRLang?.english)filterLanguage=effectLanguage='en';
 const words=()=>filterLocale[filterLanguage];
 const nextLanguage=()=>filterLanguage==='en'?'ru':'en';
 const fav=new Set(restore(keyFor.fav).map(Number).filter(id=>byId.has(id)));
 const owned=new Set(restore(keyFor.owned).map(Number).filter(id=>byId.has(id)));
 let saved=restore(keyFor.saved).map(parse).filter(a=>a.some(Boolean));
 let slots=parse((new URLSearchParams(location.search).get('set')||'').split(','));
 let target=null,panel='catalog',info='effects',visible=30,undo=[],drag=null,highlight=null,skipClick=false,raf=0;
 root.classList.add('medal-workshop');
 root.innerHTML=`
  <section class="medal-builder" aria-labelledby="medal-build-label">
   <div class="medal-builder-head"><div><p class="eyebrow">СНАРЯЖЕНИЕ</p><h2 id="medal-build-label">Мой набор</h2></div><span class="medal-capacity" id="medal-capacity"></span></div>
   <p class="medal-hint" id="medal-tip">Перетащи медаль сюда или выбери слот нажатием.</p>
   <div class="slots gear-slots" id="gear-slots" aria-label="Три слота медалей"></div>
   <div class="medal-toolbar">
    <button type="button" data-action="save">${glyph('save')}Сохранить набор</button><button type="button" data-action="share">${glyph('link')}Скопировать ссылку</button>
    <button type="button" data-action="undo">${glyph('undo')}Отменить</button><button type="button" data-action="clear">${glyph('trash')}Очистить</button>
   </div>
   <p id="medal-status" class="medal-status" role="status" aria-live="polite"></p>
   <div id="medal-breakdown"></div>
  </section>
  <section class="medal-library" aria-labelledby="medal-library-label">
   <div class="medal-builder-head"><div><p class="eyebrow">КОЛЛЕКЦИЯ</p><h2 id="medal-library-label">Медали</h2></div><span id="medal-total" class="medal-capacity" aria-live="polite"></span></div>
   <p id="medal-target-note" class="medal-target-note" hidden></p><div id="medal-panels" class="medal-panels" role="group" aria-label="Разделы медалей"></div>
   <div id="medal-browse">
    <div class="medal-catalog-language" role="group" aria-label="${catalogLabels.heading}" data-no-l10n>
     <span>${catalogLabels.heading}</span>
     <button type="button" data-catalog-language="en" aria-label="${catalogLabels.en}">EN</button>
     <button type="button" data-catalog-language="ru" aria-label="${catalogLabels.ru}">RU</button>
    </div>
    <form id="medal-filters" role="search">
     <label class="medal-search">Поиск<input aria-label="Поиск медали" type="search" name="q" placeholder="Название, тег или эффект" autocomplete="off"></label>
     <button type="button" id="medal-filter-toggle" data-action="filters" aria-haspopup="dialog">${glyph('filter')}Фильтры <span id="medal-filter-count" hidden></span></button>
     <button type="button" data-action="reset">Сбросить</button>
    </form>
    <div id="medal-active-filters" aria-label="Применённые фильтры"></div><div id="results" class="medal-results"></div>
   </div>
   <div id="medal-saved" hidden></div>
  </section>
  <dialog id="medal-filter-dialog" class="medal-filter-dialog" aria-labelledby="medal-filter-title" lang="${filterLanguage}">
   <div class="filter-dialog-head"><div><p id="medal-filter-eyebrow" class="eyebrow"></p><h2 id="medal-filter-title"></h2></div><div class="filter-header-actions"><button type="button" data-action="filter-language" class="filter-language"></button><button type="button" data-action="filter-close">×</button></div></div>
   <div class="filter-dialog-body">
    <section class="filter-quick-section" aria-labelledby="filter-quick-title"><h3 id="filter-quick-title"></h3><div id="filter-quick-options" class="filter-quick-options"></div></section>
    <button type="button" class="filter-advanced-toggle" data-action="filter-advanced" aria-expanded="false" aria-controls="medal-filter-fields"><span></span><i aria-hidden="true">+</i></button>
    <div id="medal-filter-fields" class="filter-fields filter-advanced" hidden></div>
   </div>
   <div id="medal-draft-filters" class="medal-draft-filters" hidden></div>
   <div class="filter-dialog-foot"><span id="medal-filter-matches" aria-live="polite"></span><button type="button" data-action="filter-reset">Сбросить</button><button type="button" data-action="filter-apply">Применить</button></div>
  </dialog>`;
 const form=$('#medal-filters');
 const dialog=$('#medal-filter-dialog');
 const counts=f=>f.conditions.length+f.effects.length+f.tags.length+f.types.length+Number(f.favorite)+Number(f.owned);
 const types=()=>['color','event'].map(k=>[k,words()[k]]);
 const effectsLabels=()=>[
  ...quickOptions.slice(0,2).map(([,id,en,ru])=>[id,filterLanguage==='en'?en:ru]),
  ...usedEffects.map(([key,ru])=>[key,filterLanguage==='en'?englishEffects[key]:ru])
 ];
 const tagLabel=(id,name)=>filterTagLabel(id,name,filterLanguage);
 const condLabel=key=>filterConditionLabel(key,filterLanguage,tags);
 const groupTitles=Object.fromEntries(tagGroups.map(([id,label])=>[id,label]));
 const groupId=t=>tagGroups.find(([, ,pat])=>pat.test(t.pair))?.[0]||'other';
 const groupedTags=Object.fromEntries(tagGroups.map(([id])=>[id,usedTags.filter(([,t])=>groupId(t)===id).map(([n,t])=>[n,t.name])]));
 function entries(f){
  const names={conditions:new Map(catalogConditions.map(c=>[c,condLabel(c)])),effects:new Map(effectsLabels()),tags:new Map(usedTags.map(([id,t])=>[id,tagLabel(id,t.name)])),types:new Map(types())};
  return [...['conditions','effects','tags','types'].flatMap(k=>f[k].map(v=>[k,String(v),names[k].get(String(v))||String(v)])),...(f.favorite?[['favorite','true',words().favorite]]:[]),...(f.owned?[['owned','true',words().owned]]:[])];
 }
 function results(f){
  const words=normalize(form.elements.q.value).split(' ').filter(Boolean);
  return searchable.filter(([m,text,t])=>(panel!=='fav'||fav.has(m.id))&&words.every(w=>text.includes(w)||(/[а-яё]/u.test(w)&&translatedSearch(m).includes(w)))&&matchMedalFilters(m,t,f,{type:isEvent(m)?'event':'color',favorite:fav.has(m.id),owned:owned.has(m.id)}));
 }
 function filterBar(){
  const tally=$('#medal-filter-count'), active=entries(filters);
  tally.hidden=!active.length;tally.textContent=active.length;
  $('#medal-active-filters').lang=filterLanguage;
  $('#medal-active-filters').innerHTML=active.map(([key,value,label])=>'<button type="button" class="filter-chip" data-filter-remove="'+key+'" data-value="'+esc(value)+'" aria-label="'+esc(words().remove+': '+label)+'">'+esc(label)+' <span aria-hidden="true">×</span></button>').join('');
 }
 function labelsFor(key){
  if(key==='conditions')return catalogConditions.map(c=>[c,condLabel(c),c+' '+filterConditionLabel(c,'ru',tags)]);
  if(key==='effects')return effectsLabels().map(([v,label])=>[v,label,[...effectGroups,...quickOptions.map(([,id,en,ru])=>[id,ru,en])].find(([id])=>id===v)?.[1]+' '+(englishEffects[v]||label)]);
  if(key==='types')return [...types().map(([v,label])=>['types',v,label]),['favorite','true',words().favorite],['owned','true',words().owned]];
  return [];
 }
 function selected(key,value){
  return Array.isArray(modalDraft[key])?modalDraft[key].map(String).includes(String(value)):!!modalDraft[key];
 }
 function choose(key,value,on){
  if(!Object.hasOwn(modalDraft,key))return;
  if(Array.isArray(modalDraft[key])){
   const v=key==='tags'?Number(value):value;
   modalDraft[key]=on?[...new Set([...modalDraft[key],v])]:modalDraft[key].filter(x=>x!==v);
  }else modalDraft[key]=on;
 }
 const groups=['conditions','effects','tags','types'];
 const groupCount=key=>modalDraft[key].length+(key==='types'?Number(modalDraft.favorite)+Number(modalDraft.owned):0);
 const checkbox=(key,value,label)=>'<label class="filter-check"><input type="checkbox" name="'+key+'" value="'+esc(value)+'" '+(selected(key,value)?'checked':'')+'><span>'+esc(label)+'</span></label>';
 function optionList(){
  const key=activeGroup,l=uiText[filterLanguage],list=$('#filter-option-list');
  if(!list||!key)return;
  const q=normalize(optionQuery),fits=(...v)=>!q||normalize(v.join(' ')).includes(q);
  const wrap=x=>'<div class="filter-checks">'+x.join('')+'</div>';
  let html='';
  if(key==='tags'){
   html=tagGroups.map(([id])=>{
    const group=filterLanguage==='en'?englishGroups[id]:groupTitles[id];
    const opts=groupedTags[id].map(([t,name])=>[t,tagLabel(t,name),name,filterTagLabel(t,name,'ru')]).filter(([,label,en,ru])=>fits(label,en,ru,group));
    return opts.length?'<section class="filter-tag-group"><h4>'+esc(group)+'</h4>'+wrap(opts.map(([t,label])=>checkbox('tags',t,label)))+'</section>':'';
   }).join('');
  }else{
   const options=labelsFor(key);
   const contents=key==='types'
    ?options.filter(([,v,label])=>fits(v,label,filterLocale.en[v],filterLocale.ru[v])).map(([type,v,label])=>checkbox(type,v,label))
    :options.filter(([v,label,aliases])=>fits(v,label,aliases)).map(([v,label])=>checkbox(key,v,label));
   html=contents.length?wrap(contents):'';
  }
  list.innerHTML=html||'<p class="filter-empty">'+esc(l.empty)+'</p>';
 }
 function advancedPanel(){
  const l=uiText[filterLanguage],f=$('#medal-filter-fields');
  f.hidden=!advancedOpen;
  $('[data-action="filter-advanced"]').setAttribute('aria-expanded',String(advancedOpen));
  $('[data-action="filter-advanced"] i').textContent=advancedOpen?'−':'+';
  if(!advancedOpen){f.innerHTML='';return;}
  f.innerHTML=groups.map((key,i)=>{
   const on=activeGroup===key, panelId='filter-panel-'+key;
   return '<div class="filter-group-unit" style="--group-row:'+(i+1)+'"><button type="button" class="filter-group-switch" data-advanced-group="'+key+'" aria-controls="'+panelId+'" aria-expanded="'+on+'"><span>'+esc(words()[key])+'</span><b data-group-count="'+key+'">'+(groupCount(key)||'')+'</b></button>'+
    '<section id="'+panelId+'" class="filter-group-panel" aria-label="'+esc(words()[key])+'" '+(on?'':'hidden')+'>'+(on?'<div class="filter-group-panel-head"><h3>'+esc(words()[key])+'</h3><input type="search" id="filter-option-search" aria-label="'+esc(l.search)+'" placeholder="'+esc(l.search)+'" value="'+esc(optionQuery)+'" autocomplete="off"></div><div id="filter-option-list"></div>':'')+'</section></div>';
  }).join('')+(!activeGroup?'<p class="filter-empty filter-select-prompt">'+esc(l.choose)+'</p>':'');
  optionList();
 }
 function updateQuick(){
  const en=filterLanguage==='en';
  $('#filter-quick-options').innerHTML=quickOptions.map(([key,id,english,ru],i)=>{
   const pressed=key==='types'?modalDraft.types.length===1&&modalDraft.types[0]==='color':selected(key,id);
   return '<button type="button" data-filter-quick="'+i+'" aria-pressed="'+pressed+'">'+esc(en?english:ru)+'</button>';
  }).join('');
 }
 function drawFilterDialog(){
  const l=words(),ui=uiText[filterLanguage];
  dialog.lang=filterLanguage;
  $('#medal-filter-eyebrow').textContent=filterLanguage==='en'?'Medal Builder':'Конструктор медалей';
  $('#medal-filter-title').textContent=l.heading;
  $('[data-action="filter-close"]').setAttribute('aria-label',l.close);
  $('[data-action="filter-reset"]').textContent=l.reset;
  const toggle=$('[data-action="filter-language"]');
  toggle.textContent=nextLanguage().toUpperCase();toggle.setAttribute('aria-label',l.language);
  toggle.setAttribute('title',l.language);
  $('#filter-quick-title').textContent=ui.quick;
  $('[data-action="filter-advanced"] span').textContent=ui.advanced;
  advancedPanel();showFilterCount();
 }
 function showFilterCount(){
  const n=counts(modalDraft), selectedList=$('#medal-draft-filters');
  $('#medal-filter-matches').textContent=words().matches+': '+results(modalDraft).length;
  $('[data-action="filter-apply"]').textContent=words().apply+(n?' · '+n:'');
  selectedList.hidden=!n;
  selectedList.setAttribute('aria-label',uiText[filterLanguage].selected);
  selectedList.innerHTML=entries(modalDraft).map(([key,value,label])=>'<button type="button" class="filter-chip" data-draft-remove="'+key+'" data-value="'+esc(value)+'" aria-label="'+esc(words().remove+': '+label)+'">'+esc(label)+' <span aria-hidden="true">×</span></button>').join('');
  groups.forEach(key=>{const c=$('[data-group-count="'+key+'"]');if(c)c.textContent=groupCount(key)||'';});
  updateQuick();
 }
 dialog.addEventListener('change',e=>{
  if(e.target.type!=='checkbox')return;
  const {name,value,checked}=e.target;choose(name,value,checked);showFilterCount();
 });
 dialog.addEventListener('input',e=>{
  if(e.target.id!=='filter-option-search')return;
  optionQuery=e.target.value;optionList();
 });
 dialog.addEventListener('close',()=>$('#medal-filter-toggle')?.focus({preventScroll:true}));
 const notify=text=>{$('#medal-status').textContent=text;};
 function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{notify('Браузер не разрешил сохранение. Набор можно скопировать ссылкой.');return false;}}
 function syncUrl(){
  const url=new URL(location.href),set=slotQuery(slots);
  if(set)url.searchParams.set('set',set);else url.searchParams.delete('set');
  history.replaceState(history.state,'',url);
 }
 function change(next,message){
  if(slotQuery(next)===slotQuery(slots))return false;
  undo.push(slots);if(undo.length>25)undo.shift();
  slots=next;target=null;syncUrl();render();notify(message);return true;
 }
 function add(id,index,from=null){
  if(!byId.has(id))return false;
  const next=placeMedal(slots,index,id,from);
  return change(next,from===null?'Слот '+(index+1)+': '+name(id):'Медали переставлены.');
 }
 function stats(){
  const equipped=slots.flatMap((id,i)=>id?[{medal:byId.get(id),slot:i+1}]:[]);
  const counts=medalTagCounts(equipped.map(x=>x.medal),tags);
  const tally=qty=>counts.filter(([,n])=>n===qty);
  const trio=tally(3),pair=tally(2),solo=tally(1);
  const russian=effectLanguage==='ru';
  const copy=s=>{
   const t=russian?medalEffectRussian(s,tags).text:String(s||'');
   return esc(t).replace(/([+−-]?\d+(?:[.,]\d+)?\s*%|\d+(?:[.,]\d+)?\s*сек\.|\d+(?:[.,]\d+)?\s+second\(s\))/giu,'<mark>$1</mark>');
  };
  const tagTitle=t=>esc(filterTagLabel(t,tags[t].name,effectLanguage));
  const chips=()=>'<div class="gear-tiers" aria-label="Активные уровни бонусов"><div class="gear-level" data-level="3" data-active="'+!!trio.length+'"><strong>×3</strong><span>Тройные</span><b>'+trio.length+'</b></div><div class="gear-level" data-level="2" data-active="'+!!pair.length+'"><strong>×2</strong><span>Парные</span><b>'+pair.length+'</b></div></div>';
  const tier=(entries,n,label)=>entries.length?'<section class="gear-bonus-group" data-bonus-tier="'+n+'"><h4><span aria-hidden="true">×'+n+'</span> '+label+'</h4><ul lang="'+effectLanguage+'">'+entries.map(([t])=>'<li><b>'+tagTitle(t)+'</b><span>'+copy(n===3?tags[t].trio:tags[t].pair)+'</span></li>').join('')+'</ul></section>':'';
  const none='<div class="gear-no-bonus" data-bonus-tier="0"><b>0</b><div><strong>Активных бонусов нет</strong><p>'+(equipped.length?'Для бонуса нужен общий тег хотя бы у двух медалей.':'Добавь медали с общими тегами, чтобы увидеть бонусы.')+'</p></div></div>';
  const effects=equipped.length?'<ul class="gear-effect-list">'+equipped.map(({medal,slot})=>'<li><span class="gear-effect-number" aria-label="Слот '+slot+'">0'+slot+'</span>'+icon(medal.id,false)+'<div><h4>'+esc(medal.name.replace(/ Medal$/,''))+'</h4><p>'+copy(medal.trait)+'</p></div></li>').join('')+'</ul>':'<p class="gear-detail-empty">Добавь медаль, и её эффект появится здесь.</p>';
  const tagTiles=(rows,n)=>rows.length?'<div class="gear-tag-list" data-tag-tier="'+n+'">'+rows.map(([id])=>'<span class="'+(n>1?'has-bonus':'')+'">'+tagTitle(id)+' <b>×'+n+'</b></span>').join('')+'</div>':'';
  const tagView=counts.length?'<div class="gear-tag-groups">'+tagTiles(trio,3)+tagTiles(pair,2)+tagTiles(solo,1)+'</div>':'<p class="gear-detail-empty">У выбранных медалей пока нет тегов.</p>';
  $('#medal-breakdown').innerHTML='<div class="gear-foot gear-results"><section class="gear-bonuses"><div class="gear-result-head"><h3>Бонусы набора</h3><button type="button" class="gear-lang" data-action="effect-language" aria-label="'+(russian?'Показать эффекты на английском':'Показать эффекты на русском')+'" title="'+(russian?'Показать эффекты на английском':'Показать эффекты на русском')+'">'+(russian?'EN':'RU')+'</button></div>'+
    ((trio.length||pair.length)?chips()+tier(trio,3,'Тройной бонус')+tier(pair,2,'Парный бонус'):none)+'</section>'+
    '<section class="gear-breakdown"><div class="medal-info-tabs" role="group" aria-label="Свойства набора">'+
    ['effects','tags'].map(k=>'<button type="button" data-info="'+k+'" aria-pressed="'+(info===k)+'">'+(k==='effects'?'Эффекты · '+equipped.length:'Теги · '+counts.length)+'</button>').join('')+
    '</div><div lang="'+effectLanguage+'">'+(info==='tags'?tagView:effects)+'</div></section></div>';
 }
 function renderSlots(){
  const used=slots.filter(Boolean).length;
  $('#medal-capacity').textContent=used+' / '+SLOT_COUNT+' экипировано';
  const targetNote=$('#medal-target-note');targetNote.hidden=target===null;targetNote.textContent=target===null?'':'Выбор медали в слот '+(target+1);
  $('#medal-tip').textContent=target===null?'Перетащи за значок медали или сначала выбери слот нажатием.':'Выбран слот '+(target+1)+'. Нажми «В слот» на карточке или перетащи медаль.';
  $('#gear-slots').innerHTML=slots.map((id,i)=>'<div class="slot gear-slot'+(id?'':' empty')+'" data-drop="'+i+'" data-filled="'+(id!==null)+'"'+(target===i?' data-target="true"':'')+'>'+
   '<span class="slot-index">0'+(i+1)+'</span>'+
   '<button type="button" class="slot-select" data-pick="'+i+'" aria-label="'+esc('Выбрать слот '+(i+1)+(id?', '+name(id):', пустой'))+'" aria-pressed="'+(target===i)+'"'+(id?' data-drag-medal="'+id+'" data-drag-slot="'+i+'"':'')+'>'+
    '<span class="slot-disc">'+(id?icon(id,false):'<span aria-hidden="true">+</span>')+'</span><strong>'+esc(id?name(id).replace(/ Medal$/,''):'Пустой слот')+'</strong><span class="slot-meta">'+(target===i?'Выбран':id?'Заменить / перетащить':'Выбрать слот')+'</span></button>'+
   (id?'<button type="button" class="slot-remove" data-remove="'+i+'" aria-label="Убрать медаль из слота '+(i+1)+'">×</button>':'')+'</div>').join('');
  for(const k of ['share','save','clear'])$('[data-action="'+k+'"]').disabled=!used;
  $('[data-action=undo]').disabled=!undo.length;
  stats();
 }
 function cards(){
  const match=results(filters);
  for(const button of root.querySelectorAll('[data-catalog-language]'))button.setAttribute('aria-pressed',String(button.dataset.catalogLanguage===catalogLanguage));
  filterBar();
  const active=slots.filter((v,i)=>v&&i!==target).map(id=>byId.get(id));
  const overlap=m=>m.tags.filter(t=>active.some(x=>x.tags.includes(t))).length;
  if(target!==null)match.sort(([a],[b])=>overlap(b)-overlap(a));
  $('#medal-total').textContent=match.length+' '+({one:'медаль',few:'медали',many:'медалей'}[medalPlural.select(match.length)]||'медалей');
  const dest=target??slots.indexOf(null);
  $('#results').innerHTML=(match.slice(0,visible).map(([m],i)=>{
   const f=fav.has(m.id),ownedFlag=owned.has(m.id),worn=slots.filter(id=>m.id===id).length;
   const translated=catalogLanguage==='ru'?translateEffect(m.trait):null;
   const trait=translated?.complete?translated.text:m.trait;
   const traitLanguage=translated?.complete?'ru':'en';
   return '<article class="medal-card" data-drag-medal="'+m.id+'" style="--deal:'+Math.min(i,6)+'">'+
    '<div class="medal-card-top"><div class="medal-card-image">'+icon(m.id)+'</div><div><h3>'+esc(m.name.replace(/ Medal$/,''))+'</h3>'+(worn?'<span class="medal-worn">В наборе ×'+worn+'</span>':'<span class="medal-grip" aria-hidden="true">⋮⋮ Перетащи в слот</span>')+'<span class="medal-type-label" data-type="'+(isEvent(m)?'event':'color')+'">'+(isEvent(m)?'Ивентовая':'Цветная')+'</span>'+'</div>'+
    '<button type="button" class="medal-star" data-fav="'+m.id+'" aria-pressed="'+f+'" aria-label="'+(f?'Убрать из избранного: ':'В избранное: ')+esc(m.name)+'">'+(f?'★':'☆')+'</button></div>'+
    '<p class="medal-trait" lang="'+traitLanguage+'" data-no-l10n>'+esc(trait)+'</p><div class="medal-card-tags" lang="'+catalogLanguage+'" data-no-l10n>'+tagNames(m,catalogLanguage).slice(0,3).map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'+
    '<div class="medal-card-actions"><button type="button" class="medal-owned" data-owned="'+m.id+'" aria-pressed="'+ownedFlag+'" aria-label="'+esc((ownedFlag?'Снять отметку: ':'Отметить «У меня есть»: ')+m.name)+'">'+(ownedFlag?'✓ Есть':'У меня есть')+'</button><button type="button" class="medal-equip" data-equip="'+m.id+'" '+(dest<0?'disabled':'')+'>'+(dest<0?'Выбери слот для замены':target===null?'В набор':'В слот '+(dest+1))+'</button></div></article>';
  }).join('')||'<p class="medal-empty">'+(panel==='fav'&&!fav.size?'Пока пусто. Нажми на звёздочку у любой медали в каталоге.':'Медалей по этим фильтрам нет.')+'</p>')+
  (match.length>visible?'<button class="more-results" type="button" data-action="more">Показать ещё</button>':'');
 }
 function savedSets(){
  $('#medal-total').textContent=saved.length+' сохранено';
  $('#medal-saved').innerHTML=saved.length?'<div class="medal-saved-grid">'+saved.map((a,i)=>'<article class="medal-saved-card"><h3>Набор '+(i+1)+'</h3><div class="saved-medal-row">'+a.map(id=>id?'<div>'+icon(id)+'<span>'+esc(name(id).replace(/ Medal$/,''))+'</span></div>':'<div class="saved-empty">Пустой слот</div>').join('')+'</div><div class="saved-actions"><button type="button" data-load="'+i+'">Открыть набор</button><button type="button" data-forget="'+i+'">Удалить</button></div></article>').join('')+'</div>':'<p class="medal-empty">Собери свой набор и нажми «Сохранить набор».</p>';
 }
 function library(){
  $('#medal-panels').innerHTML=Object.entries(panels).map(([k,label])=>'<button type="button" data-panel="'+k+'" aria-controls="'+(k==='saved'?'medal-saved':'medal-browse')+'" aria-pressed="'+(panel===k)+'">'+label+' <span>'+(k==='saved'?saved.length:k==='fav'?fav.size:items.length)+'</span></button>').join('');
  $('#medal-browse').hidden=panel==='saved';$('#medal-saved').hidden=panel!=='saved';
  if(panel==='saved')savedSets();else cards();
 }
 function render(){renderSlots();library();}
 function focus(attr,value){root.querySelector('['+attr+'="'+value+'"]')?.focus({preventScroll:true});}
 function swapPanel(k){if(!Object.hasOwn(panels,k))return;panel=k;visible=30;library();focus('data-panel',k);}
 form.onsubmit=e=>e.preventDefault();
 form.oninput=()=>{visible=30;cards();};
 root.addEventListener('click',e=>{
  if(skipClick){e.preventDefault();skipClick=false;return;}
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.panel){swapPanel(d.panel);return;}
  if(d.filterQuick!=null){
   const [key,id]=quickOptions[+d.filterQuick];
   if(key==='types')modalDraft.types=b.getAttribute('aria-pressed')==='true'?[]:['color'];
   else choose(key,id,!selected(key,id));
   optionList();showFilterCount();focus('data-filter-quick',d.filterQuick);return;
  }
  if(d.advancedGroup){
   activeGroup=activeGroup===d.advancedGroup?null:d.advancedGroup;
   optionQuery='';advancedPanel();focus('data-advanced-group',d.advancedGroup);return;
  }
  if(d.draftRemove){
   const selectedBar=$('#medal-draft-filters'),x=selectedBar.scrollLeft;
   choose(d.draftRemove,d.value,false);optionList();showFilterCount();selectedBar.scrollLeft=x;
   (selectedBar.querySelector('button')||$('[data-action="filter-apply"]')).focus({preventScroll:true});return;
  }
  if(d.filterRemove){
   const key=d.filterRemove;
   if(Array.isArray(filters[key]))filters[key]=filters[key].filter(x=>String(x)!==d.value);else filters[key]=false;
   visible=30;cards();$('#medal-filter-toggle').focus({preventScroll:true});return;
  }
  if(d.owned){
   const id=+d.owned;if(owned.has(id))owned.delete(id);else owned.add(id);
   persist(keyFor.owned,[...owned]);library();
   const button=$('[data-owned="'+id+'"]');if(button)button.focus({preventScroll:true});else $('#medal-filter-toggle').focus({preventScroll:true});return;
  }
  if(d.action==='filters'){modalDraft=structuredClone(filters);advancedOpen=false;activeGroup='conditions';optionQuery='';drawFilterDialog();dialog.showModal();$('.filter-dialog-body').scrollTop=0;return;}
  if(d.action==='filter-advanced'){
   advancedOpen=!advancedOpen;
   if(advancedOpen&&!activeGroup)activeGroup='conditions';
   advancedPanel();return;
  }
  if(d.action==='filter-language'){
   const body=$('.filter-dialog-body'),scroll=body.scrollTop;
   filterLanguage=nextLanguage();
   try{localStorage.setItem('opbr.medals.filter-language',filterLanguage);}catch{}
   drawFilterDialog();body.scrollTop=scroll;filterBar();b.focus({preventScroll:true});return;
  }
  if(d.action==='filter-close'){dialog.close();return;}
  if(d.action==='filter-reset'){modalDraft=blankFilters();drawFilterDialog();return;}
  if(d.action==='filter-apply'){filters=structuredClone(modalDraft);visible=30;dialog.close();cards();return;}
  if(d.info){info=d.info;stats();focus('data-info',info);return;}
  if(d.catalogLanguage){
   if(d.catalogLanguage!==catalogLanguage){
    catalogLanguage=d.catalogLanguage;
    try{localStorage.setItem('opbr.medals.catalog-language',catalogLanguage);}catch{}
    cards();
   }
   return;
  }
  if(d.action==='effect-language'){
   effectLanguage=effectLanguage==='ru'?'en':'ru';
   try{localStorage.setItem('opbr.medals.effect-language',effectLanguage);}catch{}
   stats();focus('data-action','effect-language');return;
  }
  if(d.pick!=null){
   target=target===+d.pick?null:+d.pick;
   if(panel==='saved')panel='catalog';visible=30;render();
   focus('data-pick',d.pick);return;
  }
  if(d.remove!=null){const index=+d.remove,n=[...slots];n[index]=null;if(change(n,'Слот '+(index+1)+' освобождён.'))focus('data-pick',index);return;}
  if(d.equip){
   const index=target??slots.indexOf(null);
   if(add(+d.equip,index)){
    const btn=root.querySelector('[data-equip="'+d.equip+'"]');
    if(btn&&!btn.disabled)btn.focus({preventScroll:true});else focus('data-pick',index);
   }
   return;
  }
  if(d.fav){
   const id=+d.fav;
   if(fav.has(id))fav.delete(id);else fav.add(id);
   persist(keyFor.fav,[...fav]);library();
   if(root.querySelector('[data-fav="'+id+'"]'))focus('data-fav',id);else focus('data-panel','fav');
   return;
  }
  if(d.load!=null){
   const n=saved[+d.load];if(!n)return;
   change([...n],'Набор '+(+d.load+1)+' открыт.');focus('data-load',d.load);return;
  }
  if(d.forget!=null){
   const i=+d.forget;if(!saved[i])return;
   saved=saved.filter((_,j)=>j!==i);
   if(persist(keyFor.saved,saved))notify('Набор удалён из сохранённых. Текущий состав не изменился.');
   library();focus('data-panel','saved');return;
  }
  if(d.action==='save'){
   if(!slots.some(Boolean))return;
   if(saved.some(a=>slotQuery(a)===slotQuery(slots))){notify('Этот набор уже сохранён.');return;}
   saved=[...saved,[...slots]];
   if(persist(keyFor.saved,saved))notify('Набор сохранён в «Моих наборах».');
   library();
  }else if(d.action==='share'){
   const url=new URL(location.href);url.hash='medals';
   if(navigator.clipboard)navigator.clipboard.writeText(url.href).then(()=>notify('Ссылка на набор скопирована.'),()=>notify(url.href));
   else notify(url.href);
  }else if(d.action==='undo'&&undo.length){
   slots=undo.pop();target=null;syncUrl();render();notify('Последнее изменение отменено.');
  }else if(d.action==='clear'){
   change(parse([]),'Набор очищен. Можно отменить.');
  }else if(d.action==='more'){
   const before=visible;visible+=30;cards();
   $('#results').querySelectorAll('.medal-equip')[before]?.focus({preventScroll:true});
  }else if(d.action==='reset'){form.reset();filters=blankFilters();visible=30;cards();form.elements.q.focus();}
 });
 function setHover(slot){
  if(highlight===slot)return;
  highlight?.removeAttribute('data-over');
  highlight=slot;
  if(highlight)highlight.dataset.over='true';
 }
 function hitSlot(x,y){
  const slot=document.elementFromPoint(x,y)?.closest('[data-drop]');
  return root.contains(slot)?slot:null;
 }
 function scrollDrag(){
  if(!drag?.ghost||!root.isConnected){raf=0;return;}
  const {clientX,clientY}=drag,edge=76;
  const dy=clientY<edge?-Math.ceil((edge-clientY)/4):clientY>innerHeight-edge?Math.ceil((clientY-innerHeight+edge)/4):0;
  if(dy){window.scrollBy({top:dy,behavior:'instant'});setHover(hitSlot(clientX,clientY));}
  raf=requestAnimationFrame(scrollDrag);
 }
 function endDrag(){
  cancelAnimationFrame(raf);raf=0;
  drag?.ghost?.remove();
  drag=null;delete root.dataset.dragging;
  setHover(null);
 }
 // Touch begins on the icon so the rest of the card stays scrollable.
 function startDrag(e){
  if(drag||e.button!==0||!e.isPrimary)return;
  const node=e.target.closest('[data-drag-medal]');
  if(!node||e.target.closest('.medal-star,.medal-equip,.medal-owned,.slot-remove'))return;
  const id=+node.dataset.dragMedal;
  if(!byId.has(id))return;
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,id,from:node.hasAttribute('data-drag-slot')?+node.dataset.dragSlot:null,ghost:null};
 }
 function moveDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  if(e.pointerType!=='touch'&&!e.buttons){endDrag();return;}
  if(!drag.ghost){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
   drag.ghost=document.createElement('div');drag.ghost.className='medal-drag-ghost';drag.ghost.setAttribute('aria-hidden','true');
   drag.ghost.innerHTML=icon(drag.id,false)+'<span>'+esc(name(drag.id).replace(/ Medal$/,''))+'</span>';
   document.body.append(drag.ghost);
   if(e.pointerType!=='touch')root.setPointerCapture(e.pointerId);
   root.dataset.dragging='true';
  }
  e.preventDefault();
  drag.ghost.style.transform='translate('+Math.round(e.clientX+12)+'px,'+Math.round(e.clientY+13)+'px)';
  drag.clientX=e.clientX;drag.clientY=e.clientY;
  if(!raf)raf=requestAnimationFrame(scrollDrag);
  setHover(hitSlot(e.clientX,e.clientY));
 }
 function dropDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  const {id,from,ghost}=drag;
  const slot=ghost?hitSlot(e.clientX,e.clientY):null;
  endDrag();
  if(!ghost)return;
  skipClick=true;setTimeout(()=>{skipClick=false;},0);
  if(slot&&root.contains(slot)){const i=+slot.dataset.drop;if(add(id,i,from))focus('data-pick',i);}
 }
 root.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startDrag(e);});
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')moveDrag(e);});
 root.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')dropDrag(e);});
 // Explicit touch handling also covers browsers that cancel touch pointers while scrolling.
 const touchPoint=(e,t)=>({target:e.target,pointerType:'touch',pointerId:'touch:'+t.identifier,
  clientX:t.clientX,clientY:t.clientY,button:0,isPrimary:true,preventDefault:()=>{if(e.cancelable)e.preventDefault();}});
 root.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)return;
  const point=touchPoint(e,e.changedTouches[0]);
  // Touch hit slop can retarget the artwork to a nearby button.
  point.target=document.elementFromPoint(point.clientX,point.clientY);
  if(!point.target?.closest('.medal-card-image,.slot-disc'))return;
  startDrag(point);
  if(drag?.pointer===point.pointerId){drag.tapTarget=point.target;point.preventDefault();}
 },{passive:false});
 root.addEventListener('touchmove',e=>{
  const t=Array.from(e.changedTouches).find(t=>drag?.pointer==='touch:'+t.identifier);
  if(!t)return;
  if(e.touches.length!==1){endDrag();return;}
  if(e.cancelable)e.preventDefault();
  moveDrag(touchPoint(e,t));
 },{passive:false});
 root.addEventListener('touchend',e=>{
  const t=Array.from(e.changedTouches).find(t=>drag?.pointer==='touch:'+t.identifier);
  if(!t)return;
  const tap=drag.ghost?null:drag.tapTarget?.closest('[data-drag-slot]');
  dropDrag(touchPoint(e,t));
  tap?.click();
 });
 root.addEventListener('touchcancel',e=>{if(Array.from(e.changedTouches).some(t=>drag?.pointer==='touch:'+t.identifier))endDrag();});
 root.addEventListener('pointerleave',()=>{if(drag&&typeof drag.pointer==='number'&&!drag.ghost)endDrag();});
 const cancelPointer=e=>{if(drag?.pointer===e.pointerId)endDrag();};
 root.addEventListener('pointercancel',cancelPointer);
 root.addEventListener('lostpointercapture',e=>{if(e.target===root)cancelPointer(e);});
 root.addEventListener('contextmenu',e=>{if(drag&&e.target.closest('.medal-card-image,.slot-disc'))e.preventDefault();});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){if(drag)endDrag();if(target!==null){const i=target;target=null;render();focus('data-pick',i);}}});
 render();
}
