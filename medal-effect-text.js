import {filterConditionLabel} from './medal-filter-language.js?v=1';

const status={
 Aflame:'горение',Shock:'шок',Tremor:'дрожь',Freeze:'заморозку',Stun:'оглушение',Poison:'яд'
};
const inflict={Shock:'шок',Poison:'отравление'};
// Rules are anchored to a complete effect clause, never applied to the trigger.
// Keep the numbers and distinguish reducing the timer from boosting recovery speed.
const rules=[
 [/^Reduce the cooldown time of Skill (\d+) by (\d+(?:\.\d+)?)%\.$/i,(_,skill,n)=>'Сокращает время перезарядки навыка '+skill+' на '+n+'%.'],
 [/^Boost the cooldown reduction speed of Skill (\d+) by (\d+(?:\.\d+)?)%\.$/i,(_,skill,n)=>'Ускоряет перезарядку навыка '+skill+' на '+n+'%.'],
 [/^Boost the cooldown reduction speed of dodge by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Ускоряет перезарядку уклонения на '+n+'%.'],
 [/^Increase damage dealt by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Увеличивает наносимый урон на '+n+'%.'],
 [/^Increase Normal Attack damage dealt by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Увеличивает урон обычных атак на '+n+'%.'],
 [/^Increase damage to Defenders by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Увеличивает урон по защитникам на '+n+'%.'],
 [/^Reduce damage received by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Снижает получаемый урон на '+n+'%.'],
 [/^Recover HP by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Восстанавливает '+n+'% HP.'],
 [/^Boost capture speed by (\d+(?:\.\d+)?)%\.$/i,(_,n)=>'Увеличивает скорость захвата сокровищ на '+n+'%.'],
 [/^Increase (HP|ATK|CRIT) by (\d+(?:\.\d+)?)%\.$/i,(_,k,n)=>'Увеличивает '+k.toUpperCase()+' на '+n+'%.'],
 [/^(CRIT|SPD): Boosted by (\d+(?:\.\d+)?)% for (\d+(?:\.\d+)?) second\(s\)\. \(Cannot Stack\)$/i,(_,k,n,sec)=>'Повышает '+k.toUpperCase()+' на '+n+'% на '+sec+' сек. Эффект не суммируется.'],
 [/^Increase Treasure Gauge recovery amount\.$/i,()=> 'Увеличивает объём восстановления шкалы сокровища.'],
 [/^Increase the Treasure Gauge amount when you capture Treasure\.$/i,()=> 'Увеличивает заполнение шкалы сокровища при захвате.'],
 [/^Nullify (Aflame|Shock|Tremor|Freeze|Stun)\.$/,(_,s)=>'Нейтрализует '+status[s]+'.'],
 [/^Inflict an enemy with (Shock|Poison) for (\d+(?:\.\d+)?) second\(s\)\.( \(Excludes some attacks\.\))?$/,(_,s,n,ex)=>'Накладывает на врага '+inflict[s]+' на '+n+' сек.'+(ex?' Некоторые атаки не учитываются.':'')],
 [/^Increase the EXP Orbs you earn as Participation Rewards in League Battles by (\d+(?:\.\d+)?)% when equipped to a Battle Character\.$/i,(_,n)=>'Увеличивает количество сфер опыта за участие в боях лиги на '+n+'%, если медаль надета на боевого персонажа.']
];

export function medalEffectRussian(source,tags={}){
 const text=String(source||'').trim();
 if(!text)return {text:'',complete:true};
 let complete=true;
 const out=text.split(/\s+and\s+(?=(?:(?:When|After|While|If)\b|(?:Boost|Reduce|Increase)\b))/i).map(clause=>{
  const line=clause.trim();
  if(line.startsWith('When upgrading a Medal,')){
   const note=filterConditionLabel(line,'ru',tags);
   if(note!==line)return note.replace(/\.?$/,'.');
   complete=false;return line;
  }
  const trigger=line.match(/^((?:(?:When|After|While|If)\b|For \d+ seconds after the battle has started).+?|For \d+ seconds after the battle has started):\s+(.+)$/);
  const effect=trigger?trigger[2]:line;
  const match=rules.find(([re])=>re.test(effect));
  if(!match){complete=false;return line;}
  const localized=effect.replace(...match);
  if(!trigger)return localized;
  const raw=trigger[1],chance=raw.match(/,\s*(\d+(?:\.\d+)?)% chance to$/i);
  const condition=raw.replace(/,\s*\d+(?:\.\d+)?% chance to$/i,'');
  const time=condition.match(/^For (\d+) seconds after the battle has started$/);
  const title=time?'В первые '+time[1]+' сек. боя':condition==='When spawning'?'При появлении':filterConditionLabel(condition,'ru',tags);
  if(title===condition){complete=false;return line;}
  return title+(chance?' (шанс '+chance[1]+'%)':'')+': '+localized.slice(0,1).toLocaleLowerCase('ru')+localized.slice(1);
 });
 return {text:out.join(' '),complete};
}
export function medalTagCounts(medals,tags){
 const counts=new Map();
 for(const medal of medals)for(const id of new Set(medal.tags))if(tags[id])counts.set(id,(counts.get(id)||0)+1);
 return [...counts].sort((a,b)=>b[1]-a[1]||tags[a[0]].name.localeCompare(tags[b[0]].name));
}
