import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build,options,search} from '../profile-medal-search.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f+'.json',import.meta.url),'utf8'));
const data=read('medals'),owners=read('medal-owners');
const images=read('medal-images'),colors=read('medal-colors');
const knownIds=new Set(data.items.map(m=>m.id)), names=new Set();
assert.equal(knownIds.size,data.items.length,'canonical medal ids must be unique');
assert.equal(Object.keys(images).length,data.items.length,'every canonical medal must have one image');
for(const {id,name,variants,tags} of data.items){
 const folded=name.normalize('NFKC').trim().toLowerCase();
 assert(folded && name===name.trim()&&!names.has(folded),'unique nonblank title for '+id);
 names.add(folded);
 assert(variants.includes(id),'canonical id must be searchable for '+id);
 assert(tags.every(t=>Object.hasOwn(data.tags,t)),'known tags for '+id);
 assert.match(images[id],/^images\/medal(?:s|-db)\//,'local art for '+id);
 if(String(id).startsWith('3102'))assert(!colors[id],'keep original event artwork for '+id);
}

for(const [id,p] of Object.entries(owners.medals)){
 assert(data.items.some(m=>m.id===Number(id)),id);
 assert(p.every(i=>owners.people[i]?.[0]),id);
}
const catalog=build(data,owners,{...images,...colors},false,path=>path),ids=(q,f)=>search(catalog,q,f).map(m=>m.id);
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
for(const [id,owner,title,correctAsset] of [
 [310200152,'Санджи','Sanji (FILM GOLD) Medal',310200153],
 [310200153,'Усопп','Usopp (FILM GOLD) Medal',310200152],
 [310200293,'Санджи','Sanji (Future Outfit) Medal',310200293],
 [310200294,'Усопп','Usopp (Future Outfit) Medal',310200294]
]){
 const row=search(catalog,String(id),{type:'event'})[0];
 assert.equal(row.name,title);
 assert.equal(row.sub,owner);
 assert.equal(row.img,`images/medal-db/${correctAsset}.webp`);
 assert(ids(owner,{type:'event'}).includes(id));
 assert(!ids(owner==='Усопп'?'Санджи':'Усопп',{type:'event'}).includes(id));
}
console.log('MEDAL_SEARCH_OK',catalog.length,Object.keys(owners.medals).length);
