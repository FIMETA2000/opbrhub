import assert from 'node:assert/strict';
import {createTokenService, compileRoster, createHttpHandler, RequestError, PLACEMENTS, POLICY, TOKEN_SHOP_ITEMS, stateDefault, wallet as projectWallet} from './core.mjs';
import {buyWithGems,createFirestoreGemSum} from './gem-purchase.mjs';
import {decodeShopPrice,firestoreShopPrice} from './price-config.mjs';
import {firebasePlayerAuth, firestoreTokenStore} from './firebase.mjs';

class MemoryCAS {
 constructor(){this.value=new Map();this.conflicts=0;}
 async read(uid){return structuredClone(this.value.get(uid)?.data||null);}
 async update(uid,fn){
  for(let pass=0;pass<10;pass++){
   const before=this.value.get(uid), out=fn(structuredClone(before?.data||null));
   if(!out.write)return out.response;
   await Promise.resolve();
   if(before!==this.value.get(uid)){this.conflicts++;continue;}
   this.value.set(uid,{data:structuredClone(out.write)});return out.response;
  }
  throw Error('test storage stuck');
 }
}
const original=Date.parse('2026-12-19T13:20:00Z');
let tick=original, counter=0, choices=[];
const n=()=>String(++counter).padStart(64,'0');
const select=k=>{choices.push(k);return k===20?0:k-1;};
const roster=compileRoster({'12':['navy','new-world','new-world'],'13':['navy'],'14':['captain','navy']});
assert.throws(()=>compileRoster({'12':['../bad']}));
assert.throws(()=>compileRoster({'all':['navy']}));
const store=new MemoryCAS(), service=createTokenService({store,roster,clock:()=>tick,roll:select,challenge:n});
assert.deepEqual(await service.balance('tester'),{balances:{},owned:[],shopOwned:[],gemSpent:0});
const won=await service.start('tester',{characterId:12});
assert.equal(won.status,'found');assert.equal(won.token,'new-world');assert.equal(won.placement,PLACEMENTS.at(-1));
assert.deepEqual(choices,[20,2,PLACEMENTS.length],'one combined lottery with conditional type + placement picks');
assert.deepEqual(await service.start('tester',{characterId:'12'}),won,'repeat pending start restores same challenge');
assert.deepEqual(await service.restore('tester',{characterId:12}),won);
assert.deepEqual(await service.restore('different',{characterId:12}),{status:'none'});
assert.equal((await service.start('tester',{characterId:13})).status,'cooldown');
tick+=POLICY.attemptMs;
const another=await service.start('tester',{characterId:13});
assert.equal(another.status,'found','active rewards in one character do not block another');
assert.deepEqual(await service.restore('tester',{characterId:12}),won);
assert.deepEqual(await service.restore('tester',{characterId:13}),another);
assert.equal((await service.claim('tester',{...won,placement:'skills'})).status,'invalid_claim');
assert.equal((await service.claim('tester',{...won,characterId:13})).status,'invalid_claim');
assert.equal((await service.claim('different',won)).status,'invalid_claim');
const all=await Promise.all(Array.from({length:12},()=>service.claim('tester',won)));
assert(all.every(x=>x.status==='claimed'&&x.balances['new-world']===1));
assert(store.conflicts>=1);
assert.deepEqual(await service.balance('tester'),{balances:{'new-world':1},owned:[],shopOwned:[],gemSpent:0});
assert.deepEqual(await service.restore('tester',{characterId:12}),{status:'none'});
assert.deepEqual(await service.restore('tester',{characterId:13}),another);
assert.equal((await service.start('tester',{characterId:12})).reason,'character_daily');
tick=Date.parse('2026-12-20T00:00:00Z');
assert.equal((await service.start('tester',{characterId:12})).retryAt,'2026-12-22T13:20:00.000Z','UTC renewal of global budget does not unlock this character');
assert.deepEqual(await service.start('tester',{characterId:13}),another,'same pending until it is claimed or expires');
tick=Date.parse(another.expiresAt);
assert.equal((await service.claim('tester',another)).status,'expired');
assert.deepEqual(await service.restore('tester',{characterId:13}),{status:'none'});
assert.deepEqual(await service.balance('tester'),{balances:{'new-world':1},owned:[],shopOwned:[],gemSpent:0},'expired challenge never credits');
assert.equal((await service.start('tester',{characterId:13})).status,'found','character can reroll at exactly 72 hours');
assert.equal((await service.claim('tester',won)).balances['new-world'],1,'old valid claim retry remains idempotent');

