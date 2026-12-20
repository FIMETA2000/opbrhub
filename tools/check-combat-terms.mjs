
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const sandbox={};
vm.createContext(sandbox);
for(const file of ['opbr-combat-terms.js','opbr-skill-references.js'])vm.runInContext(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'),sandbox,{filename:file});
const {OPBRCombatTerms:terms,OPBRSkillReferences:refs}=sandbox;
const cases=[
 ['сопротивление пошатыванию','Resist Stagger','сопротивление пошатыванию'],
 ['временно получает иммунитет к отбрасыванию','Nullify Knockback','иммунитет к отбрасыванию'],
 ['удар с отбрасыванием','Knockback','отбрасыванием'],
 ['Nullifies Stagger (Игнорирует Stagger)','Nullifies Stagger','иммунитет к пошатыванию'],
 ['с Resistance Stagger и Resist Knockback','Resist Knockback','сопротивление отбрасыванию'],
 ['урон при идеальном уклонении','Perfect Dodge','идеальном уклонении'],
 ['после оглушения','Stun','оглушения'],
 ['при полном HP','HP','здоровье'],
 ['без эффектов Freeze (Заморозка)','Freeze','Заморозка']
];
for(const [input,en,ru] of cases){const got=terms.format(input,'ru');assert(got.includes('>'+en+'</span>')&&got.includes(' ('+ru+')'),got);}
assert.equal((terms.format('Knockback (Отбрасывание)','ru').match(/Отбрасывание/g)||[]).length,1);
assert(!terms.format('Resist Stagger','en').includes('пошатыванию'));
assert(terms.format('HP < 5% & 20%').includes('&lt; <strong>5%</strong> &amp; <strong>20%</strong>'));
const path=new URL('../data/profiles/',import.meta.url), files=fs.readdirSync(path).filter(x=>x.endsWith('.json'));
let ru=0,en=0,total=0,withTerms=0,labels=0;
for(const file of files){
 const d=JSON.parse(fs.readFileSync(new URL(file,path),'utf8')), rule=refs.forProfile(d,Number(file.slice(0,-5)));
 const rows=[...(d.skills||[]),...(d.traits||[]),...(d.skillForms||[]).flatMap(g=>[...g.skills.filter(x=>typeof x==='object'),{ru:[g.noteRu],en:[g.noteEn]}])];
 let any=false;
 for(const x of rows)for(const [lang,fields] of [['ru',x.ru],['en',x.en],['ru',x.stats],['en',x.statsEn]])for(const line of fields||[]){
  if(typeof line!=='string'||!line.trim())continue;
  total++;const out=refs.format(line,rule,lang,terms.format);
  if(out.includes('class="opbr-combat-term"')){lang==='ru'?ru++:en++;any=true;}
  labels+=(out.match(/class="opbr-skill-ref"/g)||[]).length;
  assert(!/<(?:script|img|style|a)\b/i.test(out),'only safe formatting tags');
 }
 if(any)withTerms++;
}
assert.equal(files.length,withTerms);assert(ru>4000&&en>4000&&labels>=75,JSON.stringify({ru,en,labels}));
console.log('PASS',files.length,'profiles',total,'text rows',ru,'RU and',en,'EN formatted rows;',labels,'skill references');
