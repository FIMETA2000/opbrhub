(() => {
 'use strict';
 const d=document,trigger=d.querySelector('[data-site-players]');
 if(!trigger||!globalThis.HTMLDialogElement)return;
 const tr=(ru,en)=>d.documentElement.lang==='en'?en:ru;
 const el=(tag,cl='',text='')=>Object.assign(d.createElement(tag),{className:cl,textContent:text});
 const api=()=>globalThis.OPBRSitePlayersData;
 const signed=()=>globalThis.OPBRAccountAPI?.local===true&&globalThis.OPBRAccountAPI.session()?.id||'';
 const idOK=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
 const dial=el('dialog','opbr-site-players');dial.id='opbr-site-players';dial.setAttribute('aria-labelledby','opbr-site-players-title');
 const head=el('header','opbr-site-players-head'),title=el('h2');title.id='opbr-site-players-title';
 const button=(s)=>Object.assign(el('button','chip',s),{type:'button'});
 const close=button(''),refresh=button(''),more=button('');
 const intro=el('p','opbr-owner-players-hint'),status=el('p','meta');
 status.setAttribute('role','status');
 const list=el('ul','opbr-site-players-list');list.setAttribute('aria-label',tr('Публичные профили','Public profiles'));
 const settings=el('details','opbr-site-players-preferences'),summary=el('summary'),prefs=el('p','meta');
 const listed=Object.assign(el('input'),{type:'checkbox'}),online=Object.assign(el('input'),{type:'checkbox'});
 const listedCopy=el('span'),onlineCopy=el('span'),save=button(''),feedback=el('p','meta');feedback.setAttribute('role','status');
 const label=(toggle,txt)=>{const l=el('label');l.append(toggle,txt);return l;};
 settings.append(summary,prefs,label(listed,listedCopy),label(online,onlineCopy),save,feedback);
 const actions=el('div','opbr-owner-players-actions');actions.append(refresh,more);
 head.append(title,close);dial.append(head,intro,status,list,actions,settings);d.body.append(dial);
 let gen=0,prefGen=0,cursor=null,ready=false,known=new Set();
 function labels(){
  title.textContent=tr('На сайте','On site');
  trigger.querySelector('span').textContent=title.textContent;
  trigger.setAttribute('aria-label',title.textContent);trigger.title=title.textContent;
  close.textContent=tr('Закрыть','Close');refresh.textContent=tr('Обновить','Refresh');more.textContent=tr('Показать ещё','Show more');
  save.textContent=tr('Сохранить','Save');summary.textContent=tr('Видимость моего профиля','My visibility');
  intro.textContent=tr('Публичные профили игроков, в том числе тех, кто сейчас офлайн.','Public profiles, including players who are offline.');
  prefs.textContent=tr('Показ статуса можно включить отдельно. Гости и закрытые профили в список не попадают.','Share your status separately. Guests and hidden profiles do not appear here.');
  listedCopy.textContent=tr('Показывать мою карточку в списке','List my public card');
  onlineCopy.textContent=tr('Показывать мой статус онлайн','Share my online status');
 }
 function avatar(entry){
  const n=el('span','opbr-site-player-avatar',entry.nick.slice(0,2).toUpperCase());
  const catalogue=typeof REAL_OPBR==='object'?REAL_OPBR.characters:[];
  const src=catalogue.find(x=>x.id===entry.avatarId)?.img;
  if(typeof src==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=[0-9]+)?$/i.test(src)){
   const pic=el('img');pic.alt='';pic.decoding='async';pic.loading='lazy';pic.onload=()=>n.replaceChildren(pic);pic.src=src;
  }
  return n;
 }
 function row(x){
  if(typeof x?.nick!=='string'||!x.nick.trim()||!idOK(x?.id))return null;
  const li=el('li','opbr-site-player-row'),name=el('a','opbr-site-player-name');
  name.href='#player/card/'+x.id;name.onclick=()=>dial.close();
  name.append(avatar(x),el('span','',x.nick.slice(0,30)));
  const text=x.online===true?tr('Онлайн','Online'):x.online===false?tr('Офлайн','Offline'):tr('Статус скрыт','Status hidden');
  const state=el('span','opbr-owner-player-state',text);
  state.classList.toggle('is-online',x.online===true);li.append(name,state);return li;
 }
 async function openPage(reset=false){
  const run=++gen;refresh.disabled=more.disabled=true;
  if(reset){cursor=null;known=new Set();list.replaceChildren();}
  status.textContent=tr('Загружаю список…','Loading players…');
  try{
   const result=await api().list('players',{cursor});
   if(run!==gen||!dial.open)return;
   for(const x of result.players||[]){const item=row(x);if(item&&!known.has(x.id)){known.add(x.id);list.append(item);}}
   cursor=result.cursor||null;
   status.textContent=list.childElementCount?'':tr('Публичные профили пока не найдены.','No public profiles found yet.');
  }catch{if(run===gen&&dial.open)status.textContent=tr('Не удалось загрузить список. Попробуй обновить.','Could not load the list. Try refreshing.');}
  finally{if(run===gen&&dial.open){refresh.disabled=more.disabled=false;more.hidden=!cursor;}}
 }
 const prefButtons=()=>{listed.disabled=!ready;online.disabled=!ready||!listed.checked;save.disabled=!ready;};
 async function readPrefs(){
  const id=signed(),rev=++prefGen;
  ready=false;prefButtons();feedback.textContent='';
  if(!id||!api())return;
  try{const p=await api().getPreference();if(id!==signed()||rev!==prefGen||!dial.open)return;
   listed.checked=p.listed===true;online.checked=listed.checked&&p.showOnline===true;ready=true;prefButtons();}
  catch{if(rev===prefGen)feedback.textContent=tr('Не удалось загрузить настройки.','Could not load preferences.');}
 }
 settings.ontoggle=()=>{if(settings.open&&dial.open)void readPrefs();};
 listed.onchange=()=>{if(!listed.checked)online.checked=false;prefButtons();};
 save.onclick=async()=>{
  if(!ready||!signed())return;
  const rev=++prefGen,identity=signed();ready=false;prefButtons();
  try{const p=await api().setPreference({listed:listed.checked,showOnline:listed.checked&&online.checked});
   if(rev!==prefGen||identity!==signed()||!dial.open)return;
   listed.checked=p.listed;online.checked=p.showOnline;feedback.textContent=tr('Сохранено','Saved');void openPage(true);
  }catch{if(rev===prefGen)feedback.textContent=tr('Не удалось сохранить. Проверь, что у профиля есть ник.','Could not save. Check that your profile has a nickname.');}
  finally{if(rev===prefGen){ready=true;prefButtons();}}
 };
 trigger.onclick=()=>{
  if(dial.open)return;more.hidden=true;settings.hidden=!signed()||globalThis.OPBRVisitorView?.enabled()===true;settings.open=false;
  dial.showModal();trigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});void openPage(true);
 };
 refresh.onclick=()=>void openPage(true);more.onclick=()=>void openPage();
 close.onclick=()=>dial.close();
 dial.addEventListener('click',e=>{if(e.target===dial)dial.close();});
 dial.addEventListener('close',()=>{++gen;++prefGen;cursor=null;list.replaceChildren();trigger.setAttribute('aria-expanded','false');if(!trigger.hidden)trigger.focus({preventScroll:true});});
 window.addEventListener('opbr:community-auth',()=>{if(dial.open)dial.close();});
 new MutationObserver(labels).observe(d.documentElement,{attributes:true,attributeFilter:['lang']});
 labels();
})();
