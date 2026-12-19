import assert from 'node:assert/strict';
const [project='demo-opbr-daily']=process.argv.slice(2);
const host=process.env.FIRESTORE_EMULATOR_HOST,authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert(/^demo-[\w-]+$/.test(project)&&/^127\.0\.0\.1:\d+$/.test(host||'')&&/^127\.0\.0\.1:\d+$/.test(authHost||''),'local emulators only');
const db='projects/'+project+'/databases/(default)/documents',base='http://'+host+'/v1/'+db;
async function signup(name,anonymous=false){
 const body=anonymous?{returnSecureToken:true}:{email:name+'@test.invalid',password:'Only-a-local-test-123',returnSecureToken:true};
 const r=await fetch('http://'+authHost+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal(r.status,200,await r.clone().text());return r.json();
}
const integerValue=v=>({integerValue:String(v)}), sv=stringValue=>({stringValue});
const dayAt=offset=>Math.floor((Date.now()+offset*60000)/86400000);
const account=uid=>'/gem_accounts/'+uid;
const receipt=(uid,id)=>account(uid)+'/rewards/'+id;
const create=(path,fields)=>({update:{name:db+path,fields},currentDocument:{exists:false}});
const accountWrite=(uid,offset)=>create(account(uid),{offsetMinutes:integerValue(offset)});
function dailyWrite(uid,offset,{day=dayAt(offset),id='daily-'+day,amount=10,value=integerValue(amount),reason='daily',stamp=true}={}){
 const write=create(receipt(uid,id),{amount:value,reason:sv(reason),day:integerValue(day)});
 if(stamp)write.updateTransforms=[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}];
 else write.update.fields.createdAt={timestampValue:'2020-01-01T00:00:00.000Z'};
 return write;
}
const fetchDoc=(path,token)=>fetch(base+path,{headers:token?{Authorization:'Bearer '+token}:{}});
const commit=(token,...writes)=>fetch(base+':commit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({writes})});
const check=async(r,expected)=>{r=await r;assert.equal(r.status,expected,await r.clone().text());return r};
const denied=async r=>{r=await r;assert.ok([403,409,412].includes(r.status),await r.clone().text());};
const [one,two,three,anon,kyiv,utc]=await Promise.all([signup('dailywest'),signup('dailyeast'),signup('dailyrace'),signup('anon',true),signup('dailykyiv'),signup('dailyutc')]);
const west=-720,east=840;
const now=new Date(),year=now.getUTCFullYear();
const lastSun=(month)=>{const x=new Date(Date.UTC(year,month,31,1));return x.valueOf()-x.getUTCDay()*86400000};
const kyivOffset=now>=lastSun(2)&&now<lastSun(9)?180:120;
const kyivAccount=accountWrite(kyiv.localId,120), utcAccount=accountWrite(utc.localId,0);
kyivAccount.update.fields.zone=sv('Europe/Kyiv');utcAccount.update.fields.zone=sv('UTC');
await denied(commit(kyiv.idToken,{...accountWrite(kyiv.localId,180),update:{...accountWrite(kyiv.localId,180).update,fields:{offsetMinutes:integerValue(180),zone:sv('Europe/Kyiv')}}},dailyWrite(kyiv.localId,kyivOffset)));
await check(commit(kyiv.idToken,kyivAccount,dailyWrite(kyiv.localId,kyivOffset)),200);
await check(commit(utc.idToken,utcAccount,dailyWrite(utc.localId,0)),200);
assert.notEqual(dayAt(west),dayAt(east),'east and west should straddle at least one midnight');
await denied(commit(anon.idToken,accountWrite(anon.localId,east),dailyWrite(anon.localId,east)));
await denied(commit(one.idToken,dailyWrite(one.localId,west)));
await denied(commit(one.idToken,accountWrite(one.localId,west)));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{amount:11})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{value:{doubleValue:10}})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{stamp:false})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{reason:'buy'})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{id:'daily-other'})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{day:dayAt(west)-1})));
await denied(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west,{day:dayAt(west)+1})));
await denied(commit(one.idToken,accountWrite(one.localId,west-15),dailyWrite(one.localId,west-15)));
await denied(commit(one.idToken,accountWrite(one.localId,west+1),dailyWrite(one.localId,west+1)));
await check(commit(one.idToken,accountWrite(one.localId,west),dailyWrite(one.localId,west)),200);
await check(commit(two.idToken,accountWrite(two.localId,east),dailyWrite(two.localId,east)),200);
await denied(commit(one.idToken,dailyWrite(one.localId,west)));
await denied(commit(one.idToken,dailyWrite(one.localId,east)));
const change=accountWrite(one.localId,east);delete change.currentDocument;
await denied(commit(one.idToken,change,dailyWrite(one.localId,east)));
await denied(commit(two.idToken,dailyWrite(one.localId,west)));
const path=receipt(one.localId,'daily-'+dayAt(west));
await check(fetchDoc(path,one.idToken),200);
const receiptData=await (await fetchDoc(path,one.idToken)).json();
assert.equal(receiptData.fields.amount.integerValue,'10');
assert.ok(Number.isFinite(Date.parse(receiptData.fields.createdAt.timestampValue)));
await denied(fetchDoc(path,two.idToken));await denied(fetchDoc(path));
await denied(commit(one.idToken,{delete:db+path}));
await denied(commit(one.idToken,{delete:db+account(one.localId)}));
const races=await Promise.all(Array.from({length:3},()=>commit(three.idToken,accountWrite(three.localId,east),dailyWrite(three.localId,east))));
assert.equal(races.filter(r=>r.ok).length,1);
console.log('PASS daily gem rules: server-shifted midnight, immutable offset, authenticated own/anonymous/cross-account checks, atomic first claim, amount/time/id validation, duplicate and concurrent claims.');

async function walletQuery(token, uid, action, body) {
 return fetch(base+account(uid)+':'+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
}
const aggregation={structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'rewards'}]},aggregations:[{sum:{field:{fieldPath:'amount'}},alias:'total'}]}};
const rows=await (await check(walletQuery(one.idToken,one.localId,'runAggregationQuery',aggregation),200)).json();
assert.equal(rows.find(x=>x.result)?.result.aggregateFields.total.integerValue,'10');
await denied(walletQuery(two.idToken,one.localId,'runAggregationQuery',aggregation));
const list=await (await check(walletQuery(one.idToken,one.localId,'runQuery',{structuredQuery:{from:[{collectionId:'rewards'}],orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}],limit:31}}),200)).json();
assert.equal(list.filter(x=>x.document).length,1);
assert.equal(list.find(x=>x.document).document.fields.reason.stringValue,'daily');
console.log('PASS mail history and wallet aggregation on the exact REST paths; other users cannot read either.');
