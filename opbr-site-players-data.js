(() => {
 'use strict';
 const cfg=globalThis.OPBRPlayerConfig||{};
 let authorized=false;try{authorized=new URL(cfg.accountSite).origin===location.origin}catch{}
 if(!authorized||!/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||''))return;
 const db='projects/'+cfg.projectId+'/databases/(default)/documents';
 const base='https://firestore.googleapis.com/v1/'+db;
 const account=()=>globalThis.OPBRAccountAPI;
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
 const num=x=>({integerValue:String(x)}), key=x=>({referenceValue:x}), no=()=>({listed:false,showOnline:false});
 const pageSize=16,interval=120000;
 let state=null, lookup, beat=null, epoch=0, offset=0;
 const clock=()=>Date.now()+offset;
 const uid=()=>account()?.local===true?account()?.session()?.id||'':'';
 const request=async(path,body,token,optional=false)=>{
  const r=await fetch(base+path,{method:body?'POST':'GET',cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8500),headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const server=Date.parse(r.headers.get('date')||'');if(Number.isFinite(server))offset=server-Date.now();
  if(!r.ok){if(optional&&r.status===404)return null;throw Error('Player directory request '+r.status);}
  return r.json();
 };
 const doc=(c,id)=>db+'/'+c+'/'+id;
 const put=(c,id,fields)=>({update:{name:doc(c,id),fields}});
 const drop=(c,id)=>({delete:doc(c,id)});
 const paths={directory:'site_public_players',pref:'site_player_listing_settings',online:'site_online_players'};
 async function identity(){const a=uid();const s=a?await account().identity():null;if(!s?.token||a!==uid()||s.id!==a)throw Error('Sign in to manage a public profile listing');return s;}
 async function preference(){
  const user=uid();if(!user)return no();
  if(state?.user===user)return {...state.value};
  if(lookup?.user===user)return lookup.job;
  const rev=epoch;
  const job=(async()=>{
   const auth=await identity();
   const row=await request('/community_card_settings/'+auth.id,null,auth.token,true);
   const card=row?.fields?.cardId?.stringValue;
   const doc=uuid(card)?await request('/'+paths.pref+'/'+card,null,auth.token,true):null;
   if(rev!==epoch||user!==uid())return no();
   const marker=!doc&&uuid(card)?await request('/'+paths.directory+'/'+card,null,null,true):null;
   if(rev!==epoch||user!==uid())return no();
   const value={listed:doc?doc.fields?.listed?.booleanValue===true:Boolean(marker),showOnline:doc?.fields?.showOnline?.booleanValue===true};
   if(!value.listed)value.showOnline=false;
   state={user,card:uuid(card)?card:'',value};return {...value};
  })();
  lookup={user,job};const clear=()=>{if(lookup?.job===job)lookup=null};job.then(clear,clear);return job;
 }
 async function setPreference(next){
  if(globalThis.OPBRVisitorView?.enabled())throw Error('Visitor preview cannot change directory preferences');
  const s=await identity();await preference();
  const value={listed:next?.listed===true,showOnline:next?.listed===true&&next?.showOnline===true};
  let card=state?.user===s.id?state.card:'';
  if(value.listed)card=(await globalThis.OPBRPublicCard?.ensure(true))?.id||card;
  if(s.id!==uid()||!uuid(card)){if(!value.listed&&!card)return no();throw Error('Save a public nickname first');}
  // Bump epoch before enqueuing opt-out so a pending pulse cannot publish afterward.
  ++epoch;state=null;lookup=null;beat=null;
  const choice=put(paths.pref,card,{listed:{booleanValue:value.listed},showOnline:{booleanValue:value.showOnline}});
  const writes=[choice,value.listed?put(paths.directory,card,{showOnline:{booleanValue:value.showOnline}}):drop(paths.directory,card)];
  if(!value.showOnline)writes.push(drop(paths.online,card));
  await request(':commit',{writes},s.token);
  if(s.id!==uid())return no();
  state={user:s.id,card,value};try{localStorage.removeItem('opbr.player-online.slot.'+card)}catch{} if(value.showOnline)void pulse();
  return {...value};
 }
 function rowId(name){const x=String(name||'').split('/').at(-1);return uuid(x)?x:'';}
 async function list(mode,{cursor}={}){
  if(mode!=='players')throw Error('Unknown directory view');
  const collection=paths.directory;
  const at=typeof cursor==='string'&&uuid(cursor)?cursor:'';
  const q={from:[{collectionId:collection}],select:{fields:[{fieldPath:'__name__'},{fieldPath:'showOnline'}]},orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:pageSize};
  if(at)q.startAt={values:[key(doc(collection,at))],before:false};
  // Each directory marker is empty; hydrate only public profile fields.
  const rows=await request(':runQuery',{structuredQuery:q});
  const input=Array.isArray(rows)?rows:[];
  const visibility=new Map(input.map(x=>[rowId(x?.document?.name),x?.document?.fields?.showOnline?.booleanValue===true]));
  const ids=(Array.isArray(rows)?rows:[]).map(x=>rowId(x?.document?.name)).filter(Boolean);
  if(!ids.length)return {players:[],cursor:null};
  const names=ids.map(id=>doc('community_cards',id));
  const mask=['nick','avatarId','style.characters'];
  let rows2;try{rows2=await request(':batchGet',{documents:names,mask:{fieldPaths:mask}});}
  catch(error){
   if(!String(error?.message).endsWith('403'))throw error;
   const query=mask.map(m=>'mask.fieldPaths='+encodeURIComponent(m)).join('&');
   rows2=await Promise.all(ids.map(id=>request('/community_cards/'+id+'?'+query,null,null,true)
     .then(found=>({found})).catch(err=>{if(String(err?.message).endsWith('403'))return {found:null};throw err;})));
  }
  const found=new Map();
  const status=new Map(await Promise.all(ids.filter(id=>visibility.get(id)).map(async id=>{
   try{return [id,Boolean(await request('/'+paths.online+'/'+id,null,null,true))];}
   catch(e){return [id,String(e.message).endsWith('403')?false:null];}
  })));
  for(const r of Array.isArray(rows2)?rows2:[]){
   const d=r?.found,id=rowId(d?.name),f=d?.fields;
   const nick=f?.nick?.stringValue;
   if(!ids.includes(id)||typeof nick!=='string'||!nick.trim()||nick.length>30)continue;
   const arts=[f.avatarId,...(f.style?.mapValue?.fields?.characters?.arrayValue?.values||[]).slice(0,3)];
   const safe=x=>Number.isInteger(x)&&x>0&&x<1000000000;
   const avatar=arts.map(x=>Number(x?.integerValue)).find(safe)||0;
   found.set(id,{id,nick,avatarId:avatar,online:visibility.get(id)?status.get(id)??null:null});
  }
  return {players:ids.map(id=>found.get(id)).filter(Boolean),cursor:ids.length===pageSize?ids.at(-1):null};
 }
 async function pulse(){
  if(document.hidden||!uid()||globalThis.OPBRVisitorView?.enabled())return;
  try{
   const rev=epoch;
   const value=await preference();
   if(rev!==epoch||!value.showOnline||!state?.card||state.user!==uid())return;
   const {user,card}=state,slot=Math.floor(clock()/interval);
   const cacheKey='opbr.player-online.slot.'+card;
   async function send(){
    if(epoch!==rev||user!==uid()||document.hidden)return;
    if(beat?.user===user&&beat.slot===slot)return;
    try{if(localStorage.getItem(cacheKey)===String(slot)){beat={user,slot};return;}}catch{}
    const s=await identity();
    if(epoch!==rev||user!==uid()||document.hidden)return;
    await request(':commit',{writes:[put(paths.online,card,{slot:num(slot)})]},s.token);
    beat={user,slot};try{localStorage.setItem(cacheKey,String(slot))}catch{}
   }
   if(navigator.locks?.request)await navigator.locks.request('opbr-player-online-'+card,send);else await send();
  }catch{}
 }
 function reset(){epoch++;state=null;lookup=null;beat=null;if(uid())setTimeout(pulse,2000);}
 window.addEventListener('opbr:community-auth',reset);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void pulse();});
 setTimeout(pulse,4200);setInterval(()=>{if(state?.value.showOnline)void pulse();},55000);
 globalThis.OPBRSitePlayersData=Object.freeze({list,getPreference:preference,setPreference});
})();
