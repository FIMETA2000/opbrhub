(() => {
 'use strict';
 const doc=document, root=doc.documentElement;
 const trigger=doc.querySelector('[data-site-players]');
 if(!trigger||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 const tr=(ru,en)=>root.lang==='en'?en:ru;
 const make=(tag,cls='')=>Object.assign(doc.createElement(tag),{className:cls});
 const button=(txt,cls='chip')=>Object.assign(make('button',cls),{type:'button',textContent:txt});
 const idOK=id=>typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
 const session=()=>globalThis.OPBRAccountAPI?.local===true&&globalThis.OPBRAccountAPI.session()?.id||'';
 const isMirror=location.origin==='https://fimeta2000.github.io'&&location.pathname.startsWith('/opbrhub/');
 const demo=isMirror&&new URLSearchParams(location.search).get('playersDemo')==='1';
 const samples=[
  {id:'c7ef8306-8e1b-4f10-a31f-d8276f701168',nick:'Комета',avatarId:357},
  {id:'fb0c1dad-8cd8-427b-b21e-b6d658565cea',nick:'Шторм',avatarId:133},
  {id:'521dd9f0-d4b4-442c-aa36-2b6ed877614f',nick:'Фонарь',avatarId:318}
 ];
 let samplePreferences={listed:false,showOnline:false};
 const provider=()=>demo?{
  list:async mode=>({players:mode==='online'?samples.slice(0,2):samples}),
  getPreference:async()=>samplePreferences,
  setPreference:async value=>(samplePreferences=value)
 }:globalThis.OPBRSitePlayersData;
 const dialog=make('dialog','opbr-site-players');
 dialog.id='opbr-site-players';
 dialog.setAttribute('aria-labelledby','opbr-site-players-title');
 dialog.dataset.noL10n='';
 const head=make('header','opbr-site-players-head');
 const title=make('h2');
 title.id='opbr-site-players-title';
 const close=button('');
 head.append(title,close);
 const tabs=make('div','opbr-site-players-tabs');
 tabs.setAttribute('role','tablist');
 const modes=['online','players'];
 const tab=Object.fromEntries(modes.map(key=>{
  const b=button('');b.id='opbr-site-players-tab-'+key;
  b.setAttribute('role','tab');b.setAttribute('aria-controls','opbr-site-players-panel');
  b.addEventListener('click',()=>switchMode(key));tabs.append(b);return [key,b];
 }));
 const demoNotice=make('p','meta opbr-site-players-demo');
 demoNotice.hidden=!demo;
 const panel=make('div','opbr-site-players-panel');
 panel.id='opbr-site-players-panel';panel.setAttribute('role','tabpanel');panel.tabIndex=0;
 const live=make('p','meta opbr-site-players-live');
 live.setAttribute('role','status');
 const list=make('ul','opbr-site-players-list');
 const actions=make('div','opbr-site-players-actions');
 const refresh=button('');
 const more=button('');
 more.hidden=true;
 actions.append(refresh,more);panel.append(live,list,actions);
 const settings=make('details','opbr-site-players-preferences');
 const summary=make('summary');
 const listed=Object.assign(make('input'),{type:'checkbox'});
 const showOnline=Object.assign(make('input'),{type:'checkbox'});
 const labelListed=make('span');
 const labelOnline=make('span');
 const wrap=(input,label)=>{const box=make('label');box.append(input,label);return box;};
 const hint=make('p','meta');
 const prefMsg=make('p','meta');
 prefMsg.setAttribute('role','status');
 const save=button('');
 settings.append(summary,hint,wrap(listed,labelListed),wrap(showOnline,labelOnline),save,prefMsg);
 dialog.append(head,demoNotice,tabs,panel,settings);
 doc.body.append(dialog);
 let mode='online', cursor, readGen=0, prefGen=0, ids=new Set(), working=false, preferenceLoaded=false;
 function labels(){
  const name=tr('На сайте','On site');
  trigger.querySelector('span').textContent=name;
  trigger.setAttribute('aria-label',name);trigger.title=name;
  title.textContent=name;
  close.textContent=tr('Закрыть','Close');
  tab.online.textContent=tr('Сейчас онлайн','Online now');
  tab.players.textContent=tr('Игроки','Players');
  tabs.setAttribute('aria-label',tr('Списки игроков','Player lists'));
  demoNotice.textContent=tr('Предпросмотр: это вымышленные игроки. Настройки действуют только здесь.','Preview: fictional players. Settings only apply here.');
  refresh.textContent=tr('Обновить','Refresh');
  more.textContent=tr('Показать ещё','Load more');
  summary.textContent=tr('Моя видимость','My visibility');
  hint.textContent=tr('Можно скрыть себя в любой момент. Гости остаются анонимными.','You can hide yourself anytime. Guests stay anonymous.');
  labelListed.textContent=tr('Показывать мой профиль в списке игроков','Show my profile in the player directory');
  labelOnline.textContent=tr('Показывать, когда я онлайн','Show when I am online');
  save.textContent=tr('Сохранить','Save');
 }
 function switchMode(next){
  mode=next;
  for(const key of modes){
   tab[key].setAttribute('aria-selected',String(key===mode));
   tab[key].tabIndex=key===mode?0:-1;
  }
  panel.setAttribute('aria-labelledby',tab[mode].id);
  load(false);
 }
 tabs.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?'online':event.key==='End'?'players':mode==='online'?'players':'online';
  tab[next].focus();switchMode(next);
 });
 function portrait(player){
  const slot=make('span','opbr-site-player-avatar');
  const letter=make('span');
  letter.textContent=Array.from(player.nick).slice(0,2).join('').toLocaleUpperCase();
  slot.setAttribute('aria-hidden','true');slot.append(letter);
  const art=typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(c=>c.id===player.avatarId)?.img:'';
  if(typeof art==='string'&&/^images\/[\w/.-]+\.(?:png|webp|jpe?g)(?:\?v=\d+)?$/i.test(art)&&!art.split('/').includes('..')){
   const img=make('img');img.alt='';img.loading='lazy';img.decoding='async';
   img.addEventListener('load',()=>{letter.hidden=true;img.hidden=false;},{once:true});
   img.addEventListener('error',()=>img.remove(),{once:true});
   img.hidden=true;slot.append(img);img.src=art;
  }
  return slot;
 }
 function playerRow(player){
  const row=make('li');
  const link=make('a','opbr-site-player-link');
  link.href='#player/card/'+player.id;
  const nick=make('span','opbr-site-player-nick');nick.textContent=player.nick;
  link.append(portrait(player),nick);
  if(mode==='online'){const dot=make('i','opbr-site-player-online');dot.setAttribute('aria-hidden','true');link.append(dot);}
  link.addEventListener('click',event=>{
   if(demo){event.preventDefault();live.textContent=tr('На основном сайте здесь откроется публичный профиль.','On the live site, this opens the public profile.');return;}
   if(!(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))dialog.close();
  });
  row.append(link);return row;
 }
 async function load(append){
  const gen=++readGen;
  if(!append){ids=new Set();list.replaceChildren();cursor=undefined;}
  more.hidden=true;
  refresh.disabled=true;more.disabled=true;panel.setAttribute('aria-busy','true');
  live.textContent=tr('Загрузка…','Loading…');
  try{
   const data=provider();
   if(typeof data?.list!=='function'){live.textContent=tr('Списки пока недоступны.','Lists are not available yet.');return;}
   const result=await data.list(mode,{cursor:append?cursor:undefined});
   if(gen!==readGen||!dialog.open)return;
   for(const raw of Array.isArray(result?.players)?result.players.slice(0,100):[]){
    if(!idOK(raw?.id)||typeof raw.nick!=='string'||ids.has(raw.id))continue;
    const nick=raw.nick.trim().slice(0,30);
    if(!nick)continue;
    ids.add(raw.id);
    list.append(playerRow({id:raw.id,nick,avatarId:Number.isSafeInteger(raw.avatarId)&&raw.avatarId>0?raw.avatarId:0}));
   }
   const next=result?.cursor;
   cursor=next&&next!==cursor?next:undefined;more.hidden=!cursor;
   live.textContent=ids.size?'':mode==='online'?tr('Нет игроков, которые сейчас показывают статус онлайн.','No players are currently sharing online status.'):tr('В открытом списке пока нет игроков.','No players are listed yet.');
  }catch{
   if(gen===readGen&&dialog.open)live.textContent=tr('Не получилось загрузить список. Попробуй обновить.','Could not load the list. Try refreshing.');
  }finally{
   if(gen===readGen&&dialog.open){refresh.disabled=false;more.disabled=false;panel.removeAttribute('aria-busy');}
  }
 }
 function allowedPreference(){return demo||Boolean(session());}
 function paintPreference(){
  listed.disabled=!preferenceLoaded||working;
  showOnline.disabled=!listed.checked||listed.disabled;
  save.disabled=listed.disabled;
 }
 function initPreference(value){
  listed.checked=value?.listed===true;
  showOnline.checked=listed.checked&&value?.showOnline===true;
 }
 async function readPreference(){
  const gen=++prefGen,current=session(),data=provider();
  settings.hidden=!(allowedPreference()&&typeof data?.getPreference==='function'&&typeof data?.setPreference==='function');
  preferenceLoaded=false;working=false;initPreference();paintPreference();prefMsg.textContent='';
  if(settings.hidden||!settings.open)return;
  prefMsg.textContent=tr('Загрузка…','Loading…');
  try{
   const value=await data.getPreference();
   if(gen!==prefGen||current!==session()||!dialog.open)return;
   preferenceLoaded=true;initPreference(value);prefMsg.textContent='';paintPreference();
  }catch{
   if(gen===prefGen&&dialog.open)prefMsg.textContent=tr('Не получилось загрузить настройки.','Could not load settings.');
  }
 }
 settings.addEventListener('toggle',()=>{if(dialog.open&&settings.open)readPreference()});
 listed.addEventListener('change',()=>{if(!listed.checked)showOnline.checked=false;paintPreference()});
 save.addEventListener('click',async()=>{
  if(working||!preferenceLoaded||!allowedPreference())return;
  const gen=++prefGen,current=session(),choice={listed:listed.checked,showOnline:listed.checked&&showOnline.checked};
  working=true;paintPreference();
  prefMsg.textContent=tr('Сохранение…','Saving…');
  try{
   const value=await provider().setPreference(choice);
   if(gen!==prefGen||current!==session()||!dialog.open)return;
   initPreference(value||choice);prefMsg.textContent=tr('Сохранено.','Saved.');load(false);
  }catch{
   if(gen===prefGen&&dialog.open)prefMsg.textContent=tr('Не получилось сохранить настройки.','Could not save settings.');
  }finally{
   if(gen===prefGen&&dialog.open){working=false;paintPreference();}
  }
 });
 labels();
 new MutationObserver(labels).observe(root,{attributes:true,attributeFilter:['lang']});
 trigger.addEventListener('click',()=>{
  if(dialog.open)return;
  settings.open=false;
  dialog.showModal();trigger.setAttribute('aria-expanded','true');
  switchMode('online');readPreference();tab.online.focus({preventScroll:true});
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  readGen++;prefGen++;trigger.setAttribute('aria-expanded','false');
  list.replaceChildren();ids.clear();
  if(trigger.isConnected)trigger.focus({preventScroll:true});
 });
 globalThis.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()});
 globalThis.addEventListener('opbr:community-auth',()=>{if(dialog.open)readPreference()});
 refresh.addEventListener('click',()=>load(false));
 more.addEventListener('click',()=>{if(cursor)load(true)});
})();
