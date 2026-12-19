import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const id=process.argv[2]||'demo-opbr-tier';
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
const a=await signup('ListAuthor'),b=await signup('Commenter'),c=await signup('OtherPlayer');
for(const u of [a,b,c])await commit('owner',200,body('/player_profiles/'+u.uid,{nickname:S(u.nick)}),body('/community_card_settings/'+u.uid,{cardId:S(u.card)}),body('/community_card_owners/'+u.card,{uid:S(u.uid)}));
const postId=a.card+'-all', post='/community_tier_lists/'+postId;
const ranks=['SS','S+','S','A','B','C','D'];
const fields={author:S(a.card),nick:S(a.nick),mode:S('all'),title:S('Tier test'),ranking:S('178:0'),order:{arrayValue:{values:ranks.map(S)}},labels:{mapValue:{fields:Object.fromEntries(ranks.map(r=>[r,S(r)]))}}};
await commit(a.t,403,body(post,{...fields,likes:I(8)},['createdAt','updatedAt']));
await commit(a.t,200,body(post,fields,['createdAt','updatedAt']));
const first=await req(post),created=first.fields.createdAt.timestampValue;
const epochKey=t=>Date.parse(t)+'-'+Number((t.match(/\.(\d{1,9})Z$/)?.[1]||'').padEnd(9,'0'));
const epoch=epochKey(created), root=post+'/activity/'+epoch, votes=u=>root+'/votes/'+u.uid;
const croot=root+'/comments';
const query=(prefix,col,t,expected=200)=>req(prefix+':runQuery',{structuredQuery:{from:[{collectionId:col}],limit:20}},t,expected);
const getCounts=async()=>{const r=await req(post);return ['likes','dislikes'].map(k=>Number(r.fields[k]?.integerValue||0));};
const counters=(l,d)=>body(post,{likes:I(l),dislikes:I(d)},[],['likes','dislikes']);
async function vote(u,which,l,d,expected=200){
 return commit(u?.t,expected,body(votes(u||b),{value:S(which)},['updatedAt']),counters(l,d));
}
await query('','community_tier_lists');
await query(root,'comments');
await req(votes(b),null,b.t,404);
await req(votes(b),null,c.t,403);
const batch=await req(':batchGet',{documents:[db+votes(b)],mask:{fieldPaths:['value']}},b.t);
assert.equal(batch[0].missing,db+votes(b));
await vote(null,'like',1,0,403);
await vote(b,'unknown',1,0,403);
await vote(b,'like',9,0,403);
await commit(b.t,403,counters(1,0));
await commit(b.t,403,body(votes(b),{value:S('like')},['updatedAt']));
await vote(b,'like',1,0);
assert.deepEqual(await getCounts(),[1,0]);
await vote(b,'dislike',0,1,403);
await req(votes(b),null,c.t,403);
await req(votes(b),null,null,403);
await sleep(2050);
await vote(b,'dislike',0,1);
assert.deepEqual(await getCounts(),[0,1]);
await sleep(2050);
await vote(b,'none',0,0);
await vote(c,'like',1,0);
assert.deepEqual(await getCounts(),[1,0]);

function commentWrites(u,text,author=u.card){
 const id=crypto.randomUUID(), p=croot+'/'+id;
 return {p,writes:[
  body(p,{author:S(author),nick:S(u.nick),text:S(text)},['createdAt']),
  body('/community_tier_comment_rate/'+u.uid,{post:S(postId),epoch:S(epoch),comment:S(id)},['lastAt'])
 ]};
}
const x=commentWrites(b,'Fair list!');
await commit(null,403,...x.writes);
await commit(b.t,403,x.writes[0]);
await commit(b.t,403,...commentWrites(b,'No').writes);
await commit(b.t,403,...commentWrites(b,'Forged author',a.card).writes);
await commit(b.t,200,...x.writes);
const y=commentWrites(b,'Too soon');
await commit(b.t,403,...y.writes);
assert.equal((await query(root,'comments'))[0].document.fields.text.stringValue,'Fair list!');
await commit(c.t,403,{delete:db+x.p});
await commit(b.t,200,{delete:db+x.p});
await req(x.p,null,null,404);
const z=commentWrites(c,'Keeps on edit only');
await commit(c.t,200,...z.writes);
await commit('owner',200,body(post,{updatedAt:T('2025-01-01T00:00:00Z')},[],['updatedAt']));
await commit(a.t,403,body(post,{title:S('Spoofed count'),likes:I(99)},['updatedAt'],['title','likes']));
await commit(a.t,200,body(post,{...fields,title:S('Retitled')},['updatedAt'],Object.keys(fields)));
assert.equal((await req(post)).fields.createdAt.timestampValue,created);
assert.deepEqual(await getCounts(),[1,0]);
await req(z.p);
await commit(a.t,200,{delete:db+post});
await req(z.p,null,null,403);
await query(root,'comments',null,403);
await commit(a.t,200,body(post,fields,['createdAt','updatedAt']));
const again=await req(post);
assert.notEqual(again.fields.createdAt.timestampValue,created);
assert.deepEqual(await getCounts(),[0,0]);
await req(z.p,null,null,403);
await req(votes(c),null,c.t,403);
await query(root,'comments',null,403);
const fresh=post+'/activity/'+epochKey(again.fields.createdAt.timestampValue);
await req(fresh+'/votes/'+c.uid,null,c.t,404);
await query(fresh,'comments');
console.log('PASS public reads, protected votes, canonical counts, atomic corrections, vote cooldown, private player identification, comment ownership and rate, edit persistence, delete/recreate generation.');
