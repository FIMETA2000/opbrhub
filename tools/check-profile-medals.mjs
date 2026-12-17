import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const root={isConnected:true,querySelector:()=>({textContent:'Юпитер'})};
const doc={querySelector:s=>s.startsWith('[data-fighter-page')?root:null,querySelectorAll:()=>[]};
const ctx=vm.createContext({console,document:doc,window:{OPBRExperience:{profile(){}}},fetch:async url=>({ok:true,json:async()=>JSON.parse(read(url.split('?')[0]))})});
vm.runInContext(read('real-data.js')+'\n'+read('character-locale.js')+'\n'+read('real.js'),ctx);
const p=JSON.parse(read('data/profiles/365.json')),j=JSON.parse(read('data/profiles/364.json'));
assert.deepEqual(p.medalSet.items,j.medalSet.items);
assert.deepEqual(p.medalSet.items.map(m=>m.id),[310100201,310100136,310100093]);
assert.equal(j.name,'Юпитер');
const live=vm.runInContext('REAL_OPBR.characters.find(c=>c.id===364)',ctx);
assert.equal(live.ru,'Юпитер');
assert.match(live.aliases,/Джу Питер/u);
for(const id of [365,364,95]){
 await vm.runInContext('OPBRPreview.mountProfile("'+id+'")',ctx);
 assert.doesNotMatch(root.innerHTML,/unit-info|О версии/u);
 if(id===365)assert.doesNotMatch(root.innerHTML,/unit-media|Видео/u);
 assert.match(root.innerHTML,/data-section="skills"/);
 if(id===365||id===364)assert.match(root.innerHTML,/\?set=310100201,310100136,310100093#medals/);
 if(id===364)assert.match(root.innerHTML,/<h1[^>]*>Юпитер<\/h1>/u);
}
assert.doesNotMatch(read('real.js'),/О версии|classicProfile|Оригинальный гайд|Открыть исходный профиль/u);
assert.doesNotMatch(read('tabs.js'),/news-archive|Архив новостей|classic=1/u);
assert(JSON.parse(read('data/news.json')).some(row=>row.date==='2026-12-17'));
console.log('Gunko medal links, Jupiter rename and no About Version tab verified.');