const wide=compileRoster(Object.fromEntries(Array.from({length:31},(_,i)=>[i+1,['navy']])));
let count=0;tick=original;
const miss=createTokenService({store:new MemoryCAS(),roster:wide,clock:()=>tick,roll:k=>{assert.equal(k,20);count++;return 3;},challenge:n});
for(let i=1;i<=30;i++){
 assert.equal((await miss.start('daily',{characterId:i})).status,'miss');
 tick+=POLICY.attemptMs+1;
}
assert.equal((await miss.start('daily',{characterId:31})).reason,'account_daily');
assert.equal((await miss.start('daily',{characterId:1})).reason,'character_daily');
assert.equal(count,30);
tick=Date.parse('2026-12-20T00:00:00Z');
assert.equal((await miss.start('daily',{characterId:31})).status,'miss','global budget resets on UTC midnight');
assert.equal((await miss.start('daily',{characterId:1})).reason,'character_daily');
assert.equal(count,31);
const storageBound=compileRoster(Object.fromEntries(Array.from({length:120},(_,i)=>[i+1,['z'.repeat(32)]])));
const capStore=new MemoryCAS(), capService=createTokenService({store:capStore,roster:storageBound,clock:()=>tick,roll:()=>0,challenge:n});
for(let day=19;day<=22;day++){
 tick=Date.parse('2026-12-'+day+'T'+(day===19?'23:00':'00:00')+':00Z');
 for(let i=1;i<=30;i++){
  assert.equal((await capService.start('cap',{characterId:(day-19)*30+i})).status,'found');
  tick+=POLICY.attemptMs;
 }
}
const cap=await capStore.read('cap');
assert.equal(Object.keys(cap.pending).length,120);
assert(Buffer.byteLength(JSON.stringify(cap))<=32768,'worst-case account fits existing Firestore rule size');

const collision=createTokenService({store:new MemoryCAS(),roster,clock:()=>tick,roll:select,challenge:n});
const found=await Promise.all(Array.from({length:8},()=>collision.start('concurrent',{characterId:12})));
assert(found.every(x=>x.status==='found'&&x.challenge===found[0].challenge),'temporary concurrent draws cannot replace accepted draw');

const ORIGIN='https://opbrbase.web.app', mockToken='not-a-jwt-but-test-token';
const url='https://local.example';
const handler=createHttpHandler({service,origins:[ORIGIN],authenticate:async token=>{
 if(token!==mockToken)throw new RequestError(401,'AUTH_REQUIRED');return 'tester';
}});
const http=(resource,{origin=ORIGIN,method='GET',data,auth=mockToken}={})=>handler(new Request(url+resource,{method,
 headers:{Origin:origin,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})}));
assert.equal((await http('/balance',{origin:'https://other.example'})).status,403);
assert.equal((await http('/balance',{auth:null})).status,401);
assert.equal((await http('/restore?characterId=12',{auth:null})).status,401);
assert.equal((await http('/restore')).status,400);
assert.equal((await http('/restore?characterId=999')).status,404);
assert.deepEqual(await (await http('/restore?characterId=12')).json(),{status:'none'});
tick=Date.parse(another.expiresAt)+1000;
assert.equal((await (await http('/restore?characterId=13')).json()).status,'found');
assert.equal((await http('/restore?characterId=13')).headers.get('Cache-Control'),'no-store');

assert.equal((await http('/start',{method:'OPTIONS'})).status,204);
assert.equal((await http('/start')).status,405);
assert.equal((await http('/balance')).headers.get('Cache-Control'),'no-store');
assert.equal((await http('/start',{method:'POST',data:{characterId:12,extra:'x'.repeat(1024)}})).status,413);
assert.equal((await http('/start',{method:'POST',data:{characterId:'bad'}})).status,400);
assert.equal((await http('/claim',{method:'POST',data:{characterId:12,placement:'skills',challenge:'deterministic'}})).status,400);
assert.deepEqual(await (await http('/balance')).json(),{balances:{'new-world':1},owned:[],shopOwned:[],gemSpent:0});

