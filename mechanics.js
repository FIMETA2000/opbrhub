// Only select actions caused by this unit. Never use a bare status name as evidence.
const status=effect=>({
 test(text){
  const pattern=new RegExp('(?:chance to |inflicts? (?:an? enem(?:y|ies) with |enemies with |the enemy with )?|set (?:enemies|them|the enemy) |acquires |area )'+effect+'\\b','i');
  return text.split(/(?<=[.!])\s+/).some(s=>!/^when attacked by an enemy,|^when (?:hit|attacked) by .*?: inflict/i.test(s)&&pattern.test(s));
 }
});
export const patterns={
 'Игнорирование защиты':/(?<!immune to the ability to )(?:ignor(?:e[sd]?|ing)|disregard(?:ed|s)?) (?:the )?(?:enem(?:y|ies)(?:.s)? )?(?:DEF\b|defense)/i,
 'Игнорирование снижения урона':/(?<!immune to the ability to )(?:ignor(?:e[sd]?|ing)|disregard(?:ed|s)?) (?:the )?(?:enemy.s? )?damage reduction/i,
 'Восстановление HP':/(?:^|[.:,] |and |to )(?:recover(?:s)? (?:your |own )?HP by|recover \d+% of (?:HP|percentage damage)|\d+% recovery of damage given|restore[s]? (?:your )?HP)|acquires HP recovery|recover(?:s)? (?:the )?HP of/i,
 'Перезарядка':/(?:reduce[s]? (?:the )?(?:skill |dodge )?cooldown time (?:of (?:your )?(?:skill|dodge|guard)|by)|boost[s]? (?:the )?cooldown reduction speed of (?:skill|dodge|guard)|reset[s]? (?:the )?cooldown)/i,
 'Отбрасывание':/(?:with |has |have |adds? |inflicts? )(?:a |the )?knockback effect|knocks? (?:the |an? )?enem(?:y|ies) back|when you knockback an enemy|that knocks .*? back/i,
 'Щит':/(?:create[s]?|acquire[s]?|generate[s]?|gain[s]?|deploy[s]?) (?:a |an |your )?(?:defensive )?shield|restore[s]? the shield if it was destroyed/i,
 'Неуязвимость':/become[s]? (?:temporarily )?invincible|gain[s]? (?:temporary )?invincibility|grants? (?:the user )?invincibility/i,
 'Идеальное уклонение':/(?:when performing|after performing|when you perform|on) a perfect dodge/i,
 'Контратака':/when counter succeeds|(?:a |into |performs? )counter ?attack|counter stance|counter will/i,
 'Захват':/boost[s]? (?:your )?capture speed|capture speed is increased|(?:can |and |instantly )capture (?:the )?treasure|when you capture (?:the )?treasure|while you are capturing treasure|when you start capturing|SP Capture button/i,
 'Оглушение':status('Stun'),
 'Заморозка':status('Freeze'),
 'Ледяной шар':status('Ice Ball'),
 'Обморожение':status('Frostbite'),
 'Шок':status('Shock'),
 'Окаменение':status('Entrance'),
 'Горение':status('(?:Aflame|Incinerate)'),
 'Тремор':status('Tremor')
};
export function matches(profile,traits,key){
 const rule=patterns[key];
 if(!rule)return [];
 const ids=[];
 profile.skills.forEach((s,i)=>{if(rule.test(s.replace(/nullify the trait "[^"]*"/gi,"")))ids.push(i)});
 profile.groups.forEach((keys,i)=>{if(keys.some(k=>rule.test(traits[k].replace(/nullify the trait "[^"]*"/gi,""))))ids.push(i+2)});
 return ids;
}
