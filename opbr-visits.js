(()=>{
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{},api=()=>globalThis.OPBRAccountAPI;
 const enabled=location.origin==='https://opbrbase.web.app';
 const db=/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||'')?'https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents':'';
 const localKey='opbr.site-visit-day.v1', tz='Europe/Kyiv';
 const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'});
 const dayNow=()=>Object.fromEntries(dayFormat.formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 const dateValue=({year,month,day})=>year+'-'+month+'-'+day;
 const dayId=({year,month,day})=>year+'-'+Number(month)+'-'+Number(day);
 let inFlight=false,retry=0;
 async function visit(){
  if(!enabled||!db||document.visibilityState!=='visible'||inFlight||Date.now()<retry)return;
  const day=dayId(dayNow());
  try{if(localStorage.getItem(localKey)===day)return;}catch{return;}
  if(typeof globalThis.OPBRCommunityAPI?.recordVisit!=='function')return;
  inFlight=true;
  const send=async()=>{
   if(localStorage.getItem(localKey)===day)return;
   const ok=await globalThis.OPBRCommunityAPI.recordVisit(day);
   if(ok)localStorage.setItem(localKey,day);
  };
  try{if(navigator.locks?.request)await navigator.locks.request('opbr-presence',send);else await send();}
  catch{retry=Date.now()+90000;}
  finally{inFlight=false;}
 }
 const parseDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)?Object.fromEntries(['year','month','day'].map((k,i)=>[k,s.split('-')[i]])):null;
 const textFor=()=>globalThis.OPBRLang?.english?{
  heading:'Site visits',back:'Back to my profile',today:'Today',date:'Date',load:'Show visits',pending:'Loading…',denied:'Only the site owner can view visits.',
  error:'Could not load visits. Try again.',about:'One visit per browser per calendar day (Kyiv time) on the main site, including guests. Reloads do not count again. Statistics begin when counting is enabled.'
 }:{heading:'Посещения сайта',back:'В мой профиль',today:'Сегодня',date:'Дата',load:'Показать посещения',pending:'Загрузка…',denied:'Статистика доступна только владельцу сайта.',
  error:'Не удалось загрузить посещения. Попробуй ещё раз.',about:'Одно посещение основного сайта на браузер за день по киевскому времени, включая гостей. Обновления страницы повторно не считаются. Данные собираются с момента включения счётчика.'};
 function add(node,tag,text,cls){
  const out=document.createElement(tag);
  if(cls)out.className=cls;
  if(text)out.textContent=text;
  node.append(out);return out;
 }
 async function count(day,token){
  const structuredAggregationQuery={structuredQuery:{from:[{collectionId:'visits'}]},aggregations:[{alias:'total',count:{}}]};
  const res=await fetch(db+'/site_visit_days/'+day+':runAggregationQuery',{method:'POST',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({structuredAggregationQuery})});
  if(!res.ok)throw Error('Stats '+res.status);
  const rows=await res.json(), n=Number(rows.find(x=>x.result?.aggregateFields?.total)?.result.aggregateFields.total.integerValue);
  if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid count');
  return n;
 }
 async function mount(root,{owner}={}){
  if(!root)return;
  const t=textFor(), id=api()?.session()?.id;
  root.replaceChildren();
  const panel=add(root,'section','','opbr-site-visits');
  add(panel,'h1',t.heading);
  const back=add(panel,'a',t.back,'chip');back.href='#player';
  const msg=add(panel,'p',t.pending,'opbr-site-visits-status');msg.setAttribute('role','status');
  const active=()=>panel.isConnected&&location.hash==='#player/visits'&&api()?.session()?.id===id;
  let allowed=false;
  try{allowed=Boolean(id&&(owner===true||await globalThis.OPBRMailAPI?.owner()));}catch{}
  if(!active())return;
  if(!allowed||!db){msg.textContent=t.denied;return;}
  const form=add(panel,'form','','opbr-site-visits-form'), label=add(form,'label',t.date);
  const date=add(label,'input');date.type='date';date.required=true;date.max=dateValue(dayNow());date.value=date.max;
  const submit=add(form,'button',t.load,'chip');submit.type='submit';
  const result=add(panel,'output','','opbr-site-visits-total');result.hidden=true;result.setAttribute('aria-live','polite');
  add(panel,'p',t.about,'opbr-site-visits-help');
  let seq=0;
  const render=async()=>{
   const parsed=parseDate(date.value);if(!parsed||!date.checkValidity()||!active())return;
   const turn=++seq;msg.textContent=t.pending;result.hidden=true;submit.disabled=true;
   try{
    const account=await api()?.identity();
    if(!account||account.id!==id)throw Error('Session changed');
    const n=await count(dayId(parsed),account.token);
    if(!active()||turn!==seq)return;
    result.textContent=new Intl.NumberFormat(globalThis.OPBRLang?.english?'en':'ru').format(n);
    result.hidden=false;msg.textContent=date.value===dateValue(dayNow())?t.today:date.value;
   }catch{if(active()&&turn===seq)msg.textContent=t.error;}
   finally{if(active()&&turn===seq)submit.disabled=false;}
  };
  form.addEventListener('submit',e=>{e.preventDefault();render();});
  render();
 }
 globalThis.OPBRVisits={mount};
 window.addEventListener('opbr:community-ready',visit);
 window.addEventListener('pageshow',visit);
 window.addEventListener('online',visit);
 document.addEventListener('visibilitychange',visit);
 setTimeout(visit,750);
})();