// Legacy states have no owned array. First purchase initializes it on the same debit.
const [first,second,third]=TOKEN_SHOP_ITEMS;
await store.update('shopper',()=>({write:{balances:{halloween:2,navy:3}}}));
assert.deepEqual(await service.balance('shopper'),{balances:{halloween:2,navy:3},owned:[],shopOwned:[],gemSpent:0});
await assert.rejects(service.buy('shopper',{itemId:'not-for-sale'}),e=>e.status===400);
await assert.rejects(service.buy('shopper',{itemId:'gem-dressrosa-tyrant'}),e=>e.status===503);
await assert.rejects(service.buy(null,{itemId:first}),e=>e.status===401);
const copies=await Promise.all(Array.from({length:8},()=>service.buy('shopper',{itemId:first})));
assert.equal(copies.filter(v=>v.status==='purchased').length,1);
assert.equal(copies.filter(v=>v.status==='owned').length,7);
assert(copies.every(v=>v.balances.halloween===1&&v.owned.includes(first)));
const other=await Promise.all([second,third].map(itemId=>service.buy('shopper',{itemId})));
assert.deepEqual(other.map(v=>v.status).sort(),['insufficient','purchased']);
assert.deepEqual((await service.balance('shopper')).balances,{navy:3});
assert.equal((await service.balance('shopper')).owned.length,2);
assert.deepEqual(await service.buy('different',{itemId:first}),{status:'insufficient',itemId:first,balances:{},owned:[],shopOwned:[]});
assert.equal((await http('/buy',{method:'POST',auth:null,data:{itemId:first}})).status,401);
assert.equal((await http('/buy',{method:'POST',data:{itemId:'unknown'}})).status,400);
assert.equal((await http('/buy')).status,405);
assert.deepEqual(await (await http('/buy',{method:'POST',data:{itemId:first}})).json(),
 {status:'insufficient',itemId:first,balances:{'new-world':1},owned:[],shopOwned:[]});

