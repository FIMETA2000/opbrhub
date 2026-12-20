(() => {
 'use strict';
 const account=()=>globalThis.OPBRAccountAPI;
 const ratingKeys=['ease','usefulness','design','performance'];
 const ratingLive=()=>{try{return account()?.local===true&&location.origin===new URL(cfg.accountSite).origin}catch{return false}};
 function ratingValues(doc){
  const f=doc?.fields?.ratings?.mapValue?.fields;
  if(!f)return null;
  const values=Object.fromEntries(ratingKeys.map(k=>[k,Number(f[k]?.integerValue)]));
  return Object.values(values).every(v=>Number.isInteger(v)&&v>=1&&v<=5)?values:null;
 }
 async function mineRating(){
  if(!ratingLive())throw login();
  const s=await identify(),doc=await http('/community_site_ratings/'+s.id,s,undefined,{optional:true});
  return ratingValues(doc);
 }
 async function sendRating(values){
  if(!ratingLive())throw login();
  if(!values||!ratingKeys.every(k=>Number.isInteger(values[k])&&values[k]>=1&&values[k]<=5))throw fail('RATING_INVALID','Choose a rating from 1 to 5 for each criterion.');
  const s=await identify(),profile=await account().profile();
  if(account()?.session?.()?.id!==s.id)throw login();
  const nick=String(profile?.name||'').trim();
  if(!nick)throw fail('PROFILE_REQUIRED','Set a nickname in your profile first.');
  const ratings={mapValue:{fields:Object.fromEntries(ratingKeys.map(k=>[k,{integerValue:String(values[k])}]))}};
  const entry=newDoc('/community_site_ratings/'+s.id,{uid:sv(s.id),nick:sv(nick),kind:sv('rating'),ratings});
  await http(':commit',s,{writes:[entry]});
 }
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
 async function actualRole(s){
  if(!s)return false;
  try{return (await http('/site_roles/'+s.id,s,undefined,{optional:true}))?.fields?.owner?.booleanValue===true}
  catch(e){if(e.code==='READ_FAILED'||e.code==='LOGIN_REQUIRED')return false;throw e}
 }
 async function role(s){return globalThis.OPBRVisitorView?.enabled()?false:actualRole(s)}
 async function owner(){return role(await identify(true))}
 async function ownerActual(){return actualRole(await identify(true))}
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
  if(options.onlyMine){
   structuredQuery.limit=100;
   structuredQuery.where={fieldFilter:{field:{fieldPath:'uid'},op:'EQUAL',value:sv(s.id)}};
   structuredQuery.orderBy=[{field:{fieldPath:'__name__'},direction:'DESCENDING'}];
  }else if(options.kind)structuredQuery.orderBy.push({field:{fieldPath:'__name__'},direction:'DESCENDING'});
  const records=[];
  for(;;){
   const data=await http(parent+':runQuery',s,{structuredQuery},{ownerOnly:options.ownerOnly===true});
   if(!Array.isArray(data))throw reading();
  const prefix=db+parent+'/'+collection+'/';
  const docs=data.flatMap(r=>r.document?[r.document]:[]);
  records.push(...docs.flatMap(d=>{
   if(typeof d?.name!=='string'||!d.name.startsWith(prefix)||d.name.slice(prefix.length).includes('/'))return [];
   const item={ratings:ratingValues(d),id:d.name.slice(prefix.length),stamp:d.fields?.createdAt?.timestampValue,nick:options.nick?field(d,options.nick):'',text:field(d,'text'),createdAt:when(d),title:field(d,'title'),kind:field(d,'kind'),event:field(d,'event'),character:field(d,'character'),review:field(d,'review'),subject:field(d,'subject'),uid:options.ownerOnly?field(d,'uid'):'',answer:field(d,'answer'),reviewed:!!d.fields?.reviewedAt?.timestampValue};
   return item.createdAt&&(item.text||item.kind==='rating'&&item.ratings||item.kind==='character'||options.characterEvents||item.kind==='wish'&&item.event==='review')&&(!options.kind||item.kind===options.kind)?[item]:[];
  }));
   if(options.onlyMine){
    if(docs.length<100)return records.sort((a,b)=>stampKey(b.stamp).localeCompare(stampKey(a.stamp))).slice(0,50);
    structuredQuery.startAt={values:[{referenceValue:docs.at(-1).name}],before:false};continue;
   }
   if(!options.kind||records.length>=25||docs.length<25)return records.slice(0,25);
   const last=docs.at(-1);
   structuredQuery.startAt={values:[last.fields.createdAt,{referenceValue:last.name}],before:false};
  }
 }
 async function inbox(){
  await globalThis.OPBRGemWelcome?.claim().catch(()=>{});
  const s=await identify();
  const isOwner=await role(s).catch(()=>false);
  const [messages,announcements,ownerEvents]=await Promise.all([
   rows(s,'/community_mailboxes/'+s.id,'inbox',{nick:'fromNick',fields:['fromNick','text','createdAt','kind','event','character','review','subject']}),
   bulletinRows(s),
   isOwner?rows(s,'','community_review_events',{ownerOnly:true,characterEvents:true,fields:['event','character','review','subject','title','createdAt']}).catch(()=>[]):[]
  ]);
  const feed=new Map([...messages,...announcements].map(x=>[x.kind+'-'+x.id,x]));
  for(const entry of ownerEvents){
   const isMedal=entry.event==='medal-set';
   feed.set((isMedal?'owner-':'character-review-')+entry.id,{...entry,kind:isMedal?'medal-set':'character',id:isMedal?entry.id:'review-'+entry.id,ownerNotice:true});
  }
  return [...feed.values()].sort((a,b)=>stampKey(b.stamp).localeCompare(stampKey(a.stamp)));
 }
 async function sent(){
  const s=await identify();
  return rows(s,'/community_mailboxes/'+s.id,'sent',{nick:'toNick',fields:['toNick','text','createdAt']});
 }
 async function bulletinRows(s){
  const records=await rows(s,'','community_bulletins',{fields:['title','text','createdAt']});
  return records.map(record=>({...record,kind:'bulletin'}));
 }
 async function bulletins(){return bulletinRows(await identify())}
 async function feedback(kind){
  const s=await identify();
  if(!await role(s))throw denied();
  if(kind==='rating')return rows(s,'','community_site_ratings',{ownerOnly:true,nick:'nick',fields:['uid','nick','kind','ratings','createdAt'],kind:'rating'});
  return rows(s,'','community_feedback',{ownerOnly:true,nick:'nick',fields:['uid','nick','kind','text','createdAt','reviewedAt','answer'],kind:kind==='review'||kind==='wish'?kind:null});
 }
 async function myWishes(){
  return rows(await identify(),'','community_feedback',{onlyMine:true,kind:'wish',fields:['kind','text','createdAt','reviewedAt','answer']});
 }
 const wishId=/^[0-9a-f-]{36}$/;
 async function handleWish(item,input){
  const s=await identify();
  if(!await role(s))throw denied();
  if(!wishId.test(item?.id||'')||!U.test(item?.uid||''))throw reading();
  const answering=input!==undefined, content=answering?text(input,'ответ',800):'';
  if((!answering&&item.reviewed)||(answering&&item.answer))return;
  const id=item.id, event=answering?'answer':'review';
  const transforms=[...(!item.reviewed?[time('reviewedAt')]:[]),...(answering?[time('answeredAt')]:[])];
  if(account()?.session?.()?.id!==s.id)throw login();
  const fields=answering?{answer:sv(content)}:{};
  const writes=[
   answering?{update:{name:db+'/community_feedback/'+id,fields},updateMask:{fieldPaths:['answer']},currentDocument:{exists:true},updateTransforms:transforms}
    :{transform:{document:db+'/community_feedback/'+id,fieldTransforms:transforms},currentDocument:{exists:true}},
   newDoc('/community_mailboxes/'+item.uid+'/inbox/wish-'+id+'-'+event,{kind:sv('wish'),wishId:sv(id),event:sv(event),text:sv(content)})
  ];
  await http(':commit',s,{writes},{ownerOnly:true});
 }
 const after=stamp=>({fieldFilter:{field:{fieldPath:'createdAt'},op:'GREATER_THAN',value:{timestampValue:stamp}}});
 const fresh=(collectionId,stamp)=>({from:[{collectionId}],where:after(stamp),limit:100});
 async function count(s,parent,collection,stamp,{limit=100,ownerOnly=false}={}){
  const result=await http(parent+':runAggregationQuery',s,{structuredAggregationQuery:{structuredQuery:{...fresh(collection,stamp),limit},aggregations:[{alias:'unread',count:{}}]}},{ownerOnly});
  const found=result.find(x=>x.result)?.result?.aggregateFields?.unread?.integerValue;
  if(found===undefined)throw reading();
  return Number(found)||0;
 }
 const cursors=['direct','bulletin','review','wish','bugs','rating'];
 async function unreadCursors(){
  const s=await identify();
  const doc=await http('/community_mail_reads/'+s.id,s,undefined,{optional:true});
  return Object.fromEntries(cursors.map(k=>[k,doc?.fields?.[k]?.timestampValue||'']));
 }
 async function markUnreadCursors(stamps){
  const s=await identify();
  const keys=cursors.filter(k=>stamps[k]);if(!keys.length)return;
  await http(':commit',s,{writes:[{update:{name:db+'/community_mail_reads/'+s.id,fields:Object.fromEntries(keys.map(k=>[k,{timestampValue:stamps[k]}]))},updateMask:{fieldPaths:keys}}]});
 }
 async function unread(stamps,{owner:admin=false}={}){
  const s=await identify(),empty='1970-01-01T00:00:00Z';
  const f=Object.fromEntries(cursors.map(k=>[k,stamps[k]||empty]));
  const feedbackCount=async()=>{
   const counts={review:0,wish:0};
   if(!admin)return counts;
   const q=fresh('community_feedback',stampKey(f.review)<stampKey(f.wish)?f.review:f.wish);
   q.select={fields:[{fieldPath:'kind'},{fieldPath:'createdAt'}]};
   q.orderBy=[{field:{fieldPath:'createdAt'},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}];
   for(;;){
    const rows=(await http(':runQuery',s,{structuredQuery:q},{ownerOnly:true})).flatMap(r=>r.document?[r.document]:[]);
    for(const d of rows){const k=field(d,'kind');if((k==='review'||k==='wish')&&d.fields?.createdAt?.timestampValue&&stampKey(d.fields.createdAt.timestampValue)>stampKey(f[k]))counts[k]++;}
    if(rows.length<100)return counts;
    const last=rows.at(-1), cutoff=stampKey(last.fields?.createdAt?.timestampValue);
    const located=k=>counts[k]>0||cutoff<=stampKey(f[k]);
    if(counts.review+counts.wish>=100&&located('review')&&located('wish'))return counts;
    q.startAt={values:[last.fields.createdAt,{referenceValue:last.name}],before:false};
   }
  };
  const [direct,bulletin,feedback,ownerActivity,bugs,rating]=await Promise.all([count(s,'/community_mailboxes/'+s.id,'inbox',f.direct),count(s,'','community_bulletins',f.bulletin),feedbackCount(),admin?count(s,'','community_review_events',f.direct).catch(()=>0):0,admin&&globalThis.OPBRGemShop?.live===true?count(s,'','gem_bug_reports',f.bugs,{limit:20,ownerOnly:true}).catch(()=>0):0,admin&&ratingLive()?count(s,'','community_site_ratings',f.rating,{limit:50,ownerOnly:true}).catch(()=>0):0]);
  return {inbox:direct+bulletin+ownerActivity,...feedback,bugs,rating};
 }
 const stampKey=v=>String(v||'').replace(/(?:\.(\d+))?Z$/,(_,digits)=>'.'+(digits||'').padEnd(9,'0')+'Z');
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
 globalThis.OPBRMailAPI=Object.freeze({owner,ownerActual,inbox,sent,unread,unreadCursors,markUnreadCursors,stampKey,feedback,ratingLive,mineRating,sendRating,myWishes,handleWish,bulletins,send,publish});
})();
