(() => {
 'use strict';
 const key='opbr.owner.visitor-view.v1', root=document.documentElement;
 const account=()=>globalThis.OPBRAccountAPI?.session()?.id||'';
 const current=()=>{try{return sessionStorage.getItem(key)||''}catch{return ''}};
 const enabled=()=>Boolean(account()&&current()===account());
 const en=()=>globalThis.OPBRLang?.english===true;
 const refreshState=()=>root.dataset.opbrVisitorView=String(enabled());
 globalThis.OPBRVisitorView=Object.freeze({enabled});
 refreshState();
 // Keep the real sign-in as a read identity. Viewing another mode must not change account data.
 const nativeFetch=window.fetch;
 window.fetch=function(input,init){
  if(enabled()){
   const method=String(init?.method||input?.method||'GET').toUpperCase();
   if(!['GET','HEAD','OPTIONS'].includes(method)){
    const raw=typeof input==='string'||input instanceof URL?String(input):input?.url;
    let u;try{u=new URL(raw,location.href)}catch{}
    const project=globalThis.OPBRPlayerConfig?.projectId;
    if(project&&u?.hostname==='firestore.googleapis.com'&&u.pathname.includes('/projects/'+project+'/databases/')&&!/:((runQuery)|(runAggregationQuery)|(batchGet)|(listCollectionIds))$/.test(u.pathname)){
     const error=Object.assign(new Error(en()?'Visitor view is read-only.':'В режиме посетителя изменения не сохраняются.'),{code:'VISITOR_PREVIEW'});
     if(!/community_presence|site_visits/.test(String(init?.body||'')))flash(error.message);
     return Promise.reject(error);
    }
   }
  }
  return Reflect.apply(nativeFetch,this,arguments);
 };
 let noticeTimer;
 function flash(message){
  const n=document.querySelector('[data-visitor-mode-message]');if(!n)return;
  n.textContent=message;n.hidden=false;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{n.hidden=true;n.textContent=''},3400);
 }
 let check=0;
 async function init(){
  const b=document.querySelector('[data-visitor-mode-toggle]');if(!b)return;
  const stamp=++check,id=account();refreshState();b.hidden=true;
  if(!id)return;
  const actual=globalThis.OPBRMailAPI?.ownerActual||globalThis.OPBRMailAPI?.owner;
  if(typeof actual!=='function')return;
  let authorized;
  try{authorized=await actual();}catch{return;}
  if(stamp!==check||id!==account())return;
  if(authorized!==true){
   if(enabled())try{sessionStorage.removeItem(key);location.reload();}catch{}
   return;
  }
  const on=enabled();b.hidden=false;b.setAttribute('aria-pressed',String(on));
  b.querySelector('span').textContent=en()?'Visitor view':'Вид посетителя';
  b.title=on?(en()?'Return to admin view':'Вернуться в режим администратора'):(en()?'Preview this site as a signed-in visitor':'Посмотреть сайт глазами обычного игрока');
  b.onclick=()=>{
   if(id!==account())return;
   try{if(enabled())sessionStorage.removeItem(key);else sessionStorage.setItem(key,id);}
   catch{flash(en()?'The browser did not allow visitor view.':'Браузер не разрешил включить режим посетителя.');return}
   location.reload();
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else queueMicrotask(init);
 window.addEventListener('opbr:community-auth',init);
})();