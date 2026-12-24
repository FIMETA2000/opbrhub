(() => {
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{};
 const account=()=>globalThis.OPBRAccountAPI;
 const CHAT='community_chat', FEEDBACK='community_feedback';
 const LIMIT=30, POLL_MS=13000, TIMEOUT_MS=10000;
 const project=typeof cfg.projectId==='string'&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId)?cfg.projectId:'';
 const db=project?'projects/'+project+'/databases/(default)/documents':'';
 const apiBase=db?'https://firestore.googleapis.com/v1/'+db:'';
 async function publicChat(kind,signal){
  if(project!=='opbrbase'||!['recent','identities'].includes(kind))throw fault('NOT_CONFIGURED','Чат временно недоступен.');
  const endpoint=new URL(cfg.tokenApiUrl);
  if(endpoint.protocol!=='https:'||!endpoint.hostname.endsWith('.workers.dev'))throw fault('NOT_CONFIGURED','Чат временно недоступен.');
  endpoint.pathname='/chat/'+kind;endpoint.search='';endpoint.hash='';
  const r=await fetch(endpoint,{signal,cache:'no-store',credentials:'omit',redirect:'error'});
  if(!r.ok)throw fault(r.status===429?'RATE_LIMIT':'REQUEST_FAILED','Чат временно недоступен. Повторим автоматически.');
  const j=await r.json();
  if(!Array.isArray(j?.rows)||j.rows.length>30)throw fault('REQUEST_FAILED','Чат временно недоступен.');
  return j.rows;
 }
 const validUid=id=>typeof id==='string'&&/^[\w-]{1,128}$/.test(id);
 const validId=id=>typeof id==='string'&&/^[0-9a-f-]{36}$/.test(id);
 const validAvatar=id=>Number.isSafeInteger(id)&&id>0&&id<1000000000;
 const palette=new Set(['gold','mint','sky','rose','lilac','peach']);
 function portalOrigin(){
  try{
   const u=new URL(account()?.portal||cfg.accountSite);
   return /^https:\/\/[a-z0-9-]+\.(?:web\.app|firebaseapp\.com)$/.test(u.origin)?u.origin:'';
  }catch{return ''}
 }
 function onProfileHost(){
  const origin=portalOrigin();
  return Boolean(origin&&globalThis.location?.origin===origin&&account()?.local===true);
 }
 function canPost(){try{return Boolean(onProfileHost()&&validUid(account()?.session()?.id))}catch{return false}}
 function fault(code,message){const e=new Error(message);e.code=code;return e}
 function timeoutFault(){return fault('NETWORK','Нет ответа от сервера. Проверь соединение и попробуй ещё раз.')}
 async function request(action,body,token,signal){
  if(!apiBase)throw fault('NOT_CONFIGURED','Раздел сообщества пока недоступен.');
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(signal?.aborted)abort();
  else if(signal)signal.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,TIMEOUT_MS);
  try{
   const headers={'Content-Type':'application/json'};
   if(token)headers.Authorization='Bearer '+token;
   const response=await fetch(apiBase+':'+action,{
    method:'POST',body:JSON.stringify(body),headers,credentials:'omit',cache:'no-store',signal:controller.signal,redirect:'error'
   });
   if(response.ok)return await response.json();
   const parsed=await response.json().catch(()=>null);
   const code=parsed?.error?.status||'';
   if(response.status===401||code==='UNAUTHENTICATED')throw fault('LOGIN_REQUIRED','Сессия закончилась. Войди в профиль и попробуй ещё раз.');
   if(response.status===429||code==='RESOURCE_EXHAUSTED')throw fault('RATE_LIMIT','Слишком много запросов. Подожди немного и попробуй ещё раз.');
   if(token&&(response.status===403||response.status===409||code==='ABORTED'||code==='FAILED_PRECONDITION'))throw fault('WRITE_DENIED','Публикация не отправлена. Подожди немного и попробуй ещё раз.');
   throw fault('REQUEST_FAILED',token?'Не удалось отправить сообщение. Попробуй ещё раз.':'Не удалось загрузить чат. Попробуем ещё раз через несколько секунд.');
  }catch(e){
   if(signal?.aborted)throw e;
   if(e?.code&&typeof e.code==='string')throw e;
   throw timeoutFault();
  }finally{
   clearTimeout(timer);
   signal?.removeEventListener('abort',abort);
  }
 }
 const lock=new Set();
 const asString=stringValue=>({stringValue});
 const serverTime=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
 function validateText(input,min,max){
  const text=typeof input==='string'?input.trim():'';
  const len=Array.from(text).length;
  if(!len)throw fault('EMPTY','Напиши текст сообщения.');
  if(len<min)throw fault('LENGTH','Напиши хотя бы '+min+' символов.');
  if(len>max)throw fault('LENGTH','Максимум '+max+' символов.');
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text))throw fault('TEXT_INVALID','В сообщении есть недопустимые символы.');
  return text;
 }
 let lastOwnChat=null;
 async function send(collection,text,kind,id,replyTo,color){
  if(!onProfileHost())throw fault('LOGIN_REQUIRED','Чтобы отправить сообщение, войди на сайте профиля.');
  if(lock.has(collection))throw fault('PENDING','Предыдущее сообщение ещё отправляется.');
  lock.add(collection);
  try{
   const a=account();
   if(typeof a.identity!=='function')throw fault('NOT_CONFIGURED','Вход в сообщество пока недоступен.');
   let identity;
   try{identity=await a.identity()}catch{throw fault('LOGIN_REQUIRED','Не удалось подтвердить вход. Войди в профиль и попробуй ещё раз.')}
   if(!identity||!validUid(identity.id)||typeof identity.token!=='string'||!identity.token)throw fault('LOGIN_REQUIRED','Войди в профиль, чтобы отправить сообщение.');
   const uid=identity.id;
   let nick,card;
   if(kind===undefined){
    card=await globalThis.OPBRPublicCard?.forChat();
    if(!card?.id)throw fault('NICK_REQUIRED','Не удалось загрузить карточку отправителя.');
    nick=card.nick;
   }else{
    try{nick=(await a.profile())?.name}catch{throw fault('PROFILE_UNAVAILABLE','Не удалось загрузить профиль. Попробуй ещё раз.')}
   }
   if(a.session()?.id!==uid)throw fault('LOGIN_REQUIRED','Сессия изменилась. Войди в профиль и попробуй ещё раз.');
   if(typeof nick!=='string'||!nick.trim()||Array.from(nick).length>30)throw fault('NICK_REQUIRED','Сначала укажи и сохрани ник в профиле.');
   const messageId=/^[0-9a-f-]{36}$/.test(id||'')?id:globalThis.crypto.randomUUID();
   const fields={nick:asString(nick),text:asString(text)};
   if(collection===CHAT&&replyTo)fields.replyTo=asString(replyTo);
   if(collection===CHAT&&palette.has(color))fields.color=asString(color);
   if(kind!==undefined){fields.uid=asString(uid);fields.kind=asString(kind);}
   else{fields.authorId=asString(card.id);fields.avatarId={integerValue:String(card.avatarId)};}
   const writes=[
    {update:{name:db+'/'+collection+'/'+messageId,fields},currentDocument:{exists:false},updateTransforms:[serverTime('createdAt')]},
    {update:{name:db+'/'+collection+'_rate/'+uid,fields:{messageId:asString(messageId)}},updateTransforms:[serverTime('lastAt')]}
   ];
   const bot=globalThis.OPBRBotIdentity, fast=globalThis.OPBRBotFast;
   const candidate=kind===undefined&&bot&&card.id!==bot.id;
   const local=lastOwnChat?.uid===uid&&lastOwnChat?.authorId===card?.id?lastOwnChat:null;
   const visibleOwn=candidate&&!replyTo?rows.filter(row=>row.authorId===card.id).at(-1):null;
   const previous=local&&(!visibleOwn||Date.parse(local.timestamp)>=Date.parse(visibleOwn.timestamp))?local:visibleOwn;
   const timeGap=previous?Date.now()-Date.parse(previous.timestamp):Infinity;
   const instant=candidate?(fast?.answer(text)||(!replyTo&&timeGap>=-5000&&timeGap<=4*60000?fast?.contextual?.(text,previous.text):'')):'';
   const instantId=instant?fast.replyId(messageId):'';
   const submit=next=>request('commit',{writes:next},identity.token);
   const sendWithGem=next=>kind===undefined&&globalThis.OPBRGemActivity?
    globalThis.OPBRGemActivity.commit(submit,next,db,uid,{source:'chat',item:messageId}):submit(next);
   let result, instantSaved=false;
   try{
    if(instantId){
     const botFields={nick:asString(bot.name),text:asString(instant),authorId:asString(bot.id),avatarId:{integerValue:String(bot.avatar)},replyTo:asString(messageId)};
     const writeBot={update:{name:db+'/'+CHAT+'/'+instantId,fields:botFields},currentDocument:{exists:false},updateTransforms:[serverTime('createdAt')]};
     try{result=await sendWithGem([...writes,writeBot]);instantSaved=true;}
     catch(e){if(e.code!=='WRITE_DENIED')throw e;}
    }
    // One atomic failure must never prevent the real chat post. The same ID is create-only.
    if(!result)result=await sendWithGem(writes);
   }catch(e){
    if(kind===undefined&&e.code==='WRITE_DENIED'){
     globalThis.OPBRPublicCard?.invalidateChat();
     const seconds=await globalThis.OPBRPublicCard?.muteSeconds();
     if(seconds>0)throw fault('MUTED','Чат на паузе из-за мута. Осталось: '+Math.ceil(seconds/60)+' мин.');
    }
    throw e;
   }
   const time=result?.writeResults?.[0]?.transformResults?.[0]?.timestampValue||result?.commitTime||null;
   if(card&&time&&a.session()?.id===uid)lastOwnChat={uid,authorId:card.id,text,timestamp:time};
   // The sender reads the server-confirmed reply now rather than after the normal polling window.
   if(instantSaved&&a.session()?.id===uid&&listeners.size&&visible()){interrupt();void poll();}
   return card?{id:messageId,time,nick,text,authorId:card.id,avatarId:card.displayAvatarId??card.avatarId,replyTo:replyTo||'',color:palette.has(color)?color:''}:{id:messageId,time};
  }finally{lock.delete(collection)}
 }
 async function sendChat(text,id,replyTo,color){
  if(replyTo&&!/^[0-9a-f-]{36}$/.test(replyTo))throw fault('REPLY_INVALID','Это сообщение больше недоступно.');
  return send(CHAT,validateText(text,1,280),undefined,id,replyTo,color);
 }
 async function sendFeedback(input){
  const kind=input?.kind;
  if(kind!=='review'&&kind!=='wish')throw fault('KIND','Выбери «Отзыв» или «Пожелание».');
  return send(FEEDBACK,validateText(input?.text,5,1000),kind);
 }

 const listeners=new Set();
 let timer=null, pending=null, cursor=null, rows=[], sentSnapshot=false, hadError=false;
 const visible=()=>globalThis.document?.hidden!==true;
 function queryBody(reset){
  const direction=cursor&&!reset?'ASCENDING':'DESCENDING';
  const structuredQuery={
   select:{fields:['nick','text','createdAt','authorId','avatarId','replyTo','color'].map(fieldPath=>({fieldPath}))},
   from:[{collectionId:CHAT}],
   orderBy:['createdAt','__name__'].map(fieldPath=>({field:{fieldPath},direction})),
   limit:LIMIT
  };
  if(cursor&&!reset)structuredQuery.startAt={before:false,values:[{timestampValue:cursor.timestamp},{referenceValue:cursor.name}]};
  return {structuredQuery};
 }
 function decode(doc){
  if(typeof doc?.name!=='string'||!doc.name.startsWith(db+'/'+CHAT+'/')||doc.name.slice((db+'/'+CHAT+'/').length).includes('/'))return null;
  const f=doc.fields, nick=f?.nick?.stringValue, text=f?.text?.stringValue, timestamp=f?.createdAt?.timestampValue;
  if(typeof nick!=='string'||typeof text!=='string'||typeof timestamp!=='string'||!nick.trim()||!text.trim()||Array.from(nick).length>30||Array.from(text).length>280||!Number.isFinite(Date.parse(timestamp)))return null;
  const authorId=/^[0-9a-f-]{36}$/.test(f?.authorId?.stringValue||'')?f.authorId.stringValue:'';
  const avatarId=Number(f?.avatarId?.integerValue)||0;
  const replyTo=/^[0-9a-f-]{36}$/.test(f?.replyTo?.stringValue||'')?f.replyTo.stringValue:'';
  const color=palette.has(f?.color?.stringValue)?f.color.stringValue:'';
  return {name:doc.name,timestamp,nick,text,time:new Date(timestamp).toISOString(),authorId,avatarId,replyTo,color};
 }
 const profiles=new Map();
 let lookup=null, lookupAfter=0, extraAuthor='';
 function currentIdentity(row){
  const self=globalThis.OPBRPublicCard?.peek();
  const live=self?.id===row.authorId?self:profiles.get(row.authorId);
  return live?.nick?{...row,nick:live.nick,avatarId:live.displayAvatarId??live.avatarId}:row;
 }
 const output=()=>rows.map(({name,timestamp,...rest})=>currentIdentity({id:name.split('/').at(-1),...rest}));
 function hydrate(){
  if(lookup||!listeners.size||!visible()||Date.now()<lookupAfter)return;
  const ids=[...new Set([...rows.map(r=>r.authorId),extraAuthor].filter(validId))].filter(id=>!(profiles.get(id)?.until>Date.now())).slice(0,32);
  if(!ids.length)return;
  const prefix=db+'/community_cards/';
  const pinOnly=extraAuthor&&!rows.some(r=>r.authorId===extraAuthor)&&ids.includes(extraAuthor)?extraAuthor:'';
  lookup=Promise.all([publicChat('identities',AbortSignal.timeout(TIMEOUT_MS)),pinOnly?request('batchGet',{documents:[prefix+pinOnly],mask:{fieldPaths:['nick','avatarId','avatarMedalId','style.characters','style.titles','style.frame']}}):[]]).then(([data,pinned])=>[...data,...pinned]).then(data=>{
   if(!Array.isArray(data))return;
   const docs=new Map(data.flatMap(x=>{
    const f=x?.found, id=f?.name?.startsWith(prefix)?f.name.slice(prefix.length):'';
    const nick=f?.fields?.nick?.stringValue, avatarId=Number(f?.fields?.avatarId?.integerValue)||0;
    // A public profile with no explicit avatar uses the first selected favorite.
    const favorites=f?.fields?.style?.mapValue?.fields?.characters?.arrayValue?.values;
    const first=Array.isArray(favorites)?favorites.slice(0,3).map(v=>Number(v?.integerValue)).find(validAvatar):0;
    const displayAvatarId=validAvatar(avatarId)?avatarId:first||0;
    return ids.includes(id)&&typeof nick==='string'&&nick.trim()&&nick.length<=30?[[id,{nick,displayAvatarId}]]:[];
   }));
   let changed=false;const now=Date.now();
   for(const id of ids){
    const before=profiles.get(id), next=docs.get(id)||before||{};
    if(next.nick&&(before?.nick!==next.nick||before?.displayAvatarId!==next.displayAvatarId))changed=true;
    profiles.set(id,{...next,until:now+(docs.has(id)?45000:30000)});
   }
   if(changed&&listeners.size&&visible())notify('cb',output());
   while(profiles.size>80)profiles.delete(profiles.keys().next().value);
  }).catch(()=>{lookupAfter=Date.now()+30000;}).finally(()=>{lookup=null;});
 }
 function refreshIdentity(){
  const card=globalThis.OPBRPublicCard?.peek();
  if(validId(card?.id))profiles.set(card.id,{nick:card.nick,displayAvatarId:card.displayAvatarId??card.avatarId,until:Date.now()+45000});
  if(listeners.size&&visible()){notify('cb',output());hydrate();}
 }
 async function publicDoc(path){
  const r=await fetch(apiBase+path,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(TIMEOUT_MS)});
  if(r.status===404)return null;
  if(!r.ok)throw timeoutFault();
  return r.json();
 }
 const pinPath='/community_chat_pin/current';
 async function readPin(){
  const pin=await publicDoc(pinPath), id=pin?.fields?.messageId?.stringValue;
  if(!validId(id)){extraAuthor='';return null}
  const d=decode(await publicDoc('/'+CHAT+'/'+id));
  if(!d){extraAuthor='';return {id,updateTime:pin.updateTime};}
  const {name,timestamp,...rest}=d;
  extraAuthor=rest.authorId;hydrate();
  return {id,updateTime:pin.updateTime,row:currentIdentity({id,...rest})};
 }
 async function setPin(id,current){
  if(!onProfileHost())throw fault('LOGIN_REQUIRED','Войди в профиль.');
  const s=await account()?.identity();
  if(!s?.token||s.id!==account()?.session()?.id)throw fault('LOGIN_REQUIRED','Войди в профиль.');
  if(id!=null&&!validId(id))throw fault('PIN_INVALID','Сообщение недоступно.');
  const target=db+pinPath;
  const currentDocument=current?.updateTime?{updateTime:current.updateTime}:{exists:false};
  const write=id?{update:{name:target,fields:{messageId:asString(id)}},updateTransforms:[serverTime('pinnedAt')],currentDocument}:{delete:target,currentDocument};
  await request('commit',{writes:[write]},s.token);
 }
 const removedIds=new Set();
 function forgetChat(id){
  if(!validId(id))return;
  removedIds.add(id);if(removedIds.size>60)removedIds.delete(removedIds.values().next().value);
  rows=rows.filter(r=>!r.name.endsWith('/'+id));
  if(listeners.size&&visible()){notify('cb',output());interrupt();void poll(true);}
 }
 const notify=(key,val)=>{
  for(const sub of [...listeners]){
   if(!listeners.has(sub)||typeof sub[key]!=='function')continue;
   try{sub[key](val)}catch(e){globalThis.console?.error?.('OPBR chat subscription callback failed.',e)}
  }
 };
 function interrupt(){
  if(timer!==null){clearTimeout(timer);timer=null}
  if(pending){const next=pending;pending=null;next.abort()}
 }
 function schedule(){
  if(!visible()||!listeners.size||pending||timer!==null)return;
  timer=setTimeout(()=>{timer=null;poll()},POLL_MS);
 }
 let rounds=0;
 async function poll(force=false){
  if(pending||!listeners.size||!visible())return;
  const ctrl=new AbortController(), isInitial=!cursor, reset=true;
  pending=ctrl;
  try{
   const result=await publicChat('recent',AbortSignal.any([ctrl.signal,AbortSignal.timeout(TIMEOUT_MS)]));
   if(pending!==ctrl||!listeners.size||!visible())return;
   if(!Array.isArray(result))throw fault('REQUEST_FAILED','Не удалось прочитать чат. Попробуем ещё раз.');
   const docs=result.flatMap(item=>{const value=decode(item?.document);return value?[value]:[]});
   // Firestore returns verified order already. Reverse the initial newest-first page only.
   const additions=(reset?docs.reverse():docs).filter(row=>!removedIds.has(row.name.split('/').at(-1)));
   const oldIds=reset?rows.map(r=>r.name).join(' '):'';
   if(reset){rows=[];cursor=null;}
   if(additions.length){
    const unique=new Map([...rows,...additions].map(row=>[row.name,row]));
    rows=[...unique.values()].slice(-LIMIT);
    const latest=additions.at(-1);
    cursor={name:latest.name,timestamp:latest.timestamp};
   }
    if((reset?oldIds!==rows.map(r=>r.name).join(' '):additions.length)||!sentSnapshot||hadError){sentSnapshot=true;hadError=false;notify('cb',output())}
   hydrate();
  }catch(e){
   if(pending===ctrl&&listeners.size&&visible()){hadError=true;notify('onError',e)}
  }finally{
   if(pending===ctrl){pending=null;schedule()}
  }
 }
 function handleVisibility(){
  interrupt();
  if(visible()&&listeners.size)poll();
 }
 function onChat(cb,onError){
  if(typeof cb!=='function')throw new TypeError('Chat callback must be a function.');
  const sub={cb,onError}, first=listeners.size===0;
  listeners.add(sub);
  if(first){
   globalThis.document?.addEventListener('visibilitychange',handleVisibility);
   if(visible())poll();
  }else if(rows.length&&visible()){
   try{cb(output())}catch(e){globalThis.console?.error?.('OPBR chat subscription callback failed.',e)}
  }
  return ()=>{
   listeners.delete(sub);
   if(!listeners.size){
    interrupt();
    rows=[];cursor=null;rounds=0;sentSnapshot=false;hadError=false;
    globalThis.document?.removeEventListener('visibilitychange',handleVisibility);
   }
  };
 }
 globalThis.OPBRCommunityCore=Object.freeze({
  onChat,sendChat,sendFeedback,canPost,readPin,setPin,forgetChat,currentIdentity,refreshIdentity,get portal(){const origin=portalOrigin();return origin?origin+'/#player/login':''}
 });
})();
