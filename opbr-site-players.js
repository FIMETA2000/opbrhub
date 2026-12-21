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
 const close=button(''),refresh=button('');
 const intro=el('p','opbr-owner-players-hint'),status=el('p','meta');
 status.setAttribute('role','status');
 const list=el('ul','opbr-site-players-list');list.setAttribute('aria-label',tr('Публичные профили','Public profiles'));
 const metric=el('p','opbr-site-registered-total');metric.hidden=true;metric.setAttribute('role','status');
 const actions=el('div','opbr-owner-players-actions');actions.append(refresh);
 const tail=el('p','meta opbr-site-players-tail');tail.setAttribute('role','status');
 head.append(title,close);dial.append(head,intro,metric,status,actions,list,tail);d.body.append(dial);
 let gen=0,cursor=null,known=new Set(),timer=0,loading=false,failed=false;
 let metricRun=0,metricResult=null;
 function showMetric(){
  const result=metricResult;
  metric.hidden=!result||result.state==='hidden';
  metric.replaceChildren();
  if(metric.hidden)return;
  if(result.state!=='ready'){
   metric.textContent=tr('Всего зарегистрировано: данные пока недоступны.','Total registered: not available yet.');
   return;
  }
  const locale=tr('ru','en');
  const number=new Intl.NumberFormat(locale).format(result.total);
  const at=new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short'}).format(result.at);
  metric.append(el('strong','',tr('Всего зарегистрировано: ','Total registered: ')+number),
    el('small','',tr('По состоянию на ','As of ')+at));
 }
 async function loadMetric(){
  const run=++metricRun;
  metricResult=null;showMetric();
  try{
   const value=await api()?.registeredTotal?.();
   if(run===metricRun&&dial.open){metricResult=value;showMetric();}
  }catch{}
 }

 function labels(){
  title.textContent=tr('На сайте','On site');
  trigger.querySelector('span').textContent=title.textContent;
  trigger.setAttribute('aria-label',title.textContent);trigger.title=title.textContent;
  close.textContent=tr('Закрыть','Close');refresh.textContent=tr('Обновить','Refresh');
  intro.textContent=tr('Публичные профили игроков. Статус обновляется автоматически.','Public profiles. Status updates automatically.');
  showMetric();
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
 function nearEnd(){
  if(!dial.open||loading||failed||!cursor)return;
  if(dial.scrollHeight-dial.clientHeight-dial.scrollTop<=150)void openPage();
 }
 const watch=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))nearEnd();},{root:dial,rootMargin:'0px 0px 160px 0px'}):null;
 dial.addEventListener('scroll',nearEnd,{passive:true});
 async function openPage(reset=false){
  if(!dial.open||loading&&!reset)return;
  const run=++gen,previous=reset?null:cursor;
  loading=true;failed=false;refresh.disabled=true;
  if(reset){cursor=null;known=new Set();list.replaceChildren();dial.scrollTop=0;}
  const msg=reset?status:tail;
  msg.textContent=reset?tr('Загружаю список…','Loading players…'):tr('Загружаю следующие профили…','Loading more profiles…');
  if(reset)tail.textContent='';
  try{
   const result=await api().list('players',{cursor:previous});
   if(run!==gen||!dial.open)return;
   const frag=d.createDocumentFragment();
   for(const x of result.players||[]){
    const item=row(x);if(item&&!known.has(x.id)){known.add(x.id);frag.append(item);}
   }
   list.append(frag);
   cursor=result.cursor&&result.cursor!==previous?result.cursor:null;
   status.textContent=list.childElementCount||cursor?'':tr('Публичные профили пока не найдены.','No public profiles found yet.');
   tail.textContent='';
  }catch{
   if(run===gen&&dial.open){failed=true;msg.textContent=tr('Не удалось загрузить список. Попробуй «Обновить».','Could not load the list. Try Refresh.');}
  }finally{
   if(run===gen&&dial.open){loading=false;refresh.disabled=false;if(!failed)requestAnimationFrame(nearEnd);}
  }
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
  if(dial.open)return;watch?.observe(tail);
  dial.showModal();trigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});void openPage(true);void loadMetric();timer=setInterval(refreshStates,60000);
 };
 refresh.onclick=()=>{void openPage(true);void loadMetric();};
 close.onclick=()=>dial.close();
 dial.addEventListener('click',e=>{if(e.target===dial)dial.close();});
 dial.addEventListener('close',()=>{++gen;++metricRun;metricResult=null;showMetric();watch?.disconnect();clearInterval(timer);timer=0;cursor=null;loading=false;failed=false;list.replaceChildren();tail.textContent='';trigger.setAttribute('aria-expanded','false');if(!trigger.hidden)trigger.focus({preventScroll:true});});
 window.addEventListener('opbr:community-auth',()=>{if(dial.open)dial.close();});
 new MutationObserver(labels).observe(d.documentElement,{attributes:true,attributeFilter:['lang']});
 labels();
})();
