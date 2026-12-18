(()=>{
 'use strict';
 const key='opbr.ui.language.v1', ru='ru', en='en';
 const allowed=x=>x===ru||x===en, valid=new URLSearchParams(location.search).get('lang');
 let stored='';try{stored=localStorage.getItem(key);}catch{}
 const language=allowed(valid)?valid:allowed(stored)?stored:ru;
 if(allowed(valid))try{localStorage.setItem(key,valid)}catch{}
 document.documentElement.lang=language;
 const english=language===en, dict=Object.create(null), cyr=/[А-ЯЁа-яё]/;
 const normal=s=>String(s).normalize('NFC').trim().replace(/[\u00a0\s]+/gu,' ');
 const never='[data-opbr-original],[data-no-l10n],script,style,textarea,code,pre,[contenteditable=true],.player-name,.player-bio,.player-tagline,.opbr-chat-sender,.opbr-chat-quote,.opbr-chat-reply-draft-text,.opbr-chat-pin-copy>p,.opbr-chat-pin-copy>strong,.opbr-community-message>p,.opbr-mail-text,.opbr-wish-answer,.opbr-review-author,.opbr-review-text,.opbr-review-point dd';
 const userTitles='.opbr-mail-message-title';
 const attrs=['aria-label','title','placeholder','alt'];
 const template=[
  [/^Персонажи (EX|BF|SP)$/u,(_,n)=>n+' characters'],
  [/^(Эффекты|Теги|Фильтры) · (\d+)$/u,(_,k,n)=>(dict[k]||k)+' · '+n],
  [/^Оценки даны для справки и не являются официальным рейтингом игры\. Мета-ранг на (.+)\.$/u,(_,date)=>'Ratings are informational, not official in-game rankings. Meta rank as of '+date+'.'],
  [/^Страница (\d+) из (\d+)$/u,(_,p,n)=>'Page '+p+' of '+n],
  [/^В наборе ×(\d+)$/u,(_,n)=>'In set ×'+n],
  [/^Мои наборы \((\d+)\)$/u,(_,n)=>'My sets ('+n+')'],
  [/^Набор (\d+)$/u,(_,n)=>'Set '+n],
  [/^Дат: (\d+) · Записей: (\d+)$/u,(_,a,b)=>'Dates: '+a+' · Entries: '+b],
  [/^Версий: (\d+)$/u,(_,n)=>'Versions: '+n],
  [/^Почта: (\d+) непрочитанн[а-я]+$/u,(_,n)=>'Inbox: '+n+' unread'],
  [/^Активные браузеры за последние 3 минуты: (.+)$/u,(_,n)=>'Active browsers in the last 3 minutes: '+n],
  [/^Навык\s+(\d+)$/iu,(_,n)=>'Skill '+n],
  [/^Трейт\s+(\d+)$/iu,(_,n)=>'Trait '+n],
  [/^(Урон|Сила навыка|Сила атаки|Откат|Перезарядка|Длительность|Время действия|Вероятность|Шанс|Количество ударов|Дальность|Зона действия|Радиус|Эффект|Урон по КД|Урон за удар|Урон при попадании|HP|Уровень)\s*:\s*(.+)$/iu,(m,k,v)=>shortStat(k)+': '+statValue(v)],
  [/^(\d+(?:[.,]\d+)?)\s*(?:сек(?:унд[а-я]*)?\.?|с)(?=$|\s)/iu,(m,n)=>n.replace(',','.')+' s'],
  [/^(Найдено|Показано|Результаты|В рейтинге|Онлайн|Прочитано|Участники|Пользователи онлайн)\s*:\s*(.+)$/iu,(_,k,n)=>(dict[k]||k)+': '+n],
  [/^(Каталог|Зона|Ранг|Уровень|Переименовать|Поднять|Опустить)\s+(.+)$/u,(_,v,s)=>(dict[v]||({'Каталог':'Catalog','Зона':'Zone','Ранг':'Tier','Уровень':'Level','Переименовать':'Rename','Поднять':'Move up','Опустить':'Move down'})[v]||v)+' '+(dict[s]||s)],
  [/^Убрать (.+) из ранга (.+)$/u,(_,n,r)=>'Remove '+n+' from tier '+r],
  [/^Удалить сообщение (.+)$/u,(_,n)=>'Delete message by '+n],
  [/^Закрепить сообщение (.+)$/u,(_,n)=>'Pin message by '+n],
  [/^Вставить (.+)$/u,(_,e)=>'Insert '+e],
  [/^Ответ для (.+)$/u,(_,v)=>'Reply to '+v],
  [/^(.+), ранг (.+)$/u,(_,v,r)=>v+', tier '+r],
  [/^(.+), без ранга$/u,(_,v)=>v+', unranked'],
  [/^(.+) убран из рейтинга\.$/u,(_,v)=>v+' removed from the tier list.'],
  [/^(.+): есть непрочитанные сообщения$/u,(_,v)=>(dict[v]||v)+': unread messages'],
  [/^(.+): есть новые сообщения$/u,(_,v)=>(dict[v]||v)+': new messages'],
  [/^(.+) \|\s*OPBRBase$/u,(_,v)=>(dict[v]||v)+' | OPBRBase'],
  [/^(.+) · OPBRBase$/u,(_,v)=>(dict[v]||v)+' · OPBRBase'],
  [/^(\d+)\s+тег(?:а|ов)?$/iu,(_,n)=>n+' '+(n==='1'?'tag':'tags')],
  [/^(\d+)\s+(?:персонаж|персонажа|персонажей)$/iu,(_,n)=>n+' '+(n==='1'?'character':'characters')],
  [/^Ранг (\S+)$/u,(_,n)=>'Tier '+n],
  [/^Часть (\d+)$/u,(_,n)=>'Part '+n]
 ];
 function shortStat(k){return dict[normal(k)]||({'Откат':'Cooldown','Длительность':'Duration','Вероятность':'Chance','Время действия':'Duration','Количество ударов':'Hits','Радиус':'Radius','Дальность':'Range','Сила навыка':'Skill power','Урон':'Damage'})[k]||k;}
 function statValue(v){
  return v.replace(/(\d(?:[.,]\d+)?)\s*сек(?:унд[а-я]*)?\.?(?=$|[\s),;])/giu,'$1 s')
   .replace(/(\d+)\s*(?:ударов|удара|удар)(?=$|[\s),;])/giu,'$1 hits')
   .replace(/\b(\d),(\d)\b/g,'$1.$2');
 }
 function t(s){
  if(!english||typeof s!=='string'||!cyr.test(s))return s;
  const k=normal(s);
  let v=dict[k];
  if(!v){
   for(const [pattern,fn] of template){if(pattern.test(k)){v=k.replace(pattern,fn);break}}
  }
  if(!v&&k.endsWith('…')&&dict[k.slice(0,-1)])v=dict[k.slice(0,-1)]+'…';
  if(!v&&k.endsWith(':')&&dict[k.slice(0,-1)])v=dict[k.slice(0,-1)]+':';
  if(!v)return s;
  return (s.match(/^\s*/u)?.[0]||'')+v+(s.match(/\s*$/u)?.[0]||'');
 }
 function set(next){
  if(!allowed(next))return;
  const u=new URL(location.href);u.searchParams.set('lang',next);
  try{localStorage.setItem(key,next)}catch{}
  if(next!==language||location.href!==u.href)location.assign(u.href);
 }
 const protectedText=el=>!!(el?.closest(never)&&!el?.closest('[data-opbr-ui]'))||(!!el?.closest(userTitles)&&!el.closest('.opbr-mail-message[data-system-notice]'));
 function visitText(node){
  if(!protectedText(node.parentElement)){
   const authEmail=english&&normal(node.nodeValue)==='Почта'&&node.parentElement?.matches('.player-auth label')&&node.parentElement.querySelector('input[type=email]');
   const result=authEmail?'Email address':t(node.nodeValue);
   if(result!==node.nodeValue){if(node.parentElement?.matches('option:not([value])'))node.parentElement.value=node.parentElement.value;node.nodeValue=result;}
  }
 }
 function visitAttrs(el){
  if(el.closest(never)&&!el.matches('textarea'))return;
  for(const name of attrs)if(el.hasAttribute(name)){
   const value=el.getAttribute(name),result=t(value);
   if(result!==value)el.setAttribute(name,result);
  }
 }
 function apply(root){
  if(!english||!root)return;
  if(root.nodeType===3){visitText(root);return;}
  if(root.nodeType===1)visitAttrs(root);
  if(!root.querySelectorAll)return;
  for(const el of root.querySelectorAll('[aria-label],[title],[placeholder],[alt]'))visitAttrs(el);
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode()))visitText(node);
  const title=t(document.title);if(title!==document.title)document.title=title;
 }
 let observer,frame=0;const queued=new Set();
 function schedule(n){
  if(!n||!n.isConnected)return;
  queued.add(n);if(frame)return;
  frame=setTimeout(()=>{
   frame=0;const work=[...queued];queued.clear();const set=new Set(work);
   for(const node of work){
    if(!node.isConnected)continue;
    let parent=node.parentNode, covered=false;
    while(parent){if(set.has(parent)){covered=true;break;}parent=parent.parentNode}
    if(!covered)apply(node);
   }
  });
 }
 function syncControls(){
  for(const button of document.querySelectorAll('[data-opbr-lang]')){
   button.setAttribute('aria-pressed',String(button.dataset.opbrLang===language));
  }
  const picker=document.querySelector('.opbr-language');
  picker?.setAttribute('aria-label',english?'Site language':'Язык сайта');
 }
 document.addEventListener('click',event=>{const button=event.target.closest?.('[data-opbr-lang]');if(button)set(button.dataset.opbrLang);});
 function init(){
  syncControls();
  if(!english)return;
  apply(document.body);
 }
 function watch(){
  if(!english||observer||!document.documentElement)return;
  observer=new MutationObserver(changes=>{
   for(const change of changes){
    if(change.type==='childList')change.addedNodes.forEach(schedule);
    else schedule(change.target);
   }
  });
  observer.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:attrs,characterData:true,childList:true});
 }
 const ready=english?fetch('data/ui-en.json?v=1',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{
  if(data&&typeof data==='object')for(const [k,v] of Object.entries(data))if(typeof v==='string')dict[normal(k)]=v;
  syncControls();if(document.body)apply(document.body);
 }).catch(()=>{}):Promise.resolve();
 globalThis.OPBRLang=Object.freeze({language,english,t,set,ready,apply,statValue});
 watch();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