const festive='new-year-festive-castle', snowbound='new-year-snowbound-castle';
await store.update('winter',()=>({write:{balances:{'new-year':4,halloween:10}}}));
assert.equal((await service.buy('winter',{itemId:festive,price:1,currency:'halloween'})).status,'insufficient');
assert.deepEqual((await service.balance('winter')).balances,{'new-year':4,halloween:10});
await store.update('winter',s=>({write:{...s,balances:{...s.balances,'new-year':6}}}));
const boughtFestive=await service.buy('winter',{itemId:festive});
assert.equal(boughtFestive.status,'purchased');
assert.deepEqual(boughtFestive.balances,{'new-year':1,halloween:10});
assert.equal((await service.buy('winter',{itemId:festive})).status,'owned');
const boughtSnowbound=await service.buy('winter',{itemId:snowbound});
assert.equal(boughtSnowbound.status,'purchased');
assert.deepEqual(boughtSnowbound.balances,{halloween:10});
assert.deepEqual(boughtSnowbound.shopOwned,[festive,snowbound]);
assert.equal((await service.buy('different',{itemId:snowbound})).status,'insufficient');
const pirateIds=['pirates-sunflower-field','pirates-drum-island','pirates-coral-reef','pirates-bubble-grove','pirates-colosseum'];
await store.update('pirateShop',()=>({write:{balances:{pirates:4,'new-year':10,halloween:10}}}));
const pirateBuys=await Promise.all(pirateIds.map(itemId=>service.buy('pirateShop',{itemId})));
assert.equal(pirateBuys.filter(v=>v.status==='purchased').length,4);
assert.equal(pirateBuys.filter(v=>v.status==='insufficient').length,1);
const missed=pirateBuys.find(v=>v.status==='insufficient').itemId;
assert.deepEqual((await service.balance('pirateShop')).balances,{'new-year':10,halloween:10});
assert.equal((await service.buy('pirateShop',{itemId:missed})).status,'insufficient');
assert.equal((await service.buy('pirateShop',{itemId:pirateBuys.find(v=>v.status==='purchased').itemId})).status,'owned');
await store.update('pirateShop',s=>({write:{...s,balances:{...s.balances,pirates:1}}}));
assert.deepEqual((await service.buy('pirateShop',{itemId:missed})).balances,{'new-year':10,halloween:10});
assert.deepEqual((await service.balance('pirateShop')).shopOwned.sort(),pirateIds.sort());
await store.update('merryShop',()=>({write:{balances:{pirates:2,halloween:3,'new-year':4}}}));
assert.equal((await service.buy('merryShop',{itemId:'strawhat-going-merry'})).status,'insufficient');
await store.update('merryShop',s=>({write:{...s,balances:{...s.balances,strawhat:1}}}));
const merry=await service.buy('merryShop',{itemId:'strawhat-going-merry'});
assert.equal(merry.status,'purchased');
assert.deepEqual(merry.shopOwned,['strawhat-going-merry']);
assert.deepEqual(merry.balances,{pirates:2,halloween:3,'new-year':4});
assert.equal((await service.buy('merryShop',{itemId:'strawhat-going-merry'})).status,'owned');
await store.update('blackbeardShop',()=>({write:{balances:{pirates:2,blackbeard:1}}}));
assert.equal((await service.buy('blackbeardShop',{itemId:'blackbeard-hachinosu'})).status,'insufficient');
await store.update('blackbeardShop',s=>({write:{...s,balances:{...s.balances,blackbeard:3}}}));
const hachinosu=await service.buy('blackbeardShop',{itemId:'blackbeard-hachinosu'});
assert.equal(hachinosu.status,'purchased');
assert.deepEqual(hachinosu.shopOwned,['blackbeard-hachinosu']);
assert.deepEqual(hachinosu.balances,{pirates:2,blackbeard:1});
await store.update('eggheadShop',()=>({write:{balances:{blackbeard:2}}}));
assert.equal((await service.buy('eggheadShop',{itemId:'egghead-future-island'})).status,'insufficient');
await store.update('eggheadShop',s=>({write:{...s,balances:{...s.balances,egghead:1}}}));
const egghead=await service.buy('eggheadShop',{itemId:'egghead-future-island'});
assert.equal(egghead.status,'purchased');
assert.deepEqual(egghead.shopOwned,['egghead-future-island']);
assert.deepEqual(egghead.balances,{blackbeard:2});
for(const [currency, ids] of [
 ['halloween',['fx-halloween-pumpkins','fx-halloween-bats']],
 ['new-year',['fx-new-year-garlands','fx-new-year-ornaments']]
]){
 const uid='fx-'+currency;
 await store.update(uid,()=>({write:{balances:{[currency]:2,pirates:12}}}));
 assert.equal((await service.buy(uid,{itemId:ids[0],price:1,currency:'pirates'})).status,'insufficient');
 await store.update(uid,s=>({write:{...s,balances:{...s.balances,[currency]:3}}}));
 const race=await Promise.all(ids.map(itemId=>service.buy(uid,{itemId})));
 assert.deepEqual(race.map(v=>v.status).sort(),['insufficient','purchased']);
 const first=race.find(v=>v.status==='purchased');
 assert.equal((await service.buy(uid,{itemId:first.itemId})).status,'owned');
 assert.deepEqual((await service.balance(uid)).balances,{pirates:12});
 await store.update(uid,s=>({write:{...s,balances:{...s.balances,[currency]:5}}}));
 assert.deepEqual((await service.buy(uid,{itemId:ids.find(v=>v!==first.itemId)})).balances,{[currency]:2,pirates:12});
}
const testSku=TOKEN_SHOP_ITEMS[0], fixed=decodeShopPrice({basePrice:{integerValue:'6'},salePrice:{integerValue:'4'}});
assert.deepEqual(fixed,{basePrice:6,salePrice:4});
for(const v of [{},{basePrice:{integerValue:'0'}},{basePrice:{integerValue:'100001'}},
 {basePrice:{doubleValue:6}},{basePrice:{integerValue:'6'},salePrice:{integerValue:'6'}},
 {basePrice:{integerValue:'6'},currency:{stringValue:'pirates'}}])assert.throws(()=>decodeShopPrice(v));
