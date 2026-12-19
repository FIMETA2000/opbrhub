import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext(read('opbr-glossary.js'),ctx);
const g=ctx.OPBRGlossary;
const all=g.search('');
assert.ok(all.length>=100);
assert.equal(new Set(all.map(x=>x.term)).size,all.length);
assert.ok(all.every(x=>x.detail.length>20&&x.english.length>20&&x.ru));
for(const [query,term] of [['Knockback','Knockback'],['отбрасывание','Knockback'],['пошатывание','Stagger'],['КД','CD'],['Cooldown','CD'],['защита','DEF'],['АТК','ATK'],['хп','HP'],['slow slow','Slow-Slow'],['англ неправильно','']]){
 assert.equal(g.search(query)[0]?.term||'',term,query);
}
for(const type of ['stats','combat','status','match','build']){
 assert.ok(g.search('',type).length>=15);
 assert.ok(g.search('',type).every(x=>x.category===type));
}
assert.equal(g.search('Knockback','build').length,0);
assert.match(g.template(),/Словарь/);
ctx.OPBRLang={english:true};
assert.match(g.template(),/Glossary/);
assert.match(read('app.js'),/view==='glossary'/);
assert.match(read('index.html'),/opbr-glossary\.js[^"]*"[^]*app\.js/);
console.log(all.length+' glossary terms; bilingual search, abbreviations, categories and routing verified');