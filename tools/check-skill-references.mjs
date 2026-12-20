import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
vm.runInThisContext(fs.readFileSync('opbr-skill-references.js','utf8'));
const api=globalThis.OPBRSkillReferences;
const load=id=>JSON.parse(fs.readFileSync('data/profiles/'+id+'.json','utf8'));
const refs=id=>api.forProfile(load(id),Number(id));
const mars=refs(357), text=load(357).skills[1].ru[0], h=api.format(text,mars,'ru',s=>s.replace('захвате','[capture]'));
assert.match(h,/Silence <span[^>]*>\(временный навык 2\)/);
assert.equal((h.match(/data-ref-slot="2"/g)||[]).length,2);
assert(h.includes('[capture]'),'the delegated plain text formatter still runs');
const en=api.format(load(357).skills[1].en[0],mars,'en');
assert.match(en,/&quot;Silence&quot; <span[^>]*>\(temporary skill 2\)/);
assert.equal(api.segments('The move is Silence',mars).map(x=>x.text).join(''),'The move is Silence');
assert.equal(api.segments('Silenced and Silencer',mars).some(x=>x.reference),false);
assert.equal(api.segments('Silence applies to allies',refs(133)).some(x=>x.reference),false,'Usopp uses Silence as a status, not a replacement skill');
assert.match(api.format('Red-Haired Pursuit',refs(296),'ru'),/временный навык 2/);
assert.match(api.format('"Black Hole" "Liberation" and Tremor Crush',refs(341),'en'),/skill 1.*skill 2/);
assert.match(api.format('Guess I Might as Well Become...The King of Hell!!!',refs(352),'en'),/evolved skill 2/);
assert.match(api.format('Контратаку Огненного императора',refs(312),'ru'),/временный навык 2/);
assert.match(api.format('<img src=x onerror=alert(1)> Silence',mars,'en'),/&lt;img[^<]+<strong/);
let profiles=0,count=0,found=0;
const kinds=new Set(), nochange=[];
for(const n of fs.readdirSync('data/profiles').filter(n=>/^\d+\.json$/.test(n))){
 const id=+n.slice(0,-5),p=load(id),r=api.forProfile(p,id);profiles++;
 for(const [skill,entry] of r.records){
  assert([1,2].includes(entry.slot),id+':'+skill.name);
  assert(api.segments(skill.name,r).some(x=>x.reference?.slot===entry.slot),id+':'+skill.name);
  assert(api.label(entry,'ru').endsWith(String(entry.slot)));
  kinds.add(entry.kind);count++;
 }
 for(const row of [...(p.skills||[]),...(p.traits||[]),...(p.skillForms||[]).flatMap(form=>(form.skills||[]).filter(s=>typeof s==='object'))]){
  for(const text of [...row.ru||[],...row.en||[]]){
   const parts=api.segments(text,r);
   assert.equal(parts.map(p=>p.text).join(''),text,id+': duplicate or lost content');
   found+=parts.filter(p=>p.reference).length;
  }
 }
 if(!r.records.size&&p.skillForms?.some(form=>form.temporary))nochange.push(id);
}
assert.deepEqual(nochange,[]);
assert(profiles>=370&&count>=35&&found>=25&&kinds.size===3);
console.log('PASS '+profiles+' profiles, '+count+' confirmed alternate/temporary/EV skill slots; '+found+' prose mentions preserved and annotated; Mars and Usopp disambiguated.');
