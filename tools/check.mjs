import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=name=>JSON.parse(fs.readFileSync('data/'+name+'.json'));
const db=read('characters'),{details,extra}=read('details'),guides=read('guides'),{profiles,traits}=read('mechanics'),{items,tags}=read('medals'),edits=read('edits');
const all=[...db.characters,...extra];
const unique=rows=>assert.equal(new Set(rows.map(v=>v.id)).size,rows.length);
unique(all);unique(items);
for(const group of Object.values(edits))unique(group);
for(const c of all){
 const d=details[c.id],p=profiles[c.id];
 assert(d&&p&&d.skills.length===2&&p.skills.length===2&&p.groups.length===5,c.name);
 for(const id of p.groups.flat())assert(traits[id],id);
 if(c.date)assert.equal(new Date(c.date).toISOString().slice(0,10),c.date);
}
for(const [id,g] of Object.entries(guides)){
 assert(details[id]);assert(fs.existsSync(g.img),g.img);
 if(g.guide)assert(fs.existsSync(g.guide),g.guide);
}
for(const item of [...items,...edits.medals]){
 assert(item.trait&&item.name);
 for(const t of item.tags)assert(tags[t]?.pair&&tags[t]?.trio,t);
}
for(const c of edits.characters)assert(c.name&&c.version&&c.skills.length===2&&c.groups.length===5);
console.log('OK',all.length,'versions',items.length,'medals',Object.keys(traits).length,'trait effects');
for(const file of Object.values(read("medal-images")))assert(fs.existsSync(file),file);
const art=read('art');
for(const c of all)for(const key of ['art','skill1','skill2'])assert(fs.existsSync(art[c.id][key]),String(c.id));
const translations=read('translations'),pictures=read('medal-images');
for(const c of all.filter(c=>c.category==='Extreme')){
 if(guides[c.id]?.guide)continue;
 const t=translations[c.id],p=profiles[c.id];
 assert.equal(t.titles.length,2);assert.equal(t.skills.length,p.skills.length);
 assert.deepEqual(t.groups.map(g=>g.length),[...p.groups.slice(0,3).map(g=>g.length),p.groups.slice(3).flat().length]);
 if(c.source==='editorial'&&!t.set)continue;
 assert.equal(new Set(t.set).size,3);assert(t.reason&&t.set.every(id=>pictures[id]&&items.some(i=>i.id===id)));
}
