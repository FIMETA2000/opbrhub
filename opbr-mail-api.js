(() => {
 'use strict';
 const account=()=>globalThis.OPBRAccountAPI;
 const cfg=globalThis.OPBRPlayerConfig||{};
 const project=typeof cfg.projectId==='string'&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId)?cfg.projectId:'';
 const db=project?'projects/'+project+'/databases/(default)/documents':'';
 const endpoint=db?'https://firestore.googleapis.com/v1/'+db:'';
 const U=/^[\w-]{1,128}$/u, N=/^[\p{Script=Latin}\p{Script=Cyrillic}0-9][\p{Script=Latin}\p{Script=Cyrillic}0-9 ._-]{0,29}$/u;
 const sv=stringValue=>({stringValue});
 const time=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
 const cleanName=value=>String(value??'').normalize('NFC').trim().replace(/ +/g,' ');
 const fail=(code,message)=>Object.assign(new Error(message),{code});
 const login=()=>fail('LOGIN_REQUIRED','Войди в профиль, чтобы пользоваться почтой.');
 const reading=()=>fail('READ_FAILED','Не удалось загрузить почту. Попробуй ещё раз.');
 const denied=()=>fail('OWNER_REQUIRED','Этот раздел доступен только владельцу сайта.');
 let sending=false,publishing=false;
 async function identify(optional=false){
  const a=account();
  if(!a?.local||typeof a.identity!=='function'){
   if(optional)return null;
   throw login();
  }
  try{
   const s=await a.identity();
   if(s&&typeof s.id==='string'&&U.test(s.id)&&typeof s.token==='string'&&s.token)return s;
  }catch{}
  if(optional)return null;
  throw login();
 }
 async function http(path,session,body,{optional=false,ownerOnly=false}={}){
  if(!endpoint)throw fail('NOT_CONFIGURED','Почта пока недоступна.');
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),10000);
  try{
   const headers={Authorization:'Bearer '+session.token};
   if(body!==undefined)headers['Content-Type']='application/json';
   const response=await fetch(endpoint+path,{
    headers,method:body===undefined?'GET':'POST',...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal
   });
   if(response.ok)return await response.json();
   if(optional&&response.status===404)return null;
   if(response.status===401)throw login();
   if(response.status===403&&ownerOnly)throw denied();
   if(response.status===429)throw fail('RATE_LIMIT','Слишком много запросов. Подожди немного и попробуй снова.');
   if(path===':commit'&&[403,409,412].includes(response.status))throw fail('WRITE_DENIED','Не удалось отправить. Если ты недавно отправлял сообщение, подожди немного и попробуй снова.');
   throw body!==undefined&&path===':commit'?fail('WRITE_FAILED','Сообщение не сохранилось. Попробуй ещё раз.'):reading();
  }catch(e){
   if(typeof e?.code==='string')throw e;
   throw fail('NETWORK','Нет ответа от сервера. Проверь соединение и попробуй ещё раз.');
  }finally{clearTimeout(timer)}
 }
 async function role(s){
  if(!s)return false;
  try{return (await http('/site_roles/'+s.id,s,undefined,{optional:true}))?.fields?.owner?.booleanValue===true}
  catch(e){if(e.code==='READ_FAILED'||e.code==='LOGIN_REQUIRED')return false;throw e}
 }
 async function owner(){return role(await identify(true))}
 function text(value,label,max){
  const x=typeof value==='string'?value.trim():'';
  const len=Array.from(x).length;
  if(!len)throw fail('EMPTY','Заполни поле «'+label+'».');
  if(len>max)throw fail('LENGTH','Поле «'+label+'»: максимум '+max+' символов.');
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(x))throw fail('TEXT_INVALID','В тексте есть недопустимые символы.');
  return x;
 }
 const field=(doc,k)=>typeof doc?.fields?.[k]?.stringValue==='string'?doc.fields[k].stringValue:'';
 const when=doc=>{
  const value=doc?.fields?.createdAt?.timestampValue;
  return typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():'';
 };
 async function rows(s,parent,collection,options={}){
  const f=options.fields||[];
  const structuredQuery={
   from:[{collectionId:collection}],
   orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}],
   limit:25,
   select:{fields:f.map(fieldPath=>({fieldPath}))}
  };
  const data=await http(parent+':runQuery',s,{structuredQuery},{ownerOnly:options.ownerOnly===true});
  if(!Array.isArray(data))throw reading();
  const prefix=db+parent+'/'+collection+'/';
  return data.flatMap(({document:d}={})=>{
   if(typeof d?.name!=='string'||!d.name.startsWith(prefix)||d.name.slice(prefix.length).includes('/'))return [];
   const item={nick:options.nick?field(d,options.nick):'',text:field(d,'text'),createdAt:when(d),title:field(d,'title'),kind:field(d,'kind')};
   return item.createdAt&&item.text?[item]:[];
  });
 }
 async function inbox(){
  const s=await identify();
  return rows(s,'/community_mailboxes/'+s.id,'inbox',{nick:'fromNick',fields:['fromNick','text','createdAt']});
 }
 async function sent(){
  const s=await identify();
  return rows(s,'/community_mailboxes/'+s.id,'sent',{nick:'toNick',fields:['toNick','text','createdAt']});
 }
 async function bulletins(){
  const s=await identify();
  const [remote,site,game]=await Promise.allSettled([
   rows(s,'','community_bulletins',{fields:['title','text','createdAt']}),
   globalThis.OPBRUpdatesAPI?.list()||Promise.resolve([]),
   fetch('opbr-editorial-posts.json',{signal:AbortSignal.timeout(6500)}).then(r=>{if(!r.ok)throw Error('news');return r.json()})
  ]);
  const updates=site.status==='fulfilled'&&Array.isArray(site.value)?site.value.slice(0,8).flatMap(e=>{
   const createdAt=typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)?e.date+'T00:00:00Z':'';
   return createdAt&&e.body&&typeof e.title==='string'?[{title:e.title,text:e.body.slice(0,1000),createdAt,kind:'site-update',href:'#updates'}]:[];
  }):[];
  const games=game.status==='fulfilled'&&Array.isArray(game.value?.posts)?game.value.posts.map(e=>({
   title:e.title,text:e.summary,createdAt:e.created_at,kind:'game-news',href:'#news'
  })).filter(e=>typeof e.title==='string'&&typeof e.text==='string'&&Number.isFinite(Date.parse(e.createdAt))).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,8):[];
  if(remote.status!=='fulfilled'&&!updates.length&&!games.length)throw remote.reason;
  return [...(remote.status==='fulfilled'?remote.value:[]),...updates,...games].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,25);
 }
 async function feedback(){
  const s=await identify();
  if(!await role(s))throw denied();
  return rows(s,'','community_feedback',{ownerOnly:true,nick:'nick',fields:['nick','kind','text','createdAt']});
 }
 const uuid=()=>globalThis.crypto.randomUUID();
 const newDoc=(path,fields)=>({update:{name:db+path,fields},currentDocument:{exists:false},updateTransforms:[time('createdAt')]});
 async function send(input){
  if(sending)throw fail('PENDING','Предыдущее письмо ещё отправляется.');
  sending=true;
  try{
   const s=await identify(), toNick=cleanName(input?.to), content=text(input?.text,'Письмо',800);
   if(!N.test(toNick))throw fail('NICK_INVALID','Укажи точный ник получателя (до 30 символов).');
   let fromNick;try{fromNick=(await account().profile())?.name}catch{throw fail('PROFILE_UNAVAILABLE','Не удалось проверить ник отправителя. Попробуй ещё раз.')}
   if(typeof fromNick!=='string'||!fromNick.trim()||fromNick.length>30)throw fail('NICK_REQUIRED','Сначала укажи и сохрани свой ник в профиле.');
   const claim=await http('/player_nicknames/'+encodeURIComponent(toNick.toLowerCase()),s,undefined,{optional:true});
   const toUid=claim?.fields?.uid?.stringValue;
   if(typeof toUid!=='string'||!U.test(toUid))throw fail('RECIPIENT_NOT_FOUND','Пользователь с таким ником не найден.');
   if(s.id===toUid)throw fail('SELF_SEND','Нельзя отправить письмо самому себе.');
   if(account()?.session?.()?.id!==s.id)throw login();
   const messageId=uuid();
   const fields={fromUid:sv(s.id),toUid:sv(toUid),fromNick:sv(fromNick),toNick:sv(toNick),text:sv(content)};
   const writes=[
    newDoc('/community_mailboxes/'+toUid+'/inbox/'+messageId,fields),
    newDoc('/community_mailboxes/'+s.id+'/sent/'+messageId,fields),
    {update:{name:db+'/community_mail_rate/'+s.id,fields:{messageId:sv(messageId),toUid:sv(toUid)}},updateTransforms:[time('lastAt')]}
   ];
   const r=await http(':commit',s,{writes});
   return {id:messageId,createdAt:r?.writeResults?.[0]?.transformResults?.[0]?.timestampValue||r?.commitTime||''};
  }finally{sending=false}
 }
 async function publish(input){
  if(publishing)throw fail('PENDING','Предыдущее объявление ещё отправляется.');
  publishing=true;
  try{
   const s=await identify();
   if(!await role(s))throw denied();
   const title=text(input?.title,'Заголовок',100), content=text(input?.text,'Текст',1000);
   if(account()?.session?.()?.id!==s.id)throw login();
   const id=uuid(), writes=[newDoc('/community_bulletins/'+id,{title:sv(title),text:sv(content)})];
   const r=await http(':commit',s,{writes},{ownerOnly:true});
   return {id,createdAt:r?.writeResults?.[0]?.transformResults?.[0]?.timestampValue||r?.commitTime||''};
  }finally{publishing=false}
 }
 globalThis.OPBRMailAPI=Object.freeze({owner,inbox,sent,feedback,bulletins,send,publish});
})();
