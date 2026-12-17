import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blankFilters,matchMedalFilters,medalTraits,conditionLabel} from '../medal-filters.js';
const sanji={tags:[1,16,44]}, text='After KOing an enemy: Reduce the cooldown time of Skill 1 by 4%.';
const parsed=medalTraits(text), flags={type:'color',favorite:true,owned:false};
assert(parsed.conditions.has('After KOing an enemy'));
assert(parsed.kinds.has('skill1')&&parsed.kinds.has('cooldown'));
assert.equal(conditionLabel('When your HP is 70% or more'),'Когда HP 70% или выше');
assert(!medalTraits('When using Skill 1: Boost capture speed by 6%.').kinds.has('skill1'));
assert(medalTraits('When attacked by an enemy, 30% chance to: Inflict them with Stun.').kinds.has('status-add'));
const f={...blankFilters(),conditions:['After KOing an enemy','When you capture the Treasure'],effects:['skill1','damage-down'],types:['color','event'],tags:[1,16],favorite:true};
assert(matchMedalFilters(sanji,parsed,f,flags));
assert(!matchMedalFilters(sanji,parsed,{...f,tags:[1,16,17]},flags));
assert(!matchMedalFilters(sanji,parsed,{...f,owned:true},flags));
assert(!matchMedalFilters(sanji,parsed,{...f,effects:['damage-down']},flags));
assert(!matchMedalFilters(sanji,parsed,{...f,types:['event']},flags));
const {items}=JSON.parse(fs.readFileSync(new URL('../data/medals.json',import.meta.url)));
const palette=JSON.parse(fs.readFileSync(new URL('../data/medal-colors.json',import.meta.url)));
let colours=0, events=0;
for(const item of items){
 if(String(item.id).startsWith('3102')){assert.equal(palette[item.id],undefined);events++;continue;}
 const src=palette[item.id];assert(src,item.name);
 const variant=Number(src.match(/\/(\d+)\.webp$/)[1]);
 assert(item.variants.includes(variant));
 assert(String(variant).startsWith('31011'));
 assert(fs.existsSync(new URL('../'+src,import.meta.url)));
 colours++;
}
console.log('Verified filter groups, '+colours+' color icons, '+events+' preserved event icons');
const {filterConditionLabel,filterTagLabel,filterLocale,englishEffects,englishGroups}=await import('../medal-filter-language.js');
const {effectGroups,tagGroups}=await import('../medal-filters.js');
const {tags}=JSON.parse(fs.readFileSync(new URL('../data/medals.json',import.meta.url)));
const cyr=/[А-Яа-яЁё]/;
for(const key of new Set(items.flatMap(m=>[...medalTraits(m.trait).conditions]))){
 assert(!cyr.test(filterConditionLabel(key,'en',tags)), 'English condition: '+key);
 assert(cyr.test(filterConditionLabel(key,'ru',tags)), 'Russian condition: '+key);
}
for(const [id,t] of Object.entries(tags)){
 assert.equal(filterTagLabel(id,t.name,'en'),t.name);
 assert(cyr.test(filterTagLabel(id,t.name,'ru')), 'Russian tag: '+t.name);
}
for(const [id] of effectGroups)assert(englishEffects[id]);
for(const [id] of tagGroups)assert(englishGroups[id]);
assert.equal(filterLocale.en.apply,'Apply');
assert.equal(filterLocale.ru.apply,'Применить');
console.log('English and Russian labels verified for every current condition, tag and effect group');
const cdOne=medalTraits('After KOing an enemy: Reduce the cooldown time of Skill 1 by 4%.');
const cdTwo=medalTraits('When in the Treasure Area: Boost the cooldown reduction speed of Skill 2 by 13%.');
const useOne=medalTraits('When using Skill 1: Boost capture speed by 5%.');
assert(cdOne.kinds.has('cooldown-skill1')&&!cdOne.kinds.has('cooldown-skill2'));
assert(cdTwo.kinds.has('cooldown-skill2')&&!cdTwo.kinds.has('cooldown-skill1'));
assert(!useOne.kinds.has('cooldown-skill1'));
assert(matchMedalFilters(sanji,cdOne,{...blankFilters(),effects:['cooldown-skill1','cooldown-skill2'],types:['color']},flags));
assert(!matchMedalFilters(sanji,cdOne,{...blankFilters(),effects:['cooldown-skill1'],types:['color']},{...flags,type:'event'}));
console.log('Quick presets select matching cooldowns and can exclude event medals');
