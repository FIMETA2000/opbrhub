import assert from 'node:assert/strict';
import vm from 'node:vm';import fs from 'node:fs/promises';
const ctx=vm.createContext({location:{origin:'https://fimeta2000.github.io',pathname:'/opbrhub/'},structuredClone,crypto});
vm.runInContext(await fs.readFile('opbr-gacha.js','utf8'),ctx);
const {fresh,pull,exchange,refill,sample,ITEMS,EXCHANGES,RARITIES,TOKENS}=ctx.OPBRGacha.mechanics;
assert.equal(ctx.OPBRGacha.enabled,true);
assert.equal(ITEMS.reduce((s,i)=>s+i.bp,0),10000);
for(const r of RARITIES)assert.equal(ITEMS.filter(i=>i.rarity===r.id).reduce((s,i)=>s+i.bp,0),r.odds*100);
const counts=new Map();for(let i=0;i<10000;i++){const x=sample(i);counts.set(x.id,(counts.get(x.id)||0)+1);}
for(const i of ITEMS)assert.equal(counts.get(i.id),i.bp);
let s=fresh(20000);for(let n=0;n<79;n++){const r=pull(s,1,()=>0,1000+n);assert.equal(r.results[0].id,'gem5');assert.equal(r.results[0].guaranteed,false);s=r.state;}
assert.equal(s.pity,79);const guaranteed=pull(s,1,()=>0,2000);assert.equal(guaranteed.results[0].id,'gunko');assert.equal(guaranteed.results[0].guaranteed,true);assert.equal(guaranteed.state.pity,0);assert.equal(guaranteed.state.gunkoWins,1);
s=fresh(5000);s.pity=75;const ten=pull(s,10,()=>0,2000);assert.equal(ten.cost,450);assert.equal(ten.results.length,10);assert.equal(ten.results[4].id,'gunko');assert.equal(ten.results[4].guaranteed,true);assert.equal(ten.state.pity,5);assert.equal(ten.state.draws,10);assert.equal(ten.state.gems,5000-450+9*5);assert.equal(ten.state.lastBatch.length,10);assert.equal(s.draws,0);
const gunko=pull(ten.state,1,()=>9999,2001);assert.equal(gunko.results[0].id,'gunko');assert.equal(gunko.results[0].duplicate,true);assert.equal(gunko.results[0].shardGain,500);assert.equal(gunko.state.shards,500);assert.equal(gunko.state.pity,0);assert.equal(gunko.state.owned.filter(x=>x==='gunko').length,1);
for(const i of ITEMS.filter(x=>x.kind==='cosmetic')){let v=ITEMS.slice(0,ITEMS.findIndex(z=>z.id===i.id)).reduce((n,z)=>n+z.bp,0);let p=pull(fresh(1000),1,()=>v,3000);assert.equal(p.results[0].id,i.id);assert.equal(p.results[0].duplicate,false);const again=pull(p.state,1,()=>v,3001);assert.equal(again.results[0].duplicate,true);assert.equal(again.state.shards,i.dupe);}
for(let k=0;k<TOKENS.length;k++){const result=pull(fresh(1000),1,n=>n===10000?4000:k,1000);assert.equal(result.results[0].token,TOKENS[k][0]);assert.equal(result.state.tokens[TOKENS[k][0]],1);}
const empty=fresh(49),before=JSON.stringify(empty);assert.equal(pull(empty,1).error,'INSUFFICIENT_GEMS');assert.equal(JSON.stringify(empty),before);assert.equal(pull(fresh(449),10).error,'INSUFFICIENT_GEMS');
s=fresh(500);s.shards=1000;const ex=exchange(s,'copper-forge');assert.equal(ex.state.shards,850);assert.equal(ex.state.owned.includes('copper-forge'),true);assert.equal(exchange(ex.state,'copper-forge').error,'OWNED');assert.equal(exchange(fresh(),'copper-forge').error,'INSUFFICIENT_SHARDS');
const gem=exchange(ex.state,'gem25');assert.equal(gem.state.gems,525);assert.equal(gem.state.shards,800);const token=exchange(gem.state,'token1x',()=>5);assert.equal(token.state.tokens[TOKENS[5][0]],1);assert.equal(token.state.shards,785);assert.equal(refill(token.state).state.gems,2025);
assert.equal(JSON.stringify(JSON.parse(JSON.stringify(token.state))),JSON.stringify(token.state));
console.log('Gacha engine: exhaustive 10,000 outcomes exact odds; 12 token types; 79 failures then guarantee; pity at position 5 of ten-pull; reset after natural and duplicate Gunko; exclusive item ownership + duplicate shards; atomic 50/450 spend; shard exchanges, insufficient funds, demo refill, persisted schema passed.');
