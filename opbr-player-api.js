(() => {
 'use strict';
 const c=globalThis.OPBRPlayerConfig||{}, origin=location.origin;
 let portal='';try{const u=new URL(c.accountSite);if(u.protocol==='https:'&&/^https:\/\/[^/]+\.(web\.app|firebaseapp\.com)$/.test(u.origin))portal=u.origin}catch{}
 const hosted=!!(portal&&portal===origin&&typeof c.apiKey==='string'&&c.apiKey.length>18&&/^[a-z][a-z0-9-]{5,29}$/.test(c.projectId||''));
 const test=location.hostname==='127.0.0.1'&&c.emulator===true;
 const local=hosted||test;
 const key='opbr.player.session.v1', guest='opbr.player.guest.v1';
 function read(k,storage){try{return storage.getItem(k)}catch{return null}}
 function write(k,v,storage){try{v==null?storage.removeItem(k):storage.setItem(k,v)}catch{}}
 const session=()=>{try{return JSON.parse(read(key,sessionStorage))}catch{return null}};
 function saveSession(x){
  const s={id:x.localId||x.user_id, token:x.idToken||x.id_token, refresh:x.refreshToken||x.refresh_token,expires:Date.now()+1000*Number(x.expiresIn||x.expires_in)};
  if(!/^[\w-]{1,128}$/.test(s.id||'')||!s.token||!s.refresh||!Number.isFinite(s.expires))throw Error('Сервер не подтвердил вход.');
  write(key,JSON.stringify(s),sessionStorage);return s;
 }
 async function http(url,options={}){
  const r=await fetch(url,{cache:'no-store',credentials:'omit',...options,signal:AbortSignal.timeout(15000)});
  const j=await r.json().catch(()=>({}));
  if(r.ok)return j;
  if(r.status===404&&options.optional)return null;
  const code=j.error?.message;
  if(code==='EMAIL_EXISTS')throw Error('Этот адрес уже занят. Войди с паролем или выбери другой адрес.');
  if(['INVALID_LOGIN_CREDENTIALS','INVALID_PASSWORD','EMAIL_NOT_FOUND','INVALID_EMAIL'].includes(code))throw Error('Не удалось войти: проверь адрес и пароль.');
  if(r.status===429||code==='TOO_MANY_ATTEMPTS_TRY_LATER')throw Error('Слишком много попыток. Попробуй позже.');
  if(r.status===401)write(key,null,sessionStorage);
  throw Error('Не удалось выполнить запрос. Попробуй ещё раз.');
 }
 const post=(url,body)=>http(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 async function authenticate(mode,email,password){
  if(!local)throw Error('Регистрация ещё не подключена.');
  const action=mode==='register'?'signUp':'signInWithPassword';
  const url=test?'/__account/'+action:'https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(c.apiKey);
  return saveSession(await post(url,{email,password,returnSecureToken:true}));
 }
 let renewal=null;
 async function valid(){
  const s=session();
  if(!s)return null;
  if(s.expires>Date.now()+30000)return s;
  if(!renewal)renewal=(async()=>{
    if(test)return saveSession(await post('/__account/refresh',{refresh_token:s.refresh}));
    const x=await http('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(c.apiKey),{
     method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
     body:new URLSearchParams({grant_type:'refresh_token',refresh_token:s.refresh})
    });
    if(session()?.id!==s.id)return null;
    return saveSession(x);
   })().catch(e=>{write(key,null,sessionStorage);throw e}).finally(()=>{renewal=null});
  return renewal;
 }
 async function profile(p){
  if(!local)throw Error('Профили ещё не подключены.');
  const s=await valid();
  if(!s)throw Error('Сессия закончилась. Войди снова.');
  const base=test?'/__account/profile/':'https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(c.projectId)+'/databases/(default)/documents/player_profiles/';
  const v=await http(base+encodeURIComponent(s.id),p?
   {method:'PATCH',headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},body:JSON.stringify({fields:{payload:{stringValue:JSON.stringify(p)}}})}:
   {optional:true,headers:{Authorization:'Bearer '+s.token}});
  try{return JSON.parse(v?.fields?.payload?.stringValue||'{}')}catch{return {}}
 }
 const signedOut=()=>write(key,null,sessionStorage);
 const skip=()=>write(guest,'1',localStorage);
 globalThis.OPBRAccountAPI={local,portal,session,authenticate,profile,signedOut,skip,hasGuest:()=>read(guest,localStorage)==='1'};
})();