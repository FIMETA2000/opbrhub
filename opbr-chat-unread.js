(() => {
 'use strict';
 const config=globalThis.OPBRPlayerConfig||{};
 const id=/^[a-z][a-z0-9-]{5,29}$/.test(config.projectId||'')?config.projectId:'';
 const endpoint=id?'https://firestore.googleapis.com/v1/projects/'+id+'/databases/(default)/documents:runQuery':'';
 const subscribers=new Set();
 const signedIn=()=>{const a=globalThis.OPBRAccountAPI;return a?.local===true&&!!a.session()?.id;};
 let latest=0,open=false,timer=null,busy=false;
 const key=()=>{let uid;try{uid=globalThis.OPBRAccountAPI?.session()?.id}catch{}return 'opbr.chat.read.v1.'+(uid||'guest')};
 const memory=new Map();
 function read(k){try{return Math.max(memory.get(k)||0,Number(localStorage.getItem(k))||0)}catch{return memory.get(k)||0}}
 function save(k,n){memory.set(k,n);try{localStorage.setItem(k,String(n))}catch{}}
 function notify(){const unread=latest>read(key());for(const cb of subscribers)try{cb(unread)}catch{}}
 function mark(time){
  const stamp=Date.parse(time);if(!Number.isFinite(stamp))return;
  const current=key();save(current,Math.max(read(current),stamp));notify();
 }

 const WINDOW_MS=210000, SNAPSHOT_KEY='opbr.chat.shared.meta.v1.'+id, LOCK_KEY='opbr.chat.meta.lock.v1.'+id;
 let nextReadAt=0;
 function cached(){
  try{
   const v=JSON.parse(localStorage.getItem(SNAPSHOT_KEY)||'null'),now=Date.now();
   return v&&Number.isSafeInteger(v.at)&&v.at<=now&&v.at+WINDOW_MS>now&&Number.isSafeInteger(v.latest)&&v.latest>=0&&v.latest<=now+300000?v:null;
  }catch{return null}
 }
 function apply(v){latest=v.latest;notify();}
 function allowed(){return endpoint&&subscribers.size&&!open&&!document.hidden&&signedIn()&&!(globalThis.OPBRQuotaGuard?.remaining?.()>0);}
 async function fetchLatest(){
  if(!allowed())return;
  const v=cached();if(v){apply(v);return;}
  if(Date.now()<nextReadAt)return;
  nextReadAt=Date.now()+60000;
  const url=new URL(config.tokenApiUrl);if(id!=='opbrbase'||url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev'))return;
  url.pathname='/chat/latest';url.search='';url.hash='';
  const resp=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000),redirect:'error'});
  if(!resp.ok)return;
  const answer=(await resp.json())?.rows;
  if(!Array.isArray(answer)||answer.length>1||answer.some(x=>!x?.document))return;
  const doc=answer.find(x=>x.document)?.document;
  const value=doc?Date.parse(doc.fields?.createdAt?.timestampValue):0;
  if(!Number.isSafeInteger(value)||value<0||value>Date.now()+300000)return;
  const snap={at:Date.now(),latest:value};
  nextReadAt=snap.at+WINDOW_MS;
  try{localStorage.setItem(SNAPSHOT_KEY,JSON.stringify(snap))}catch{}
  apply(snap);
 }
 async function refresh(){
  if(busy||!allowed())return;
  const v=cached();if(v){apply(v);return;}
  busy=true;
  try{
   if(globalThis.navigator?.locks?.request)await globalThis.navigator.locks.request(LOCK_KEY,{ifAvailable:true},held=>held?fetchLatest():undefined);
   else await fetchLatest();
  }catch{}finally{busy=false}
 }
 function subscribe(cb){
  subscribers.add(cb);notify();
  if(timer===null&&endpoint)timer=setInterval(refresh,60000);
  refresh();
  return ()=>{subscribers.delete(cb);if(!subscribers.size&&timer!==null){clearInterval(timer);timer=null}};
 }
 function setOpen(state){open=state===true;if(!open)refresh()}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('storage',e=>{if(e.key===key())notify();else if(e.key===SNAPSHOT_KEY&&allowed()){const v=cached();if(v)apply(v);}});
 window.addEventListener('opbr:community-auth',()=>{notify();refresh()});
 globalThis.OPBRChatUnread={subscribe,setOpen,mark};
})();
