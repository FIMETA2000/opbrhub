import assert from 'node:assert/strict';
import {countRegistered,writeCount} from './count.mjs';
const password=(localId)=>({localId,providerUserInfo:[{providerId:'password'}]});
const accountFixture=[
 {users:[password('no_public_card'),password('offline'),password('service_bot'),{localId:'anonymous_guest'},{localId:'anonymous_legacy',providerUserInfo:[{providerId:'anonymous'}]}],nextPageToken:'second'},
 {users:[{localId:'google_linked',providerUserInfo:[{providerId:'google.com'},{providerId:'password'}]}]}
];
const serviceUids=['service_bot'], authAccessToken='test-auth';
let reads=0;
const fake=async(raw,opt)=>{
 const url=new URL(raw);
 assert.equal(url.origin,'https://identitytoolkit.googleapis.com');
 assert.match(url.pathname,/opbrbase\/accounts:batchGet$/);
 assert.equal(url.searchParams.get('fields'),'nextPageToken,users(localId,providerUserInfo(providerId))');
 assert.equal(url.searchParams.get('nextPageToken'),reads===0?null:'second');
 assert.equal(opt.headers.Authorization,'Bearer test-auth');
 assert.equal(opt.redirect,'error');
 return new Response(JSON.stringify(accountFixture[reads++]));
};
assert.equal(await countRegistered({authAccessToken,serviceUids,fetcher:fake}),3);
assert.equal(reads,2);
const input={authAccessToken,serviceUids};
assert.equal(await countRegistered({...input,fetcher:async()=>new Response('{}')}),0);
await assert.rejects(countRegistered({...input,serviceUids:[],fetcher:fake}),/verified list/);
await assert.rejects(countRegistered({...input,fetcher:async()=>new Response('',{status:403})}),/403/);
await assert.rejects(countRegistered({...input,fetcher:async()=>new Response(JSON.stringify({users:[{...password('redacted'),email:'test@example.invalid'}]}))}),/Unexpected account metadata/);
await assert.rejects(countRegistered({...input,fetcher:async()=>new Response(JSON.stringify({users:[{localId:'different',providerUserInfo:[{providerId:'unexpected'}]}]}))}),/Unrecognized/);
await assert.rejects(countRegistered({...input,fetcher:async()=>new Response(JSON.stringify({nextPageToken:'repeat'}))}),/Invalid pagination/);
await assert.rejects(countRegistered({...input,fetcher:async()=>new Response(JSON.stringify({users:[password('x'),password('x')]}))}),/changed during pagination/);
await writeCount({total:3,writerIdToken:'test-writer',fetcher:async(url,opt)=>{
 assert.equal(url,'https://firestore.googleapis.com/v1/projects/opbrbase/databases/(default)/documents:commit');
 assert.equal(opt.headers.Authorization,'Bearer test-writer');
 const writes=JSON.parse(opt.body).writes;
 assert.equal(writes.length,1);
 assert.deepEqual(writes[0],{
  update:{name:'projects/opbrbase/databases/(default)/documents/site_owner_metrics/registered',fields:{total:{integerValue:'3'}}},
  updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
 });
 return new Response(JSON.stringify({commitTime:new Date().toISOString()}));
}});
await assert.rejects(writeCount({total:Infinity,writerIdToken:'test',fetcher:fake}),/Invalid/);
await assert.rejects(writeCount({total:3,writerIdToken:'test',fetcher:async()=>new Response('',{status:403})}),/403/);
console.log('PASS paginated registered count excludes anonymous and service accounts, counts incomplete and offline accounts, and writes one aggregate only.');
