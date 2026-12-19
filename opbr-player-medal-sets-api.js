
(()=>{
 'use strict';
 const cardId=/^[0-9a-f-]{36}$/, charId=/^[1-9][0-9]{0,8}$/, safeUid=/^[A-Za-z0-9_-]{1,128}$/;
 const kinds=new Set(['like','dislike','none']);
 const cfg=globalThis.OPBRPlayerConfig||{};
 const db=/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||'')?'projects/'+cfg.projectId+'/databases/(default)/documents':'';
 const base=db?'https://firestore.googleapis.com/v1/'+db:'';
 const account=()=>globalThis.OPBRAccountAPI;
 const viewer=()=>Boolean(account()?.local&&account()?.session?.()?.id);
 const loginUrl=()=>account()?.local?'#player/login':(account()?.portal||cfg.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
 const en=()=>globalThis.OPBRLang?.language==='en';
 const reason=(ru,eng)=>new Error(en()?eng:ru);
 const signIn=()=>reason('Войди в профиль, чтобы участвовать.','Sign in to your profile to participate.');
 const validate=(character,id)=>{
  const c=String(character);if(!charId.test(c)||(id!==undefined&&!cardId.test(id)))throw reason('Набор не найден.','Set not found.');
  return '/community_medal_sets/'+c;
 };
 const pool=(character,id)=>validate(character,id)+'/sets/'+id;
 const votes=(character,id,uid)=>pool(character,id)+'/votes/'+uid;
 const retired=(character,id)=>validate(character,id)+'/retired/'+id;
 const str=(stringValue)=>({stringValue}), int=integerValue=>({integerValue:String(integerValue)});
 const val=(d,key)=>d?.fields?.[key]?.stringValue||'';
 const stamp=(d,key)=>d?.fields?.[key]?.timestampValue||'';
 const count=(d,key)=>Math.max(0,Number(d?.fields?.[key]?.integerValue)||0);
 const array=d=>d?.fields?.medals?.arrayValue?.values?.map(v=>Number(v.integerValue))||[];
 const clean=(s,min,max,kind)=>{
  const v=String(s??'').trim(),n=Array.from(v).length;
  if(n<min||n>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v)||kind==='title'&&/[\r\n]/.test(v))throw reason(
   kind==='title'?'Название: от 3 до 60 символов в одной строке.':kind==='description'?'Описание: до 600 символов.':'Комментарий: от 3 до 600 символов.',
   kind==='title'?'Use a single-line title of 3 to 60 characters.':kind==='description'?'Description: up to 600 characters.':'Comment: 3 to 600 characters.');
  return v;
 };
 async function request(path,{data,token,missing=false,write=false,comment=false}={}){
  if(!base)throw reason('Медали игроков временно недоступны.','Player medal sets are temporarily unavailable.');
  const r=await fetch(base+path,{method:data?'POST':'GET',
   headers:{...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
   ...(data?{body:JSON.stringify(data)}:{}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(missing&&r.status===404)return null;
  if(r.ok)return r.json();
  const code=r.status;
  if(code===401)throw signIn();
  if(code===409||code===412)throw Object.assign(reason('Данные изменились, попробуй ещё раз.','The data changed. Please try again.'),{code:'RETRY'});
  if(code===403&&write)throw Object.assign(comment?reason('Новый комментарий в разделе можно оставить раз в 10 минут. Проверь также ограничения аккаунта.','You can post a new comment in this section every 10 minutes. Also check any account restrictions.'):reason('Не удалось сохранить. Проверь профиль и ограничения или попробуй чуть позже.','Could not save. Check your profile and permissions or try again shortly.'),{http:403});
  throw reason(write?'Не удалось сохранить. Попробуй ещё раз.':'Не удалось загрузить. Попробуй ещё раз.',
   write?'Could not save. Please try again.':'Could not load. Please try again.');
 }
 async function session(){
  if(!viewer())throw signIn();
  const a=account(), s=await a.identity?.();
  if(!s?.token||!safeUid.test(s.id)||s.id!==a.session?.()?.id)throw signIn();
  return s;
 }
 async function author(){
  const [s,a]=await Promise.all([session(),globalThis.OPBRPublicCard?.forChat()]);
  if(!cardId.test(a?.id||'')||!a?.nick)throw reason('Сначала сохрани имя в своём профиле.','Save a name in your profile first.');
  return [s,a];
 }
 function checkSession(s){if(!viewer()||s.id!==account()?.session?.()?.id)throw signIn();}
 const before=d=>d?{updateTime:d.updateTime}:{exists:false};
 function update(path,fields,{clock,mask,pre}={}){
  return {update:{name:db+path,fields},...(clock?{updateTransforms:[{fieldPath:clock,setToServerValue:'REQUEST_TIME'}]}:{}),
   ...(mask?{updateMask:{fieldPaths:mask}}:{}),...(pre?{currentDocument:pre}:{})};
 }
 const commit=(s,writes,comment=false)=>{checkSession(s);return request(':commit',{token:s.token,data:{writes},write:true,comment});};
 const ordering=(field)=>[{field:{fieldPath:field},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}];
 function setRow(d,id){
   const medals=array(d),author=val(d,'author'),created=stamp(d,'createdAt');
   return cardId.test(id)&&cardId.test(author)&&medals.length===3&&medals.every(Number.isSafeInteger)&&created?
    {id,author,nick:val(d,'nick'),title:val(d,'title'),description:val(d,'description'),medals,created,up:count(d,'up'),down:count(d,'down'),ownVote:'none',isOwner:false}:null;
 }
 async function list(character,focus){
  const c=validate(character), prefix=db+c+'/sets/';
  const response=await request(c+':runQuery',{data:{structuredQuery:{from:[{collectionId:'sets'}],orderBy:ordering('createdAt'),limit:20}}});
  if(!Array.isArray(response))return [];
  const result=response.flatMap(({document:d})=>{
   const id=d?.name?.startsWith(prefix)?d.name.slice(prefix.length):'';
    const row=setRow(d,id);
    return row?[row]:[];
   });
   if(cardId.test(focus||'')&&!result.some(x=>x.id===focus)){
    const d=await request(pool(character,focus),{missing:true});
    const pinned=setRow(d,focus);
    if(pinned)result.unshift(pinned);
   }
  if(!result.length||!viewer())return result;
  try {
   const s=await session(), documents=result.map(row=>db+votes(character,row.id,s.id));
   const cached=globalThis.OPBRPublicCard?.peek?.()?.id;
   const [found,ownCard]=await Promise.all([request(':batchGet',{token:s.token,data:{documents}}).catch(()=>null),
    cardId.test(cached||'')?cached:request('/community_card_settings/'+s.id,{token:s.token,missing:true}).then(d=>val(d,'cardId')).catch(()=>null)]);
   if(s.id!==account()?.session?.()?.id)return result;
   result.forEach(row=>{row.isOwner=cardId.test(ownCard||'')&&row.author===ownCard;});
   if(Array.isArray(found)){
    const lookup=new Map(found.filter(x=>x.found).map(x=>[x.found.name,val(x.found,'value')]));
    result.forEach((row,i)=>{const v=lookup.get(documents[i]);if(kinds.has(v))row.ownVote=v;});
   }
  }catch{}
  return result;
 }
 const validMedal=id=>Number.isSafeInteger(id)&&((id>=310100001&&id<=310100044)||(id>=310100046&&id<=310100120)||(id>=310100122&&id<=310100367)||id===310100369||(id>=310200001&&id<=310200066)||(id>=310200069&&id<=310200345)||(id>=310210001&&id<=310210003));
 const setRatePath=uid=>'/community_medal_set_rate/'+uid;
 const commentRatePath=uid=>'/community_medal_comment_rate/'+uid;
 async function create(character,form){
  const c=String(character);validate(c);
  const title=clean(form?.title,3,60,'title'),description=clean(form?.description,0,600,'description');
  const medals=Array.isArray(form?.medals)?form.medals.map(Number):[];
  if(medals.length!==3||new Set(medals).size!==3||!medals.every(validMedal))throw reason('Выбери три разные медали из каталога.','Choose three different medals from the catalog.');
  const [s,a]=await author(),id=crypto.randomUUID();
  await commit(s,[
   update(pool(c,id),{author:str(a.id),nick:str(a.nick),title:str(title),description:str(description),medals:{arrayValue:{values:medals.map(int)}},up:int(0),down:int(0)},{clock:'createdAt',pre:{exists:false}}),
   update(setRatePath(s.id),{character:str(c),setId:str(id)},{clock:'lastAt'}),
   update('/community_review_events/medal-'+id,{character:str(c),subject:str(id),actor:str(a.id),event:str('medal-set'),title:str(title)},{clock:'createdAt',pre:{exists:false}})
  ]);
  return id;
 }
 async function deleteSet(character,id){
  const subject=pool(character,id), s=await session();
  await commit(s,[
   update(retired(character,id),{},{clock:'deletedAt',pre:{exists:false}}),
   {delete:db+subject,currentDocument:{exists:true}}
  ]);
 }
 async function vote(character,id,pick){
  if(!['like','dislike'].includes(pick))throw reason('Неизвестная оценка.','Unknown reaction.');
  const subject=pool(character,id), s=await session(), path=votes(character,id,s.id);
  for(let i=0;i<3;i++){
   const [d,v]=await Promise.all([request(subject,{missing:true}),request(path,{token:s.token,missing:true})]);
   if(!d)throw reason('Этот набор больше недоступен.','This set is no longer available.');
   const old=val(v,'value')||'none', ownVote=old===pick?'none':pick;
   const up=count(d,'up')+Number(ownVote==='like')-Number(old==='like');
   const down=count(d,'down')+Number(ownVote==='dislike')-Number(old==='dislike');
   try{
    await commit(s,[
     update(path,{value:str(ownVote)},{clock:'updatedAt',pre:before(v)}),
     update(subject,{up:int(up),down:int(down)},{mask:['up','down'],pre:before(d)})
    ]);
    return {up,down,ownVote};
   }catch(e){if(e.code!=='RETRY'||i===2)throw e;}
  }
 }
 async function comments(character,id){
  const subject=pool(character,id),prefix=db+subject+'/comments/';
  const rows=await request(subject+':runQuery',{data:{structuredQuery:{from:[{collectionId:'comments'}],orderBy:ordering('createdAt'),limit:25}}});
  return Array.isArray(rows)?rows.flatMap(({document:d})=>{
   const id=d?.name?.startsWith(prefix)?d.name.slice(prefix.length):'';
   const author=val(d,'author'),created=stamp(d,'createdAt');
   return cardId.test(id)&&cardId.test(author)&&created?[{id,author,created,nick:val(d,'nick'),text:val(d,'text')}]:[];
  }):[];
 }
 async function comment(character,setId,content){
  const c=String(character),subject=pool(c,setId),text=clean(content,3,600,'comment');
  const [s,a]=await author(), id=crypto.randomUUID();
  const writes=[
   update(subject+'/comments/'+id,{author:str(a.id),nick:str(a.nick),text:str(text)},{clock:'createdAt',pre:{exists:false}}),
   update(commentRatePath(s.id),{character:str(c),setId:str(setId),commentId:str(id)},{clock:'lastAt'})
  ];
  const send=next=>commit(s,next,true);
  if(globalThis.OPBRGemActivity)await globalThis.OPBRGemActivity.commit(send,writes,db,s.id,{source:'medal',scope:c,parent:setId,item:id});
  else await send(writes);
  return id;
 }
 globalThis.OPBRPlayerMedalSetsAPI=Object.freeze({viewer,loginUrl,list,create,deleteSet,vote,comments,comment});
})();
