import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const read = file => readFileSync(new URL('../'+file, import.meta.url),'utf8');
const json = file => JSON.parse(read(file));
const guides=json('data/character-guides.json');
const provenance=json('.guide-sources/character-guide-sources.json');
const chars=new Set(runInNewContext(read('real-data.js')+'\nREAL_OPBR.characters.map(c=>c.id)'));
const medals=new Set(json('data/medals.json').items.map(x=>Number(x.id)));
const validUrl=s=>/^https:\/\/kamigame\.jp\/onepiece-bountyrush\/page\/\d+\.html$/.test(s||'');
let skills=0, sets=0, matchups=0;
for(const [id,data] of Object.entries(guides)){
 assert(chars.has(Number(id)),'unknown character '+id);
 const origin=provenance[id]||{};
 for(const key of ['source','rosterSource','ratingSource','medalSource'])if(origin[key])assert(validUrl(origin[key]),key+' '+id);
 assert(!JSON.stringify(data).toLowerCase().includes('kamigame'),id+' leaked a source label');
 const profile=json('data/profiles/'+id+'.json');
 for(const b of data.support||[]){assert(validUrl(origin.supportSource),id+' missing support source');assert((b.ids.length===10&&new Set(b.ids).size===10&&b.ids.every(x=>chars.has(x)))||(b.ids.length===0&&b.tags?.length),id+' invalid support selection'); for(const t of b.tags||[])assert(/^[A-Za-z][A-Za-z0-9 /&().'-]*$/.test(typeof t==='string'?t:t.name),id+' non-English support tag');}
 for(const [index,stats] of Object.entries(data.skills||{})){
  assert(profile.skills[Number(index)],id+' wrong skill slot '+index);
  assert((stats.damageUnspecified&&origin.skills?.[index]==='local:profile/'+id)||validUrl(origin.skills?.[index])||origin.skills?.[index]==='https://www.youtube.com/watch?v=yPX-csmruuI'||/^https:\/\/opbr\.space\/en\/characters\/[a-z0-9_-]+\/$/.test(origin.skills?.[index]||''),id+' unverified skills source');
  for(const k of ['cooldown','changedCooldown','initialCooldown'])if(stats[k]!=null)assert(Number.isFinite(stats[k])&&stats[k]>0&&(stats[k]<200||(Number(id)===246&&stats[k]===3600)),id+' invalid '+k);
  for(const s of stats.powerStages||[])assert(Number.isFinite(s.power)&&s.power>=0&&s.power<10000,id+' invalid skill power');
  for(const s of stats.fixedDamageStages||[])assert(Number.isFinite(s.percent)&&s.percent>=0&&s.percent<=100,id+' invalid fixed damage');
  for(const s of stats.absoluteDamageStages||[])assert(Number.isFinite(s.amount)&&s.amount>=0&&s.amount<=30000,id+' invalid absolute damage');
  assert(!(stats.nonDamage&&(stats.fixedDamageStages?.length||stats.absoluteDamageStages?.length||stats.powerStages?.length)),id+' utility skill contains damage');
  skills++;
 }
 for(const set of data.sets||[]){assert(set.title&&set.ids.length>=2&&set.ids.length<=3&&set.ids.every(n=>medals.has(n)),id+' invalid medal recommendation');sets++}
 for(const row of data.matchups||[]){assert((chars.has(row.id)&&row.id!==Number(id)||row.name)&&Number.isInteger(row.edge)&&Math.abs(row.edge)<=3,id+' invalid matchup');matchups++}
}
for(const id of [198,218,296,341,346])for(const s of json('data/profiles/'+id+'.json').skills)assert(s.ru?.length&&s.en?.length,id+' incomplete description');
assert(json('data/profiles/218.json').skills[1].name==='Griffon Thrust');
console.log(Object.keys(guides).length+' variants, '+skills+' skill supplements, '+sets+' medal sets, '+matchups+' matchup rows.');
