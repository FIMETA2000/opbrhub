(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const trim=s=>String(s??'').replace(/\s+/gu,' ').trim();
 const plain=s=>{
  const node=document.createElement('template');
  node.innerHTML=String(s??'').replace(/<br\s*\/?>/gi,' ');
  return trim(node.content.textContent);
 };
 const englishTerms=[
  [/^перезарядка на 5-м уровне$/iu,'Cooldown at Lv. 5'],[/^перезарядка$/iu,'Cooldown'],
  [/^сила (?:удара|попадания|навыка|атаки)$/iu,'Skill power'],[/^урон$/iu,'Damage'],
  [/^дальность$/iu,'Range'],[/^эффект$/iu,'Effect'],[/^лечение$/iu,'Healing'],
  [/^восстановление HP$/iu,'HP recovery'],[/^длительность$/iu,'Duration'],
  [/^шанс (.*)$/iu,'Chance: $1']
 ];
 const enLabel=s=>{const raw=englishTerms.reduce((v,[re,en])=>v===s?s.replace(re,en):v,s);return globalThis.OPBRLang?.t(raw)||raw;};
 function localLabel(value,language){
  const b=trim(value);
  const match=/^(.*?)\s+\(([^()]*)\)$/u.exec(b);
  if(match&&/[a-z]/i.test(match[1])&&/[а-яё]/iu.test(match[2]))return language==='ru'?match[2]:match[1];
  return language==='en'?enLabel(b):b;
 }
 function hitLabel(label,raw,lang){
  if(lang==='ru'){
   if(/^(?:сила (?:попадания|навыка|атаки))$/iu.test(label))return 'Урон (сила навыка)';
   if(/(?:сил[аы] (?:попадания|навыка|атаки|[12]-го этапа|без зарядки|с зарядкой)|\bskill power\b)/iu.test(raw))
    return /^этап\s/iu.test(label)?label.replace(/сила навыка/iu,'урон (сила навыка)'):'Урон · '+label;
  }else{
   if(/^skill power$/i.test(label))return 'Damage (skill power)';
   if(/(?:\bskill power\b|сила (?:попадания|навыка|атаки))/iu.test(raw))
    return /^stage\s/i.test(label)?label.replace(/skill power/i,'damage (skill power)'):'Damage · '+label;
  }
  return label;
 }
 function isRepeatedBasePower(line,extra){
  if(!extra?.showPowerStages||!Array.isArray(extra.powerStages))return false;
  const m=/^(?:Сила попадания|Сила навыка|Skill Power(?: \(Сила навыка\))?)\s*(?::|·)\s*(\d+)\s*$/iu.exec(line);
  return m&&extra.powerStages.some(stage=>stage.power===Number(m[1]));
 }
 function parse(value,language){
  const row=trim(value);
  const colon=row.indexOf(':');
  const bullet=row.indexOf(' · ');
  // A stage label belongs to the stat, so its numeric colon has priority over the decorative dot.
  const pos=colon>0?colon:bullet;
  if(pos<1)return [language==='ru'?'Эффект':'Effect',localLabel(row,language)];
  const label=hitLabel(localLabel(row.slice(0,pos),language),row.slice(0,pos),language);
  const field=trim(row.slice(pos+(pos===colon?1:3)));
  return [label,language==='en'?field.replace(/(\d)\s*(?:секунд(?:ы|у)?|сек\.)/giu,'$1 s'):field];
 }
 let preference=globalThis.OPBRLang?.english?'en':'ru';
 const formatTerms=(text,lang,refs)=> {
  const fallback=(value)=>globalThis.OPBRCombatTerms?.format(value,lang)??esc(value);
  return refs?globalThis.OPBRSkillReferences?.format(text,refs,lang,fallback)??fallback(text):fallback(text);
 };
 const markup=(lang,p,rows,active,refs)=>{
  const ru=lang==='ru';
  const description=(p||[]).map(trim).filter(Boolean).join(' ');
  const heading=description?'<tr class="skill-sheet-copy"><td colspan="2"><b>'+ (ru?'Описание навыка':'Skill description')+'</b><p>'+formatTerms(description,lang,refs)+'</p></td></tr>':'';
  const stats=rows.length?'<tr class="skill-sheet-head"><th colspan="2">'+(ru?'Характеристики':'Stats')+'</th></tr>'+rows.map(([key,value])=>'<tr class="skill-sheet-stat"><th scope="row">'+formatTerms(key,lang)+'</th><td>'+formatTerms(value,lang)+'</td></tr>').join(''):'';
  return '<tbody lang="'+lang+'"'+(active?'':' hidden')+'>'+(heading||stats?heading+stats:'<tr><td colspan="2">'+(ru?'Описание пока не добавлено.':'No description yet.')+'</td></tr>')+'</tbody>';
 };
 function render(skill,extra,legacy=false,refs){
  const ru=(skill.ru||[]).map(s=>legacy?plain(s):trim(s));
  const en=(skill.en||[]).map(s=>legacy?plain(s):trim(s));
  const base=(skill.stats||[]).map(s=>legacy?plain(s):trim(s)).filter(Boolean).filter(s=>!isRepeatedBasePower(s,extra));
  const enRows=(skill.statsEn||[]).map(trim).filter(Boolean);
  const good=globalThis.OPBRGuide?.statsRows?.(skill,extra)||[];
  const select=lang=>{
   const values=[...(lang==='en'&&enRows.length?enRows:base).map(x=>parse(x,lang)),...good.map(x=>parse(x[lang==='ru'?0:1],lang))];
   const seen=new Set();
   return values.filter(([key,value])=>{const k=key.toLowerCase()+'\u0000'+value.toLowerCase();if(seen.has(k))return false;seen.add(k);return true});
  };
  const available=ru.some(Boolean)||en.some(Boolean)||base.length||enRows.length||good.length;
  const global=preference==='en'&&en.length?'en':!ru.length&&en.length?'en':'ru';
  const langs=ru.length&&en.length?'<div class="skill-sheet-lang" role="group" aria-label="Язык навыка"><button type="button" data-sheet-lang="ru" aria-pressed="'+(global==='ru')+'">RU</button><button type="button" data-sheet-lang="en" aria-pressed="'+(global==='en')+'">EN</button></div>':'';
  return '<div class="skill-sheet">'+langs+'<table aria-label="Описание и параметры навыка"><colgroup><col><col></colgroup>'+(
   !available?markup('ru',[],[],true):
   (ru.length||!en.length?markup('ru',ru,select('ru'),global==='ru',refs):'')+(en.length?markup('en',en,select('en'),global==='en',refs):'')
  )+'</table></div>';
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest?.('[data-sheet-lang]');
  if(!button)return;
  const box=button.closest('.skill-sheet');
  if(!box)return;
  const lang=button.dataset.sheetLang;
  preference=lang;
  for(const part of box.querySelectorAll('tbody[lang]'))part.hidden=part.lang!==lang;
  for(const b of box.querySelectorAll('[data-sheet-lang]'))b.setAttribute('aria-pressed',String(b===button));
 });
 globalThis.OPBRSkillSheet={render};
})();
