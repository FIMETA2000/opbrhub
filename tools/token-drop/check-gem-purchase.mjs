import assert from 'node:assert/strict';
import {DEFAULT_GEM_ITEM, GEM_SHOP_ITEMS, gemSpentOf, gemAvailable, planGemPurchase, createFirestoreGemSum, buyWithGems} from './gem-purchase.mjs';

const id=DEFAULT_GEM_ITEM.id;
assert.deepEqual(DEFAULT_GEM_ITEM,{id:'gem-dressrosa-tyrant',price:50,currency:'gems'});
const initialState=()=>({day:'2026-12-19',tries:[],attempts:{},lastAttempt:0,pending:{},claims:[],balances:{halloween:3},owned:[]});
const wallet=s=>({shopOwned:s.owned});
const open=initialState();
assert.equal(gemSpentOf(open),0);
assert.equal(gemAvailable(70,120),0);
assert.throws(()=>gemSpentOf({gemSpent:'30'}),/invalid/);
assert.throws(()=>gemSpentOf({gemSpent:-1}),/invalid/);
assert.throws(()=>gemSpentOf({gemSpent:Infinity}),/invalid/);
assert.throws(()=>planGemPurchase({...open,owned:{}},50),/invalid/);
assert.throws(()=>planGemPurchase(open,NaN),/invalid/);

const rejected=planGemPurchase(open,49);
assert.deepEqual(rejected,{response:{status:'insufficient',itemId:id,balances:{halloween:3},owned:[],gemSpent:0,gemAvailable:49}});
const bought=planGemPurchase(open,50,wallet);
assert.deepEqual(bought.response,{status:'purchased',itemId:id,balances:{halloween:3},owned:[id],shopOwned:[id],gemSpent:50,gemAvailable:0});
assert.equal(bought.write.gemSpent,50);
assert.equal(open.gemSpent,undefined);
assert.equal(planGemPurchase(bought.write,1000).response.status,'owned');
assert(!Object.hasOwn(planGemPurchase(bought.write,1000),'write'));
assert.equal(planGemPurchase({...open,gemSpent:50},60).response.gemAvailable,10);
assert.equal(planGemPurchase({...open,gemSpent:50},60).response.status,'insufficient');
assert.equal(planGemPurchase({...open,gemSpent:Number.MAX_SAFE_INTEGER-50},Number.MAX_SAFE_INTEGER).write.gemSpent,Number.MAX_SAFE_INTEGER);

let requested=0,auth=0, rows=[{result:{aggregateFields:{gemTotal:{integerValue:'105'}}},readTime:'2026-12-19T22:00:00Z'}];
const gemSum=createFirestoreGemSum({
 project:'opbrbase',token:async()=>{auth++;return 'player-owned-token';},
 fetcher:async(url,opts)=>{
  requested++;
  assert.equal(url,'https://firestore.googleapis.com/v1/projects/opbrbase/databases/(default)/documents/gem_accounts/Tester_01:runAggregationQuery');
  assert.equal(opts.method,'POST');
  assert.equal(opts.headers.Authorization,'Bearer player-owned-token');
  assert.equal(opts.redirect,'error');
  assert.deepEqual(JSON.parse(opts.body).structuredAggregationQuery,{
   structuredQuery:{from:[{collectionId:'rewards',allDescendants:false}]},
   aggregations:[{sum:{field:{fieldPath:'amount'}},alias:'gemTotal'}]
  });
  return Response.json(rows);
 }
});
assert.equal(await gemSum('Tester_01'),105);
assert.equal(auth,1);
assert.equal(requested,1);
await assert.rejects(gemSum('../someoneElse'),/invalid account/);
assert.equal(auth,1);
assert.equal(requested,1);
rows=[{readTime:'2026-12-19T22:00:00Z'}];assert.equal(await gemSum('Tester_01'),0);
rows=[{result:{aggregateFields:{gemTotal:{integerValue:'0'}}}}];assert.equal(await gemSum('Tester_01'),0);
for(const value of [{doubleValue:103.2},{integerValue:'9007199254740992'},{integerValue:'-1'},{integerValue:'1e4'},{integerValue:120}]){
 rows=[{result:{aggregateFields:{gemTotal:value}}}];await assert.rejects(gemSum('Tester_01'),/out of range/);
}
rows=[{result:{aggregateFields:{}}}];await assert.rejects(gemSum('Tester_01'),/out of range/);
rows={error:'malformed'};await assert.rejects(gemSum('Tester_01'),/malformed/);

