import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const raw=read('real-data.js'), localeSrc=read('character-locale.js');
const context=vm.createContext({console});
vm.runInContext(raw+'\n'+localeSrc+'\n'+read('real.js'),context);
const {characters}=vm.runInContext('REAL_OPBR',context);
const locale=vm.runInContext('OPBRLocale',context);
const featured=vm.runInContext('OPBRPreview.featured()',context);
assert.match(featured,/Акаину/u);
assert.match(featured,/Адмирал флота/u);
const keep=new Set(['ASL','CP0','CP9','FILM GOLD','FILM RED','FILM STRONG WORLD','FILM Z','ODYSSEY','STAMPEDE']);
assert.equal(characters.length,371);
assert.equal(new Set(characters.map(c=>c.id)).size,characters.length);
for(const c of characters){
 assert.match(locale.name(c),/\p{Script=Cyrillic}/u,'Russian display name: '+c.id);
 if(!keep.has(c.version))assert.match(locale.version(c.version),/\p{Script=Cyrillic}/u,'Russian version: '+c.id);
 for(const t of c.tags)assert.match(locale.label(t),/\p{Script=Cyrillic}/u,'Russian tag: '+t);
 const p=JSON.parse(read('data/profiles/'+c.id+'.json'));
 assert(p.skills.length&&p.skills.every(x=>x.ru.length),'RU skills: '+c.id);
 assert(p.traits.length&&p.traits.every(x=>x.ru.length),'RU traits: '+c.id);
 for(const s of [...p.skills,...p.traits]) for(const x of s.ru)assert.doesNotMatch(x,/(?<![\p{L}])и\s+и(?![\p{L}])/iu,'Duplicate conjunction: '+c.id);
}
for(const id of [329,364]){
 const p=JSON.parse(read('data/profiles/'+id+'.json'));
 assert(p.traits.flatMap(x=>x.ru).some(x=>/перепада высоты\.\s+(?:Для |Он )[^.]+/u.test(x)));
}
const law=JSON.parse(read('data/profiles/146.json'));
assert(law.skills[1].ru.some(x=>x.includes('Ло поменялся местами')));
console.log('Verified '+characters.length+' localized cards, unique IDs, labels, skills, traits, and corrected conditions');
