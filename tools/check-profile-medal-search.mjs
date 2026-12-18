import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build,options,search} from '../profile-medal-search.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f+'.json',import.meta.url),'utf8'));
const data=read('medals'),owners=read('medal-owners');
for(const [id,p] of Object.entries(owners.medals)){
 assert(data.items.some(m=>m.id===Number(id)),id);
 assert(p.every(i=>owners.people[i]?.[0]),id);
}
const catalog=build(data,owners,{},false,()=>''),ids=(q,f)=>search(catalog,q,f).map(m=>m.id);
assert.equal(catalog.length,data.items.length);
assert.deepEqual(ids('Luffy').sort(),ids('ЛУФФИ').sort());
for(const q of ['Luffy','Монки Д. Луффи','Луффи','Monkey D Luffy']){
 for(const id of [310100001,310200096,310200178])assert(ids(q).includes(id),q+' '+id);
 assert(ids(q,{type:'event'}).includes(310200178));
 assert(!ids(q,{type:'event'}).includes(310100001));
 assert(!ids(q,{type:'character'}).includes(310200178));
}
assert(ids('Мория').includes(310100144));assert(ids('Gekko Moria').includes(310100144));
assert(ids('Kizaru').includes(310100069)||ids('Kizaru').length>2);
assert(ids('Ло').length>2&&ids('Ло').length<35);
assert(ids('310110001').includes(310100001));
const cap=search(catalog,'луффи',{type:'event',effect:'heal',tag:'16'});
assert(cap.some(x=>x.id===310200096));assert(cap.every(x=>x.type==='event'&&x.effects.has('heal')&&x.tags.includes('16')));
assert(options(catalog,true).effects.some(([id,t])=>id==='heal'&&t==='HP Recovery'));
console.log('MEDAL_SEARCH_OK',catalog.length,Object.keys(owners.medals).length);