const expires='2027-01-10T22:00:00.000Z', expiresAt=Date.parse(expires);
const priced=(date=expires)=>({basePrice:{integerValue:'6'},salePrice:{integerValue:'4'},saleEndsAt:{timestampValue:date}});
assert.deepEqual(decodeShopPrice(priced()),{basePrice:6,salePrice:4,saleEndsAt:expiresAt});
assert.deepEqual(decodeShopPrice({basePrice:{integerValue:'6'}}),{basePrice:6});
for(const bad of ['2027-02-30T22:00:00.000Z','tomorrow','2027-07-01T22:00:00'])assert.throws(()=>decodeShopPrice(priced(bad)));
assert.throws(()=>decodeShopPrice({basePrice:{integerValue:'6'},saleEndsAt:{timestampValue:expires}}));
let config=fixed, hooked, shopNow=expiresAt-1, expireInsideGem=false, expireInsideToken=false;
const trackedStore={read:uid=>store.read(uid),update:(uid,fn)=>store.update(uid,s=>{if(expireInsideToken)shopNow=expiresAt;return fn(s);})};
const priceService=createTokenService({store:trackedStore,roster,clock:()=>shopNow,readPrice:async()=>config,buyGem:async(uid,itemId,ctx)=>{if(expireInsideGem)shopNow=expiresAt;ctx.validateQuote();hooked=ctx.trustedPrice;return {status:'owned'};}});
const buyAt=(expectedPrice,itemId=testSku)=>priceService.buy('priceTester',{itemId,expectedPrice});
await store.update('priceTester',()=>({write:{balances:{halloween:10}}}));
for(const stale of [undefined,1,5])await assert.rejects(buyAt(stale),e=>e.status===409&&e.payload.price===4);
assert.deepEqual((await priceService.balance('priceTester')).balances,{halloween:10});
assert.deepEqual((await buyAt(4)).balances,{halloween:6});
assert.equal((await buyAt(4)).status,'owned');
await buyAt(4,'site-silver-mist');
assert.equal(hooked,4,'gem handler receives exact validated override, not client input');
config=decodeShopPrice(priced());
await buyAt(4,'site-silver-mist');assert.equal(hooked,4);
for(const at of [expiresAt,expiresAt+1]){
 shopNow=at;
 for(const sku of [testSku,'site-silver-mist'])await assert.rejects(buyAt(4,sku),e=>e.status===409&&e.payload.price===6);
 assert.deepEqual((await priceService.balance('priceTester')).balances,{halloween:6});
}
await buyAt(6,'site-silver-mist');assert.equal(hooked,6);
shopNow=expiresAt-1;expireInsideGem=true;
await assert.rejects(buyAt(4,'site-silver-mist'),e=>e.status===409&&e.payload.price===6);
expireInsideGem=false;shopNow=expiresAt-1;expireInsideToken=true;
await assert.rejects(buyAt(4),e=>e.status===409&&e.payload.price===6);
expireInsideToken=false;assert.deepEqual((await priceService.balance('priceTester')).balances,{halloween:6});
config=null;
await assert.rejects(buyAt(4),e=>e.status===409&&e.payload.price===1);
assert.equal((await buyAt(1)).status,'owned');
const priceHttp=createHttpHandler({service:priceService,origins:[ORIGIN],authenticate:async()=> 'priceTester'});
const priceCall=async expectedPrice=>priceHttp(new Request(url+'/buy',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json',Authorization:'Bearer '+mockToken},body:JSON.stringify({itemId:testSku,expectedPrice})}));
const mismatch=await priceCall(5);
assert.equal(mismatch.status,409);
assert.deepEqual(await mismatch.json(),{status:'price_changed',itemId:testSku,price:1,currency:'halloween'});
const reader=firestoreShopPrice({project:'opbrbase',fetcher:async()=>Response.json({error:{status:'PERMISSION_DENIED'}},{status:403})});
await assert.rejects(reader(testSku),/unavailable/);
let lookedUp=0;
const project='opbrbase';
const toJwt=(sub,aud=project,provider='password')=>['a',Buffer.from(JSON.stringify({aud,iss:'https://securetoken.google.com/'+aud,sub,firebase:{sign_in_provider:provider}})).toString('base64url'),'c'].join('.');
const check=firebasePlayerAuth({project,apiKey:'fixture',authBase:'http://localhost',fetcher:async(url,options)=>{
 lookedUp++;assert.equal(JSON.parse(options.body).idToken,toJwt('alice'));return Response.json({users:[{localId:'alice'}]});
}});
await assert.rejects(check(toJwt('alice','other-project')),e=>e.status===401);
await assert.rejects(check(toJwt('alice',project,'anonymous')),e=>e.status===401);
assert.equal(lookedUp,0,'foreign or anonymous claims rejected before any service read');
assert.equal(await check(toJwt('alice')),'alice');
assert.equal(lookedUp,1,'same-project claim still requires authoritative token validation');

console.log('PASS exact odds, per-account/character limits, UTC reset, challenge expiry, idempotency, concurrent state and shop checkout, protected HTTP/auth');


const pixelWinter=['gift-square','frozen-rink','lantern-woods','polar-express'];
const winterTokenThemes=['site-winter-alpine','site-winter-harbor'];
const pixelHalloween=['mansion-courtyard','pumpkin-harvest','ghost-galleon','witchwood-trail'];
for(const [type,slugs,other] of [['new-year',pixelWinter,'halloween'],['halloween',pixelHalloween,'new-year']]){
 for(const slug of slugs){
  const itemId='pixel-'+slug, fixture=new MemoryCAS(), uid='pixel-player';
  const checkout=createTokenService({store:fixture,roster});
  assert(TOKEN_SHOP_ITEMS.includes(itemId));
  await fixture.update(uid,()=>({write:{...stateDefault(),balances:{[type]:19,[other]:100}},response:null}));
  assert.equal((await checkout.buy(uid,{itemId,expectedPrice:20})).status,'insufficient');
  await fixture.update(uid,()=>({write:{...stateDefault(),balances:{[type]:20,[other]:100}},response:null}));
  const buy=()=>checkout.buy(uid,{itemId,expectedPrice:20});
  const orders=await Promise.all([buy(),buy()]);
  assert.deepEqual(orders.map(row=>row.status).sort(),['owned','purchased']);
  const result=await checkout.balance(uid);
  assert.deepEqual(result.balances,{[other]:100});
  assert.deepEqual(result.owned,[itemId]);
 }
}
for(const itemId of winterTokenThemes){
 const fixture=new MemoryCAS(),uid='winter-player';
 await fixture.update(uid,()=>({write:{...stateDefault(),balances:{'new-year':20,halloween:40}}}));
 const service=createTokenService({store:fixture,roster});
 const orders=await Promise.all([service.buy(uid,{itemId,expectedPrice:20}),service.buy(uid,{itemId,expectedPrice:20})]);
 assert.deepEqual(orders.map(x=>x.status).sort(),['owned','purchased']);
 assert.deepEqual((await service.balance(uid)).balances,{halloween:40});
}
console.log('PASS both Pixel Winter token-theme purchases charge 20 New Year tokens once.');
console.log('PASS all eight pixel-token SKU charges, exact currencies, insufficient balance and replay protection.');

if(!process.argv.includes('--emulator'))process.exit();
const demo='demo-token-drop';
const authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST, firestoreHost=process.env.FIRESTORE_EMULATOR_HOST;
if(!/^127\.0\.0\.1:\d+$/.test(authHost||'')||!/^127\.0\.0\.1:\d+$/.test(firestoreHost||''))throw Error('Only the loopback demo emulator is supported');
const registerEmulated=async email=>{
 const r=await fetch('http://'+authHost+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key',{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'LocalEmulatorOnly-1234',returnSecureToken:true})});
 if(!r.ok)throw Error('Emulated Auth setup failed');
 return r.json();
};
const [writer,player]=await Promise.all([registerEmulated('writer@local.test'),registerEmulated('player@local.test')]);
const dbase='projects/'+demo+'/databases/(default)/documents';
const endpoint='http://'+firestoreHost+'/v1/'+dbase;
const setRole=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[{
 update:{name:dbase+'/token_runtime/writer',fields:{uid:{stringValue:writer.localId}}}
}]})});
assert(setRole.ok,'emulator-only admin fixture creates narrow worker role');
const realStore=firestoreTokenStore({project:demo,token:async()=>writer.idToken,firestoreBase:'http://'+firestoreHost});
const publicStore=firestoreTokenStore({project:demo,token:async()=>player.idToken,firestoreBase:'http://'+firestoreHost});
await assert.rejects(publicStore.read(player.localId),/read failed/);
const protectedService=createTokenService({store:realStore,roster,clock:()=>tick,roll:select,challenge:n});
const pending=await protectedService.start(player.localId,{characterId:12});
assert.equal(pending.status,'found');
assert.deepEqual(await protectedService.restore(player.localId,{characterId:12}),pending);
const persisted=await Promise.all(Array.from({length:6},()=>protectedService.claim(player.localId,pending)));
assert(persisted.every(v=>v.status==='claimed'&&v.balances['new-world']===1));
await assert.rejects(publicStore.read(player.localId),/read failed/);
const forged=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer '+player.idToken,'Content-Type':'application/json'},body:JSON.stringify({writes:[{
 update:{name:dbase+'/token_drop_accounts/'+player.localId,fields:{state:{stringValue:'{"balances":{"new-world":1000}}'}}}
}]})});
assert.equal(forged.status,403);
assert.deepEqual(await protectedService.balance(player.localId),{balances:{'new-world':1},owned:[],shopOwned:[],gemSpent:0});
// Seed an earned-token fixture using the narrow trusted role, then race real debits.
await realStore.update(player.localId,prior=>({write:{...prior,balances:{...prior.balances,halloween:2}}}));
const same=await Promise.all([first,first].map(itemId=>protectedService.buy(player.localId,{itemId})));
const purchases=[...same,...await Promise.all([second,third].map(itemId=>protectedService.buy(player.localId,{itemId})))];
assert.equal(purchases.filter(v=>v.status==='purchased').length,2);
assert.equal(purchases.filter(v=>v.status==='insufficient').length,1);
assert.equal(purchases.filter(v=>v.status==='owned').length,1);
const wallet=await protectedService.balance(player.localId);
assert.equal(wallet.owned.length,2); assert.deepEqual(wallet.balances,{'new-world':1});
const stateUrl=endpoint+'/token_drop_accounts/'+player.localId;
const fixture=await fetch(stateUrl,{headers:{Authorization:'Bearer '+writer.idToken}});
assert(fixture.ok);
assert.deepEqual((await fixture.json()).fields.shopOwned.arrayValue.values.map(v=>v.stringValue),wallet.owned);
const denied=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer '+player.idToken,'Content-Type':'application/json'},body:JSON.stringify({writes:[{
 update:{name:dbase+'/token_drop_accounts/'+player.localId,fields:{
  state:{stringValue:'{}'},shopOwned:{arrayValue:{values:[{stringValue:first}]}}
 }}
}]})});
assert.equal(denied.status,403,'ordinary Firebase users cannot forge profile ownership');
const fakeAwards=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[{
 update:{name:dbase+'/gem_accounts/'+player.localId+'/rewards/emulator-test-only',fields:{amount:{integerValue:'75'}}}
}]})});
assert(fakeAwards.ok,'emulator-only earned gems fixture');
const gemService=createTokenService({store:realStore,roster,buyGem:(uid,itemId,{playerToken})=>buyWithGems({
 uid,itemId,store:realStore,initialState:stateDefault,wallet:projectWallet,
 sumGemAwards:createFirestoreGemSum({project:demo,firestoreBase:'http://'+firestoreHost,token:async()=>playerToken})
})});
const demoHandler=createHttpHandler({service:gemService,origins:[ORIGIN],authenticate:async token=>{
 if(token!==player.idToken)throw new RequestError(401,'AUTH_REQUIRED');
 return player.localId;
}});
const buyGem=async itemId=>{
 const r=await demoHandler(new Request(url+'/buy',{method:'POST',headers:{Origin:ORIGIN,Authorization:'Bearer '+player.idToken,'Content-Type':'application/json'},body:JSON.stringify({itemId})}));
 assert.equal(r.status,200);return r.json();
};
await assert.rejects(gemService.buy(player.localId,{itemId:'gem-prism-drift'}),e=>e.status===400);
const gemRace=await Promise.all(['gem-soul-king','gem-dressrosa-tyrant'].map(buyGem));
assert.deepEqual(gemRace.map(x=>x.status).sort(),['insufficient','purchased']);
const winner=gemRace.find(x=>x.status==='purchased'), projected=await gemService.balance(player.localId);
assert.equal(winner.gemSpent,50);
assert.equal(projected.gemSpent,winner.gemSpent);
assert.deepEqual(projected.shopOwned,winner.shopOwned);
assert.equal((await buyGem(winner.itemId)).status,'owned');
assert.deepEqual(await gemService.balance(player.localId),projected);
const lavender='site-lavender-snow';
assert.equal((await buyGem(lavender)).status,'insufficient');
const seedLavender=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:dbase+'/gem_accounts/'+player.localId+'/rewards/emulator-lavender-fixture',fields:{amount:{integerValue:'275'}}}}]})});
assert(seedLavender.ok);
const lavenderRace=await Promise.all([buyGem(lavender),buyGem(lavender)]);
assert.deepEqual(lavenderRace.map(v=>v.status).sort(),['owned','purchased']);
const lavenderWallet=await gemService.balance(player.localId);
assert.equal(lavenderWallet.gemSpent,350);
assert.equal(lavenderWallet.shopOwned.filter(s=>s===lavender).length,1);
await realStore.update(player.localId,prior=>({write:{...prior,balances:{...prior.balances,'new-year':80,halloween:80}}}));
for(const [type,covers] of [['new-year',pixelWinter],['halloween',pixelHalloween]]){
 for(const cover of covers)assert.equal((await protectedService.buy(player.localId,{itemId:'pixel-'+cover,expectedPrice:20})).status,'purchased');
 assert.equal((await protectedService.balance(player.localId)).balances[type]??0,0);
}
const seedBeach=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:dbase+'/gem_accounts/'+player.localId+'/rewards/emulator-beach-fixture',fields:{amount:{integerValue:'50'}}}}]})});
assert(seedBeach.ok);
assert.equal((await buyGem('pixel-beach')).status,'purchased');
assert.equal((await buyGem('pixel-beach')).status,'owned');
assert.equal((await gemService.balance(player.localId)).gemSpent,400);
await realStore.update(player.localId,prior=>({write:{...prior,balances:{...prior.balances,'new-year':40}}}));
for(const itemId of winterTokenThemes)assert.equal((await protectedService.buy(player.localId,{itemId,expectedPrice:20})).status,'purchased');
const seedWinter=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:dbase+'/gem_accounts/'+player.localId+'/rewards/emulator-winter-fixture',fields:{amount:{integerValue:'400'}}}}]})});
assert(seedWinter.ok);
for(const itemId of ['site-winter-aurora','site-winter-garden'])assert.equal((await buyGem(itemId)).status,'purchased');
assert.equal((await gemService.balance(player.localId)).gemSpent,800);
console.log('PASS four site themes persist after real Firestore emulator transactions.');
console.log('PASS all nine pixel covers persist in the scoped Firestore ledger.');
console.log('PASS scoped Writer Firebase Rules and Firestore REST CAS with real Auth/Firestore emulator transactions');

