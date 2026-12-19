(() => {
 'use strict';
 const minuteMs=60000, dayMs=86400000;
 const pending=new Map(), cachePrefix='opbr.gems.daily.v1.';
 const offsetOk=n=>Number.isSafeInteger(n)&&n>=-720&&n<=840&&n%15===0;
 // Europe/Kyiv currently uses EU transitions: last Sunday Mar/Oct at 01:00 UTC.
 const lastSunday=(year,month)=>{const d=new Date(Date.UTC(year,month,31));return d.getTime()-d.getUTCDay()*dayMs+3600000};
 const shift=(now,clock)=>{
  if(clock.zone!=='Europe/Kyiv')return clock.offset;
  const year=new Date(now).getUTCFullYear();
  return now>=lastSunday(year,2)&&now<lastSunday(year,9)?180:120;
 };
 const dayAt=(now,clock)=>Math.floor((now+shift(now,clock)*minuteMs)/dayMs);
 const validZone=(zone,offset)=>zone===''||zone==='UTC'&&offset===0||zone==='Europe/Kyiv'&&offset===120;
 const firstClock=()=>{
  let z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}
  if(z==='Europe/Kyiv'||z==='Europe/Kiev')return {offset:120,zone:'Europe/Kyiv'};
  if(['UTC','Etc/UTC','Etc/GMT','GMT'].includes(z))return {offset:0,zone:'UTC'};
  return {offset:localOffset(),zone:''};
 };
 const localOffset=()=>{const offset=-new Date().getTimezoneOffset();return offsetOk(offset)?offset:0};
 const readCache=uid=>{
  try{
   const v=JSON.parse(localStorage.getItem(cachePrefix+uid));
   return offsetOk(v?.offset)&&validZone(v?.zone||'',v.offset)&&Number.isSafeInteger(v?.day)?v:null;
  }catch{return null}
 };
 const writeCache=(uid,clock,day)=>{
  try{localStorage.setItem(cachePrefix+uid,JSON.stringify({...clock,day}));}catch{}
 };
 const integerValue=n=>({integerValue:String(n)});
 async function run(uid,account){
  const memo=readCache(uid);
  if(memo&&memo.day===dayAt(Date.now(),memo))return {status:'already',day:memo.day};
  const s=await account.identity();
  if(s?.id!==uid||!s?.token)return {status:'not-signed-in'};
  const project=globalThis.OPBRPlayerConfig?.projectId;
  if(!/^[a-z][a-z0-9-]{5,29}$/.test(project||''))return {status:'disabled'};
  const db='projects/'+project+'/databases/(default)/documents';
  const base='https://firestore.googleapis.com/v1/'+db;
  const profile='/gem_accounts/'+uid;
  const headers={Authorization:'Bearer '+s.token};
  const usable=()=>globalThis.OPBRGemShop?.live===true&&account.session()?.id===uid;
  const request=async(path,body)=>{
   if(!usable())return null;
   return fetch(base+path,{headers:body?{...headers,'Content-Type':'application/json'}:headers,
    method:body?'POST':'GET',body:body&&JSON.stringify(body),signal:AbortSignal.timeout(8000),cache:'no-store',credentials:'omit'});
  };
  const storedOffset=async()=>{
   const r=await request(profile);
   if(!r||r.status===404)return null;
   if(!r.ok)throw Error('Could not read daily reward settings.');
   const f=(await r.json()).fields,offset=Number(f?.offsetMinutes?.integerValue),zone=f?.zone?.stringValue||'';
   if(!offsetOk(offset)||!validZone(zone,offset))throw Error('Invalid daily reward settings.');
   return {offset,zone};
  };
  let fixed=memo??await storedOffset();
  const chosen=firstClock();
  for(let attempt=0;attempt<2;attempt++){
   if(!usable())return {status:'not-signed-in'};
   const clock=fixed??chosen,day=dayAt(Date.now(),clock);
   const receipt=profile+'/rewards/daily-'+day;
   const writes=[];
   if(fixed===null)writes.push({update:{name:db+profile,fields:{offsetMinutes:integerValue(clock.offset),...(clock.zone?{zone:{stringValue:clock.zone}}:{})}},currentDocument:{exists:false}});
   writes.push({update:{name:db+receipt,fields:{amount:integerValue(10),reason:{stringValue:'daily'},day:integerValue(day)}},
    updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}});
   const r=await request(':commit',{writes});
   if(!r)return {status:'not-signed-in'};
   if(r.ok){writeCache(uid,clock,day);return {status:'claimed',day,amount:10};}
   if(r.status===403||r.status===409||r.status===412){
    // Concurrent tabs and devices race safely against the create-only receipt.
    // If another device set a different offset first, respect its server-side lock.
    if(fixed===null){
     fixed=await storedOffset();
     if(fixed!==null&&dayAt(Date.now(),fixed)!==day)continue;
    }
    if(fixed!==null){
     const existing=await request(receipt);
     if(existing?.ok){
      const actual=(await existing.json()).fields;
      if(actual?.reason?.stringValue==='daily'&&actual.amount?.integerValue==='10'){
       writeCache(uid,fixed,day);return {status:'already',day};
      }
     }
    }
    if(dayAt(Date.now(),fixed??chosen)!==day)continue;
   }
   throw Error('Could not claim today’s reward.');
  }
  throw Error('Could not claim today’s reward.');
 }
 function claim(){
  const account=globalThis.OPBRAccountAPI,s=account?.session();
  if(globalThis.OPBRGemShop?.live!==true||account?.local!==true)return Promise.resolve({status:'disabled'});
  if(!/^[\w-]{1,128}$/.test(s?.id||''))return Promise.resolve({status:'not-signed-in'});
  if(pending.has(s.id))return pending.get(s.id);
  const work=run(s.id,account).finally(()=>pending.delete(s.id));
  pending.set(s.id,work);
  return work;
 }
 globalThis.OPBRGemDaily=Object.freeze({claim});
})();
