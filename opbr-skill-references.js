(()=>{
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const escapeRE=s=>s.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&');
 const key=s=>String(s??'').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-').replace(/ё/g,'е').replace(/\s+/g,' ');
 const source=s=>Array.from(key(s)).map(c=>({
  "'":"['’‘']",'-':'[‐‑–—-]',' ':'\\s+','е':'[её]'
 })[c]||escapeRE(c)).join('');
 const extras={
  312:{"Flame Emperor's Counterattack":['контратака Огненного императора','контратаку Огненного императора','контратаки Огненного императора']},
  323:{'Bad Manners Kick Course':['Пинок за дурные манеры','Пинка за дурные манеры']},
  324:{'Speed...is weight':['Скорость — вес']},
  332:{'Mil Fleurs: Fish-Man Karate: Giganteum':['Тысячу цветов: Карате рыболюдей: Гигантеум']},
  339:{'Re-Room: Amputation':['Re-Room: Ампутация']},
  340:{'Stop!!':['Стоп!!']},
  343:{'Breeze Breath Bomb':['Бомба ветряного дыхания','Бомбы ветряного дыхания']},
  348:{'GRRROOOWWWLLL!':['Р-р-р-р-ра-а-а!']},
  352:{'I’ll Become the King of Hell!':['Guess I Might as Well Become...The King of Hell!!!']},
  355:{"Legendary Gladiator's Strike":['Удара легендарного гладиатора']},
  360:{'Flower Rounds':['Цветочные снаряды','Цветочных снарядов']}
 };
 const knownSlots={296:{'Red-Haired Pursuit':2}};
 const normalizedLabel=(kind,slot,lang)=>kind==='temporary'?(lang==='en'?'temporary skill '+slot:'временный навык '+slot):
  kind==='evolved'?(lang==='en'?'evolved skill '+slot:'эволюция навыка '+slot):
  (lang==='en'?'alternate skill '+slot:'вариант навыка '+slot);
 function forProfile(profile,id){
  const forms=Array.isArray(profile?.skillForms)?profile.skillForms:[], skills=Array.isArray(profile?.skills)?profile.skills:[];
  const records=new Map(), aliases=new Map();
  function register(alias,entry){
   if(!alias||typeof alias!=='string')return;
   const k=key(alias);if(k.length<4)return;
   if(!aliases.has(k))aliases.set(k,entry);
   else if(aliases.get(k)!==entry)aliases.set(k,null); // Never guess between two skills.
  }
  for(const [index,form] of forms.entries()){
   for(const raw of form.skills||[]){
    const sk=typeof raw==='number'?skills[raw]:raw;
    if(!sk||!sk.name)continue;
    const kind=form.temporary?'temporary':(/^EV\b/i.test(sk.kind||'')||/^Evolved Skill/i.test(form.en||''))?'evolved':index>0&&typeof raw!=='number'?'alternate':'';
    if(!kind)continue;
    const slot=Number(sk.slot||String(sk.label||'').match(/\b[12]\b/)?.[0]||knownSlots[id]?.[sk.name]);
    if(slot!==1&&slot!==2)continue;
    const entry=Object.freeze({name:sk.name,slot,kind});
    records.set(sk,entry);
    for(const alias of [sk.name,sk.title,...(extras[id]?.[sk.name]||[])])register(alias,entry);
   }
  }
  const names=[...aliases].filter(([,entry])=>entry).map(([name])=>name).sort((a,b)=>b.length-a.length);
  const matcher=names.length?new RegExp('(?<![\\p{L}\\p{N}])(?:'+names.map(source).join('|')+')(?![\\p{L}\\p{N}])','giu'):null;
  return {records,aliases,matcher};
 }
 const quotePairs={ '«':'»','“':'”','"':'"' };
 function segments(value,refs){
  const text=String(value??'');
  if(!refs?.matcher)return [{text}];
  let last=0;const segments=[];
  for(const match of text.matchAll(refs.matcher)){
   const reference=refs.aliases.get(key(match[0]));
   if(!reference)continue;
   let start=match.index,end=start+match[0].length;
   if(start>last&&quotePairs[text[start-1]]&&quotePairs[text[start-1]]===text[end]){start--;end++;}
   if(start>last)segments.push({text:text.slice(last,start)});
   segments.push({text:text.slice(start,end),reference});last=end;
  }
  if(last<text.length||!segments.length)segments.push({text:text.slice(last)});
  return segments;
 }
 function format(value,refs,lang,plain=esc){
  return segments(value,refs).map(({text,reference})=>reference?
   '<strong class="opbr-skill-ref" data-ref-slot="'+reference.slot+'" data-ref-kind="'+reference.kind+'">'+esc(text)+' <span class="opbr-skill-ref-label">('+normalizedLabel(reference.kind,reference.slot,lang)+')</span></strong>':
   plain(text,lang)).join('');
 }
 const label=(entry,lang)=>entry?normalizedLabel(entry.kind,entry.slot,lang):'';
 globalThis.OPBRSkillReferences=Object.freeze({forProfile,segments,format,label});
})();
