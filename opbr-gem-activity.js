(()=>{
 'use strict';
 const U=/^[A-Za-z0-9_-]{1,128}$/, G=/^[0-9a-f-]{36}$/, C=/^[1-9][0-9]{0,8}$/;
 const tier=/^[0-9a-f-]{36}-(?:all|Attacker|Defender|Runner)$/, E=/^[0-9]{1,15}-[0-9]{1,9}$/;
 const str=stringValue=>({stringValue});
 function receipt(db,uid,s){
  if(globalThis.OPBRGemShop?.live!==true||!U.test(uid||'')||!G.test(s?.item||''))return null;
  const {source,item}=s, scope=s.scope||'', parent=s.parent||'';
  const valid=source==='chat'&&!scope&&!parent||
   source==='review'&&C.test(scope)&&!parent||
   ['reply','medal'].includes(source)&&C.test(scope)&&G.test(parent)||
   source==='tier'&&tier.test(scope)&&E.test(parent);
  if(!valid)return null;
  const id=['activity',source,scope,parent,item].join('-');
  return {update:{name:db+'/gem_accounts/'+uid+'/rewards/'+id,fields:{
   amount:{integerValue:'1'},reason:str(source==='chat'?'chat':'comment'),source:str(source),scope:str(scope),parent:str(parent),item:str(item)
  }},currentDocument:{exists:false},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]};
 }
 const clocks=new Map(), cacheKey=(uid,group)=>group==='chat'?'opbr.gems.chat.next.v1.'+uid:'opbr.gems.comment.next.v1.'+group+'.'+uid;
 const section=source=>source==='chat'?'chat':source==='medal'?'medals':source==='tier'?'tiers':'reviews';
 const interval=group=>group==='chat'?300000:600000;
 function onCooldown(uid,group){
  const now=Date.now(), key=cacheKey(uid,group);
  let until=clocks.get(key)||0;
  try{until=Math.max(until,Number(localStorage.getItem(key))||0);}catch{}
  return until>now&&until<=now+interval(group);
 }
 function markClaim(uid,group){
  const key=cacheKey(uid,group), until=Date.now()+interval(group);
  clocks.set(key,until);
  try{localStorage.setItem(key,String(until));}catch{}
 }
 function commentRate(db,uid,source,reward){
  return {update:{name:db+'/gem_comment_reward_rate/'+uid+'/sections/'+section(source),
   fields:{receipt:str(reward.update.name.split('/').at(-1))}},
   updateTransforms:[{fieldPath:'lastAt',setToServerValue:'REQUEST_TIME'}]};
 }
 function chatRate(db,uid,item){
  return {update:{name:db+'/gem_chat_reward_rate/'+uid,fields:{item:str(item)}},
   updateTransforms:[{fieldPath:'lastAt',setToServerValue:'REQUEST_TIME'}]};
 }
 const rejected=e=>[403,409,412].includes(e?.http||e?.status)||['WRITE_DENIED','RETRY','ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e?.code)||['ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e?.message);
 async function commit(send,writes,db,uid,s){
  const reward=receipt(db,uid,s);
  if(!reward)return send(writes);
  const group=section(s.source);
  if(onCooldown(uid,group))return send(writes);
  const marker=group==='chat'?chatRate(db,uid,s.item):commentRate(db,uid,s.source,reward);
  let result;
  try{result=await send([...writes,reward,marker]);}
  catch(e){if(!rejected(e))throw e;return send(writes);}
  markClaim(uid,group);
  globalThis.dispatchEvent?.(new Event('opbr:gems-changed'));
  return result;
 }
 globalThis.OPBRGemActivity=Object.freeze({receipt,chatRate,commentRate,commit});
})();