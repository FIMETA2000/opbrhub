const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const glossary=[
 [String.raw`игнориру(?:ет|ют)\s+снижение\s+урона`,'Ignore Damage Reduction'],
 [String.raw`игнориру(?:ет|ют)\s+DEF`,'Ignore DEF'],
 [String.raw`иммунитет\s+к\s+пошатыванию`,'Nullify Stagger'],
 [String.raw`сопротивление\s+пошатыванию`,'Resist Stagger'],
 [String.raw`иммунитет\s+к\s+оглушению`,'Nullify Stun'],
 [String.raw`иммунитет\s+к\s+заморозке`,'Nullify Freeze'],
 [String.raw`иммунитет\s+к\s+шоку`,'Nullify Shock'],
 [String.raw`снижени[еяю]\s+ATK`,'ATK Debuff'],
 [String.raw`снижени[еяю]\s+DEF`,'DEF Debuff'],
 [String.raw`снижа(?:ет|ют)\s+скорость\s+движения`,'SPD Debuff'],
 [String.raw`идеальн(?:ый|ого|ом|ому|ым|ое)\s+блок(?:а|е|у|ом)?`,'Perfect Guard'],
 [String.raw`идеальн(?:ое|ого|ом|ому|ым)\s+уклонени[еяию]`,'Perfect Dodge'],
 [String.raw`ледян(?:ой|ого|ому|ым|ом)\s+шар(?:а|у|ом|е)?`,'Ice Ball'],
 [String.raw`блокировк[а-яё]*\s+захвата`,'Capture Block'],
 [String.raw`блокировк[а-яё]*\s+лечения`,'Recovery Blocked'],
 [String.raw`шкал[а-яё]*\s+силы`,'Power Gauge'],
 [String.raw`шкал[а-яё]*\s+флага`,'Treasure Gauge'],
 [String.raw`скорост[а-яё]*\s+захвата`,'Capture Speed'],
 [String.raw`восстановлени[еяю]\s+HP`,'HP Recovery'],
 [String.raw`фиксированн[а-яё]*\s+урон[а-яё]*`,'Fixed Damage'],
 [String.raw`перезарядк[а-яё]*`,'Cooldown'],
 [String.raw`неуязвимост[а-яё]*`,'Invincibility'],
 [String.raw`заморозк[а-яё]*|заморажива(?:ет|ют)`,'Freeze'],
 [String.raw`обморожени[а-яё]*`,'Frostbite'],
 [String.raw`пошатывани[а-яё]*`,'Stagger'],
 [String.raw`отбрасывани[а-яё]*|отбрасыва(?:ет|ют)`,'Knockback'],
 [String.raw`оглушени[а-яё]*|оглуша(?:ет|ют)`,'Stun'],
 [String.raw`отравлени[а-яё]*|отравля(?:ет|ют)`,'Poison'],
 [String.raw`поджог[а-яё]*|поджечь`,'Aflame'],
 [String.raw`испепелени[а-яё]*`,'Incinerate'],
 [String.raw`окаменени[а-яё]*|очаровани[а-яё]*`,'Entrance'],
 [String.raw`замешательств[а-яё]*`,'Confuse'],
 [String.raw`контратак[а-яё]*`,'Counter'],
 [String.raw`шок(?:а|у|ом|е)?`,'Shock'],
 [String.raw`щит(?:а|у|ом|е)?`,'Shield'],
 [String.raw`HP|ATK|DEF|SPD|CRIT|KO`,null]
];
const regex=new RegExp('(?<![а-яёa-z])(?:'+glossary.map(([pattern],i)=>'(?<m'+i+'>'+pattern+')').join('|')+')(?![а-яёa-z])','gi');
export function formatTerms(text){
 return esc(text).replace(regex,(...args)=>{
  const matched=args[0],groups=args.at(-1);
  const i=Object.keys(groups).findIndex(k=>groups[k]!==undefined);
  const name=glossary[i][1];
  return '<span class="term">'+(name||matched)+'</span>'+(name?' <span class="ru">('+matched+')</span>':'');
 });
}
