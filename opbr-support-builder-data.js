/* Character Type Effects; numeric thresholds cross-checked against game-derived
   tables. Match only the catalogue's support tags, never a unit's combat forms. */
(()=>{
'use strict';
const regular=[180,240,400,500,600], classes=[80,160,300,480,600], fish=[80,160,400,500,600];
const levelText=(a,b)=>[a,b];
const hp=(type,i)=>type==='max'&&i===4?['','']:type==='hi70'?['При HP ≥70%: ','At ≥70% HP: ']:['При HP ≤50%: ','At ≤50% HP: '];
const append=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const typed=(type,ru,en,values)=>i=>append(hp(type,i),[ru.replace('@',values[i]),en.replace('@',values[i])]);
const plain=(ru,en,values)=>i=>[ru.replace('@',values[i]),en.replace('@',values[i])];
const role=(stat,amounts,ru,en,tail)=>i=>[stat+' +'+amounts[i]+(i<3?'.':'. '+ru.replace('@',tail[i-3])),stat+' +'+amounts[i]+(i<3?'.':'. '+en.replace('@',tail[i-3]))];
const tag=(ru,en,kind,desc,levels=regular)=>({ru,en,kind,steps:desc?levels.map((lv,i)=>({lv,text:desc(i)})):[]});
const round=[2,4,10,15,15], flat=[1,3,6,10,15], cd=[1,2,4,8,15], resist=[10,20,30,40,60], duration=[2,4,10,15,30];
const mark={
 'Attacker(s)':tag('Атакер','Attacker','class',role('ATK',[10,20,40,80,200],'Критические удары наносят на @% больше урона.','Critical hits deal @% more damage.',[3,5]),classes),
 'Defender(s)':tag('Защитник','Defender','class',role('DEF',[10,20,40,80,200],'Шкала сокровища восстанавливается на @% быстрее.','Refill the treasure gauge @% faster.',[5,10]),classes),
 'Runner(s)':tag('Раннер','Runner','class',role('HP',[40,80,160,320,800],'После захвата начальное заполнение шкалы сокровища +@%.','Captured treasure starts with @% more gauge.',[10,30]),classes),
 'East Blue':tag('Ист-Блю','East Blue','sea',typed('max','Урон по врагам своего элемента +@%.','Deal @% more damage against enemies of your element.',round)),
 'The Grand Line':tag('Гранд-Лайн','Grand Line','sea',typed('max','Урон от врагов своего элемента −@%.','Take @% less damage from enemies of your element.',round)),
 'New World':tag('Новый мир','New World','sea',typed('max','Урон по врагам элемента, против которого ты слаб, +@%.','Deal @% more damage to enemies of an element yours is weak against.',round)),
 'Power users':tag('Обладатели способностей','Devil Fruit Users','fruit'),
 'Paramecia':tag('Парамеция','Paramecia','fruit',typed('low','Урон своих критических ударов +@%.','Your critical hits deal @% more damage.',[1,3,6,10,20])),
 'Zoan':tag('Зоан','Zoan','fruit',typed('max','Урон от врагов элемента, против которого ты слаб, −@%.','Take @% less damage from enemies of an element yours is weak against.',round)),
 'Logia':tag('Логия','Logia','fruit',i=>[levelText('При HP ≥50%: шанс @% не пошатнуться от обычных атак врагов с тегом «Дальние обычные атаки».','At ≥50% HP: @% chance to resist stagger from the normal attacks of Long-Range Normal Attacks units.').map(x=>x.replace('@',[20,60,100,100,100][i])).join('\u001f'),i<3?null:levelText('При HP ≥70%: урон от этих атак −@%.','At ≥70% HP: take @% less damage from those attacks.').map(x=>x.replace('@',[20,50][i-3])).join('\u001f')].filter(Boolean).map(x=>x.split('\u001f')).reduce((a,b)=>a?append(a,[' '+b[0],' '+b[1]]):b,null)),
 'Straw Hat Pirates':tag('Пираты Соломенной Шляпы','Straw Hat Pirates','crew',typed('max','Получаемый критический урон −@%.','Take @% less damage from critical hits.',[4,8,20,30,30])),
 'Captain':tag('Капитан','Captain','other',i=>['При HP ≤50%: шанс '+[10,30,80,100,100][i]+'% не пошатнуться от обычных атак врагов с тегом «Дальние обычные атаки».'+(i<3?'':' При HP ≤30%: урон от этих атак −'+[10,20][i-3]+'%.'),'At ≤50% HP: '+[10,30,80,100,100][i]+'% chance to resist stagger from normal attacks by units with the Long-Range Normal Attacks tag.'+(i<3?'':' At ≤30% HP: take '+[10,20][i-3]+'% less damage from those attacks.')]),
 'Worst Generation':tag('Худшее поколение','Worst Generation','other',i=>['Дальность твоего отбрасывания +'+[3,5,10,20,30][i]+'% '+(i===4?'в зонах сокровищ обеих команд.':'в зоне сокровища противника.'),'Your knockback distance increases by '+[3,5,10,20,30][i]+'% '+(i===4?'inside either team’s treasure area.':'inside the enemy’s treasure area.')]),
 'Red-Haired Pirates':tag('Пираты Рыжего','Red-Haired Pirates','crew'),
 'Roger Pirates / Ex-Roger Pirates':tag('Пираты Роджера / бывшие участники','Roger Pirates / Former Roger Pirates','crew',typed('low','Длительность получаемых статусных эффектов −@%.','Enemy status effects on you last @% less.',duration)),
 'The Seven Warlords of the Sea / Former Warlords of the Sea':tag('Ситибукаи / бывшие Ситибукаи','Seven Warlords of the Sea / Former Warlords','crew',plain('При HP ≥50%: длительность накладываемых тобой статусов +@%.','At ≥50% HP, statuses you inflict last @% longer.',duration)),
 'Don Quixote Family':tag('Семья Донкихота','Donquixote Family','crew',typed('low','Урон твоих обычных атак +@%.','Your normal attacks hit for @% more damage.',flat)),
 'Fish-Man':tag('Рыбочеловек','Fish-Man','other',plain('В зоне сокровища противника тебя отбрасывает на @% ближе.','Inside an enemy treasure area, incoming knockback sends you @% less far.',resist),fish),
 'Animal Kingdom Pirates':tag('Пираты Зверей','Animal Kingdom Pirates','crew',typed('hi70','Урон твоих обычных атак +@%.','Your normal attacks hit for @% more damage.',flat)),
 'Baroque Works / Former Baroque Works':tag('Барок Воркс / бывшие участники','Baroque Works / Former Baroque Works','crew',plain('Захват сокровища сокращает откат навыка 1 на @%.','Capturing treasure cuts the Skill 1 cooldown by @%.',cd)),
 'Kozuki Clan / Kozuki Clan Servant':tag('Клан Кодзуки / вассалы','Kozuki Family / Kozuki Family Retainers','crew',typed('low','Урон от обычных атак −@%.','Take @% less damage from normal attacks.',flat)),
 'Minks':tag('Минки','Minks','other'),
 'Long-Range Normal Attacks':tag('Дальние обычные атаки','Long-Range Normal Attacks','other'),
 'Whitebeard Pirates':tag('Пираты Белоуса','Whitebeard Pirates','crew',typed('low','Длительность накладываемых тобой статусов +@%.','Statuses you inflict last @% longer.',duration)),
 'Charlotte Family':tag('Семья Шарлотты','Charlotte Family','crew',typed('hi70','Урон от обычных атак −@%.','Take @% less damage from normal attacks.',flat)),
 'Navy':tag('Морской Дозор','Navy','crew',plain('В своей зоне сокровища тебя отбрасывает на @% ближе.','Inside your own treasure area, incoming knockback sends you @% less far.',resist)),
 'Ninja':tag('Ниндзя','Ninja','other'),
 'Chambres':tag('Шамблз','Chambres','other'),
 "Buggy's Delivery":tag('Служба доставки Багги',"Buggy’s Delivery",'crew'),
 'Kuja Pirates':tag('Пираты Куджа','Kuja Pirates','crew'),
 'Revolutionary Army':tag('Революционная армия','Revolutionary Army','crew',typed('hi70','Тебя отбрасывает на @% ближе.','Incoming knockback sends you @% less far.',resist)),
 'Cipher Pol / Former Cipher Pol':tag('Сайфер Пол / бывшие агенты','Cipher Pol / Former Cipher Pol','crew',i=>['Навыки наносят на '+[2,4,6,10,15][i]+'% больше урона врагам с HP ≤'+(i===4?50:30)+'%.','Skills deal '+[2,4,6,10,15][i]+'% more damage to enemies at '+(i===4?50:30)+'% HP or below.']),
 'Germa 66':tag('Герма 66','Germa 66','crew'),
 'Blackbeard Pirates':tag('Пираты Чёрной Бороды','Blackbeard Pirates','crew',i=>[(i===4?'':'При HP ≥70%: ')+'Урон по атакерам +'+round[i]+'%.',(i===4?'':'At ≥70% HP: ')+'deal '+round[i]+'% more damage to Attackers.']),
 'Straw Hat Fleet':tag('Великий флот Соломенной Шляпы','Straw Hat Grand Fleet','crew',plain('При падении откат навыка 1 сокращается на @%.','Being downed cuts the Skill 1 cooldown by @%.',cd)),
 'Navy Admiral / Former Navy Admiral':tag('Адмирал / бывший адмирал','Admiral / Former Admiral','crew',typed('max','Урон по раннерам +@%.','Deal @% more damage to Runners.',round)),
 'Alabasta Kingdom':tag('Королевство Алабаста','Alabasta Kingdom','crew'),
 'Celestial Dragons / Former Celestial Dragons':tag('Небесные Драконы / бывшие Небесные Драконы','Celestial Dragons / Former Celestial Dragons','crew'),
 'Royalty / Former Royalty':tag('Королевские особы / бывшие королевские особы','Royalty / Former Royalty','other',plain('Победа над противником восстанавливает @% HP.','K.O.ing an enemy restores @% HP.',flat)),
 'Giant':tag('Гигант','Giant','other'),
 'Supreme Grade Sword Wielder':tag('Владелец меча высшего ранга','Supreme Grade Sword Wielder','other',typed('max','Урон по защитникам +@%.','Deal @% more damage to Defenders.',round)),
 'Great Grade Sword Wielder':tag('Владелец меча великого ранга','Great Grade Sword Wielder','other',plain('Захват сокровища сокращает откат навыка 2 на @%.','Capturing treasure cuts the Skill 2 cooldown by @%.',cd)),
 'Giant Pirate Crew':tag('Пираты-гиганты','Giant Pirate Crew','crew'),
 'The Five Elders':tag('Пять Старейшин','The Five Elders','crew'),
 'SWORD':tag('Секретный отряд SWORD','SWORD','crew')
};
const catalogTags=c=>[...new Set((Array.isArray(c?.tags)?c.tags:[]).filter(x=>typeof x==='string'&&x.trim()))];
function evaluate(rows){
 const sums=new Map();
 for(const {character,lv} of rows)if(Number.isInteger(lv)&&lv>=1&&lv<=100)for(const k of catalogTags(character)){
  const entry=sums.get(k)||{sum:0,count:0};entry.sum+=lv;entry.count++;sums.set(k,entry);
 }
 return [...sums].map(([key,state])=>{
  const entry=mark[key]||tag(key,key,'other'), reached=entry.steps.filter(x=>x.lv<=state.sum).at(-1);
  return {key,...state,...entry,reached,next:entry.steps.find(x=>x.lv>state.sum)};
 }).sort((a,b)=>Number(Boolean(b.reached))-Number(Boolean(a.reached))||Number(Boolean(b.steps.length))-Number(Boolean(a.steps.length))||b.sum-a.sum||a.en.localeCompare(b.en));
}
globalThis.OPBRSupportData=Object.freeze({mark,catalogTags,evaluate});
})();
