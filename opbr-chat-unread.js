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
 async function refresh(){
  if(!endpoint||!subscribers.size||open||busy||document.hidden||!signedIn())return;
  busy=true;
  try{
   const query={structuredQuery:{from:[{collectionId:'community_chat'}],orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}],select:{fields:[{fieldPath:'createdAt'}]},limit:1}};
   const resp=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(query),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000)});
   if(!resp.ok)return;
   const answer=await resp.json();
   const value=(Array.isArray(answer)?answer:[]).find(x=>x.document)?.document?.fields?.createdAt?.timestampValue;
   latest=Date.parse(value)||0;
   notify();
  }catch{}finally{busy=false}
 }
 function subscribe(cb){
  subscribers.add(cb);notify();
  if(timer===null&&endpoint)timer=setInterval(refresh,45000);
  refresh();
  return ()=>{subscribers.delete(cb);if(!subscribers.size&&timer!==null){clearInterval(timer);timer=null}};
 }
 function setOpen(state){open=state===true;if(!open)refresh()}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 window.addEventListener('storage',e=>{if(e.key===key())notify()});
 window.addEventListener('opbr:community-auth',()=>{notify();refresh()});
 globalThis.OPBRChatUnread={subscribe,setOpen,mark};
})();
