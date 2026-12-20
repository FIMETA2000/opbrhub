import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const notice='300 гемов уже на твоём балансе. Подарок начисляется один раз.';
const id='welcome-v1', sv=stringValue=>({stringValue}), iv=n=>({integerValue:String(n)});
const at='2026-12-20T07:00:00.000Z';
const reward={reason:sv('welcome'),amount:iv(300),createdAt:{timestampValue:at}};
const types=[];
const store=new Map();
let own='fixture', present=false, postCount=0, fetched=0, otherWinner=false;
const vmContext=vm.createContext({
 OPBRAccountAPI:{local:true,session:()=>own?{id:own}:null,identity:async()=>own?{id:own,token:'test-credential'}:null},
 OPBRPlayerConfig:{accountSite:'https://opbrbase.web.app',projectId:'opbrbase'},
 location:{origin:'https://opbrbase.web.app'},AbortSignal,Event,console,
 window:{addEventListener(){},dispatchEvent(e){types.push(e.type)}},
 document:{addEventListener(){},hidden:false},setInterval(){},
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
 fetch:async(url,opts)=>{
  fetched++;
  assert.equal(new URL(url).origin,'https://firestore.googleapis.com');
  assert.equal(opts.credentials,'omit');
  if(opts.method==='GET')return present?Response.json({fields:reward}):new Response('',{status:404});
  postCount++;
  const {writes}=JSON.parse(opts.body);
  assert.equal(writes.length,2);
  assert.ok(writes[0].update.name.endsWith('/gem_accounts/'+own+'/rewards/'+id));
  assert.ok(writes[1].update.name.endsWith('/community_mailboxes/'+own+'/inbox/'+id));
  assert.deepEqual(writes[0].update.fields,{reason:sv('welcome'),amount:iv(300)});
  assert.deepEqual(writes[1].update.fields,{kind:sv('welcome'),text:sv(notice)});
  assert.ok(writes.every(x=>x.currentDocument.exists===false&&x.updateTransforms[0].setToServerValue==='REQUEST_TIME'));
  present=true;
  return new Response('',{status:otherWinner?409:200});
 }
});
vm.runInContext(await readFile(new URL('../opbr-gem-welcome.js',import.meta.url),'utf8'),vmContext);
const claim=vmContext.OPBRGemWelcome.claim;
const sameA=claim(),sameB=claim();
assert.equal(sameA,sameB);
assert.equal(await sameA,'granted');
assert.equal(await claim(),'already');
assert.equal(postCount,1);
assert.deepEqual(types,['opbr:gems-changed','opbr:welcome-mail']);
own='racer';present=false;otherWinner=true;
assert.equal(await claim(),'already');
assert.equal(await claim(),'already');
assert.equal(postCount,2);
own='';
assert.equal(await claim(),'disabled');
vmContext.location.origin='https://fimeta2000.github.io';own='fixtureMirror';
const received=fetched;
assert.equal(await claim(),'disabled');
assert.equal(fetched,received);
console.log('PASS client single-flight, paired grant, race recovery, balance and unread events, no guest or mirror writes');

if(!process.argv.includes('--emulator'))process.exit(0);
const project='demo-opbr-welcome', auth=process.env.FIREBASE_AUTH_EMULATOR_HOST, firestore=process.env.FIRESTORE_EMULATOR_HOST;
assert.match(auth||'',/^127\.0\.0\.1:\d+$/);assert.match(firestore||'',/^127\.0\.0\.1:\d+$/);
const db='projects/'+project+'/databases/(default)/documents', base='http://'+firestore+'/v1/'+db;
const request=(url,token,body,method=body?'POST':'GET')=>fetch(url,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});
const status=async(p,code)=>{const r=await p;assert.equal(r.status,code,await r.clone().text());return r};
async function signup(email){
 const body=email?{email,password:'OnlyForWelcomeLocalTests-184',returnSecureToken:true}:{returnSecureToken:true};
 const r=await status(request('http://'+auth+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',null,body),200);
 const {localId:uid,idToken:token}=await r.json();return {uid,token};
}
const [newUser, oldUser, anon]=await Promise.all([signup('new@local.test'), signup('old@local.test'), signup()]);
const noDoc=uid=>'/gem_accounts/'+uid+'/rewards/';
const mail=uid=>'/community_mailboxes/'+uid+'/inbox/';
const w=(path,fields)=>({update:{name:db+path,fields},currentDocument:{exists:false},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]});
const batch=(uid,{n=300,gift=id, text=notice,reason='welcome'}={})=>[
 w(noDoc(uid)+gift,{reason:sv(reason),amount:iv(n)}),
 w(mail(uid)+gift,{kind:sv('welcome'),text:sv(text)})
];
const write=(token,...writes)=>request(base+':commit',token,{writes});
for(const bad of [batch(newUser.uid,{n:301}),batch(newUser.uid,{gift:'welcome-v2'}),batch(newUser.uid,{text:'arbitrary mail'}),batch(newUser.uid,{reason:'chat'}),[batch(newUser.uid)[0]],[batch(newUser.uid)[1]]]){
 await status(write(newUser.token,...bad),403);
}
await status(write(oldUser.token,...batch(newUser.uid)),403);
await status(write(anon.token,...batch(anon.uid)),403);
await status(write(null,...batch(newUser.uid)),403);
const race=await Promise.all([write(newUser.token,...batch(newUser.uid)),write(newUser.token,...batch(newUser.uid))]);
assert.equal(race.filter(r=>r.ok).length,1);
assert(race.some(r=>[403,409,412].includes(r.status)));
const r=(await (await status(request(base+noDoc(newUser.uid)+id,newUser.token),200)).json()).fields;
const m=(await (await status(request(base+mail(newUser.uid)+id,newUser.token),200)).json()).fields;
assert.equal(r.amount.integerValue,'300');
assert.equal(r.createdAt.timestampValue,m.createdAt.timestampValue);
assert.equal(m.kind.stringValue,'welcome');
assert.equal(m.text.stringValue,notice);
await status(request(base+mail(newUser.uid)+id,oldUser.token),403);
await status(request(base+noDoc(newUser.uid)+id,newUser.token,null,'DELETE'),403);
await status(request(base+mail(newUser.uid)+id,newUser.token,null,'DELETE'),403);
assert([403,409,412].includes((await write(newUser.token,...batch(newUser.uid))).status));
const overwrite=path=>({update:{name:db+path,fields:{amount:iv(999)}}});
await status(write(newUser.token,overwrite(noDoc(newUser.uid)+id)),403);
await status(write(newUser.token,overwrite(mail(newUser.uid)+id)),403);
// An existing account and its existing gem receipt are not overwritten.
await status(write('owner',
 {update:{name:db+'/player_profiles/'+oldUser.uid,fields:{nickname:sv('Old Player')}}},
 {update:{name:db+noDoc(oldUser.uid)+'prior',fields:{amount:iv(20),reason:sv('bug'),createdAt:{timestampValue:at}}}}
),200);
await status(write(oldUser.token,...batch(oldUser.uid)),200);
const total=await status(request(base+'/gem_accounts/'+oldUser.uid+':runAggregationQuery',oldUser.token,{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'rewards'}]},aggregations:[{alias:'total',sum:{field:{fieldPath:'amount'}}}]}}),200);
const got=(await total.json()).find(x=>x.result).result.aggregateFields.total.integerValue;
assert.equal(got,'320');
console.log('PASS real Auth/Firestore emulator: one award and one inbox letter, fixed amount, no cross-account/guest writes, replay and delete blocked, existing balance preserved');