function testStore(initial){
 let state=structuredClone(initial),revision=0,conflicts=0;
 return {
  get:()=>structuredClone(state),conflicts:()=>conflicts,
  async update(uid,op){
   assert.equal(uid,'Tester_01');
   for(let retry=0;retry<6;retry++){
    const version=revision,next=op(structuredClone(state));
    if(!Object.hasOwn(next,'write'))return next.response;
    await Promise.resolve();
    if(version!==revision){conflicts++;continue;}
    state=structuredClone(next.write);revision++;
    return structuredClone(next.response);
   }
   throw Error('CAS exhausted');
  }
 };
}
const store=testStore(initialState());
const spend=(opts={})=>buyWithGems({uid:'Tester_01',itemId:id,store,initialState,sumGemAwards:async()=>95,wallet,...opts});
const buyToken=()=>store.update('Tester_01',old=>({
 write:{...old,balances:{...old.balances,halloween:old.balances.halloween-1},owned:[...old.owned,'token-test-frame']},
 response:{status:'token-purchased'}
}));
const outcomes=await Promise.all([spend(),buyToken(),spend()]);
assert.deepEqual(outcomes.map(r=>r.status).sort(),['owned','purchased','token-purchased']);
assert.equal(store.get().gemSpent,50);
assert.equal(store.get().balances.halloween,2);
assert.deepEqual(store.get().owned.sort(),[id,'token-test-frame'].sort());
assert.ok(store.conflicts()>=1);
assert.equal((await spend()).gemAvailable,45);
const before=store.get();await assert.rejects(spend({itemId:'token-test-frame'}),/invalid gem purchase/);
assert.deepEqual(store.get(),before);
const empty=testStore(null);
let written=await spend({store:empty,sumGemAwards:async()=>49});assert.equal(written.status,'insufficient');assert.equal(empty.get(),null);
written=await spend({store:empty,sumGemAwards:async()=>50});assert.equal(written.status,'purchased');assert.equal(empty.get().gemSpent,50);
await assert.rejects(spend({store:empty,sumGemAwards:async()=>{throw Error('unavailable');}}),/unavailable/);
assert.equal(empty.get().gemSpent,50);
const dress='gem-dressrosa-tyrant', soul='gem-soul-king';
const newPrices=[['pixel-beach', 50], ['site-winter-aurora', 200], ['site-winter-garden', 200], ['site-copper-forge', 100], ['site-silver-mist', 300], ['site-lavender-snow', 300], ['site-gold-vault', 700], ['site-amethyst-prism', 1000], ['avatar-copper-glow', 150], ['avatar-silver-glow', 300], ['avatar-gold-glow', 700], ['avatar-obsidian-glow', 1000]];
assert.deepEqual(GEM_SHOP_ITEMS.map(x=>[x.id,x.price]),[[dress,50],[soul,50],...newPrices]);
for(const [itemId,price] of newPrices){
 const example=testStore(initialState());
 assert.equal((await spend({itemId,store:example,sumGemAwards:async()=>price-1})).status,'insufficient');
 const orders=await Promise.all([spend({itemId,store:example,sumGemAwards:async()=>price}),spend({itemId,store:example,sumGemAwards:async()=>price})]);
 assert.deepEqual(orders.map(x=>x.status).sort(),['owned','purchased']);
 assert.equal(example.get().gemSpent,price);assert.deepEqual(example.get().owned,[itemId]);
}
for(const itemId of ['fx-gem-red-haki','fx-gem-blue-waves','gem-prism-drift']){
 const retired=testStore(initialState()), before=structuredClone(retired.get());
 await assert.rejects(spend({itemId,store:retired,sumGemAwards:async()=>2000}),/invalid gem purchase/);
 assert.deepEqual(retired.get(),before);
}
for(const itemId of [dress,soul]){
 const example=testStore(initialState());
 assert.equal((await spend({itemId,store:example,sumGemAwards:async()=>49})).status,'insufficient');
 const paid=await spend({itemId,store:example,sumGemAwards:async()=>50,price:1});
 assert.equal(paid.status,'purchased');assert.equal(paid.itemId,itemId);assert.equal(paid.gemSpent,50);
 assert.equal(paid.gemAvailable,0);assert.deepEqual(paid.owned,[itemId]);
 assert.equal((await spend({itemId,store:example,sumGemAwards:async()=>200})).status,'owned');
 assert.equal(example.get().gemSpent,50);
}
const distinct=testStore(initialState());
const pair=await Promise.all([dress,soul].map(itemId=>spend({itemId,store:distinct,sumGemAwards:async()=>75})));
assert.deepEqual(pair.map(x=>x.status).sort(),['insufficient','purchased']);
assert.equal(distinct.get().gemSpent,50);assert.equal(distinct.get().owned.length,1);
assert(pair.every(x=>x.gemAvailable===25));
const enough=testStore(initialState());
const both=await Promise.all([dress,soul].map(itemId=>spend({itemId,store:enough,sumGemAwards:async()=>100})));
assert(both.every(x=>x.status==='purchased'));
assert.equal(enough.get().gemSpent,100);assert.equal(enough.get().owned.length,2);
console.log('PASS all fourteen exact prices; retired cosmetics cannot be bought, untrusted amount ignored, verified read shape, exact integer limits, atomic gem/token and distinct gem races, no overspend or duplicate debit.');
