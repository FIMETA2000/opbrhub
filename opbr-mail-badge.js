(() => {
 'use strict';
 const api=globalThis.OPBRMailAPI;
 const account=globalThis.OPBRAccountAPI;
 const link=document.getElementById('player-mail-entry');
 if(!api||!account?.local||!link)return;
 const dot=document.createElement('span');
 dot.className='player-mail-unread';dot.setAttribute('aria-hidden','true');dot.hidden=true;link.append(dot);
 const prefix='opbr.mail.seen.v1:', keys=['direct','bulletin','review','wish','bugs','rating'];
 const user=()=>account.session()?.id||'';
 const newer=(a,b)=>api.stampKey(a)>api.stampKey(b);
 function read(uid){try{return JSON.parse(localStorage.getItem(prefix+uid))||{}}catch{return {}}}
 function remember(uid,cursors){try{localStorage.setItem(prefix+uid,JSON.stringify(cursors))}catch{}}
 function merge(a,b){return Object.fromEntries(keys.map(k=>[k,newer(b[k],a[k])?b[k]:a[k]||'']));}
 const cache=new Map();
 const ownerCache=new Map();
 let generation=0, active='', last=0, running=false, queued=false;
 let sections=Object.freeze({});
 function paint(counts){
  sections=Object.freeze(counts);
  const n=(counts.inbox||0)+(counts.friends||0)+(counts.review||0)+(counts.wish||0)+(counts.bugs||0)+(counts.rating||0);
  const count=n>99?'99+':String(n);
  dot.hidden=!(n>0);dot.textContent=n>0?count:'';
  const label=n>0?'Почта: непрочитанных '+count:'Почта';
  link.title=label;link.setAttribute('aria-label',label);
  window.dispatchEvent(new CustomEvent('opbr:mail-unread',{detail:sections}));
 }
 function current(uid){return merge(cache.get(uid)||{},read(uid));}
 async function sync(uid,local){
  const remote=await api.unreadCursors().catch(()=>null);
  if(user()!==uid||!remote)return local;
  const latest=merge(merge(local,current(uid)),remote);
  cache.set(uid,latest);remember(uid,latest);
  const change=Object.fromEntries(keys.filter(k=>newer(latest[k],remote[k])).map(k=>[k,latest[k]]));
  if(Object.keys(change).length)await api.markUnreadCursors(change).catch(()=>{});
  return latest;
 }
 async function refresh(force=false){
  const uid=user();
  if(uid!==active){active=uid;generation++;last=0;paint({});}
  if(!uid||document.hidden)return;
  if(running){queued=queued||force;return;}
  if(!force&&Date.now()-last<20000)return;
  running=true;last=Date.now();const ticket=generation;
  try{
   const friendCount=globalThis.OPBRSocialAPI?.incomingFriends?.().then(rows=>rows.length,()=>null);
   const mailCounts=async()=>{
   let role=ownerCache.get(uid);
   if(!role||Date.now()-role.at>300000){role={value:await api.owner(),at:Date.now()};ownerCache.set(uid,role);}
   if(uid!==user())return;
   const stamps=await sync(uid,current(uid));
   if(uid!==user())return;
   return api.unread(stamps,{owner:role.value});
   };
   const [counts,friends]=await Promise.all([mailCounts().catch(()=>null),friendCount]);
   if(ticket===generation&&uid===user()&&!queued)paint({...((counts)||sections),friends:friends??sections.friends??0});
  }catch{}finally{running=false;if(queued){queued=false;void refresh(true);}}
 }
 function seen(tab,rows){
  const uid=user();if(!uid)return;
  const next=current(uid);
  let changed=false;
  for(const x of rows){
   const k=tab==='inbox'?(x.kind==='bulletin'?'bulletin':'direct'):tab;
   if(keys.includes(k)&&x.stamp&&newer(x.stamp,next[k])){next[k]=x.stamp;changed=true;}
  }
  if(!changed)return;
  cache.set(uid,next);remember(uid,next);void refresh(true);
 }
 globalThis.OPBRMailBadge={seen,counts:()=>user()===active?sections:{}};
 window.addEventListener('opbr:community-auth',()=>void refresh(true));
 window.addEventListener('opbr:welcome-mail',()=>void refresh(true));
 window.addEventListener('opbr:friends-changed',()=>void refresh(true));
 window.addEventListener('storage',e=>{if(e.key===prefix+user())void refresh();});
 document.addEventListener('visibilitychange',()=>void refresh());
 setInterval(refresh,45000);void refresh(true);
})();
