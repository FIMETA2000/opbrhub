(() => {
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{}, account=()=>globalThis.OPBRAccountAPI;
 const project=typeof cfg.projectId==='string'&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId)?cfg.projectId:'';
 const db=project?'projects/'+project+'/databases/(default)/documents':'';
 const endpoint=db?'https://firestore.googleapis.com/v1/'+db:'';
 const U=/^[\w-]{1,128}$/u, GUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu;
 const N=/^[\p{Script=Latin}\p{Script=Cyrillic}0-9][\p{Script=Latin}\p{Script=Cyrillic}0-9 ._-]{0,29}$/u;
 const REASONS=new Set(['harassment','trade','cheats','fraud','spam','privacy','other']);
 const fv=(doc,k)=>typeof doc?.fields?.[k]?.stringValue==='string'?doc.fields[k].stringValue:'';
 const countOf=(doc,k)=>Number(doc?.fields?.[k]?.integerValue??doc?.fields?.[k]?.doubleValue??NaN);
 const sv=stringValue=>({stringValue});
 const iv=n=>({integerValue:String(n)});
 const server=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
 const fail=(code,message)=>Object.assign(new Error(message),{code});
 const badCard=()=>fail('CARD_MISSING','Карточка игрока не найдена.');
 const login=()=>fail('LOGIN_REQUIRED','Войди в профиль для этого действия.');
 const ownerOnly=()=>fail('OWNER_REQUIRED','Действие доступно только владельцу сайта.');
 const sameSession=s=>{if(account()?.session?.()?.id!==s.id)throw login()};
 const when=(doc,k='createdAt')=>{
  const z=doc?.fields?.[k]?.timestampValue;
  return typeof z==='string'&&Number.isFinite(Date.parse(z))?new Date(z).toISOString():'';
 };
 async function identity(required=true){
  const a=account();
  if(a?.local&&typeof a.identity==='function'){
   try{const s=await a.identity();if(s&&typeof s.id==='string'&&U.test(s.id)&&typeof s.token==='string'&&s.token)return s}catch{}
  }
  if(required)throw login();
  return null;
 }
 async function http(path,{s,body,method=body===undefined?'GET':'POST',optional=false}={}){
  if(!endpoint)throw fail('NOT_CONFIGURED','Сообщество пока недоступно.');
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),10000);
  try{
   const headers={};
   if(s)headers.Authorization='Bearer '+s.token;
   if(body!==undefined)headers['Content-Type']='application/json';
   const r=await fetch(endpoint+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'omit',cache:'no-store',redirect:'error',signal:ctl.signal});
   if(r.ok)return r.status===204?{}:await r.json();
   if(optional&&r.status===404)return null;
   if(r.status===401)throw login();
   if(r.status===429)throw fail('RATE_LIMIT','Слишком много запросов. Подожди немного и попробуй снова.');
   if(r.status===403)throw fail('FORBIDDEN','Не удалось выполнить действие: нет доступа или сработало ограничение.');
   if(r.status===409||r.status===412)throw fail('CHANGED','Данные уже изменились. Обнови карточку и попробуй снова.');
   throw fail('REQUEST_FAILED','Не удалось выполнить действие. Попробуй ещё раз.');
  }catch(e){if(typeof e?.code==='string')throw e;throw fail('NETWORK','Нет ответа от сервера. Проверь соединение и попробуй ещё раз.')}
  finally{clearTimeout(timer)}
 }
 const get=(path,s)=>http(path,{s,optional:true});
 const commit=(s,writes)=>http(':commit',{s,body:{writes}});
 const writer=(path,fields,created,condition)=>({
  update:{name:db+path,fields},
  ...(condition?{currentDocument:condition}:{}),
  ...(created?{updateTransforms:[server(created)]}:{})
 });
 function strictId(id){
  if(typeof id!=='string'||!GUID.test(id))throw badCard();
  return id.toLowerCase();
 }
 async function rawCard(id){
  const cardId=strictId(id);
  const x=await get('/community_cards/'+cardId);
  const nick=fv(x,'nick'), avatarId=countOf(x,'avatarId');
  if(!N.test(nick))throw badCard();
  const f=x?.fields?.style?.mapValue?.fields||{};
  const ids=k=>(f[k]?.arrayValue?.values||[]).slice(0,3).map(v=>Number(v.integerValue));
  const style={cover:f.cover?.stringValue,frame:f.frame?.stringValue,background:f.background?.stringValue,coverCharacterId:Number(f.coverCharacterId?.integerValue)||0,effect:f.effect?.stringValue,motionCard:f.motionCard?.stringValue==='gunko'?'gunko':'off',motionBackground:['night-deck','demonic-eyes'].includes(f.motionBackground?.stringValue)?f.motionBackground.stringValue:'off',characters:ids('characters'),medals:ids('medals')};
  return {id:cardId,nick,avatarId:Number.isSafeInteger(avatarId)&&avatarId>=0?avatarId:0,style};
 }
 let badgeCache=null;
 function publicBadge(){
  if(badgeCache?.until>Date.now())return badgeCache.job;
  const job=get('/community_owner_badge/current').then(x=>fv(x,'cardId')).catch(()=>{if(badgeCache?.job===job)badgeCache=null;return '';});
  badgeCache={job,until:Date.now()+30000};return job;
 }
 async function card(id){
  const [c,badgeId]=await Promise.all([rawCard(id),publicBadge()]);
  const ownerBadge=c.id===badgeId, s=await identity(false);
  if(!s||globalThis.OPBRVisitorView?.enabled())return {...c,ownerBadge,own:false,isOwn:false};
  const setting=await get('/community_card_settings/'+s.id,s);
  const own=fv(setting,'cardId')===c.id;
  return {...c,ownerBadge,own,isOwn:own};
 }
 async function resolve(id,s){
  const c=await rawCard(id);
  const link=await get('/community_card_owners/'+c.id,s);
  const uid=fv(link,'uid');
  if(!U.test(uid))throw fail('RECIPIENT_NOT_FOUND','Эта карточка больше не привязана к аккаунту.');
  return {c,uid};
 }
 async function exactOwnNick(s){
  let p;try{p=await account().profile()}catch{throw fail('PROFILE_UNAVAILABLE','Не удалось загрузить твой профиль. Попробуй ещё раз.')}
  sameSession(s);
  const n=p?.name;
  if(typeof n!=='string'||!N.test(n))throw fail('NICK_REQUIRED','Сначала укажи и сохрани ник в профиле.');
  return n;
 }
 const requests=(from,to)=>'/community_friend_requests/'+from+'_'+to;
 const blocks=(uid)=>'/community_blocks/'+uid+'/entries';
 const response=(state,blocked=false)=>({
  state,status:state,friendStatus:state==='outgoing'?'pending':state==='incoming'||state==='accepted'?state:'none',
  blocked,friend:state==='accepted',self:state==='self'
 });
 async function relations(s,uid){
  if(uid===s.id)return response('self');
  const [forward,inverse,block]=await Promise.all([get(requests(s.id,uid),s),get(requests(uid,s.id),s),get(blocks(s.id)+'/'+uid,s)]);
  const f=fv(forward,'status'), i=fv(inverse,'status');
  return response(f==='accepted'||i==='accepted'?'accepted':i==='pending'?'incoming':f==='pending'?'outgoing':f==='declined'||i==='declined'?'declined':'none',!!block);
 }
 async function relation(id){
  const s=await identity(false);
  if(!s)return response('none');
  const {uid}=await resolve(id,s);
  return relations(s,uid);
 }
 async function requestFriend(id){
  const s=await identity(), {c,uid}=await resolve(id,s), old=await relations(s,uid);
  if(uid===s.id)throw fail('SELF','Нельзя добавить в друзья самого себя.');
  if(old.blocked)throw fail('BLOCKED','Сначала разблокируй игрока.');
  if(old.state!=='none')return old;
  const me=await exactOwnNick(s);
  const ownCard=await globalThis.OPBRPublicCard?.ensure();
  if(!ownCard?.id)throw fail('PROFILE','Не удалось открыть твою публичную карточку.');
  await commit(s,[writer(requests(s.id,uid),{fromUid:sv(s.id),toUid:sv(uid),fromNick:sv(me),toNick:sv(c.nick),fromCard:sv(ownCard.id),toCard:sv(c.id),status:sv('pending')},'createdAt',{exists:false})]);
  return response('outgoing');
 }
 async function answerFriend(id,accept){
  if(typeof accept!=='boolean')throw fail('INPUT','Выбери, принять или отклонить запрос.');
  const s=await identity(),{uid}=await resolve(id,s);
  if(uid===s.id)throw fail('SELF','Нельзя ответить на запрос самому себе.');
  const path=requests(uid,s.id), incoming=await get(path,s);
  if(fv(incoming,'status')!=='pending')throw fail('REQUEST_MISSING','Этот запрос уже закрыт или не найден.');
  sameSession(s);
  const status=accept?'accepted':'declined';
  const pre=typeof incoming.updateTime==='string'?'&currentDocument.updateTime='+encodeURIComponent(incoming.updateTime):'&currentDocument.exists=true';
  await http(path+'?updateMask.fieldPaths=status'+pre,{s,method:'PATCH',body:{fields:{status:sv(status)}}});
  return response(status);
 }
 async function block(id,on){
  if(typeof on!=='boolean')throw fail('INPUT','Выбери, включить или снять блокировку.');
  const s=await identity(),{c,uid}=await resolve(id,s);
  if(uid===s.id)throw fail('SELF','Нельзя заблокировать самого себя.');
  sameSession(s);
  const path=blocks(s.id)+'/'+uid;
  if(on)await commit(s,[writer(path,{nick:sv(c.nick),cardId:sv(c.id)},'createdAt')]);
  else await http(path,{s,method:'DELETE',optional:true});
  return on;
 }
 async function query(s,parent,collection,fields,limit=25,order='createdAt'){
  const structuredQuery={
   from:[{collectionId:collection}],
   orderBy:[{field:{fieldPath:order},direction:'DESCENDING'}],
   limit,
   select:{fields:fields.map(fieldPath=>({fieldPath}))}
  };
  const x=await http(parent+':runQuery',{s,body:{structuredQuery}});
  if(!Array.isArray(x))throw fail('REQUEST_FAILED','Сервер вернул неизвестный формат.');
  const prefix=db+parent+'/'+collection+'/';
  return x.flatMap(row=>{
   const d=row?.document;
   if(typeof d?.name!=='string'||!d.name.startsWith(prefix))return [];
   const id=d.name.slice(prefix.length);
   return U.test(id)?[{id,d}]:[];
  });
 }
 async function blockedCards(){
  const s=await identity(false);if(!s)return [];
  const data=await query(s,'/community_blocks/'+s.id,'entries',['nick','cardId'],100);
  return [...new Set(data.map(({d})=>fv(d,'cardId')).filter(x=>GUID.test(x)))];
 }
 function imagePayload(value){
  const x=value??'';
  if(x==='')return '';
  const m=typeof x==='string'&&x.length<=200000?/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/u.exec(x):null;
  if(m&&m[1].length%4===0){
   try{
    const bytes=globalThis.atob(m[1]);
    if(bytes.length>=12&&bytes.charCodeAt(0)===255&&bytes.charCodeAt(1)===216&&bytes.charCodeAt(2)===255&&bytes.charCodeAt(bytes.length-2)===255&&bytes.charCodeAt(bytes.length-1)===217)return x;
   }catch{}
  }
  throw fail('IMAGE_INVALID','Скриншот должен быть JPEG и не длиннее 200 000 символов после сжатия.');
 }
 async function report(input){
  const s=await identity();
  const reason=input?.reason, text=typeof input?.text==='string'?input.text.trim():'';
  if(!REASONS.has(reason))throw fail('REASON_INVALID','Выбери причину жалобы.');
  if(Array.from(text).length<5||Array.from(text).length>1000)throw fail('LENGTH','Опиши ситуацию: от 5 до 1000 символов.');
  const image=imagePayload(input?.image), messageId=input?.messageId??'';
  if(typeof messageId!=='string'||(messageId!==''&&!U.test(messageId)))throw fail('MESSAGE_INVALID','Не удалось привязать сообщение к жалобе.');
  const {c,uid}=await resolve(input?.id,s);
  if(uid===s.id)throw fail('SELF','Нельзя пожаловаться на самого себя.');
  const reporterNick=await exactOwnNick(s), id=globalThis.crypto.randomUUID();
  const fields={reporterUid:sv(s.id),reporterNick:sv(reporterNick),targetCard:sv(c.id),targetNick:sv(c.nick),reason:sv(reason),text:sv(text),image:sv(image),messageId:sv(messageId)};
  await commit(s,[
   writer('/community_reports/'+id,fields,'createdAt',{exists:false}),
   writer('/community_report_rate/'+s.id,{reportId:sv(id)},'lastAt')
  ]);
  return {id};
 }
 async function ownerSession(){
  if(globalThis.OPBRVisitorView?.enabled())throw ownerOnly();
  const s=await identity(), role=await get('/site_roles/'+s.id,s);
  if(role?.fields?.owner?.booleanValue!==true)throw ownerOnly();
  return s;
 }
 async function reports(){
  const s=await ownerSession(), fields=['reporterNick','targetCard','targetNick','reason','text','image','messageId','createdAt'];
  return (await query(s,'','community_reports',fields)).map(({id,d})=>({
   id,reporterNick:fv(d,'reporterNick'),targetCard:fv(d,'targetCard'),targetNick:fv(d,'targetNick'),reason:fv(d,'reason'),text:fv(d,'text'),image:fv(d,'image'),messageId:fv(d,'messageId'),createdAt:when(d)
  }));
 }
 async function moderation(){
  const s=await ownerSession(), fields=['nick','text','authorId','createdAt'];
  const u=new URL(cfg.tokenApiUrl);
  if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev'))throw fail('NOT_CONFIGURED','Чат временно недоступен.');
  u.pathname='/chat/recent';u.search='';u.hash='';
  const r=await fetch(u,{signal:AbortSignal.timeout(10000),cache:'no-store',credentials:'omit',redirect:'error'});
  const j=await r.json();if(!r.ok||!Array.isArray(j?.rows)||j.rows.length>30)throw fail('REQUEST_FAILED','Чат временно недоступен.');
  sameSession(s);
  return j.rows.slice(0,25).map(x=>({id:x.document?.name?.split('/').at(-1),d:x.document})).filter(x=>GUID.test(x.id)).map(({id,d})=>({
   id,nick:fv(d,'nick'),text:fv(d,'text'),authorId:GUID.test(fv(d,'authorId'))?fv(d,'authorId'):'',createdAt:when(d)
  }));
 }
 async function removeChat(id){
  if(typeof id!=='string'||!U.test(id))throw fail('MESSAGE_INVALID','Сообщение не найдено.');
  const s=await ownerSession();
  sameSession(s);
  await deleteThroughCache(id,s);
  return true;
 }
 async function deleteThroughCache(id,s){
  const u=new URL(cfg.tokenApiUrl);if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev'))throw fail('NOT_CONFIGURED','Чат временно недоступен.');
  u.pathname='/chat/delete-own/'+id;u.search='';u.hash='';
  const r=await fetch(u,{method:'DELETE',headers:{Authorization:'Bearer '+s.token},signal:AbortSignal.timeout(10000),cache:'no-store',credentials:'omit',redirect:'error'});
  sameSession(s);if(!r.ok)throw fail('REQUEST_FAILED','Не удалось удалить сообщение.');
 }
 async function removeOwnChat(id){
  if(typeof id!=='string'||!GUID.test(id))throw fail('MESSAGE_INVALID','Сообщение не найдено.');
  const s=await identity();
  sameSession(s);
  await deleteThroughCache(id,s);
  return true;
 }
 async function mute(id){
  const s=await ownerSession(),{uid}=await resolve(id,s);
  if(uid===s.id)throw fail('SELF','Нельзя ограничить собственный аккаунт.');
  const path='/community_mutes/'+uid, prior=await get(path,s);
  const prev=prior?countOf(prior,'count'):0;
  if(!Number.isSafeInteger(prev)||prev<0||prev>=Number.MAX_SAFE_INTEGER)throw fail('MUTE_INVALID','Не удалось проверить текущие ограничения этого игрока.');
  sameSession(s);
  const count=prev+1, cond=prior?(typeof prior.updateTime==='string'?{updateTime:prior.updateTime}:{exists:true}):{exists:false};
  await commit(s,[writer(path,{count:iv(count),ownerUid:sv(s.id)},'startedAt',cond)]);
  return count;
 }
 async function friends(){
  const s=await identity();
  const load=async(field)=>{
   const data=await http(':runQuery',{s,method:'POST',body:{structuredQuery:{
    from:[{collectionId:'community_friend_requests'}],where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:sv(s.id)}},
    select:{fields:['fromUid','toUid','fromNick','toNick','fromCard','toCard','status','createdAt'].map(fieldPath=>({fieldPath}))},limit:100
   }}});
   return (Array.isArray(data)?data:[]).flatMap(row=>{
    const d=row?.document;
    if(!d?.fields)return [];
    const incoming=field==='toUid',id=fv(d,incoming?'fromCard':'toCard');const state=fv(d,'status');
    if(!GUID.test(id)||!['pending','accepted'].includes(state))return [];
    return [{id,nick:fv(d,incoming?'fromNick':'toNick'),state:state==='accepted'?'accepted':incoming?'incoming':'outgoing',createdAt:d.fields?.createdAt?.timestampValue||''}];
   });
  };
  const [incoming,outgoing]=await Promise.all([load('toUid'),load('fromUid')]);
  return [...incoming,...outgoing].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
 }
 globalThis.OPBRSocialAPI=Object.freeze({ownerCardId:publicBadge,card,relation,requestFriend,answerFriend,block,blockedCards,report,reports,moderation,mute,removeChat,removeOwnChat,friends});
})();
