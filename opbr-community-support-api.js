(()=>{
'use strict';
const g=globalThis, api=()=>g.OPBRAccountAPI, en=()=>g.OPBRLang?.language==='en';
const tr=(r,e)=>en()?e:r;
const ckey=/^[1-9][0-9]{0,8}$/, uuid=/^[0-9a-f-]{36}$/;
const project=g.OPBRPlayerConfig?.projectId||'', db='projects/'+project+'/databases/(default)/documents';
const privatePath='/community_support_submissions/', publicRoot='/community_support/';
const roster=()=>typeof REAL_OPBR==='object'?REAL_OPBR.characters:[];
const viewer=()=>Boolean(api()?.local&&api()?.session()?.id);
const login=()=>api()?.local?'#player/login':(api()?.portal||g.OPBRPlayerConfig?.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
const str=stringValue=>({stringValue}), clock=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
const denied=()=>new Error(tr('Войди в профиль, чтобы предложить саппорт.','Sign in to suggest a lineup.'));
function char(x){const c=String(x);if(!ckey.test(c))throw Error('Invalid character');return c;}
async function session(){if(!viewer())throw denied();const s=await api().identity();if(!s?.token||!live(s))throw denied();return s;}
const live=s=>viewer()&&api()?.session()?.id===s.id;
async function request(path,body,token){
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(project))throw Error('Invalid project');
 const r=await fetch('https://firestore.googleapis.com/v1/'+db+path,{method:body?'POST':'GET',
  headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
  body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Object.assign(new Error(tr('Не удалось выполнить запрос. Попробуй ещё раз.','Request failed. Try again.')),{status:r.status});
 return r.json();
}
const read=(d,k)=>d?.fields?.[k]?.stringValue||'', stamp=(d,k)=>d?.fields?.[k]?.timestampValue||'';
function decode(d){
 const id=d?.name?.split('/').at(-1)||'', character=read(d,'character'), title=read(d,'title'), author=read(d,'author');
 const ids=d?.fields?.lineup?.arrayValue?.values?.map(v=>Number(v.integerValue))||[];
 if(!uuid.test(id)||!uuid.test(author)||!ckey.test(character)||!title||ids.length!==10||new Set(ids).size!==10||!ids.every(n=>ckey.test(String(n))))return null;
 return {id,character,title,author,ids,nick:read(d,'nick'),note:read(d,'note'),status:read(d,'status'),created:stamp(d,'createdAt'),updateTime:d.updateTime};
}
const filter=(fieldPath,stringValue)=>({fieldFilter:{field:{fieldPath},op:'EQUAL',value:{stringValue}}});
const docs=rows=>Array.isArray(rows)?rows.flatMap(x=>x.document?[x.document]:[]):[];
async function list(c,after){
 const parent=publicRoot+char(c), limit=10;
 const query={from:[{collectionId:'sets'}],limit,orderBy:['approvedAt','__name__'].map(fieldPath=>({field:{fieldPath},direction:'DESCENDING'}))};
 if(after)query.startAt={before:false,values:[{timestampValue:after.at},{referenceValue:after.name}]};
 const rows=docs(await request(parent+':runQuery',{structuredQuery:query})), last=rows.at(-1);
 return {rows:rows.map(decode).filter(Boolean),next:rows.length===limit&&last&&stamp(last,'approvedAt')?{name:last.name,at:stamp(last,'approvedAt')}:null};
}
async function mine(c){
 const s=await session(), filters=[filter('uid',s.id),filter('character',char(c))];
 const result=docs(await request(':runQuery',{structuredQuery:{from:[{collectionId:privatePath.slice(1,-1)}],where:{compositeFilter:{op:'AND',filters}},limit:30}},s.token));
 if(!live(s))throw denied();
 return result.map(decode).filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created));
}
async function queue(){
 const s=await session();
 const result=docs(await request(':runQuery',{structuredQuery:{from:[{collectionId:privatePath.slice(1,-1)}],where:filter('status','pending'),limit:30}},s.token));
 if(!live(s))throw denied();
 return result.map(decode).filter(Boolean).sort((a,b)=>a.created.localeCompare(b.created));
}
const write=(path,fields,{now,exists,updateTime,mask}={})=>({update:{name:db+path,fields},...(now?{updateTransforms:[clock(now)]}:{}),...(updateTime?{currentDocument:{updateTime}}:exists!==undefined?{currentDocument:{exists}}:{}),...(mask?{updateMask:{fieldPaths:mask}}:{})});
const lineup=ids=>({arrayValue:{values:ids.map(id=>({integerValue:String(id)}))}});
async function commit(s,writes){if(!live(s))throw denied();return request(':commit',{writes},s.token);}
async function submit(c,form){
 c=char(c);
 const title=String(form.title||'').trim(), note=String(form.note||'').trim(), ids=form.ids||[];
 if(title.length<3||title.length>64||/[\r\n]/u.test(title)||note.length>500)throw Error(tr('Название: 3–64 символа. Пояснение: до 500.','Title: 3–64 characters. Note: up to 500.'));
 const catalog=new Set(roster().map(x=>Number(x.id)));
 if(!catalog.has(Number(c))||!Array.isArray(ids)||ids.length!==10||new Set(ids).size!==10||!ids.every(id=>catalog.has(id)))throw Error(tr('Выбери 10 разных версий персонажей из каталога.','Choose 10 different character versions from the catalog.'));
 const s=await session(), a=await g.OPBRPublicCard?.forChat();
 if(!uuid.test(a?.id||'')||!a?.nick)throw Error(tr('Сначала сохрани ник в профиле.','Save a nickname in your profile first.'));
 const id=crypto.randomUUID(), fields={uid:str(s.id),character:str(c),author:str(a.id),nick:str(a.nick),title:str(title),note:str(note),lineup:lineup(ids),status:str('pending')};
 try{await commit(s,[write(privatePath+id,fields,{now:'createdAt',exists:false}),write('/community_support_rate/'+s.id,{id:str(id)},{now:'lastAt'})]);}
 catch(e){if(e.status===403)throw Error(tr('Не удалось отправить. Проверь профиль и подожди минуту после предыдущей заявки.','Could not submit. Check your profile and wait a minute after your last submission.'));throw e;}
}
async function resolve(row,approve){
 if(!uuid.test(row?.id||'')||row.status!=='pending'||!row.updateTime)throw Error('Invalid submission');
 const s=await session(), status=approve?'approved':'declined';
 const writes=[write(privatePath+row.id,{status:str(status)},{now:'reviewedAt',updateTime:row.updateTime,mask:['status']})];
 if(approve)writes.push(write(publicRoot+char(row.character)+'/sets/'+row.id,{character:str(row.character),author:str(row.author),nick:str(row.nick),title:str(row.title),note:str(row.note),lineup:lineup(row.ids)},{now:'approvedAt',exists:false}));
 await commit(s,writes);
}
g.OPBRCommunitySupportAPI=Object.freeze({viewer,login,roster,list,mine,queue,submit,resolve});
})();
