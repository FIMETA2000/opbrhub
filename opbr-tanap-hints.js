(() => {
 'use strict';
 const key='opbr.tanap.hints.v1', hour=3600000, day=24*hour, welcome=90000;
 const route=()=>location.hash.slice(1).split(/[/?]/,1)[0]||'home';
 const allowed=new Set(['home','catalog','profile','akainu','news','medals','support','tier','glossary']);
 const mirror=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
 const demo=new URLSearchParams(location.search).get('tanapHint');
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const tips=[
  {id:'gems',avoid:'shop',text:()=>tr('За активность на сайте можно копить гемы. Позже их можно будет обменять на оформление профиля.','Earn gems by being active on the site. Later you’ll be able to spend them on profile cosmetics.'),label:()=>tr('Как получить гемы','How to earn gems'),url:'#shop/gems/help'},
  {id:'news',avoid:'news',text:()=>tr('Пропустил анонс или новый ивент? Загляни в новости Bounty Rush.','Missed an announcement or a new event? Check the Bounty Rush news.'),label:()=>tr('Открыть новости','Open news'),url:'#news'},
  {id:'rating',text:()=>tr('Как тебе OPBRBase? Поставь оценки: они помогут понять, что улучшить в первую очередь.','How’s OPBRBase working for you? Your ratings help decide what to improve next.'),label:()=>tr('Оценить сайт','Rate the site'),url:'#player/rating'},
  {id:'support',text:()=>tr('Если OPBRBase тебе помогает, можешь поддержать развитие проекта. Это по желанию.','If OPBRBase helps you, you can support the project. It’s completely optional.'),label:()=>tr('Поддержать проект','Support the project'),url:'support.html'}
 ];
 const within=(n,now)=>Number.isSafeInteger(n)&&n>now-day&&n<=now+60000;
 let local={},timer=null,shownBox=null,shut=null,active=false,pointerAt=Date.now(),stamp=pointerAt,dwell=0,previewDone=false;
 function read(now=Date.now()){
  let saved=local;
  try{
   const stored=localStorage.getItem(key);
   if(stored)saved=JSON.parse(stored)||local;
  }catch{}
  return {disabled:saved.disabled===true,seen:(Array.isArray(saved.seen)?saved.seen:[]).filter(n=>within(n,now)).sort((a,b)=>a-b).slice(-2),index:Number.isSafeInteger(saved.index)&&saved.index>=0?saved.index%tips.length:0};
 }
 function save(value){local=value;try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
 function withinRoute(){return allowed.has(route())&&!document.hidden;}
 function isBusy(){
  return !!document.querySelector('dialog[open], .opbr-found-toast, .player-editor, [aria-modal="true"]:not([hidden])')||
   !!document.activeElement?.matches('input:not([type=button]),textarea,select,[contenteditable=true]');
 }
 function waitUntil(state,now){
  const recent=state.seen.at(-1);
  return Math.max(0,recent==null?0:recent+hour-now,state.seen.length<2?0:state.seen[0]+day-now);
 }
 const make=(tag,cls,text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
 };
 function dismiss(){clearTimeout(shut);shut=null;shownBox?.remove();shownBox=null;}
 function show(tip,{preview=false}={}){
  dismiss();
  const box=make('aside','opbr-tanap-hint');box.dataset.tanapHint=tip.id;box.dataset.noL10n='';
  box.setAttribute('aria-label',tr('Подсказка TanaP BOT','TanaP BOT tip'));
  const face=make('img','opbr-tanap-hint-avatar');
  face.src='assets/tanap-bot-avatar.jpg';face.width=45;face.height=45;face.alt='';face.decoding='async';
  const bubble=make('div','opbr-tanap-bubble');
  const text=make('p','opbr-tanap-hint-text',tip.text());text.setAttribute('role','status');
  const nav=make('div','opbr-tanap-hint-actions');
  const action=make('a','opbr-tanap-hint-cta',tip.label());action.href=tip.url;
  action.onclick=()=>dismiss();
  const stop=make('button','opbr-tanap-hint-optout',tr('Больше не показывать','Don’t show again'));
  stop.type='button';stop.onclick=()=>{
   if(!preview)save({...read(),disabled:true});
   dismiss();if(!preview)tick();
  };
  const close=make('button','opbr-tanap-hint-close','×');close.type='button';close.setAttribute('aria-label',tr('Закрыть подсказку','Dismiss tip'));
  close.onclick=()=>dismiss();
  nav.append(action,stop);bubble.append(text,nav,close);box.append(face,bubble);
  document.body.append(box);shownBox=box;
  const chat=document.querySelector('.opbr-community-dock [data-opbr-chat], .opbr-community-dock button:first-child');
  if(chat){
   const t=box.getBoundingClientRect(),c=chat.getBoundingClientRect();
   if(c.height&&c.left<t.right&&c.right>t.left&&c.top<t.bottom&&c.bottom>t.top){
    box.classList.add('opbr-tanap-hint-raised');
   }
  }
  if(!preview){
   const expiry=()=>{if(shownBox?.matches(':hover,:focus-within'))shut=setTimeout(expiry,2000);else dismiss();};
   shut=setTimeout(expiry,22000);
  }
 }
 function charge(now){
  if(active)dwell+=Math.max(0,now-stamp);
  stamp=now;active=withinRoute();
 }
 function plan(ms){
  clearTimeout(timer);timer=setTimeout(tick,Math.max(100,ms));
 }
 function tick(){
  clearTimeout(timer);timer=null;
  const now=Date.now();charge(now);
  if(mirror&&tips.some(t=>t.id===demo)){
   if(!previewDone&&route()==='home'&&!document.hidden&&!isBusy()){previewDone=true;show(tips.find(t=>t.id===demo),{preview:true});}
   return;
  }
  const s=read(now);
  if(s.disabled||!active)return;
  const wait=Math.max(welcome-dwell,waitUntil(s,now));
  if(wait>0){plan(wait);return;}
  // Do not pop up on a stale idle tab. The first subsequent interaction will resume the scheduler.
  if(now-pointerAt>4*60000)return;
  if(isBusy()||shownBox){plan(25000);return;}
  const claim=()=>{
   const t=Date.now(),current=read(t);
   if(current.disabled||!withinRoute()||isBusy()||shownBox||waitUntil(current,t)>0)return false;
   let i=current.index;
   if(tips[i].avoid===route())i=(i+1)%tips.length;
   save({...current,index:(i+1)%tips.length,seen:[...current.seen,t].slice(-2)});
   show(tips[i]);return true;
  };
  const next=()=>{const t=Date.now();const wait=waitUntil(read(t),t);if(wait>0)plan(wait);};
  if(navigator.locks?.request)void navigator.locks.request('opbr-tanap-hints',claim).then(next).catch(()=>{claim();next();});
  else{claim();next();}
 }
 function interacted(){
  pointerAt=Date.now();
  if(!timer&&!shownBox)tick();
 }
 function changed(){
  if(shownBox)dismiss();
  tick();
 }
 function boot(){
  document.addEventListener('pointerdown',interacted,{passive:true});
  document.addEventListener('keydown',interacted);
  window.addEventListener('hashchange',changed);
  document.addEventListener('visibilitychange',changed);
  window.addEventListener('storage',e=>{if(e.key===key){if(read().disabled)dismiss();tick();}});
  const community=document.getElementById('opbr-community-dialog');
  if(community)new MutationObserver(()=>{if(community.open)dismiss();}).observe(community,{attributes:true,attributeFilter:['open']});
  tick();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();