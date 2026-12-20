(() => {
 'use strict';
 const d=document,trigger=d.querySelector('[data-site-players]');
 if(!trigger||!globalThis.HTMLDialogElement)return;
 const tr=(ru,en)=>d.documentElement.lang==='en'?en:ru;
 const el=(tag,cl='',text='')=>Object.assign(d.createElement(tag),{className:cl,textContent:text});
 const api=()=>globalThis.OPBRSitePlayersData;
 const idOK=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
 const dial=el('dialog','opbr-site-players');dial.id='opbr-site-players';dial.setAttribute('aria-labelledby','opbr-site-players-title');
 const head=el('header','opbr-site-players-head'),title=el('h2');title.id='opbr-site-players-title';
 const button=(s)=>Object.assign(el('button','chip',s),{type:'button'});
 const close=button(''),refresh=button(''),more=button('');
 const intro=el('p','opbr-owner-players-hint'),status=el('p','meta');
 status.setAttribute('role','status');
 const list=el('ul','opbr-site-players-list');list.setAttribute('aria-label',tr('Публичные профили','Public profiles'));
 const actions=el('div','opbr-owner-players-actions');actions.append(refresh,more);
 head.append(title,close);dial.append(head,intro,status,list,actions);d.body.append(dial);
 let gen=0,cursor=null,known=new Set(),timer=0;
 function labels(){
  title.textContent=tr('На сайте','On site');
  trigger.querySelector('span').textContent=title.textContent;
  trigger.setAttribute('aria-label',title.textContent);trigger.title=title.textContent;
  close.textContent=tr('Закрыть','Close');refresh.textContent=tr('Обновить','Refresh');more.textContent=tr('Показать ещё','Show more');
  intro.textContent=tr('Публичные профили игроков. Статус обновляется автоматически.','Public profiles. Status updates automatically.');
 }
 function avatar(entry){
  const n=el('span','opbr-site-player-avatar',entry.nick.slice(0,2).toUpperCase());
  const catalogue=typeof REAL_OPBR==='object'?REAL_OPBR.characters:[];
  const src=catalogue.find(x=>x.id===entry.avatarId)?.img;
  if(typeof src==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=[0-9]+)?$/i.test(src)){
   const pic=el('img','opbr-player-list-portrait');pic.alt='';pic.decoding='async';pic.loading='lazy';pic.onload=()=>{n.replaceChildren(pic);pic.classList.add('is-ready');};pic.onerror=()=>pic.remove();n.append(pic);pic.src=src;
  }
  return n;
 }
 function row(x){
  if(typeof x?.nick!=='string'||!x.nick.trim()||!idOK(x?.id))return null;
  const li=el('li','opbr-site-player-row'),name=el('a','opbr-site-player-name');
  name.href='#player/card/'+x.id;name.onclick=()=>dial.close();
  name.append(avatar(x),el('span','',x.nick.slice(0,30)));
  li.dataset.playerCard=x.id;li.dataset.presence=x.online===null?'hidden':'tracked';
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
 async function refreshStates(){
  if(!dial.open||d.hidden||typeof api()?.states!=='function')return;
  const stamp=gen,rows=[...list.querySelectorAll('[data-presence=tracked]')];
  if(!rows.length)return;
  try{
   const values=await api().states(rows.map(r=>r.dataset.playerCard));
   if(stamp!==gen||!dial.open)return;
   for(const r of rows){
    const value=values.get(r.dataset.playerCard),badge=r.querySelector('.opbr-owner-player-state');
    if(value===null||value===undefined||!badge)continue;
    badge.textContent=value?tr('Онлайн','Online'):tr('Офлайн','Offline');
    badge.classList.toggle('is-online',value);
   }
  }catch{}
 }
 trigger.onclick=()=>{
  if(dial.open)return;more.hidden=true;
  dial.showModal();trigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});void openPage(true);timer=setInterval(refreshStates,60000);
 };
 refresh.onclick=()=>void openPage(true);more.onclick=()=>void openPage();
 close.onclick=()=>dial.close();
 dial.addEventListener('click',e=>{if(e.target===dial)dial.close();});
 dial.addEventListener('close',()=>{++gen;clearInterval(timer);timer=0;cursor=null;list.replaceChildren();trigger.setAttribute('aria-expanded','false');if(!trigger.hidden)trigger.focus({preventScroll:true});});
 window.addEventListener('opbr:community-auth',()=>{if(dial.open)dial.close();});
 new MutationObserver(labels).observe(d.documentElement,{attributes:true,attributeFilter:['lang']});
 labels();
})();
