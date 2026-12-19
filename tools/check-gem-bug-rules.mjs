import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const id=process.argv[2]||'demo-opbr-gem-bugs';
const fs=process.env.FIRESTORE_EMULATOR_HOST, auth=process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert(id.startsWith('demo-')&&/^127\.0\.0\.1:\d+$/.test(fs||'')&&/^127\.0\.0\.1:\d+$/.test(auth||''),'Use only demo emulators');
const db='projects/'+id+'/databases/(default)/documents';
const S=stringValue=>({stringValue}),I=n=>({integerValue:String(n)});
const T=timestampValue=>({timestampValue});
const body=(path,fields,clocks=[],mask)=>({update:{name:db+path,fields},...(clocks.length?{updateTransforms:clocks.map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'}))}:{}),...(mask?{updateMask:{fieldPaths:mask}}:{})});
async function req(path,p,t,expect=200){
 const r=await fetch('http://'+fs+'/v1/'+db+path,{method:p?'POST':'GET',headers:{...(p?{'Content-Type':'application/json'}:{}),...(t?{Authorization:'Bearer '+t}:{})},...(p?{body:JSON.stringify(p)}:{})});
 const out=await r.json().catch(()=>null);
 assert.equal(r.status,expect,path+' '+JSON.stringify(out).slice(0,700));return out;
}
const commit=(t,expect,...writes)=>req(':commit',{writes},t,expect);
async function signup(nick){
 const r=await fetch('http://'+auth+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:nick.toLowerCase()+Math.random().toString().slice(3)+'@test.invalid',password:'EmulatorOnly555',returnSecureToken:true})});
 assert.equal(r.status,200);const x=await r.json();return {uid:x.localId,t:x.idToken,nick,card:crypto.randomUUID()};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const a=await signup('Administrator'), r=await signup('BugReporter'), c=await signup('OtherPlayer');
for(const u of [a,r,c]) await commit('owner',200,body('/player_profiles/'+u.uid,{nickname:S(u.nick)}));
await commit('owner',200,body('/site_roles/'+a.uid,{owner:{booleanValue:true}}));
const path=id=>'/gem_bug_reports/'+id, rate=u=>'/gem_bug_report_rate/'+u.uid, receipt=(u,id)=>'/gem_accounts/'+u.uid+'/rewards/'+id;
function send(id,u,fields={}){
 return [
  body(path(id),{reporter:S(u.uid),nick:S(u.nick),title:S('Mobile layout'),text:S('Button overlaps the toolbar on the phone.'),page:S('#shop/bugs'),status:S('pending'),...fields},['createdAt']),
  body(rate(u),{reportId:S(id)},['lastAt'])
 ];
}
function resolve(id,u,amount,status='approved',{who=u,reason='bug',reward=amount}={}){
 const change=body(path(id),{status:S(status),amount:I(amount)},['decidedAt'],['status','amount']);
 const grant=body(receipt(who,id),{amount:I(reward),reason:S(reason),reportId:S(id)},['createdAt']);
 return [change,grant];
}
const key=crypto.randomUUID(), other=crypto.randomUUID();
await commit(null,403,...send(key,r));
await commit(r.t,403,...send(key,r,{reporter:S(c.uid)}));
await commit(r.t,403,...send(key,r,{status:S('approved')}));
await commit(r.t,403,send(key,r)[0]);
await commit(r.t,200,...send(key,r));
await commit(r.t,403,...send(crypto.randomUUID(),r));
await commit(c.t,200,...send(other,c));
await req(path(key),null,null,403);
await req(path(key),null,c.t,403);
await req(path(key),null,r.t,200);
await req(path(key),null,a.t,200);
const list=(t,field,value,expect=200)=>req(':runQuery',{structuredQuery:{from:[{collectionId:'gem_bug_reports'}],limit:20,orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],...(field?{where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:S(value)}}}:{})}},t,expect);
assert.equal((await list(a.t,'status','pending')).filter(x=>x.document).length,2);
const own=await list(r.t,'reporter',r.uid);
assert.equal(own.filter(x=>x.document).length,1);
assert.equal(own[0].document.fields.reporter.stringValue,r.uid);
await list(r.t,null,null,403);
await list(r.t,'reporter',c.uid,403);
const newestQuery={from:[{collectionId:'gem_bug_reports'}],select:{fields:[{fieldPath:'createdAt'}]},
 orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}],limit:1};
const latest=(await req(':runQuery',{structuredQuery:newestQuery},a.t)).find(x=>x.document).document.fields.createdAt.timestampValue;
await req(':runQuery',{structuredQuery:newestQuery},r.t,403);
const count=(t,stamp,expected=200)=>req(':runAggregationQuery',{structuredAggregationQuery:{
 structuredQuery:{from:[{collectionId:'gem_bug_reports'}],where:{fieldFilter:{field:{fieldPath:'createdAt'},op:'GREATER_THAN',value:T(stamp)}},limit:20},
 aggregations:[{alias:'unread',count:{}}]}},t,expected);
function numberOf(response){return Number(response.find(x=>x.result).result.aggregateFields.unread.integerValue);}
assert.equal(numberOf(await count(a.t,'1970-01-01T00:00:00Z')),2);
await count(r.t,'1970-01-01T00:00:00Z',403);await count(null,'1970-01-01T00:00:00Z',403);
const cursor='/community_mail_reads/'+a.uid;
await commit(a.t,200,body(cursor,{bugs:T(latest)},[],['bugs']));
await req(cursor,null,r.t,403);
await commit(a.t,403,body(cursor,{bugs:T('1970-01-01T00:00:00Z')},[],['bugs']));
await commit(a.t,403,body(cursor,{bugs:T('2099-01-01T00:00:00Z')},[],['bugs']));
assert.equal(numberOf(await count(a.t,latest)),0);
console.log('PASS bug unread aggregation and private monotonic seen cursor');
await commit(r.t,403,...resolve(key,r,20));
await commit(a.t,403,resolve(key,r,20)[0]);
await commit(a.t,403,resolve(key,r,20)[1]);
await commit(a.t,403,...resolve(key,r,0));
await commit(a.t,403,...resolve(key,r,-20));
await commit(a.t,403,...resolve(key,r,1000001));
await commit(a.t,403,...resolve(key,r,15,'approved',{reward:14}));
await commit(a.t,403,...resolve(key,r,15,'approved',{reason:'other'}));
await commit(a.t,403,...resolve(key,r,15,'approved',{who:c}));
await commit(a.t,200,...resolve(key,r,325));
assert.equal((await req(path(key),null,r.t)).fields.amount.integerValue,'325');
const reward=(await req(receipt(r,key),null,'owner')).fields;
assert.equal(reward.amount.integerValue,'325');
assert.equal(reward.reportId.stringValue,key);
assert.equal(reward.reason.stringValue,'bug');
assert.ok(reward.createdAt.timestampValue);
await commit(a.t,403,...resolve(key,r,325));
await commit(a.t,403,body(receipt(r,key),{amount:I(100)},[],['amount']));
await commit(a.t,403,resolve(other,c,3,'declined')[0]);
await commit(a.t,200,resolve(other,c,0,'declined')[0]);
await req(receipt(c,other),null,'owner',404);
const review=await req(path(other),null,c.t);
assert.equal(review.fields.status.stringValue,'declined');
assert.equal(review.fields.amount.integerValue,'0');
await commit(a.t,403,...resolve(other,c,100));
console.log('PASS report privacy and private queries; reporter cooldown; owner-only approve/reject; reward atomically bound, positive bounded integer, correct recipient, no duplicate or award after rejection.');
