// Filter semantics: choices within condition/effect/type are alternatives;
// different groups are cumulative, and a medal must have every chosen tag.
export const effectGroups=[
 ['cooldown','Откат навыка или уклонения',/cooldown|cool down/i],
 ['damage-up','Урон ↑',/\b(?:increase|boost)\b.{0,28}\bdamage dealt\b/i],
 ['damage-down','Урон ↓',/\b(?:reduce|decrease)\b.{0,25}\bdamage (?:received|taken)\b/i],
 ['heal','Восстановление HP',/\b(?:recover|restore|heal)\w*\b.{0,25}\bHP\b|HP recovery/i],
 ['capture','Скорость захвата',/capture speed/i],
 ['gauge','Шкала сокровища',/treasure gauge/i],
 ['hp','Максимальное HP ↑',/(?:max(?:imum)?\s+HP.{0,12}(?:increase|boost)|(?:increase|boost).{0,15}max(?:imum)?\s+HP)/i],
 ['atk','ATK ↑',/(?:\bATK:\s*Boosted|(?:increase|boost).{0,14}\bATK\b)/i],
 ['def','DEF ↑',/(?:\bDEF:\s*Boosted|(?:increase|boost).{0,14}\bDEF\b)/i],
 ['crit','CRIT ↑',/(?:\bCRIT:\s*Boosted|(?:increase|boost).{0,14}\bCRIT\b)/i],
 ['status-short','Длительность статуса ↓',/(?:reduce|shorten).{0,36}(?:duration|effect time)|duration.{0,42}(?:reduced|shortened)|effect time.{0,26}reduced/i],
 ['status-null','Иммунитет к статусу',/nullif|immun/i],
 ['status-add','Наложение статуса',/(?:inflict|chance to apply).{0,48}(?:stun|shock|freeze|tremor|aflame|incinerate|entrance|recovery block|confus|poison|frostbite|capture block|sleep|sing-sing|bind|fear|petrif|stagger)/i],
 ['power','Усиление / ослабление',/power[- ](?:up|down)|debuff|reduce.{0,12}\b(?:ATK|DEF|SPD)\b/i],
 ['speed','Скорость движения ↑',/(?:SPD:\s*Boosted|(?:increase|boost).{0,20}(?:movement speed|\bSPD\b))/i],
 ['skill1','Навык 1',/\bskill 1\b/i],
 ['skill2','Навык 2',/\bskill 2\b/i],
 ['dodge','Уклонение',/\bdodg(?:e|ing)\b/i]
];
export const tagGroups=[
 ['skill1','Откат навыка 1',/skill 1/i],['skill2','Откат навыка 2',/skill 2/i],
 ['dodge','Уклонение',/dodge/i],['capture','Скорость захвата',/capture speed/i],
 ['spawn','Скорость после появления',/spawning/i],
 ['damage-up-less','Урон ↑ · если флагов меньше',/less treasure.*increase damage/i],
 ['damage-up-near','Урон ↑ · рядом с союзниками',/allies are near.*increase damage/i],
 ['damage-down-less','Урон ↓ · если флагов меньше',/less treasure.*reduce damage/i],
 ['damage-down-away','Урон ↓ · вдали от союзников',/allies are not near.*reduce damage/i],
 ['other','Остальные теги',/.*/]
];
const localCondition={
 'After KOing an enemy':'После нокаута врага',
 "When an ally is KO'd (not including you)":'После нокаута союзника',
 'When attacked by an enemy':'Когда тебя атакует враг',
 'When attacking an enemy':'Когда атакуешь врага',
 'When dealing damage to an enemy':'При нанесении урона врагу',
 'When Critical occurs':'При критическом попадании',
 'When in the Treasure Area':'В зоне сокровища',
 'When in the area around your captured Treasure':'В зоне своего сокровища',
 "When in the area around your enemy's Treasure":'В зоне вражеского сокровища',
 "When attacking an enemy in the area around your enemy's Treasure":'При атаке врага в его зоне сокровища',
 'When attacking an enemy in the area around your captured Treasure':'При атаке врага в своей зоне сокровища',
 'When attacking an enemy that is capturing Treasure':'При атаке врага, захватывающего флаг',
 'When attacking an enemy with a Normal Attack':'При обычной атаке',
 'When attacking an enemy with Skill 2':'При атаке навыком 2',
 'When performing a Perfect Dodge':'При идеальном уклонении',
 'When hit with Knockback by enemy':'Когда враг отбрасывает тебя',
 'When you Knockback an enemy':'Когда отбрасываешь врага',
 'When you Down an enemy':'Когда сбиваешь врага с ног',
 'When you are Downed':'Когда тебя сбивают с ног',
 'When Respawned':'При возрождении',
 'When you capture the Treasure':'При захвате сокровища',
 'When you or an ally captures Treasure':'Когда ты или союзник захватываете сокровище',
 'When you or an ally KOs an enemy':'Когда ты или союзник нокаутируете врага',
 'When your team has less Treasure secured':'Когда у команды меньше сокровищ',
 'When your team has more Treasure secured':'Когда у команды больше сокровищ',
 'When your allies are near the Treasure area where you are at':'Когда союзники рядом с твоей зоной',
 'When your allies are not near the Treasure area where you are at':'Когда рядом с зоной нет союзников',
 'When using Skill 1':'При использовании навыка 1',
 'When using Skill 2':'При использовании навыка 2',
 'When the Treasure Gauge is recovered to 100%':'Когда шкала сокровища заполнена на 100%',
 'Без условия':'Без условия'
};
export function conditionLabel(label){
 if(Object.hasOwn(localCondition,label))return localCondition[label];
 const hp=label.match(/^When your HP is (\d+)% or (more|less)$/i);
 if(hp)return 'Когда HP '+hp[1]+'% или '+(hp[2]==='more'?'выше':'ниже');
 const time=label.match(/^When there are (\d+) seconds or (less|more) remaining$/i);
 if(time)return 'Когда осталось '+time[1]+' сек. или '+(time[2]==='more'?'больше':'меньше');
 return label;
}
export function medalTraits(text){
 const conditions=new Set(), kinds=new Set();
 for(const clause of String(text||'').split(/\s+and\s+(?=(?:When|After|While|If)\b)/)){
  const found=clause.match(/^((?:When|After|While|If)\b.+?)(?::\s+|$)/);
  const cond=found?.[1].replace(/,\s*\d+(?:[.,]\d+)?% chance to$/i,'').trim()||'Без условия';
  conditions.add(cond);
  const effect=found&&clause.includes(': ')?clause.slice(clause.indexOf(': ')+2):clause;
  for(const [key,,pattern] of effectGroups)if(pattern.test(effect))kinds.add(key);
  if(/cooldown|cool down/i.test(effect)){
   if(/\bskill 1\b/i.test(effect))kinds.add('cooldown-skill1');
   if(/\bskill 2\b/i.test(effect))kinds.add('cooldown-skill2');
  }
 }
 return {conditions,kinds};
}
export const blankFilters=()=>({conditions:[],effects:[],tags:[],types:[],favorite:false,owned:false});
export function matchMedalFilters(m,traits,f,flags){
 return (!f.favorite||flags.favorite)&&(!f.owned||flags.owned)&&
  (!f.types.length||f.types.includes(flags.type))&&
  f.tags.every(t=>m.tags.includes(t))&&
  (!f.conditions.length||f.conditions.some(x=>traits.conditions.has(x)))&&
  (!f.effects.length||f.effects.some(x=>traits.kinds.has(x)));
}
