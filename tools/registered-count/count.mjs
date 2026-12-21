// Run only in a trusted environment. Never publish accounts or their identifiers.
import {pathToFileURL} from 'node:url';

const PROJECT='opbrbase';
const docName='projects/'+PROJECT+'/databases/(default)/documents/site_owner_metrics/registered';
const uidRe=/^[A-Za-z0-9_-]{1,128}$/;
const knownProviders=new Set(['password','google.com','phone','apple.com','facebook.com','github.com','twitter.com','microsoft.com','yahoo.com','playgames.google.com','gc.apple.com']);
const only=(x, keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
function authorization(token){
 if(typeof token!=='string'||!token||/[\s\x00-\x1f]/u.test(token))throw Error('Missing or malformed server authorization');
 return {Authorization:'Bearer '+token};
}
const opts=()=>({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});

export async function countRegistered({authAccessToken,serviceUids,fetcher=fetch}={}){
 if(!Array.isArray(serviceUids)||!serviceUids.length||serviceUids.some(id=>!uidRe.test(id)))throw Error('Provide a verified list of service-account UIDs');
 const headers=authorization(authAccessToken), technical=new Set(serviceUids), seen=new Set(), cursors=new Set();
 const url=new URL('https://identitytoolkit.googleapis.com/v1/projects/'+PROJECT+'/accounts:batchGet');
 url.searchParams.set('maxResults','1000');
 url.searchParams.set('fields','nextPageToken,users(localId,providerUserInfo(providerId))');
 let total=0;
 for(let page=0;page<1000;page++){
  const res=await fetcher(url.toString(),{...opts(),headers});
  if(!res.ok)throw Error('Authentication count source failed ('+res.status+')');
  const body=await res.json();
  if(!only(body,['users','nextPageToken'])||('users' in body&&!Array.isArray(body.users)))throw Error('Unexpected response fields');
  for(const row of body.users??[]){
   if(!only(row,['localId','providerUserInfo'])||typeof row.localId!=='string'||!uidRe.test(row.localId)
    ||('providerUserInfo' in row&&!Array.isArray(row.providerUserInfo)))throw Error('Unexpected account metadata');
   const providers=row.providerUserInfo??[];
   for(const p of providers){
    if(!only(p,['providerId'])||typeof p.providerId!=='string'||!p.providerId
      ||!(knownProviders.has(p.providerId)||p.providerId==='anonymous'||/^(?:oidc|saml)\.[\w.-]+$/u.test(p.providerId)))throw Error('Unrecognized sign-in provider; verify configuration');
   }
   if(seen.has(row.localId))throw Error('Account source changed during pagination; retry');
   seen.add(row.localId);
   if(!technical.has(row.localId)&&providers.some(p=>p.providerId!=='anonymous'))total++;
  }
  const next=body.nextPageToken;
  if(next===undefined||next==='')return total;
  if(typeof next!=='string'||next.length>4096||cursors.has(next))throw Error('Invalid pagination; snapshot not written');
  cursors.add(next);
  url.searchParams.set('nextPageToken',next);
 }
 throw Error('Authentication count exceeded safe pagination limit');
}

export async function writeCount({total,writerIdToken,fetcher=fetch}={}){
 if(!Number.isSafeInteger(total)||total<0||total>1000000)throw Error('Invalid registered total');
 const auth=authorization(writerIdToken);
 const writes=[{update:{name:docName,fields:{total:{integerValue:String(total)}}},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}];
 const res=await fetcher('https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents:commit',{
  ...opts(),method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({writes})
 });
 if(!res.ok)throw Error('Registered snapshot write failed ('+res.status+')');
 const body=await res.json();
 if(!Number.isFinite(Date.parse(body?.commitTime)))throw Error('Snapshot write not confirmed');
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length!==1||!['--count-only','--publish'].includes(args[0]))throw Error('Use --count-only or --publish');
 const total=await countRegistered({
  authAccessToken:process.env.OPBR_AUTH_READ_OAUTH,
  serviceUids:(process.env.OPBR_TECHNICAL_UIDS||'').split(',').map(s=>s.trim()).filter(Boolean)
 });
 if(args[0]==='--publish'){
  await writeCount({total,writerIdToken:process.env.OPBR_COUNT_WRITER_ID_TOKEN});
  console.log('Registered-account snapshot updated.');
 }else console.log(total);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(err=>{
 // An unexpected fetch/JSON exception can contain URL/response details: don't print it.
 const safe=/^(?:Use --|Provide a verified|Missing or malformed|Authentication count|Unexpected response fields|Unexpected account metadata|Unrecognized sign-in|Account source changed|Invalid pagination|Invalid registered total|Registered snapshot write|Snapshot write not confirmed)/;
 console.error(safe.test(err?.message)?err.message:'Registered-account snapshot failed.');
 process.exitCode=1;
});