const pDoc='shop_price_config/'+testSku;
const writePrice=(token,fields,path=pDoc)=>fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({writes:[{update:{name:dbase+'/'+path,fields}}]})});
const siteAdmin=await registerEmulated('stage-admin@local.test');
const seedAdmin=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[
 {update:{name:dbase+'/player_profiles/'+siteAdmin.localId,fields:{nickname:{stringValue:'PriceAdmin'}}}},
 {update:{name:dbase+'/site_roles/'+siteAdmin.localId,fields:{owner:{booleanValue:true}}}}
]})});
assert(seedAdmin.ok);
const liveReader=firestoreShopPrice({project:demo,firestoreBase:'http://'+firestoreHost});
assert.equal(await liveReader(testSku),null);
const futureSaleEnd=new Date(Date.now()+5*60*1000).toISOString();
const cut={basePrice:{integerValue:'8'},salePrice:{integerValue:'5'},saleEndsAt:{timestampValue:futureSaleEnd}};
assert.equal((await writePrice(siteAdmin.idToken,{basePrice:cut.basePrice,salePrice:cut.salePrice})).status,403);
assert.equal((await writePrice(siteAdmin.idToken,{basePrice:cut.basePrice,saleEndsAt:cut.saleEndsAt})).status,403);
assert.equal((await writePrice(siteAdmin.idToken,{...cut,saleEndsAt:{stringValue:futureSaleEnd}})).status,403);
assert.equal((await writePrice(siteAdmin.idToken,{...cut,saleEndsAt:{timestampValue:new Date(Date.now()-60000).toISOString()}})).status,403);
assert.equal((await writePrice(siteAdmin.idToken,{basePrice:cut.basePrice})).status,200);
assert.deepEqual(await liveReader(testSku),{basePrice:8});
assert.equal((await writePrice(player.idToken,cut)).status,403);
assert.equal((await writePrice(writer.idToken,cut)).status,403);
assert.equal((await writePrice(siteAdmin.idToken,{basePrice:{integerValue:'8'},salePrice:{integerValue:'8'}})).status,403);
assert.equal((await writePrice(siteAdmin.idToken,cut,'shop_price_config/unused-showcase')).status,403);
assert.equal((await writePrice(siteAdmin.idToken,cut)).status,200);
assert.deepEqual(await liveReader(testSku),{basePrice:8,salePrice:5,saleEndsAt:Date.parse(futureSaleEnd)});
const clearance=await fetch(endpoint+':commit',{method:'POST',headers:{Authorization:'Bearer '+siteAdmin.idToken,'Content-Type':'application/json'},body:JSON.stringify({writes:[{delete:dbase+'/'+pDoc}]})});
assert.equal(clearance.status,200);
assert.equal(await liveReader(testSku),null);
console.log('PASS public price read and exact allowlisted owner-only write/delete through emulator');
