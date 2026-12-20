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
 let pending=null, chatCard=null, chatLookup=null, chatVersion=0;
 async function go(create){
  const s=await api()?.identity();
  if(!s)throw changed('LOGIN_REQUIRED','Войди в профиль.');
  const setting=await request('/community_card_settings/'+s.id,s,null,true);
  const currentId=setting?.fields?.cardId?.stringValue;
  if(!uuid(currentId)&&!create)return null;
  const profile=await request('/player_profiles/'+s.id,s,null,true);
  const nick=profile?.fields?.nickname?.stringValue||'';
  let p={};try{p=JSON.parse(profile?.fields?.payload?.stringValue)||{}}catch{}
  const ids=x=>Array.from({length:3},(_,i)=>Number.isSafeInteger(x?.[i])&&x[i]>0&&x[i]<1000000000?x[i]:0);
  const option=(v,options)=>options.includes(v)?v:options[0];
  const reservedFrame=['copper-glow','silver-glow','gold-glow','obsidian-glow'].includes(p.frame);
  const reservedCover=['copper-forge','silver-mist','gold-vault','amethyst-prism'].includes(p.cover);
  const reservedBackground=['night-deck','demonic-eyes','copper-forge','silver-mist','gold-vault','amethyst-prism'].includes(p.motionBackground);
  const privileged=(reservedCover||reservedFrame||p.motionCard==='gunko'||reservedBackground)?await globalThis.OPBROwnerStyle?.allowed():false;
  const entitlements=reservedFrame&&!privileged?await globalThis.OPBRTokens?.owned?.().catch(()=>null):null;
  const paidFrame=Array.isArray(entitlements)&&entitlements.includes('avatar-'+p.frame);
  const x=Number(p.coverCharacterId), chosen=p.background==='custom'&&Number.isSafeInteger(x)&&x>0&&x<1000000000;
  const style={cover:sv(option(reservedCover&&!privileged?'flag':p.cover,['flag','navy','storm','flame','jade','cherry','dusk','glacier','abyss','ink','copper-forge','silver-mist','gold-vault','amethyst-prism','halloween-pumpkin-plaza','halloween-shadow-castle','halloween-moonlit-village','halloween-midnight-ball','halloween-pumpkin-courtyard','halloween-clocktower','gem-dressrosa-tyrant','gem-soul-king','new-year-festive-castle','new-year-snowbound-castle','pirates-sunflower-field','pirates-drum-island','pirates-coral-reef','pirates-bubble-grove','pirates-colosseum','strawhat-going-merry','blackbeard-hachinosu','egghead-future-island','pixel-gift-square','pixel-frozen-rink','pixel-lantern-woods','pixel-polar-express','pixel-mansion-courtyard','pixel-pumpkin-harvest','pixel-ghost-galleon','pixel-witchwood-trail','pixel-beach'])),frame:sv(option((reservedFrame&&!privileged&&!paidFrame)||p.frame==='gold'?'steel':p.frame,['steel','violet','mint','ruby','sapphire','copper','pearl','obsidian','rose','copper-glow','silver-glow','gold-glow','obsidian-glow'])),background:sv(chosen?'custom':option(p.background,['portrait','lead','off'])),effect:sv(option(p.effect||'shine',['off','shine','embers','charge','snow','rain','cracks','fx-halloween-pumpkins','fx-halloween-bats','fx-new-year-garlands','fx-new-year-ornaments'])),characters:{arrayValue:{values:ids(p.characters).map(number)}},medals:{arrayValue:{values:ids(p.medals).map(number)}}};
  if(chosen)style.coverCharacterId=number(x);
  if(reservedBackground&&privileged)style.motionBackground=sv(p.motionBackground);
  if(p.motionCard==='gunko'&&privileged)style.motionCard=sv('gunko');
  if(!nick)throw changed('NICK_REQUIRED','Сначала сохрани ник в профиле.');
  const avatar=Number(profile?.fields?.avatarId?.integerValue);
  const avatarId=Number.isSafeInteger(avatar)&&avatar>=0&&avatar<1000000000?avatar:0;
  // Keep the canonical field for Firestore validation and the visible fallback for local chat.
  const displayAvatarId=avatarId||ids(p.characters).find(Boolean)||0;
  if(api().session()?.id!==s.id)throw changed('LOGIN_REQUIRED','Сессия закончилась. Войди снова.');
  if(globalThis.OPBRVisitorView?.enabled())return uuid(currentId)?{id:currentId,nick,avatarId,displayAvatarId}:null;
  const id=uuid(currentId)?currentId:crypto.randomUUID();
  const fields={nick:sv(nick),avatarId:number(avatarId),style:{mapValue:{fields:style}}};
  const canonical=d=>JSON.stringify(d,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
  if(currentId){
   const already=await request('/community_cards/'+id,null,null,true).catch(()=>null);
   if(canonical(already?.fields)===canonical(fields))return {id,nick,avatarId,displayAvatarId};
  }
  const write=(path,fields)=>({update:{name:db+path,fields}});
  const writes=[];
  if(!currentId){
   writes.push({...write('/community_card_settings/'+s.id,{cardId:sv(id)}),currentDocument:{exists:false}});
   writes.push({...write('/community_card_owners/'+id,{uid:sv(s.id)}),currentDocument:{exists:false}});
  }
  writes.push(write('/community_cards/'+id,fields));
  if(!currentId)writes.push({...write('/site_public_players/'+id,{showOnline:{booleanValue:false}}),currentDocument:{exists:false}});
  try{await request(':commit',s,writes)}
  catch(e){
   if(!currentId){const other=await request('/community_card_settings/'+s.id,s,null,true).catch(()=>null);if(uuid(other?.fields?.cardId?.stringValue))return go(false)}
   throw e;
  }
  return {id,nick,avatarId,displayAvatarId};
 }
 function ensure(create=true){
  const job=(pending||Promise.resolve()).catch(()=>{}).then(()=>go(create));
  pending=job;
  const reset=()=>{if(pending===job)pending=null};job.then(reset,reset);
  return job;
 }
 const uid=()=>api()?.session()?.id||'';
 function peek(){
  return chatCard?.uid===uid()&&chatCard.until>Date.now()?chatCard.value:null;
 }
 function invalidateChat(){chatVersion++;chatCard=null;chatLookup=null;}
 function forChat(){
  const current=uid(), cached=peek();
  if(cached)return Promise.resolve(cached);
  if(chatLookup?.uid===current)return chatLookup.job;
  const revision=chatVersion;
  const job=ensure().then(value=>{
   if(current!==uid())throw changed('LOGIN_REQUIRED','Сессия изменилась. Войди снова.');
   if(revision!==chatVersion)return forChat();
   chatCard={uid:current,value,until:Date.now()+60000};
   return value;
  });
  chatLookup={uid:current,job};
  const clear=()=>{if(chatLookup?.job===job)chatLookup=null};
  job.then(clear,clear);
  return job;
 }
 const refresh=()=>{
  invalidateChat();
  if(location.hostname==='127.0.0.1')return Promise.resolve();
  const current=uid(), revision=chatVersion;
  return ensure(false).then(value=>{
   if(value&&current===uid()&&revision===chatVersion)chatCard={uid:current,value,until:Date.now()+60000};
   return value;
  });
 };
 let badgeJob=null;
 function ensureOwnerBadge(){
  const id=uid();
  if(!id)return Promise.reject(changed('LOGIN_REQUIRED','Войди в профиль.'));
  if(badgeJob?.id===id)return badgeJob.promise;
  const path='/community_owner_badge/current';
  const promise=(async()=>{
   const s=await api()?.identity(), card=await ensure();
   if(s?.id!==id||uid()!==id||!uuid(card?.id))throw changed('LOGIN_REQUIRED','Войди в профиль.');
   const current=await request(path,null,null,true).catch(()=>null);
   if(current?.fields?.cardId?.stringValue===card.id)return card.id;
   if(uid()!==id)throw changed('LOGIN_REQUIRED','Войди в профиль.');
   await request(':commit',s,[{update:{name:db+path,fields:{cardId:sv(card.id)}}}]);
   return card.id;
  })();
  badgeJob={id,promise};
  promise.catch(()=>{if(badgeJob?.promise===promise)badgeJob=null;});
  return promise;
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
 globalThis.OPBRPublicCard={ensure,refresh,forChat,peek,invalidateChat,ensureOwnerBadge,muteSeconds};
})();
