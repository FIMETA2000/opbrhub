import assert from 'node:assert/strict';
import fs from 'node:fs';
import {medalEffectRussian,medalTagCounts} from '../medal-effect-text.js';
const {items,tags}=JSON.parse(fs.readFileSync(new URL('../data/medals.json',import.meta.url)));
const all=[...items.map(m=>[m.name,m.trait]),...Object.values(tags).flatMap(t=>[[t.name+' ×2',t.pair],[t.name+' ×3',t.trio]])];
const numberTokens=s=>[...s.matchAll(/\d+(?:\.\d+)?/g)].map(m=>m[0]).sort();
for(const [name,original] of all){
 const translated=medalEffectRussian(original,tags);
 assert(translated.complete && /[А-ЯЁа-яё]/.test(translated.text),name+': '+original);
 assert.deepEqual(numberTokens(translated.text),numberTokens(original),name+': numeric values');
}
const m=id=>items.find(m=>m.id===id);
const three=medalTagCounts([m(310100003),m(310100001),m(310100002)],tags);
assert.deepEqual(three.filter(([,n])=>n===3).map(([id])=>id).sort((a,b)=>a-b),[1,16]);
const two=medalTagCounts([m(310100001),m(310100002)],tags);
assert.deepEqual(two.filter(([,n])=>n===2).map(([id])=>id).sort((a,b)=>a-b),[1,16]);
assert.equal(medalTagCounts([m(310100001)],tags).filter(([,n])=>n>=2).length,0);
assert.deepEqual(medalTagCounts([],tags),[]);
assert.match(medalEffectRussian(m(310100078).trait,tags).text,/1%.*отравление.*14 сек/);
assert.match(medalEffectRussian(tags[1].trio,tags).text,/перезарядку навыка 1 на 20%/);
console.log('Verified '+all.length+' Russian medal effects and bonuses, preserved numbers and ×3/×2/0 tiers');
