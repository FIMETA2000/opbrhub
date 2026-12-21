import assert from 'node:assert/strict';
const authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST, fsHost=process.env.FIRESTORE_EMULATOR_HOST, project='demo-registered-count';
for(const host of [authHost,fsHost])assert.match(host||'',/^127\.0\.0\.1:\d+$/,'Use local emulators only');
const authRoot='http://'+authHost+'/identitytoolkit.googleapis.com/v1';
const root='projects/'+project+'/databases/(default)/documents';
const fire='http://'+fsHost+'/v1/'+root;
const post=(url,body,token)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
const get=(path,token)=>fetch(fire+path,{headers:token?{Authorization:'Bearer '+token}:{}});
const sv=stringValue=>({stringValue}), iv=x=>({integerValue:String(x)});
async function signUp(name){
 const data=name?{email:name+'@example.invalid',password:'OnlyForRecordedFixtures-567!',returnSecureToken:true}:{returnSecureToken:true};
 const response=await post(authRoot+'/accounts:signUp?key='+project,data);
 assert.equal(response.status,200,await response.clone().text());
 const record=await response.json();return [record.localId,record.idToken];
}
const [owner,ownerToken]=await signUp('owner');
const [other,otherToken]=await signUp('player');
const [writer,writerToken]=await signUp('writer');
const [guest,guestToken]=await signUp();
async function seed(path,fields){
 const response=await post(fire+':commit',{writes:[{update:{name:root+path,fields}}]},'owner');
 assert.equal(response.status,200,await response.clone().text());
}
for(const [id,nickname] of [[owner,'Owner'],[other,'Player']])await seed('/player_profiles/'+id,{nickname:sv(nickname),payload:sv('{}')});
await seed('/site_roles/'+owner,{owner:{booleanValue:true}});
await seed('/site_roles/'+writer,{registeredCountWriter:{booleanValue:true}});
const records=await fetch(authRoot+'/projects/'+project+'/accounts:batchGet',{headers:{Authorization:'Bearer owner'}});
assert.equal(records.status,200,await records.clone().text());
const local=(await records.json()).users;
for(const id of [owner,other,writer])assert(local.find(x=>x.localId===id)?.providerUserInfo?.some(x=>x.providerId==='password'),'Password credentials create a linked provider');
assert.equal((local.find(x=>x.localId===guest)?.providerUserInfo||[]).length,0);
const write=(token,fields={total:iv(2)},id='registered')=>post(fire+':commit',{writes:[{
 update:{name:root+'/site_owner_metrics/'+id,fields},
 updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]
}]},token);
assert.equal((await write(otherToken)).status,403);
assert.equal((await write(ownerToken)).status,403);
assert.equal((await write(writerToken,{total:iv(-1)})).status,403);
assert.equal((await write(writerToken,{total:iv(2),private:sv('unexpected')})).status,403);
assert.equal((await write(writerToken,{total:iv(2)},'unrelated')).status,403);
assert.equal((await write(writerToken)).status,403);
const wrote=await write('owner');
assert.equal(wrote.status,200,await wrote.clone().text());
for(const token of [null,otherToken,writerToken,guestToken])assert.equal((await get('/site_owner_metrics/registered',token)).status,403);
const read=await get('/site_owner_metrics/registered',ownerToken);
assert.equal(read.status,200,await read.clone().text());
let metric=(await read.json()).fields;assert.equal(metric.total.integerValue,'2');
assert.ok(Number.isFinite(Date.parse(metric.updatedAt.timestampValue)));
console.log('PASS Auth emulator provider classification and Firestore owner-only reads and server-only writes.');
