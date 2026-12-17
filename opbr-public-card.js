(() => {
 'use strict';
 const config=globalThis.OPBRPlayerConfig||{};
 const db='projects/'+config.projectId+'/databases/(default)/documents';
 const base=/^[a-z][a-z0-9-]{5,29}$/.test(config.projectId||'')?'https://firestore.googleapis.com/v1/'+db:'';
 const uuid=id=>/^[0-9a-f-]{36}$/.test(id||'');
 const sv=stringValue=>({stringValue}), number=integerValue=>({integerValue:String(integerValue)});
 const api=()=>globalThis.OPBRAccountAPI;
 const changed=(code,message)=>Object.assign(Error(message),{code});
 async function request(path,identity,writes=null,optional=false){
  if(!base)throw Error('Публичная карточка пока недоступна.');
  const r=await fetch(base+path,{method:writes?'POST':'GET',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000),headers:{...(identity?.token?{Authorization:'Bearer '+identity.token}:{}),...(writes?{'Content-Type':'application/json'}:{})},...(writes?{body:JSON.stringify({writes})}:{})});
  if(r.ok)return r.json();
  if(r.status===404&&optional)return null;
  throw changed('PUBLIC_CARD_'+r.status,'Не удалось обновить публичную карточку. Попробуй ещё раз.');
 }
 let pending=null;
 async function go(create){
  const s=await api()?.identity();
  if(!s)throw changed('LOGIN_REQUIRED','Войди в профиль.');
  const setting=await request('/community_card_settings/'+s.id,s,null,true);
  const currentId=setting?.fields?.cardId?.stringValue;
  if(!uuid(currentId)&&!create)return null;
  const p=await api().profile();
  const nick=typeof p.name==='string'?p.name:'';
  if(!nick)throw changed('NICK_REQUIRED','Сначала сохрани ник в профиле.');
  const avatarId=Number.isSafeInteger(p.avatarId)&&p.avatarId>=0&&p.avatarId<1000000000?p.avatarId:0;
  if(api().session()?.id!==s.id)throw changed('LOGIN_REQUIRED','Сессия закончилась. Войди снова.');
  const id=uuid(currentId)?currentId:crypto.randomUUID();
  if(currentId){
   const already=await request('/community_cards/'+id,null,null,true).catch(()=>null);
   if(already?.fields?.nick?.stringValue===nick&&Number(already.fields.avatarId?.integerValue)===avatarId)return {id,nick,avatarId};
  }
  const write=(path,fields)=>({update:{name:db+path,fields}});
  const writes=[{...write('/player_profiles/'+s.id,{avatarId:number(avatarId)}),updateMask:{fieldPaths:['avatarId']},currentDocument:{exists:true}}];
  if(!currentId){
   writes.push({...write('/community_card_settings/'+s.id,{cardId:sv(id)}),currentDocument:{exists:false}});
   writes.push({...write('/community_card_owners/'+id,{uid:sv(s.id)}),currentDocument:{exists:false}});
  }
  writes.push(write('/community_cards/'+id,{nick:sv(nick),avatarId:number(avatarId)}));
  try{await request(':commit',s,writes)}
  catch(e){
   if(!currentId){const other=await request('/community_card_settings/'+s.id,s,null,true).catch(()=>null);if(uuid(other?.fields?.cardId?.stringValue))return go(false)}
   throw e;
  }
  return {id,nick,avatarId};
 }
 async function ensure(create=true){
  if(pending){
   const ready=await pending;
   if(ready||!create)return ready;
  }
  pending=go(create);
  try{return await pending}finally{pending=null}
 }
 async function muteSeconds(){
  const user=await api()?.identity();
  if(!user)return 0;
  try{
   const doc=await request('/community_mutes/'+user.id,user,null,true);
   const count=Number(doc?.fields?.count?.integerValue);
   const start=Date.parse(doc?.fields?.startedAt?.timestampValue);
   if(!(count>=1)||!Number.isFinite(start))return 0;
   return Math.max(0,Math.ceil((start+[0,3600000,86400000,604800000][Math.min(3,count)]-Date.now())/1000));
  }catch{return 0}
 }
 globalThis.OPBRPublicCard={ensure,muteSeconds};
})();
