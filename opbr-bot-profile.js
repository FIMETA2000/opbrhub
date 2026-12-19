(()=>{
'use strict';
const g=globalThis, t=(ru,en)=>g.OPBRLang?.english?en:ru, a=()=>g.OPBRAccountAPI;
const cover=['navy','storm','sand','ink','glacier','dusk'];
const frame=['gold','steel','mint','rose','ruby','sapphire','obsidian'];
const photos=['portrait','akainu'], liveDefaults={bio:'',cover:'navy',frame:'gold',photo:'portrait'};
const file='assets/tanap-bot-avatar.jpg', backup='images/db/178-art.webp';
const project=g.OPBRPlayerConfig?.projectId||'', db='projects/'+project+'/databases/(default)/documents';
const path='/site_bot_profiles/tanap';
let current={...liveDefaults}, pending=null, expiry=0;
function clean(v={}){
 return {bio:typeof v.bio==='string'?Array.from(v.bio.trim()).slice(0,300).join(''):'',
 cover:cover.includes(v.cover)?v.cover:liveDefaults.cover,frame:frame.includes(v.frame)?v.frame:liveDefaults.frame,
 photo:photos.includes(v.photo)?v.photo:liveDefaults.photo};
}
const val=(doc,k)=>doc?.fields?.[k]?.stringValue||'';
const types=['characters','medals'];
const favoriteIds=raw=>{const seen=new Set();return Array.from({length:3},(_,i)=>{const n=Number(raw?.[i]);if(!Number.isSafeInteger(n)||n<=0||n>=1000000000||seen.has(n))return 0;seen.add(n);return n;});};
const listFrom=(doc,k)=>doc?.fields?.[k]?.arrayValue?.values?.map(x=>Number(x.integerValue));
const decode=doc=>({...clean(Object.fromEntries(Object.keys(liveDefaults).map(k=>[k,val(doc,k)]))),...Object.fromEntries(types.flatMap(k=>{const x=listFrom(doc,k);return x?[ [k,favoriteIds(x)] ]:[];}))});
async function req(p,{token,body,optional=false}={}){
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(project))throw Error('Invalid project');
 const r=await fetch('https://firestore.googleapis.com/v1/'+db+p,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(11000)});
 if(optional&&r.status===404)return null;
 if(!r.ok)throw Object.assign(Error(t('Не удалось сохранить или загрузить профиль бота.','Could not load or save the bot profile.')),{status:r.status});
 return r.json();
}
function get(){
 if(pending)return pending;
 if(Date.now()<expiry)return Promise.resolve(current);
 pending=req(path,{optional:true}).then(doc=>{current=decode(doc);expiry=Date.now()+120000;return current;}).catch(()=>{expiry=Date.now()+15000;return current;}).finally(()=>{pending=null;});
 return pending;
}
function portrait(v=current){
 if(v.photo!=='akainu')return file;
 return (typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(c=>c.id===178)?.img:'')||backup;
}
async function save(input,uid){
 const s=await a()?.identity?.();
 if(!s?.token||s.id!==uid||a()?.session?.()?.id!==uid)throw Error(t('Войди в профиль владельца.','Sign in as the site owner.'));
 const v=clean(input), fields=Object.fromEntries(Object.entries(v).map(([k,stringValue])=>[k,{stringValue}]));
 for(const k of types)if(Array.isArray(input[k])){v[k]=favoriteIds(input[k]);fields[k]={arrayValue:{values:v[k].map(n=>({integerValue:String(n)}))}};}
 await req(':commit',{token:s.token,body:{writes:[{update:{name:db+path,fields}}]}});
 current=v;expiry=Date.now()+120000;
 g.dispatchEvent(new Event('opbr:bot-profile-changed'));return v;
}
const opt=(v,label)=>{const o=document.createElement('option');o.value=v;o.textContent=label;return o;};
function editor(host,initial,onSaved){
 const uid=a()?.session?.()?.id;if(!a()?.local||!uid)return;
 void (async()=>{
  let owner=false;try{owner=await g.OPBRMailAPI?.owner();}catch{}
  if(!owner||!host.isConnected||a()?.session?.()?.id!==uid)return;
  const d=document.createElement('details');d.className='opbr-bot-editor';
  const s=document.createElement('summary');s.textContent=t('Редактировать профиль бота','Edit bot profile');
  const form=document.createElement('form');d.append(s,form);
  const make=(title,node)=>{const label=document.createElement('label');label.append(document.createTextNode(title),node);form.append(label);return node;};
  const bio=make(t('Описание в профиле','Profile bio'),document.createElement('textarea'));bio.maxLength=300;bio.rows=3;bio.value=initial.bio;
  const coverName={navy:['Тёмно-синяя','Navy'],storm:['Грозовая','Storm'],sand:['Песочная','Sand'],ink:['Чернильная','Ink'],glacier:['Ледяная','Glacier'],dusk:['Сумеречная','Dusk']};
  const frameName={gold:['Золото','Gold'],steel:['Сталь','Steel'],mint:['Мята','Mint'],rose:['Роза','Rose'],ruby:['Рубин','Ruby'],sapphire:['Сапфир','Sapphire'],obsidian:['Обсидиан','Obsidian']};
  const pick=(title,values,labels,current)=>{
   const sel=make(title,document.createElement('select'));values.forEach(k=>sel.append(opt(k,t(...labels[k]))));sel.value=current;return sel;
  };
  const c=pick(t('Обложка','Cover'),cover,coverName,initial.cover),f=pick(t('Рамка','Frame'),frame,frameName,initial.frame);
  const avatar=pick(t('Аватар','Avatar'),photos,{portrait:['Фото TanaP','TanaP photo'],akainu:['Акаину','Akainu']},initial.photo);
  const draft=Object.fromEntries(types.map(k=>[k,favoriteIds(initial[k])]));
  const groups=document.createElement('div');groups.className='opbr-bot-favorites';form.append(groups);
  const labels={characters:t('Любимые персонажи','Favorite characters'),medals:t('Любимые медали','Favorite medals')};
  for(const kind of types){
   const b=document.createElement('button');b.type='button';b.className='btn alt';b.dataset.botFavorites=kind;groups.append(b);
   const count=()=>{b.textContent=labels[kind]+' · '+draft[kind].filter(Boolean).length+'/3';};count();
   b.onclick=async()=>{b.disabled=true;try{await g.OPBRPlayer.pickFavorites(kind,draft[kind],b,next=>{draft[kind]=favoriteIds(next);count();});}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};
  }
  const submit=document.createElement('button');submit.type='submit';submit.className='btn';submit.textContent=t('Сохранить профиль бота','Save bot profile');form.append(submit);
  const status=document.createElement('p');status.setAttribute('role','status');form.append(status);
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(submit.disabled)return;submit.disabled=true;status.textContent=t('Сохраняем…','Saving…');
   try{const result=await save({bio:bio.value,cover:c.value,frame:f.value,photo:avatar.value,...draft},uid);if(!host.isConnected)return;await onSaved(result);status.textContent=t('Сохранено.','Saved.');}
   catch(e){status.textContent=e.message;}
   finally{submit.disabled=false;}
  });
  host.append(d);
 })();
}
g.OPBRBotProfile=Object.freeze({get,portrait,editor,peek:()=>current});
})();
