import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const read = file => readFileSync(new URL('../'+file, import.meta.url),'utf8');
const json = file => JSON.parse(read(file));
const guides=json('data/kamigame-guides.json');
const chars=new Set(runInNewContext(read('real-data.js')+'\nREAL_OPBR.characters.map(c=>c.id)'));
const medals=new Set(json('data/medals.json').items.map(x=>Number(x.id)));
const validUrl=s=>/^https:\/\/kamigame\.jp\/onepiece-bountyrush\/page\/\d+\.html$/.test(s||'');
let skills=0, sets=0, matchups=0;
for(const [id,data] of Object.entries(guides)){
 assert(chars.has(Number(id)),'unknown character '+id);
 for(const key of ['source','rosterSource','ratingSource','medalSource'])if(data[key])assert(validUrl(data[key]),key+' '+id);
 const profile=json('data/profiles/'+id+'.json');
 for(const [index,stats] of Object.entries(data.skills||{})){
  assert(profile.skills[Number(index)],id+' wrong skill slot '+index);
  assert(validUrl(stats.source),id+' unverified skills source');
  for(const k of ['cooldown','changedCooldown','initialCooldown'])if(stats[k]!=null)assert(Number.isFinite(stats[k])&&stats[k]>0&&(stats[k]<200||(Number(id)===246&&stats[k]===3600)),id+' invalid '+k);
  for(const s of stats.powerStages||[])assert(Number.isFinite(s.power)&&s.power>=0&&s.power<10000,id+' invalid skill power');
  for(const s of stats.fixedDamageStages||[])assert(Number.isFinite(s.percent)&&s.percent>=0&&s.percent<=100,id+' invalid fixed damage');
  skills++;
 }
 for(const set of data.sets||[]){assert(set.title&&set.ids.length>=2&&set.ids.length<=3&&set.ids.every(n=>medals.has(n)),id+' invalid medal recommendation');sets++}
 for(const row of data.matchups||[]){assert((chars.has(row.id)&&row.id!==Number(id)||row.name)&&Number.isInteger(row.edge)&&Math.abs(row.edge)<=3,id+' invalid matchup');matchups++}
}
for(const id of [198,218,296,341,346])for(const s of json('data/profiles/'+id+'.json').skills)assert(s.ru?.length&&s.en?.length,id+' incomplete description');
assert(json('data/profiles/218.json').skills[1].name==='Griffon Thrust');
console.log(Object.keys(guides).length+' variants, '+skills+' skill supplements, '+sets+' medal sets, '+matchups+' matchup rows.');
