(() => {
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{}, acct=()=>globalThis.OPBRAccountAPI;
 const proj=typeof cfg.projectId==='string'&&/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId)?cfg.projectId:'';
 const base=proj?'projects/'+proj+'/databases/(default)/documents':'';
 const endpoint=base?'https://firestore.googleapis.com/v1/'+base:'', collection='community_site_updates';
 const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i, NUM=/^\d{1,12}$/, UID=/^[\w-]{1,128}$/;
 const docId=v=>typeof v==='string'&&(UUID.test(v)||NUM.test(v))?v:'';
 const field=(doc,k)=>typeof doc?.fields?.[k]?.stringValue==='string'?doc.fields[k].stringValue:'';
 const sv=stringValue=>({stringValue});
 const e=(code,message)=>Object.assign(new Error(message),{code});
 const unavailable=()=>e('LOAD_FAILED','Не удалось загрузить обновления сайта. Попробуй ещё раз.');
 const lf=v=>typeof v==='string'?v.replace(/\r\n?/g,'\n').trim():'';
 function validDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const d=new Date(value+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
 }
 function cleanRow(id,title,date,body,updated=''){
  const t=lf(title);
  return id&&t&&validDate(date)?{id,title:t,date,body:lf(body),updated:typeof updated==='string'?updated:''}:null;
 }
 async function staticRows(){
  const r=await fetch('data/news.json',{cache:'no-cache'});
  if(!r.ok)throw unavailable();
  const data=await r.json();
  if(!Array.isArray(data))throw unavailable();
  const ordinal=new Map(), used=new Set(data.map(x=>docId(String(x?.id??''))).filter(Boolean));
  return data.flatMap(x=>{
   const date=x?.date;
   if(!validDate(date))return [];
   let id=docId(String(x.id??''));
   if(!id){
    let i=ordinal.get(date)||0;
    do{id=date.replace(/-/g,'')+String(++i).padStart(2,'0')}while(used.has(id));
    ordinal.set(date,i);used.add(id);
   }
   const bodyParts=[lf(x.body)];
   if(Array.isArray(x.sections))for(const section of x.sections){
    const title=lf(section?.title);
    const lines=Array.isArray(section?.lines)?section.lines.map(lf).filter(Boolean):[];
    if(title||lines.length)bodyParts.push([title,...lines.map(line=>'• '+line)].filter(Boolean).join('\n'));
   }
   const row=cleanRow(id,x.title,date,bodyParts.filter(Boolean).join('\n\n'));
   return row?[row]:[];
  });
 }
 async function http(path,{body,token}={}){
  if(!endpoint)throw e('NOT_CONFIGURED','Редактор обновлений пока недоступен.');
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),10000);
  try{
   const h={};
   if(token)h.Authorization='Bearer '+token;
   if(body!==undefined)h['Content-Type']='application/json';
   const r=await fetch(endpoint+path,{method:body===undefined?'GET':'POST',headers:h,...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
   if(r.ok)return await r.json();
   if(r.status===401)throw e('LOGIN_REQUIRED','Сессия закончилась. Войди снова.');
   if(r.status===403)throw e('OWNER_REQUIRED','Менять обновления может только владелец сайта.');
   if(r.status===429)throw e('RATE_LIMIT','Слишком много запросов. Подожди немного и попробуй снова.');
   if(r.status===409||r.status===412)throw e('CONFLICT','Запись уже изменилась. Обнови список и попробуй снова.');
   throw path===':commit'?e('SAVE_FAILED','Не удалось сохранить обновление. Попробуй ещё раз.'):unavailable();
  }catch(err){
   if(typeof err?.code==='string')throw err;
   throw e('NETWORK','Нет ответа от сервера. Проверь соединение и попробуй ещё раз.');
  }finally{clearTimeout(timer)}
 }
 async function remoteRows(limit=35){
  const query={from:[{collectionId:collection}],orderBy:[{field:{fieldPath:'date'},direction:'DESCENDING'}],limit,select:{fields:['title','date','body','updatedAt'].map(fieldPath=>({fieldPath}))}};
  const rows=await http(':runQuery',{body:{structuredQuery:query}});
  if(!Array.isArray(rows))throw unavailable();
  const prefix=base+'/'+collection+'/';
  return rows.flatMap(x=>{
   const d=x?.document;
   if(typeof d?.name!=='string'||!d.name.startsWith(prefix))return [];
   const row=cleanRow(docId(d.name.slice(prefix.length)),field(d,'title'),field(d,'date'),field(d,'body'),d.fields?.updatedAt?.timestampValue||d.updateTime);
   return row?[row]:[];
  });
 }
 async function list({limit=35}={}){
  if(!endpoint)return (await staticRows()).sort(compare);
  const [st,db]=await Promise.allSettled([staticRows(),remoteRows(limit)]);
  if(st.status==='rejected'&&db.status==='rejected')throw unavailable();
  const merged=new Map();
  if(st.status==='fulfilled')for(const x of st.value)merged.set(x.id,x);
  if(db.status==='fulfilled')for(const x of db.value)merged.set(x.id,x);
  return [...merged.values()].sort(compare);
 }
 const compare=(a,b)=>b.date.localeCompare(a.date)||(Date.parse(b.updated||'1970-01-01')-Date.parse(a.updated||'1970-01-01')||0)||a.id.localeCompare(b.id);
 const latest=async()=> (await list({limit:12}))[0]||null;
 function onApprovedOrigin(){
  try{
   const u=new URL(acct()?.portal||cfg.accountSite);
   return /^https:\/\/[a-z0-9-]+\.(?:web\.app|firebaseapp\.com)$/.test(u.origin)&&u.origin===globalThis.location?.origin&&acct()?.local===true;
  }catch{return false}
 }
 let saving=false;
 async function save(input){
  if(saving)throw e('PENDING','Предыдущее обновление ещё сохраняется.');
  if(!onApprovedOrigin())throw e('LOGIN_REQUIRED','Для редактирования войди на сайте профиля.');
  saving=true;
  try{
   const a=acct();
   let s;try{s=await a.identity()}catch{}
   if(!s||!UID.test(s.id||'')||typeof s.token!=='string'||!s.token)throw e('LOGIN_REQUIRED','Войди в профиль, чтобы сохранить обновление.');
   const mail=globalThis.OPBRMailAPI;
   const owns=typeof mail?.owner==='function'?await mail.owner():(await http('/site_roles/'+s.id,{token:s.token}))?.fields?.owner?.booleanValue===true;
   if(owns!==true)throw e('OWNER_REQUIRED','Менять обновления может только владелец сайта.');
   const title=lf(input?.title),date=input?.date,body=lf(input?.body);
   if(!title||Array.from(title).length>100)throw e('TITLE_INVALID','Напиши заголовок длиной до 100 символов.');
   if(!validDate(date))throw e('DATE_INVALID','Укажи действительную дату.');
   if(!body||Array.from(body).length>4000)throw e('BODY_INVALID','Напиши текст обновления длиной до 4 000 символов.');
   const editing=input?.id!==undefined&&input?.id!==null&&String(input.id)!=='';
   const id=editing?docId(String(input.id)):globalThis.crypto.randomUUID();
   if(!id)throw e('ID_INVALID','Запись не найдена.');
   if(a.session?.()?.id!==s.id)throw e('LOGIN_REQUIRED','Сессия изменилась. Войди снова.');
   const writes=[{
    update:{name:base+'/'+collection+'/'+id,fields:{title:sv(title),date:sv(date),body:sv(body)}},
    ...(editing?{}:{currentDocument:{exists:false}}),
    updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
   }];
   await http(':commit',{body:{writes},token:s.token});
   return {id};
  }finally{saving=false}
 }
 globalThis.OPBRUpdatesAPI=Object.freeze({list,latest,save});
})();
