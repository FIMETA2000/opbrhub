(() => {
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{}, origin=location.origin;
 let accountOrigin='';
 try{accountOrigin=new URL(cfg.accountSite).origin}catch{}
 const approved=origin===accountOrigin||(origin==='https://fimeta2000.github.io'&&location.pathname.startsWith('/opbrhub/'));
 const enabled=approved&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||'')&&typeof cfg.apiKey==='string';
 const DB='projects/'+cfg.projectId+'/databases/(default)/documents', URLBASE='https://firestore.googleapis.com/v1/'+DB;
 const cacheKey='opbr.community.presence.v1';
 const signedIn=()=>{const a=globalThis.OPBRAccountAPI;return a?.local===true&&!!a.session()?.id;};
 const APIKEY=encodeURIComponent(cfg.apiKey||'');
 const stored=()=>{try{return JSON.parse(localStorage.getItem(cacheKey))}catch{return null}};
 const store=x=>{try{localStorage.setItem(cacheKey,JSON.stringify(x))}catch{}};
 let ticket=null,beat=0,offset=0,ongoing=false,started=false,last=null,timer=null;
 const audience=new Set();
 const notify=count=>{last=count;for(const cb of audience)try{cb(count)}catch{}};
 const request=async(url,{body,token,form=false}={})=>{
  const res=await fetch(url,{method:'POST',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000),headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:form?new URLSearchParams(body):JSON.stringify(body)});
  if(!res.ok)throw Error('Presence request '+res.status);
  return res.json();
 };
 async function anonymous(){
  const old=stored()||ticket;
  if(old?.expires>Date.now()+60000&&old.id&&old.token)return old;
  if(old?.refresh){
   try{
    const x=await request('https://securetoken.googleapis.com/v1/token?key='+APIKEY,{form:true,body:{grant_type:'refresh_token',refresh_token:old.refresh}});
    return fresh(x,old.beat,old.offset);
   }catch{}
  }
  return fresh(await request('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+APIKEY,{body:{returnSecureToken:true}}),0,0);
 }
 function fresh(raw,lastBeat,clock){
  const next={id:raw.localId||raw.user_id,token:raw.idToken||raw.id_token,refresh:raw.refreshToken||raw.refresh_token,expires:Date.now()+Number(raw.expiresIn||raw.expires_in)*1000,beat:lastBeat||0,offset:clock||0};
  if(!/^[\w-]{1,128}$/.test(next.id||'')||!next.token||!next.refresh||!Number.isFinite(next.expires))throw Error('Missing anonymous ticket');
  ticket=next;store(next);return next;
 }
 async function pulse(){
  ticket=await anonymous();
  const latest=stored();
  beat=Math.max(beat,ticket.beat||0,latest?.id===ticket.id?latest.beat||0:0);
  offset=Number(ticket.offset)||offset;
  if(!signedIn()||!audience.size||Date.now()-beat<95000)return;
  const writes=[{update:{name:DB+'/community_online/'+ticket.id,fields:{}},updateTransforms:[{fieldPath:'seenAt',setToServerValue:'REQUEST_TIME'}]}];
  const r=await request(URLBASE+':commit',{body:{writes},token:ticket.token});
  beat=Date.now();const server=Date.parse(r.commitTime);if(Number.isFinite(server))offset=server-beat;
  ticket={...ticket,beat,offset};store(ticket);
 }
 async function count(){
  const from=new Date(Date.now()+offset-180000).toISOString();
  const structuredAggregationQuery={structuredQuery:{from:[{collectionId:'community_online'}],where:{fieldFilter:{field:{fieldPath:'seenAt'},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:from}}},limit:200},aggregations:[{alias:'total',count:{}}]};
  const rows=await request(URLBASE+':runAggregationQuery',{body:{structuredAggregationQuery}});
  const n=rows.find(x=>x.result?.aggregateFields?.total)?.result?.aggregateFields?.total?.integerValue;
  if(n===undefined)return null;
  const value=Number(n);return Number.isSafeInteger(value)&&value>=0?Math.min(200,value):null;
 }
 async function refresh(){
  if(!enabled||ongoing||document.hidden||!audience.size||!signedIn())return;
  ongoing=true;
  try{
   try{
    if(navigator.locks?.request)await navigator.locks.request('opbr-presence',pulse);
    else await pulse();
   }catch{}
   if(signedIn()&&audience.size)notify(await count());
  }catch{notify(null)}
  finally{ongoing=false}
 }
 async function recordVisit(day){
  if(!enabled||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(day))return false;
  const id=await anonymous();
  const writes=[{update:{name:DB+'/site_visit_days/'+day+'/visits/'+id.id,fields:{}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'seenAt',setToServerValue:'REQUEST_TIME'}]}];
  const res=await fetch(URLBASE+':commit',{method:'POST',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+id.token},body:JSON.stringify({writes})});
  if(res.ok)return true;
  const error=await res.json().catch(()=>null);
  if(res.status===409&&error?.error?.status==='ALREADY_EXISTS')return true;
  throw Error('Visit request '+res.status);
 }
 function onPresence(cb){
  if(typeof cb!=='function')return ()=>{};
  audience.add(cb);cb(last);
  if(enabled&&!started){started=true;document.addEventListener('visibilitychange',refresh);}
  if(enabled&&timer===null){refresh();timer=setInterval(refresh,45000)}
  return ()=>{audience.delete(cb);if(!audience.size&&timer!==null){clearInterval(timer);timer=null;last=null}};
 }
 const core=globalThis.OPBRCommunityCore;
 if(!core)return;
 globalThis.OPBRCommunityAPI={...core,onPresence,recordVisit};
 window.dispatchEvent(new Event('opbr:community-ready'));
})();
