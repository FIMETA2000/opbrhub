
import assert from 'node:assert/strict';
const auth=process.env.FIREBASE_AUTH_EMULATOR_HOST,host=process.env.FIRESTORE_EMULATOR_HOST;
assert(/^127\.0\.0\.1:\d+$/.test(auth||'')&&/^127\.0\.0\.1:\d+$/.test(host||''));
const project='demo-site-players', db='projects/'+project+'/databases/(default)/documents',base='http://'+host+'/v1/'+db;
const make=(stringValue)=>({stringValue}),flag=(booleanValue)=>({booleanValue}),num=x=>({integerValue:String(x)});
const put=(path,fields)=>({update:{name:db+'/'+path,fields}}), del=path=>({delete:db+'/'+path});
async function request(url,method,body,token,expected){
 const r=await fetch(url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});
 assert.equal(r.status,expected,await r.clone().text());return r.json();
}
const commit=(auth,writes,expected=200)=>request(base+':commit','POST',{writes},auth,expected);
const get=(path,auth,expected=200)=>request(base+'/'+path,'GET',null,auth,expected);
const q=(collection,{limit=16,slots}={},expected=200)=>request(base+':runQuery','POST',{structuredQuery:{from:[{collectionId:collection}],limit,select:{fields:[{fieldPath:'__name__'}]},...(slots?{where:{fieldFilter:{field:{fieldPath:'slot'},op:'IN',value:{arrayValue:{values:slots.map(num)}}}}}:{})}},null,expected);
async function player(name,card){
 const a=await request('http://'+auth+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=test','POST',{email:name+'@local.test',password:'Only-local-1234',returnSecureToken:true},null,200);return {...a,name,card};
}
const [a,b]=await Promise.all([player('Visible','8765bbde-411f-414f-a2e8-b0d7e7bd231f'),player('Private','6600ab99-a8d4-4357-9699-811a833addc4')]);
await commit('owner',[a,b].flatMap(p=>[
 put('player_profiles/'+p.localId,{nickname:make(p.name),avatarId:num(310)}),
 ...(p===a?[put('community_card_owners/'+p.card,{uid:make(p.localId)}),put('community_card_settings/'+p.localId,{cardId:make(p.card)}),put('community_cards/'+p.card,{nick:make(p.name),avatarId:num(310)})]:[])
]));
const list=id=>'site_public_players/'+id,pref=id=>'site_player_listing_settings/'+id,online=id=>'site_online_players/'+id;
const setting=(listed,showOnline)=>put(pref(a.card),{listed:flag(listed),showOnline:flag(showOnline)});
assert.equal((await q('site_public_players')).filter(x=>x.document).length,0);
await commit(b.idToken,[put(list(a.card),{})],403);
await commit(a.idToken,[put(list(a.card),{})],403);
await commit(a.idToken,[setting(true,true),put(list(a.card),{uid:make(a.localId)})],403);
await commit(a.idToken,[setting(true,true),put(list(a.card),{showOnline:flag(true)})]);
await get(pref(a.card),a.idToken);
await get(pref(a.card),b.idToken,403);
await get(pref(a.card),null,403);
const dirs=(await q('site_public_players')).filter(x=>x.document);
assert.deepEqual(dirs.map(x=>x.document.name.split('/').at(-1)),[a.card]);
assert.deepEqual((await get(list(a.card),null)).fields,{showOnline:flag(true)});
await q('site_public_players',{limit:17},403);
const slot=Math.floor(Date.now()/120000);
await commit(b.idToken,[put(online(a.card),{slot:num(slot)})],403);
await commit(a.idToken,[put(online(a.card),{slot:num(slot),seenAt:{timestampValue:new Date().toISOString()}})],403);
await commit(a.idToken,[put(online(a.card),{slot:num(slot+4)})],403);
await commit(a.idToken,[put(online(a.card),{slot:num(slot)})]);
await commit(a.idToken,[put(online(a.card),{slot:num(slot)})],403);
const current=(await q('site_online_players',{slots:[slot,slot-1]})).filter(x=>x.document);
assert.deepEqual(current.map(x=>x.document.name.split('/').at(-1)),[a.card]);
const fields=(await get(online(a.card),null)).fields;
assert.deepEqual(Object.keys(fields),['slot']);
await q('site_online_players',{},403);
await q('site_online_players',{slots:[slot-4]},403);
await commit('owner',[put(online(b.card),{slot:num(slot-4)})]);
await get(online(b.card),null,403);
await commit(a.idToken,[setting(true,false)],403);
await commit(a.idToken,[setting(true,false),put(list(a.card),{showOnline:flag(false)}),del(online(a.card))]);
await commit(a.idToken,[put(online(a.card),{slot:num(slot)})],403);
await commit(a.idToken,[setting(false,false),del(list(a.card)),del(online(a.card))]);
assert.equal((await q('site_public_players')).filter(x=>x.document).length,0);
await commit(b.idToken,[
 put('community_card_settings/'+b.localId,{cardId:make(b.card)}),
 put('community_card_owners/'+b.card,{uid:make(b.localId)}),
 put('community_cards/'+b.card,{nick:make(b.name),avatarId:num(310)}),
 put(list(b.card),{showOnline:flag(true)})
]);
assert.deepEqual((await get(list(b.card),null)).fields,{showOnline:flag(true)});
await commit(b.idToken,[put(list(b.card),{showOnline:flag(false)})],403);
await commit(b.idToken,[put(online(b.card),{slot:num(slot)})]);
const matched=await q('site_online_players',{slots:[slot,slot-1]});
assert.deepEqual(matched.filter(x=>x.document).map(x=>x.document.name.split('/').at(-1)),[b.card]);
await commit(b.idToken,[del(online(b.card))]);
await get(online(b.card),null,403);
console.log('PASS automatic online for a first public card, bounded status query, logout delete, explicit opt-out preserved');
console.log('PASS guest directory, private preferences, strict fields, own write, guest listing with read bound, two current coarse slots, expired denial, immediate opt-out');
