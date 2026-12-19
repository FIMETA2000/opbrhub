import assert from 'node:assert/strict';
import {GEM_PRISM_ITEM, GEM_SHOP_ITEMS, gemSpentOf, gemAvailable, planGemPurchase, createFirestoreGemSum, buyWithGems} from './gem-purchase.mjs';

const id=GEM_PRISM_ITEM.id;
assert.deepEqual(GEM_PRISM_ITEM,{id:'gem-prism-drift',price:90,currency:'gems'});
const initialState=()=>({day:'2026-12-19',tries:[],attempts:{},lastAttempt:0,pending:{},claims:[],balances:{halloween:3},owned:[]});
const wallet=s=>({shopOwned:s.owned});
const open=initialState();
assert.equal(gemSpentOf(open),0);
assert.equal(gemAvailable(70,120),0);
assert.throws(()=>gemSpentOf({gemSpent:'30'}),/invalid/);
assert.throws(()=>gemSpentOf({gemSpent:-1}),/invalid/);
assert.throws(()=>gemSpentOf({gemSpent:Infinity}),/invalid/);
assert.throws(()=>planGemPurchase({...open,owned:{}},90),/invalid/);
assert.throws(()=>planGemPurchase(open,NaN),/invalid/);

const rejected=planGemPurchase(open,89);
assert.deepEqual(rejected,{response:{status:'insufficient',itemId:id,balances:{halloween:3},owned:[],gemSpent:0,gemAvailable:89}});
const bought=planGemPurchase(open,90,wallet);
assert.deepEqual(bought.response,{status:'purchased',itemId:id,balances:{halloween:3},owned:[id],shopOwned:[id],gemSpent:90,gemAvailable:0});
assert.equal(bought.write.gemSpent,90);
assert.equal(open.gemSpent,undefined);
assert.equal(planGemPurchase(bought.write,1000).response.status,'owned');
assert(!Object.hasOwn(planGemPurchase(bought.write,1000),'write'));
assert.equal(planGemPurchase({...open,gemSpent:90},100).response.gemAvailable,10);
assert.equal(planGemPurchase({...open,gemSpent:90},100).response.status,'insufficient');
assert.equal(planGemPurchase({...open,gemSpent:Number.MAX_SAFE_INTEGER-90},Number.MAX_SAFE_INTEGER).write.gemSpent,Number.MAX_SAFE_INTEGER);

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
const spend=(opts={})=>buyWithGems({uid:'Tester_01',itemId:id,store,initialState,sumGemAwards:async()=>135,wallet,...opts});
const buyToken=()=>store.update('Tester_01',old=>({
 write:{...old,balances:{...old.balances,halloween:old.balances.halloween-1},owned:[...old.owned,'token-test-frame']},
 response:{status:'token-purchased'}
}));
const outcomes=await Promise.all([spend(),buyToken(),spend()]);
assert.deepEqual(outcomes.map(r=>r.status).sort(),['owned','purchased','token-purchased']);
assert.equal(store.get().gemSpent,90);
assert.equal(store.get().balances.halloween,2);
assert.deepEqual(store.get().owned.sort(),[id,'token-test-frame'].sort());
assert.ok(store.conflicts()>=1);
assert.equal((await spend()).gemAvailable,45);
const before=store.get();await assert.rejects(spend({itemId:'token-test-frame'}),/invalid gem purchase/);
assert.deepEqual(store.get(),before);
const empty=testStore(null);
let written=await spend({store:empty,sumGemAwards:async()=>89});assert.equal(written.status,'insufficient');assert.equal(empty.get(),null);
written=await spend({store:empty,sumGemAwards:async()=>90});assert.equal(written.status,'purchased');assert.equal(empty.get().gemSpent,90);
await assert.rejects(spend({store:empty,sumGemAwards:async()=>{throw Error('unavailable');}}),/unavailable/);
assert.equal(empty.get().gemSpent,90);
const dress='gem-dressrosa-tyrant', soul='gem-soul-king';
const red='fx-gem-red-haki', blue='fx-gem-blue-waves';
assert.deepEqual(GEM_SHOP_ITEMS.map(x=>[x.id,x.price]),[[id,90],[dress,50],[soul,50],[red,1000],[blue,300]]);
for(const [itemId,amount] of [[red,1000],[blue,300]]){
 const example=testStore(initialState()), order=gross=>spend({itemId,store:example,sumGemAwards:async()=>gross});
 assert.equal((await order(amount-1)).status,'insufficient');
 const results=await Promise.all([order(amount),order(amount)]);
 assert.deepEqual(results.map(v=>v.status).sort(),['owned','purchased']);
 assert.equal(example.get().gemSpent,amount);
 assert.deepEqual(example.get().owned,[itemId]);
}
const fxStore=testStore(initialState());
const effects=await Promise.all([red,blue].map(itemId=>spend({itemId,store:fxStore,sumGemAwards:async()=>1200})));
assert.deepEqual(effects.map(x=>x.status).sort(),['insufficient','purchased']);
assert.equal(fxStore.get().gemSpent,effects.find(x=>x.status==='purchased').itemId===red?1000:300);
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
console.log('PASS all five exact prices, untrusted amount ignored, verified read shape, exact integer limits, atomic gem/token and distinct gem races, no overspend or duplicate debit.');
