import assert from 'node:assert/strict';
import fs from 'node:fs';
import {patterns,matches} from '../mechanics.js';
const {profiles,traits}=JSON.parse(fs.readFileSync('data/mechanics.json'));
const has=(id,key)=>matches(profiles[id],traits,key).length>0;
for(const id of [47,158,194,250,275,310])assert.equal(has(id,'Заморозка'),false);
for(const id of [50,71,96,144,177,186,188,249,330,346])assert(has(id,'Заморозка'));
assert(has(310,'Ледяной шар'));assert(has(250,'Обморожение'));
for(const [name,status] of Object.entries({'Заморозка':'Freeze','Шок':'Shock','Горение':'Aflame','Оглушение':'Stun','Тремор':'Tremor','Окаменение':'Entrance'})){
 for(const phrase of ['Nullify '+status,'Reduces duration of '+status+' by 80%', 'When attacking an enemy inflicted with '+status+': Increase damage dealt by 30%.','When attacked by an enemy, 5% chance to: Inflict an enemy with '+status+' for 6 second(s).'])assert(!patterns[name].test(phrase),phrase);
 assert(patterns[name].test('When dealing damage with a Normal Attack, 5% chance to: Inflict an enemy with '+status));
}
for(const [key,phrase] of Object.entries({'Щит':'When attacking an enemy with a defensive shield','Отбрасывание':'Resist Stagger and Knockback','Неуязвимость':'Does not apply to invincibility','Захват':'When attacking an enemy that is capturing Treasure','Перезарядка':"Increase the cooldown time of the enemy's dodging by 50%.",'Игнорирование защиты':'immune to the ability to disregard DEF','Восстановление HP':'Nullify the Trait "Recover HP when enough damage is taken to KO character".'}))assert(!patterns[key].test(phrase),key);
console.log('Mechanics checks passed');
