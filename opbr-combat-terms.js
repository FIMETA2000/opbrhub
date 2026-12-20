(() => {
 'use strict';
 const token='[\\p{L}\\p{N}_]';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const specs=[];
 const add=(kind,en,ru,engl='',rus='')=>specs.push({kind,en,ru,engl:engl||en.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&'),rus});
 // Phrases are matched before single terms. Resistance is not immunity.
 add('capture','Celestial Dragons / Former Celestial Dragons','Тенрьюбито / бывший Тенрьюбито','Celestial Dragons / Former Celestial Dragons','(?:Тенрьюбито / бывший Тенрьюбито|небесн(?:ый|ые|ых|ого) дракон(?:ы|ов|а)? / бывш(?:ий|ие|их|его) небесн(?:ый|ые|ых|ого) дракон(?:ы|ов|а)?)');
 add('resist','Resist Stagger','сопротивление пошатыванию','Resist(?:s|ance to)? Stagger|Stagger Resistance','сопротивлени[еяюием]+ (?:к )?пошатывани[яюием]+');
 add('resist','Nullify Stagger','иммунитет к пошатыванию','Nullif(?:y|ies|ied|ying) Stagger|Stagger Immunity','иммунитет(?:а|ом)? к пошатывани[яюием]+');
 add('resist','Resist Knockback','сопротивление отбрасыванию','Resist(?:s|ance to)? Knockback|Knockback Resistance','сопротивлени[еяюием]+ (?:к )?отбрасывани[яюием]+');
 add('resist','Nullify Knockback','иммунитет к отбрасыванию','Nullif(?:y|ies|ied|ying) Knockback|Knockback Immunity','иммунитет(?:а|ом)? к отбрасывани[яюием]+');
 add('resist','Resist Down','сопротивление сбиванию с ног','Resist(?:s|ance to)? Down(?:ed)?','сопротивлени[еяюием]+ (?:к )?(?:сбивани[яюием]+ с ног|падени[яюием]+)');
 add('resist','Nullify Down','иммунитет к сбиванию с ног','Nullif(?:y|ies|ied|ying) Down(?:ed)?','иммунитет(?:а|ом)? к (?:сбивани[яюием]+ с ног|падени[яюием]+)');
 add('resist','Nullify Status Effects','иммунитет к статусным эффектам','Nullif(?:y|ies|ied|ying) Status Effects?|Status Effect Nullification','иммунитет(?:а|ом)? к статус(?:ным эффектам|ам)');
 add('resist','Remove Status Effects','снятие статусных эффектов','Remov(?:e|es|al of) Status Effects?|Cancel(?:s)? Status Effects?','сняти[еяюием]+ статусных эффектов');
 add('stat','Ignore Damage Reduction','игнорирование снижения урона','Ignor(?:e|es|ing) (?:Enemy )?Damage Reduction','игнориру(?:ет|ют|я) снижени[еяюием]+ (?:получаемого )?урона');
 add('stat','Ignore DEF','игнорирование защиты','Ignor(?:e|es|ing) (?:Enemy )?DEF','игнориру(?:ет|ют|я) защит[уы]');
 add('combat','Ignore Obstacles','игнорирование препятствий','Ignor(?:e|es|ing) Obstacles','игнориру(?:ет|ют|я) препятствия|сквозь препятствия');
 add('combat','Survive a KO Hit','пережить смертельный удар','Surviv(?:e|es) (?:a )?KO Hit','переж(?:ить|ивает) смертельный удар');
 add('combat','Perfect Dodge','идеальное уклонение','Perfect(?:ly)? Dodg(?:e|es|ed|ing)','идеальн(?:ое|ого|ым|ом|ому) уклонени[еяюием]+');
 add('combat','Perfect Guard','идеальный блок','Perfect(?:ly)? Guard(?:s|ed|ing)?','идеальн(?:ый|ого|ым|ом|ому) блок(?:а|ом|е)?');
 add('combat','Invincibility','неуязвимость','(?:Invincibility|Invincible)','неуязвим(?:ость|ости|остью|ый|ым|ая|ой|ыми|ых|ые|ого|ом|ы)?');
 add('stat','Cooldown Reduction','сокращение перезарядки','Cooldown Reduction|Reduce(?:s|d)? (?:the )?(?:Skill )?Cooldown','сокращени[еяюием]+ (?:времени )?(?:перезарядки|отката)');
 add('stat','Max HP Reduction','снижение максимума здоровья','Max(?:imum)? HP Reduction','снижени[еяюием]+ максим(?:ума здоровья|ального HP)');
 add('stat','HP Recovery','восстановление здоровья','HP Recovery|Health Recovery','восстановлени[еяюием]+ (?:HP|здоровья)');
 add('stat','Damage Reduction','снижение получаемого урона','Damage Reduction','снижени[еяюием]+ получаемого урона');
 add('stat','Damage Increase','повышение наносимого урона','Damage Increase','(?:повышени[еяюием]+|увеличени[еяюием]+) наносимого урона');
 add('stat','Damage Dealt','наносимый урон','Damage Dealt','наносим(?:ый|ого|ому|ым|ом) урон(?:а|у|ом|е)?');
 add('stat','Damage Received','получаемый урон','Damage Received|Damage Taken','получаем(?:ый|ого|ому|ым|ом) урон(?:а|у|ом|е)?');
 add('stat','Fixed Damage','фиксированный урон','Fixed Damage','фиксированн(?:ый|ого|ому|ым|ом) урон(?:а|у|ом|е)?');
 add('stat','Percentage Damage','процентный урон','Percentage Damage','(?:фиксированн(?:ый|ого|ому|ым|ом) )?процентн(?:ый|ого|ому|ым|ом) урон(?:а|у|ом|е)?');
 add('stat','Critical Hit','критический удар','Critical Hits?','критическ(?:ий|ого|ому|им|ом) удар(?:а|у|ом|е)?');
 add('stat','Critical Damage','критический урон','Critical Damage|CRIT Damage','критическ(?:ий|ого|ому|им|ом) урон(?:а|у|ом|е)?');
 add('stat','Skill Power','сила навыка','Skill Power','сил[ауыое] (?:удара навыка|навыка)');
 add('stat','Effect Time','длительность эффекта','Effect Time|Effect Duration','длительност[ьи] эффекта');
 add('stat','Activation Probability','вероятность активации','Activation Probability|Activation Chance','вероятност[ьи] активации');
 add('capture','Treasure Gauge Recovery','восстановление шкалы флага','Treasure Gauge Recovery','восстановлени[еяюием]+ шкалы (?:флага|сокровища)');
 add('capture','Treasure Gauge','шкала флага','Treasure Gauge','шкал[ауыое] (?:флага|сокровища)');
 add('capture','Treasure Area','зона сокровища','Treasure Areas?','зон[ауыое] (?:сокровища|флага)');
 add('capture','Capture Speed','скорость захвата','Capture Speed','скорост[ьи] захвата');
 add('capture','Team Boost','командное усиление','Team Boost','командн(?:ое|ого|ым|ом) усилени[еяюием]+');
 add('capture','Solo Boost','личное усиление','Solo Boost','личн(?:ое|ого|ым|ом) усилени[еяюием]+');
 add('capture','Power Gauge','шкала силы','Power Gauge','шкал[ауыое] силы');
 add('status','Recovery Blocked','блокировка лечения','Recovery Block(?:ed)?|Recovery Disabled','блокировк[аиуе] (?:лечения|восстановления здоровья)');
 add('status','Capture Block','блокировка захвата','Capture Block(?:ed)?','блокировк[аиуе] захвата');
 add('status','Status Effect','статусный эффект','Status Effects?','статусн(?:ый|ые|ого|ых|ому|ым|ыми|ом) эффект(?:а|ы|ов|ам|ами|е|ах)?');
 add('status','Knockback','отбрасывание','Knockback(?: Effect)?|Knocks? (?:the enemy )?back|Knocked Back','отбрасывани[еяюием]+|отбрасыва(?:ет(?:ся)?|ют(?:ся)?|я)');
 add('status','Stagger','пошатывание','Stagger(?:s|ed|ing)?','пошатывани[еяюием]+');
 add('status','Down','сбивание с ног','Downed|Knock(?:s|ed)? (?:the enemy )?down|Down(?= (?:an? |the )?(?:enem(?:y|ies)|opponent)|[.:,;])','сбивани[еяюием]+ с ног|сбива(?:ет|ют|я) с ног');
 const statuses=[
 ['Silence','тишина','Silence|Silent(?=,| allies)','тишин[ауыое]'],
 ['Stun','оглушение','Stun(?:ned|s)?','оглушени[еяюием]+|оглуш(?:ить|ает|ают|ённ(?:ый|ого|ым|ом))'],
 ['Tremor','дрожь','Tremors?','дрож[ьи]'],['Freeze','заморозка','Freez(?:e|es|ing)|Frozen','заморозк[аиуе]|замороз(?:ить|ит|ят)'],
 ['Frostbite','обморожение','Frostbite','обморожени[еяюием]+'],['Ice Ball','ледяной шар','Ice Ball','ледян(?:ой|ого|ым|ом) шар(?:а|ом|е)?'],
 ['Shock','шок','Shock(?:ed)?','(?:электро)?шок(?:а|ом|е)?'],['Electrify','электризация','Electrif(?:y|ies|ied)|Electrification','электризаци[яиюей]+'],
 ['Aflame','поджог','Aflame','поджог(?:а|ом|е)?'],['Incinerate','испепеление','Incinerat(?:e|es|ed|ion)','испепелени[еяюием]+'],
 ['Poison','отравление','Poison(?:ed)?','отравлени[еяюием]+'],['Venom','особый яд','Venom','особ(?:ый|ого|ым|ом) яд(?:а|ом|е)?'],
 ['Confuse','замешательство','Confus(?:e|ed|ion)','замешательств[оаеум]+'],['Entrance','окаменение','Entrance','окаменени[еяюием]+'],
 ['Negative','негатив','Negative','негатив(?:а|ом|е)?'],['Gravity','гравитация','Gravity','гравитаци[яиюей]+'],
 ['Candyman','превращение в конфету','Candyman','превращени[еяюием]+ в конфету'],['Sing-Sing','пение Уты','Sing[- ]Sing','пени[еяюием]+ Уты'],
 ['Sleep','сон','Sleep(?:ing)?',''],['Bind','связывание','Bind(?:s|ing)?','связывани[еяюием]+'],
 ['Spiderweb','паутина','Spider[- ]?web','паутин[ауые]'],['Toy','превращение в игрушку','Toy (?:Effect|Status)','превращени[еяюием]+ в игрушку'],
 ['Slow-Slow','замедление Фокси','Slow[- ]Slow','замедлени[еяюием]+ Фокси'],['Clear-Clear','невидимость','Clear[- ]Clear','невидимост[ьи]'],
 ['Marked','метка','Marked',''],['Clawed','отметина когтей','Clawed','отметин[аыуе] когтей'],
 ['Shadowless','лишение тени','Shadowless','лишени[еяюием]+ тени'],['Calm','успокоение','Calm','успокоени[еяюием]+'],
 ['Intimidate','устрашение','Intimidat(?:e|ed|ion)','устрашени[еяюием]+'],['Stolen Heart','похищенное сердце','Stolen Heart','похищенн(?:ое|ого|ым|ом) сердц[еау]'],
 ['Dark','тьма','Dark (?=Effect|Activation Probability)',''],
 ['Red-Haired Haki','хаки Красноволосого','Red[- ]Haired Haki','хаки Красноволосого'],
 ['Conqueror’s Haki','королевская воля',"Conqueror[’']s Haki",'королевск(?:ая|ой|ую) вол[яиюей]'],
 ];
 for(const s of statuses)add('status',...s);
 for(const [en,ru,pattern] of statuses){
   if(!pattern||['Dark','Conqueror’s Haki','Red-Haired Haki'].includes(en))continue;
   add('resist','Nullify '+en,'иммунитет: '+ru,'Nullif(?:y|ies|ied|ying) (?:the )?(?:'+pattern+')');
   add('resist','Resist '+en,'сопротивление: '+ru,'Resist(?:s|ance to)? (?:'+pattern+')');
 }
 add('combat','Normal Attack','обычная атака','Normal Attacks?','обычн(?:ая|ой|ую|ые|ых|ыми) атак[аиуе]');
 add('combat','Charge Attack','атака рывком','Charge Attack','атак[аиуе] рывком');
 add('combat','Combo Skill','комбо-навык','Combo Skills?','комбо[- ]навык(?:а|ом|е)?');
 add('combat','Counter','контратака','Counter Attack|Counter Skill','контратак[аиуе]');
 add('combat','Dodge','уклонение','Dodg(?:e|es|ed|ing)','уклонени[еяюием]+');
 add('combat','Shield','щит','(?:Defensive )?Shield','(?:защитн(?:ый|ого|ым|ом) )?щит(?:а|ом|е)?');
 add('combat','KO','нокаут',"(?:KO(?:[’']d|s)?|Knock(?:ed)? Out)",'нокаут(?:а|ом|е)?');
 add('stat','Max HP','максимум здоровья','Max(?:imum)? HP','максим(?:ум(?:а)? здоровья|альн(?:ое|ого|ым|ом) HP)');
 add('stat','Cooldown','перезарядка','Cooldown|CD','перезарядк[аиуе]|откат(?:а|ом|е)?');
 add('stat','HP','здоровье','HP','');
 add('stat','ATK','атака','ATK','');
 add('stat','DEF','защита','DEF','');
 add('stat','SPD','скорость передвижения','SPD','');
 add('stat','CRIT','шанс критического удара','CRIT','');
 function addPattern(parts,row,index,isRu){
   const spec=isRu?row.rus:row.engl;
   if(spec)parts.push('(?<g'+index+(isRu?'r':'e')+'>'+spec+')');
 }
 const branches=[];
 specs.forEach((r,i)=>{addPattern(branches,r,i,false);addPattern(branches,r,i,true);});
 const scan=new RegExp('(?<!'+token+')(?:'+branches.join('|')+'|(?<pct>\\d+(?:[.,]\\d+)?\\s?%))(?!'+token+')','giu');
 const word=/[A-Za-z]/,cyr=/[А-ЯЁа-яё]/;
 const weakGloss=/^(?:сопротивление|иммунитет|эффект|игнорирует|сопротивление к|иммунитет к)?\s*(?:к\s+)?(?:stagger|knockback|downed|sleep|stun|aflame)$/iu;
 function format(value,lang='ru'){
  const text=String(value??'');let out='',cursor=0,m;
  scan.lastIndex=0;
  while((m=scan.exec(text))){
   const groups=m.groups, matched=m[0], at=m.index;
   out+=esc(text.slice(cursor,at));cursor=scan.lastIndex;
   if(groups.pct){out+='<strong>'+esc(matched)+'</strong>';continue;}
   let key;
   for(const x in groups)if(groups[x]!==undefined){key=x;break;}
   const row=specs[Number(key.slice(1,-1))], ruHit=key.endsWith('r');
   if(lang==='en'&&ruHit){out+=esc(matched);continue;}
   let name=ruHit?row.en:matched, gloss=ruHit?matched:row.ru;
   const suffix=text.slice(cursor).match(/^\s*\(([^()]{1,100})\)/u);
   if(suffix){
    const candidate=suffix[1].trim();
    if(!ruHit&&cyr.test(candidate)){
     if(!weakGloss.test(candidate))gloss=candidate;
     cursor+=suffix[0].length;scan.lastIndex=cursor;
    }else if(ruHit&&word.test(candidate)&&!cyr.test(candidate)&&candidate.toLowerCase()===row.en.toLowerCase()){
     cursor+=suffix[0].length;scan.lastIndex=cursor;
    }
   }
   out+='<span class="opbr-combat-term" data-term-kind="'+row.kind+'"><span lang="en">'+esc(name)+'</span>'+
    (lang==='ru'?'<span class="opbr-combat-term-ru"> ('+esc(gloss)+')</span>':'')+'</span>';
  }
  return out+esc(text.slice(cursor));
 }
 globalThis.OPBRCombatTerms=Object.freeze({format});
})();
