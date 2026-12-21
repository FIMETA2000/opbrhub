// Trusted operator only. Requires an existing authorized Firebase CLI session.
// This file is excluded from Hosting. It never prints credentials, IDs or rows.
const path=require('node:path');
const lib=process.env.OPBR_FIREBASE_CLI_LIB;
const load=f=>require(path.join(lib,f));
const project='opbrbase';
const root='/projects/'+project+'/databases/(default)/documents';
const metric=root+'/site_owner_metrics/registered';
const uidRe=/^[A-Za-z0-9_-]{1,128}$/;
const only=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
const providers=new Set(['password','google.com','phone','apple.com','facebook.com','github.com','twitter.com','microsoft.com','yahoo.com','playgames.google.com','gc.apple.com','anonymous']);
let step='arguments';
(async()=>{
 const mode=process.argv[2];
 if(!lib||!path.isAbsolute(lib)||!['--count-only','--publish'].includes(mode)||process.argv.length!==3)throw Error();
 step='authorized operator';
 const auth=load('auth.js'),options={project,nonInteractive:true};
 const account=auth.getProjectDefaultAccount(process.cwd())||auth.getGlobalDefaultAccount();
 if(!account)throw Error();
 auth.setActiveAccount(options,account);
 await load('requireAuth.js').requireAuth(options);
 const {Client}=load('apiv2.js');
 const firestore=new Client({urlPrefix:'https://firestore.googleapis.com',apiVersion:'v1'});
 const identity=new Client({urlPrefix:'https://identitytoolkit.googleapis.com',apiVersion:'v1'});
 const excluded=new Set();
 step='technical accounts';
 for(const relative of ['token_runtime/writer','community_card_owners/6e3234a3-d89e-4e63-96e6-06414ccdad28']){
  const {body}=await firestore.get(root+'/'+relative,{queryParams:{'mask.fieldPaths':'uid'}});
  if(!only(body?.fields,['uid'])||!uidRe.test(body?.fields?.uid?.stringValue||''))throw Error();
  excluded.add(body.fields.uid.stringValue);
 }
 if(excluded.size!==2)throw Error();
 step='masked account count';
 const found=new Set(), seen=new Set(), pages=new Set();
 let pageToken='',total=0,done=false;
 for(let i=0;i<40;i++){
  const queryParams={maxResults:1000,fields:'nextPageToken,users(localId,providerUserInfo(providerId))'};
  if(pageToken)queryParams.nextPageToken=pageToken;
  const {body}=await identity.get('/projects/'+project+'/accounts:batchGet',{queryParams});
  if(!only(body,['users','nextPageToken'])||('users' in body&&!Array.isArray(body.users)))throw Error();
  for(const row of body.users??[]){
   if(!only(row,['localId','providerUserInfo'])||!uidRe.test(row.localId||'')||seen.has(row.localId)
    ||('providerUserInfo' in row&&!Array.isArray(row.providerUserInfo)))throw Error();
   const p=row.providerUserInfo??[];
   if(p.some(x=>!only(x,['providerId'])||!providers.has(x.providerId)))throw Error();
   seen.add(row.localId);
   if(excluded.has(row.localId)){found.add(row.localId);continue;}
   if(p.some(x=>x.providerId!=='anonymous'))total++;
  }
  pageToken=body.nextPageToken;
  if(pageToken===undefined||pageToken===''){done=true;break;}
  if(typeof pageToken!=='string'||pageToken.length>4096||pages.has(pageToken))throw Error();
  pages.add(pageToken);
 }
 if(!done||found.size!==excluded.size||!Number.isSafeInteger(total)||total<0||total>1000000)throw Error();
 let updatedAt=new Date().toISOString();
 if(mode==='--publish'){
  step='aggregate write';
  const result=(await firestore.post(root+':commit',{writes:[{
   update:{name:metric.slice(1),fields:{total:{integerValue:String(total)}}},
   updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
  }]})).body;
  if(!Number.isFinite(Date.parse(result?.commitTime)))throw Error();
  step='aggregate read-back';
  const {body}=await firestore.get(metric,{queryParams:new URLSearchParams([['mask.fieldPaths','total'],['mask.fieldPaths','updatedAt']])});
  if(!only(body?.fields,['total','updatedAt'])||body?.fields?.total?.integerValue!==String(total))throw Error();
  updatedAt=body?.fields?.updatedAt?.timestampValue;
  if(!Number.isFinite(Date.parse(updatedAt)))throw Error();
 }
 console.log(JSON.stringify({total,updatedAt,published:mode==='--publish'}));
})().catch(e=>{console.error('Registered snapshot failed at '+step+(Number.isInteger(e?.status)?' (HTTP '+e.status+')':''));process.exitCode=1;});
