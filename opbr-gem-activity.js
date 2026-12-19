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
 const rejected=e=>[403,409,412].includes(e?.http||e?.status)||['WRITE_DENIED','RETRY','ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e?.code)||['ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e?.message);
 async function commit(send,writes,db,uid,s){
  const reward=receipt(db,uid,s);
  if(!reward)return send(writes);
  let result;
  try{result=await send([...writes,reward]);}
  catch(e){if(!rejected(e))throw e;return send(writes);}
  globalThis.dispatchEvent?.(new Event('opbr:gems-changed'));
  return result;
 }
 globalThis.OPBRGemActivity=Object.freeze({receipt,commit});
})();