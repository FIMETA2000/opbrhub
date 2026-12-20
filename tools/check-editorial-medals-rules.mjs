import assert from 'node:assert/strict';
const A=process.env.FIREBASE_AUTH_EMULATOR_HOST,F=process.env.FIRESTORE_EMULATOR_HOST;
assert(/^127\.0\.0\.1:\d+$/.test(A||'')&&/^127\.0\.0\.1:\d+$/.test(F||''));
const project=process.argv[2]||'demo-editorial-medals'; assert(/^demo-[a-z-]+$/.test(project));
const D='projects/'+project+'/databases/(default)/documents',B='http://'+F+'/v1/'+D;
const s=stringValue=>({stringValue}), i=integerValue=>({integerValue:String(integerValue)}), b=booleanValue=>({booleanValue}), doc=(path,fields)=>({update:{name:D+'/'+path,fields}});
async function req(url,method,body,token,want){
 const r=await fetch(url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});
 assert.equal(r.status,want,await r.clone().text());return r.json();
}
async function account(nick){return req('http://'+A+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test','POST',{email:nick+'@local.test',password:'Only-local-1234',returnSecureToken:true},null,200);}
const [owner,ordinary]=await Promise.all([account('owner'),account('ordinary')]);
const commit=(token,writes,status=200)=>req(B+':commit','POST',{writes},token,status);
await commit('owner',[doc('site_roles/'+owner.localId,{owner:b(true)}),doc('player_profiles/'+owner.localId,{nickname:s('Owner')}),doc('player_profiles/'+ordinary.localId,{nickname:s('Ordinary')})]);
const row=(medals=[310100001,310100002,310200001])=>({mapValue:{fields:{title:s('Recommended build'),description:s('Long range setup.'),medals:{arrayValue:{values:medals.map(i)}}}}});
const p='editorial_medal_sets/357';
await req(B+'/'+p,'GET',null,null,404);
await commit(ordinary.idToken,[doc(p,{default:row()})],403);
await commit(null,[doc(p,{default:row()})],403);
await commit(owner.idToken,[doc(p,{default:row([310100001,310100001])})],403);
await commit(owner.idToken,[doc(p,{default:row([310100045,310100002])})],403);
await commit(owner.idToken,[doc(p,{default:row(),uid:s(owner.localId)})],403);
await commit(owner.idToken,[doc(p,{default:row()})]);
const before=await req(B+'/'+p,'GET',null,null,200);
assert.equal(before.fields.default.mapValue.fields.title.stringValue,'Recommended build');
await commit(owner.idToken,[{...doc(p,{one:row([310100002,310100003])}),updateMask:{fieldPaths:['one']},currentDocument:{updateTime:before.updateTime}}]);
const after=await req(B+'/'+p,'GET',null,null,200);
assert.deepEqual(Object.keys(after.fields).sort(),['default','one']);
await commit(owner.idToken,[{...doc(p,{one:row()}),updateMask:{fieldPaths:['one']},currentDocument:{updateTime:before.updateTime}}],400);
await req(B+':runQuery','POST',{structuredQuery:{from:[{collectionId:'editorial_medal_sets'}],limit:1}},null,403);
console.log('PASS editorial medal rules: public get only, verified owner writes, canonical ids, no duplicate medals/private fields, bounded independent slots and version precondition.');
