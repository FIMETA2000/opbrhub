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
  write(key,JSON.stringify(s),sessionStorage);window.dispatchEvent(new Event('opbr:community-auth'));return s;
 }
 async function http(url,options={}){
  const r=await fetch(url,{cache:'no-store',credentials:'omit',...options,signal:AbortSignal.timeout(15000)});
  const j=await r.json().catch(()=>({}));
  if(r.ok)return j;
  if(r.status===404&&options.optional)return null;
  const code=j.error?.message;
  if(['FAILED_PRECONDITION','ABORTED'].includes(j.error?.status)||[409,412].includes(r.status))throw Object.assign(Error('Профиль изменился. Попробуй сохранить ещё раз.'),{code:'PROFILE_CONFLICT'});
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
 const normalizeNick=name=>String(name??'').normalize('NFC').trim().replace(/ +/g,' ');
 function nicknameError(code,message){const e=Error(message);e.code=code;return e}
 const taken=()=>nicknameError('NICK_TAKEN','Этот ник уже занят. Выбери другой.');
 const nickPattern=/^[A-Za-zА-Яа-яЁёІіЇїЄєҐґЎў0-9][A-Za-zА-Яа-яЁёІіЇїЄєҐґЎў0-9 ._-]{0,29}$/u;
 function unpack(doc){try{return {...JSON.parse(doc?.fields?.payload?.stringValue||'{}'),name:doc?.fields?.nickname?.stringValue||''}}catch{return {}}}
 async function profile(p,kind,attempt=0){
  if(!local)throw Error('Профиль ещё не подключён.');
  const s=await valid();
  if(!s)throw Error('Сессия закончилась. Войди снова.');
  if(test){
   if(p&&(kind==='characters'||kind==='medals'))p={...await profile(),[kind]:p[kind]};
   const v=await http('/__account/profile/'+encodeURIComponent(s.id),p?
    {method:'PATCH',headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},body:JSON.stringify({fields:{payload:{stringValue:JSON.stringify(p)}}})}:
    {optional:true,headers:{Authorization:'Bearer '+s.token}});
   try{return JSON.parse(v?.fields?.payload?.stringValue||'{}')}catch{return {}}
  }
  const db='projects/'+c.projectId+'/databases/(default)/documents';
  const url='https://firestore.googleapis.com/v1/'+db;
  const headers={Authorization:'Bearer '+s.token,'Content-Type':'application/json'};
  const docPath='player_profiles/'+s.id;
  const current=await http(url+'/'+docPath,{headers,optional:true});
  if(!p)return unpack(current);
  if(kind==='characters'||kind==='medals')p={...unpack(current),[kind]:p[kind]};
  if(kind==='editor'&&current){const stored=unpack(current);p={...p,characters:stored.characters??p.characters,medals:stored.medals??p.medals};}
  const name=normalizeNick(p.name);
  if(!nickPattern.test(name))throw nicknameError('NICK_INVALID','Используй до 30 символов: кириллицу, латиницу, цифры, пробелы, точку, дефис и подчёркивание. Начни с буквы или цифры.');
  const nk=name.toLowerCase();
  const prev=current?.fields?.nickname?.stringValue?.toLowerCase()||'';
  const nickPath=n=>'/player_nicknames/'+n;
  const lookup=async()=>{
   const res=await fetch(url+'/player_nicknames/'+encodeURIComponent(nk),{headers,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
   if(res.status===403)throw taken();
   if(res.status===404)return null;
   if(!res.ok)throw Error('Не удалось проверить ник. Попробуй ещё раз.');
   const claim=await res.json();
   if(claim.fields?.uid?.stringValue!==s.id)throw taken();
   return claim;
  };
  const next={...p,name};
  const writes=[{update:{name:db+'/'+docPath,fields:{nickname:{stringValue:name},payload:{stringValue:JSON.stringify(next)},avatarId:{integerValue:String(Number.isSafeInteger(next.avatarId)&&next.avatarId>=0&&next.avatarId<1000000000?next.avatarId:0)}}},currentDocument:current?{updateTime:current.updateTime}:{exists:false}}];
  if(nk!==prev){
   const claim=await lookup();
   if(!claim)writes.push({update:{name:db+nickPath(nk),fields:{uid:{stringValue:s.id}}},currentDocument:{exists:false}});
   if(prev)writes.push({delete:db+nickPath(prev),currentDocument:{exists:true}});
  }
  try{await http(url+':commit',{method:'POST',headers,body:JSON.stringify({writes})})}
  catch(e){if(kind&&attempt<2&&e.code==='PROFILE_CONFLICT')return profile(p,kind,attempt+1);if(nk!==prev){try{await lookup()}catch(check){if(check.code==='NICK_TAKEN')throw check}}throw e}
  globalThis.OPBRPublicCard?.refresh()?.catch(()=>{});
  if(!current)window.dispatchEvent(new Event('opbr:community-auth'));
  return next;
 }
 const signedOut=()=>{write(key,null,sessionStorage);window.dispatchEvent(new Event('opbr:community-auth'))};
 const skip=()=>write(guest,'1',localStorage);
 globalThis.OPBRAccountAPI={local,portal,session,authenticate,profile,identity:async()=>{if(!local)return null;const s=await valid();return s?{id:s.id,token:s.token}:null},signedOut,skip,hasGuest:()=>read(guest,localStorage)==='1'};
})();