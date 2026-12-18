import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const chars=vm.runInNewContext(read('real-data.js')+'\nREAL_OPBR').characters;
const profiles=new Map(chars.map(c=>[c.id,JSON.parse(read('data/profiles/'+c.id+'.json'))]));
const covered=[194,198,215,233,257,260,275,293,296,308,309,312,323,324,329,331,336,339,340,341,343,345,347,352,354,355,357,360];
const resolve=(p,s)=>Number.isInteger(s)?p.skills[s]:s;
for(const [id,p] of profiles){
 if(!p.skillForms){assert(!covered.includes(id),'expected groups on '+id);continue;}
 assert(covered.includes(id),id);
 assert(p.skillForms.length>=2);
 for(const g of p.skillForms){
  assert(/[а-яё]/iu.test(g.ru)&&/[a-z]/i.test(g.en)&&g.skills.length>0);
  for(const raw of g.skills){
   const s=resolve(p,raw);
   assert(s?.name&&s?.title&&s.en?.length&&s.ru?.length,id+' malformed skill '+JSON.stringify(raw));
   if(Number.isInteger(raw))continue;
   assert([1,2].includes(s.slot),id+' slot '+s.name);
   assert(s.stats.length===s.statsEn.length,id+' uneven bilingual stats '+s.name);
  }
 }
}
const expect=(id,groups)=>{
 const p=profiles.get(id);
 assert.deepEqual(p.skillForms.map(g=>g.skills.map(x=>resolve(p,x).name)),groups);
};
expect(293,[['Tempest Kick','Razor'],['Hand Pistol','Six King Pistol']]);
expect(347,[['What Are You Doing?!','Extermination Tactics'],['Reigning Justice','You Fiend!!']]);
expect(329,[['Gum-Gum Dawn Rocket','Gum-Gum Star Gun'],['Free-Form Spirit','Fist of Freedom']]);
expect(341,[["Darkness's Pull",'Tremor-Tremor Powers'],['"Black Hole" "Liberation"','Tremor Crush']]);
expect(260,[['Gum-Gum Lightning','Gum-Gum Giant'],['Gum-Gum Kong Gatling']]);
for(const id of [299,310,311,333,359,363,364,365])assert(!profiles.get(id).skillForms,'invented set '+id);
console.log('FORM_DATA_OK',profiles.size,covered.length);
