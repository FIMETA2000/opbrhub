(()=>{
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{};
 let live=false;try{live=location.origin===new URL(cfg.accountSite).origin&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId);}catch{}
 if(!live)return;
 const db='projects/'+cfg.projectId+'/databases/(default)/documents',base='https://firestore.googleapis.com/v1/'+db;
 const slots=['default','one','two','three'];
 const acct=()=>globalThis.OPBRAccountAPI;
 const sid=()=>acct()?.local===true?acct().session()?.id||'':'';
 const path=id=>{id=String(id);if(!/^[1-9][0-9]{0,8}$/.test(id))throw Error('Invalid character');return '/editorial_medal_sets/'+id;};
 const row=d=>{const title=d?.fields?.title?.stringValue,description=d?.fields?.description?.stringValue,ids=d?.fields?.medals?.arrayValue?.values?.map(x=>Number(x.integerValue));return typeof title==='string'&&typeof description==='string'&&[2,3].includes(ids?.length)&&ids.every(Number.isSafeInteger)?{title,description,ids}:null;};
 async function request(route,{token,body,optional=false}={}){
  const r=await fetch(base+route,{method:body?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500),headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok){if(optional&&r.status===404)return null;throw Error('Medal sets '+r.status);}return r.json();
 }
 async function read(id){
  const d=await request(path(id),{optional:true});
  const rows=Object.fromEntries(slots.map(k=>[k,row(d?.fields?.[k]?.mapValue)]).filter(x=>x[1]));
  return {rows,version:d?.updateTime||null};
 }
 async function canEdit(){
  const id=sid();return Boolean(id&&await globalThis.OPBRMailAPI?.owner?.()===true&&sid()===id);
 }
 async function put(id,slot,entry,version){
  const actor=sid();if(!actor||!slots.includes(slot)||!await canEdit())throw Error('Owner required');
  const s=await acct().identity();if(actor!==sid()||actor!==s?.id||!s.token)throw Error('Session changed');
  const title=String(entry?.title||'').trim(),description=String(entry?.description||'').trim(),ids=entry?.ids;
  if(title.length<3||title.length>60||/[\r\n]/.test(title)||description.length>450||![2,3].includes(ids?.length)||new Set(ids).size!==ids.length||!ids.every(Number.isSafeInteger))throw Error('Invalid set');
  const fields={[slot]:{mapValue:{fields:{title:{stringValue:title},description:{stringValue:description},medals:{arrayValue:{values:ids.map(integerValue=>({integerValue:String(integerValue)}))}}}}}};
  const write={update:{name:db+path(id),fields},updateMask:{fieldPaths:[slot]},currentDocument:version?{updateTime:version}:{exists:false}};
  await request(':commit',{token:s.token,body:{writes:[write]}});
 }
 globalThis.OPBRRecommendedMedalSetsAPI=Object.freeze({read,canEdit,put});
})();
