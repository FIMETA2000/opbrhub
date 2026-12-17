import assert from 'node:assert/strict';
import fs from 'node:fs';
import {formatTerms} from '../profile-terms.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const {characters}=read('characters'), {extra,details}=read('details');
const {profiles,traits}=read('mechanics'), guides=read('guides');
const translations=read('translations');
const values=text=>Array.from(text.matchAll(/\d+(?:[.,]\d+)*(?:\s*%)?/g),m=>m[0].replace(/\s/g,'').replace(',','.'));
const assertTranslated=(en,ru,id)=>{
 assert.equal(typeof ru,'string',id);
 if(!en.trim()) { assert.equal(ru.trim(),''); return; }
 assert.match(ru,/[А-ЯЁа-яё]|^(HP|ATK|DEF|SPD|CRIT)[\s.]*$/u,id);
 assert.doesNotMatch(ru,/#|�/u,id);
 assert.deepEqual(values(ru),values(en),id);
};
let authored=0,existingEX=0,generated=0,rows=0;
for(const c of [...characters,...extra]){
 if(guides[c.id]?.guide){authored++;continue;}
 const loc=translations[c.id];
 assert(loc,'Missing translation for '+c.id+' '+c.name);
 const p=profiles[c.id],groups=[...p.groups.slice(0,3),p.groups.slice(3).flat()];
 assert.equal(loc.titles.length,2,c.id);
 loc.titles.forEach((title,i)=>assert(/[А-ЯЁа-яё]/u.test(title)||title===details[c.id].skills[i].name.trim(),c.id+' title '+title));
 assert.equal(loc.skills.length,p.skills.length,c.id);
 assert.deepEqual(loc.groups.map(g=>g.length),groups.map(g=>g.length),c.id);
 if(c.category==='Extreme'){existingEX++;continue;} // existing editorial copies kept verbatim
 p.skills.forEach((en,i)=>assertTranslated(en,loc.skills[i],c.id+' skill '+(i+1)));
 groups.forEach((g,i)=>g.forEach((key,j)=>assertTranslated(traits[key],loc.groups[i][j],c.id+' trait '+key)));
 generated++;rows+=p.skills.length+groups.flat().length;
}
const example=formatTerms('Иммунитет к заморозке, сопротивление пошатыванию, отбрасывание, перезарядка, HP.');
for(const name of ['Nullify Freeze','Resist Stagger','Knockback','Cooldown','HP'])assert(example.includes('class="term">'+name+'<'));
assert.equal(formatTerms('<script>'), '&lt;script&gt;');
console.log('Localization checks passed:',generated,'new profiles,',rows,'skill/trait descriptions; kept',existingEX,'EX and',authored,'authored pages');
