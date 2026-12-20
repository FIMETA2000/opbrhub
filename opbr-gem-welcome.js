(() => {
 'use strict';
 const rewardId='welcome-v1', amount=300;
 const notice='300 гемов уже на твоём балансе. Подарок начисляется один раз.';
 const memoPrefix='opbr.gems.welcome.v1:', completed=new Set(), active=new Map();
 const choose=id=>/^[A-Za-z0-9_-]{1,128}$/.test(id||'');
 const who=()=>globalThis.OPBRAccountAPI?.session()?.id;
 function memo(id){try{return localStorage.getItem(memoPrefix+id)==='done'}catch{return false}}
 function record(id){completed.add(id);try{localStorage.setItem(memoPrefix+id,'done')}catch{}}
 const safeReceipt=f=>f?.reason?.stringValue==='welcome'&&Number(f.amount?.integerValue)===amount&&Number.isFinite(Date.parse(f.createdAt?.timestampValue));
 async function grant(uid,account,project){
  const session=await account.identity();
  if(session?.id!==uid||!session?.token||who()!==uid)return 'signed-out';
  const db='projects/'+project+'/databases/(default)/documents';
  const api='https://firestore.googleapis.com/v1/'+db;
  const receipt='/gem_accounts/'+uid+'/rewards/'+rewardId, mail='/community_mailboxes/'+uid+'/inbox/'+rewardId;
  const sv=stringValue=>({stringValue});
  const write=(path,fields)=>({update:{name:db+path,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]});
  const request=(path,body)=>fetch(api+path,{
   method:body?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500),
   headers:{Authorization:'Bearer '+session.token,...(body?{'Content-Type':'application/json'}:{})},
   ...(body?{body:JSON.stringify(body)}:{})
  });
  async function existing(){
   if(who()!==uid)return null;
   const r=await request(receipt);
   if(r.status===404)return false;
   if(!r.ok)throw Error('Could not read welcome reward');
   if(!safeReceipt((await r.json()).fields))throw Error('Invalid welcome reward');
   return true;
  }
  if(await existing()){record(uid);return 'already';}
  if(who()!==uid)return 'signed-out';
  const result=await request(':commit',{writes:[
   write(receipt,{reason:sv('welcome'),amount:{integerValue:String(amount)}}),
   write(mail,{kind:sv('welcome'),text:sv(notice)})
  ]});
  if(!result.ok){
   if(![400,403,409,412].includes(result.status)||!await existing())throw Error('Could not issue welcome reward');
   record(uid);return 'already';
  }
  record(uid);
  if(who()===uid){
   window.dispatchEvent(new Event('opbr:gems-changed'));
   window.dispatchEvent(new Event('opbr:welcome-mail'));
  }
  return 'granted';
 }
 function claim(){
  const account=globalThis.OPBRAccountAPI,config=globalThis.OPBRPlayerConfig,uid=who();
  if(!account?.local||!choose(uid)||config?.accountSite!==location.origin
   ||!/^opbrbase(?:-stage-[0-9]{6})?$/.test(config.projectId||''))return Promise.resolve('disabled');
  if(completed.has(uid)||memo(uid))return Promise.resolve('already');
  if(active.has(uid))return active.get(uid);
  const job=grant(uid,account,config.projectId).finally(()=>active.delete(uid));
  active.set(uid,job);return job;
 }
 globalThis.OPBRGemWelcome=Object.freeze({claim});
 const attempt=()=>{if(!document.hidden)void claim().catch(()=>{});};
 window.addEventListener('opbr:community-auth',attempt);
 window.addEventListener('opbr:account-storage',attempt);
 document.addEventListener('visibilitychange',attempt);
 document.addEventListener('DOMContentLoaded',attempt,{once:true});
 if(globalThis.OPBRAccountAPI?.local)setInterval(attempt,60000);
})();
