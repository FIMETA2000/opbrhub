import {RequestError, shopOwned} from './core.mjs';

const API=/^AIza[A-Za-z0-9_-]{20,120}$/, UID=/^[A-Za-z0-9_-]{1,128}$/, PROJECT=/^[a-z][a-z0-9-]{5,29}$/;
const AUTH='https://identitytoolkit.googleapis.com', TOKEN='https://securetoken.googleapis.com';
const DB='https://firestore.googleapis.com';
function checked(t,rx){if(typeof t!=='string'||!rx.test(t))throw Error('invalid server configuration');return t;}
const header=(token)=>({Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{})});
function jwtPayload(token) {
 try{
  const [_,payload]=token.split('.'), base=payload.replaceAll('-','+').replaceAll('_','/');
  return JSON.parse(atob(base+'='.repeat((4-base.length%4)%4)));
 }catch{return null;}
}
export function firebasePlayerAuth({project,apiKey,fetcher=fetch,authBase=AUTH}) {
 checked(project,PROJECT);
 if(authBase===AUTH)checked(apiKey,API);
 return async idToken=>{
  const p=jwtPayload(idToken);
  // Local claims alone prove nothing. The Firebase endpoint MUST validate this token.
  if(!p||p.iss!=='https://securetoken.google.com/'+project||p.aud!==project||
    !UID.test(p.sub||'')||!p.firebase?.sign_in_provider||p.firebase.sign_in_provider==='anonymous')
   throw new RequestError(401,'AUTH_REQUIRED');
  const r=await fetcher(authBase+'/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken}),
   redirect:'error',signal:AbortSignal.timeout(6500)
  });
  if(!r.ok){if(r.status===400||r.status===401||r.status===403)throw new RequestError(401,'AUTH_REQUIRED');throw Error('identity provider unavailable');}
  const out=await r.json(), users=out?.users;
  if(!Array.isArray(users)||users.length!==1||users[0]?.disabled===true||users[0]?.localId!==p.sub)
   throw new RequestError(401,'AUTH_REQUIRED');
  return p.sub;
 };
}
export function firebaseWriterAuth({apiKey,uid,refreshToken,fetcher=fetch,tokenBase=TOKEN,clock=Date.now}){
 checked(uid,UID);
 if(tokenBase===TOKEN)checked(apiKey,API);
 if(typeof refreshToken!=='string'||refreshToken.length<30||refreshToken.length>4096)throw Error('writer secret missing');
 let cached=null, inFlight=null;
 return async ()=>{
  if(cached&&cached.until>clock())return cached.id;
  if(!inFlight)inFlight=(async()=>{
   const r=await fetcher(tokenBase+'/v1/token?key='+encodeURIComponent(apiKey),{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refreshToken}),redirect:'error',signal:AbortSignal.timeout(6500)
   });
   if(!r.ok)throw Error('writer authentication failed');
   const out=await r.json(), ttl=Number(out?.expires_in), token=out?.id_token;
   if(out?.user_id!==uid||!Number.isFinite(ttl)||ttl<=60||typeof token!=='string'||token.length<30)throw Error('invalid writer credentials');
   cached={id:token,until:clock()+(Math.min(ttl,3600)-55)*1000};
   return token;
  })().finally(()=>{inFlight=null;});
  return inFlight;
 };
}
const responses=new Set(['FAILED_PRECONDITION','ABORTED','ALREADY_EXISTS','CONFLICT']);
export function firestoreTokenStore({project,token,fetcher=fetch,firestoreBase=DB}){
 checked(project,PROJECT);
 const db='projects/'+project+'/databases/(default)/documents';
 const endpoint=firestoreBase+'/v1/'+db;
 const path=uid=>'/token_drop_accounts/'+checked(uid,UID);
 async function load(uid){
  const r=await fetcher(endpoint+path(uid),{headers:header(await token()),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6500)});
  if(r.status===404)return null;
  if(!r.ok)throw Error('token store read failed');
  const d=await r.json();
  if(typeof d?.fields?.state?.stringValue!=='string'||typeof d.updateTime!=='string')throw Error('invalid token state');
  const state=JSON.parse(d.fields.state.stringValue), expected=shopOwned(state);
  const actual=d.fields.shopOwned?.arrayValue?.values??[];
  if(!Array.isArray(actual)||actual.length!==expected.length||actual.some((v,i)=>v.stringValue!==expected[i]))throw Error('shop ownership mismatch');
  return {state,version:d.updateTime};
 }
 async function put(uid,state,version){
  const stateValue=JSON.stringify(state);
  if(stateValue.length>32768)throw Error('token state size exceeded');
  const r=await fetcher(endpoint+':commit',{
   method:'POST',headers:{...header(await token()),'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(6500),
   body:JSON.stringify({writes:[{
    update:{name:db+path(uid),fields:{state:{stringValue:stateValue},shopOwned:{arrayValue:{values:shopOwned(state).map(id=>({stringValue:id}))}}}},
    currentDocument:version?{updateTime:version}:{exists:false}
   }]})
  });
  if(r.ok)return true;
  const status=(await r.json().catch(()=>null))?.error?.status;
  if(r.status===409||r.status===412||responses.has(status))return false;
  throw Error('token store write failed');
 }
 return Object.freeze({
  read:async uid=>(await load(uid))?.state||null,
  async update(uid,op){
   for(let count=0;count<6;count++){
    const prior=await load(uid), planned=op(prior?.state||null);
    if(!Object.hasOwn(planned,'write'))return planned.response;
    if(await put(uid,planned.write,prior?.version))return planned.response;
   }
   throw Error('token store contention');
  }
 });
}
