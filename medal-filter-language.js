import {conditionLabel} from './medal-filters.js?v=1';
export const filterLocale={
 en:{heading:'Medal Filters',eyebrow:'Advanced Search',conditions:'Activation Condition',effects:'Effect Type',tags:'Medal Tags',types:'Medal Type & Collection',color:'Color',event:'Event',favorite:'Favorite',owned:'Owned',matches:'Matches',reset:'Reset',apply:'Apply',close:'Close filters',jump:'Jump to a filter group',language:'Switch filters to Russian',remove:'Remove filter'},
 ru:{heading:'Фильтры медалей',eyebrow:'Точный подбор',conditions:'Условие активации',effects:'Тип эффекта',tags:'Теги медалей',types:'Тип медали и коллекция',color:'Цветные',event:'Ивентовые',favorite:'Избранные',owned:'У меня есть',matches:'Найдено',reset:'Сбросить',apply:'Применить',close:'Закрыть фильтры',jump:'Перейти к группе фильтров',language:'Переключить фильтры на английский',remove:'Убрать фильтр'}
};
export const englishEffects={
 cooldown:'Cooldown', 'damage-up':'Damage Increase', 'damage-down':'Damage Reduction',
 heal:'HP Recovery',capture:'Capture Speed',gauge:'Treasure Gauge',hp:'Max HP Increase',
 atk:'ATK Increase',def:'DEF Increase',crit:'CRIT Increase','status-short':'Status Effect Duration Reduction',
 'status-null':'Status Effect Nullification','status-add':'Status Effect Infliction',power:'Power Up / Down',speed:'Movement Speed Increase',
 skill1:'Skill 1',skill2:'Skill 2',dodge:'Dodge'
};
export const englishGroups={
 skill1:'Skill 1 Cooldown',skill2:'Skill 2 Cooldown',dodge:'Dodge',capture:'Capture Speed',spawn:'Speed on Spawn',
 'damage-up-less':'Damage ↑ with Fewer Treasures','damage-up-near':'Damage ↑ Near Allies',
 'damage-down-less':'Damage ↓ with Fewer Treasures','damage-down-away':'Damage ↓ Away from Allies',other:'Other Tags'
};
export const filterJumps=[
 ['conditions','Conditions','Условия'],['effects','Effects','Эффекты'],['tag-skill1','Skill 1','Навык 1'],['tag-skill2','Skill 2','Навык 2'],
 ['tag-capture','Capture','Захват'],['tag-dodge','Dodge','Уклонение'],['tag-damage-up-less','Damage ↑','Урон ↑'],
 ['tag-damage-down-less','Damage ↓','Урон ↓'],['types','Type & Collection','Тип и коллекция']
];

const ruTags={
 1:'Ист-Блю',2:'Гранд-Лайн',3:'Алабаста',4:'Небесный остров / Лонг-Ринг-Лонг-Лэнд',
 5:'Уотер-Севен / Эниес-Лобби',6:'Триллер-Барк',7:'Архипелаг Сабаоди / Остров женщин',8:'Война при Маринфорде',
 9:'Остров Рыболюдей',10:'Панк-Хазард',11:'Дрессроза',13:'Дзо / Тотто-Лэнд',
 14:'Морской дозор',15:'Ситибукаи / бывшие ситибукаи',16:'Пираты Соломенной Шляпы',17:'Пираты Альвиды',18:'Пираты Багги',19:'Пираты Чёрной Кошки',
 20:'Армада Крига',21:'Пираты Арлонга',23:'Барок Воркс / бывшие агенты',24:'Армия Бога',25:'Пираты Белоуса',26:'Пираты Красноволосого',
 27:'Пираты Кида',29:'Пираты Сердца',30:'Пираты Файртанк',31:'Пираты Куджа',
 33:'Сайфер Пол / бывшие агенты',35:'Революционная армия',37:'Пираты Солнца',38:'Семья Донкихота',
 39:'Парамеция',40:'Зоан',41:'Логия',42:'Капитан',43:'Боец',44:'Кок',45:'Навигатор',46:'Меткий стрелок',47:'Корабельный плотник',
 48:'Музыкант',49:'Археолог',50:'Врач',52:'Рыболюд',53:'Охотник за головами',54:'Адмирал / бывший адмирал',
 55:'Мантра',56:'Худшее поколение',57:'Ревери',58:'Монархи / бывшие монархи',59:'Ребёнок',60:'Названые братья',61:'Два года спустя',
 62:'Старший мичман',63:'Пираты Роджера / бывшие пираты Роджера',64:'Четыре императора',65:'Бикини',66:'Фильм «Паническое бегство»',
 67:'Капитан Морского дозора',68:'Начальник штаба',69:'Страна Вано',70:'Пираты Зверей',71:'Клан Кодзуки / вассалы Кодзуки',
 72:'Пираты Большой Мамочки',73:'Генерал сладостей',74:'Пираты Триллер-Барка',75:'Зомби',78:'Семья Шарлотты',79:'Карате рыболюдей',80:'Ньюкама',
 81:'Святая ночь',82:'Бедствие',83:'Пираты Чёрной Бороды',84:'Великий флот Соломенной Шляпы',85:'Агент разведки',86:'Рокусики',87:'Импел-Даун',
 88:'Вице-адмирал',89:'Хоуми',90:'Пираты Бонни',91:'Служба доставки Багги',92:'Сёстры Горгоны',93:'Камбр',94:'Ниндзя',95:'Минки',
 96:'Мушкетёр герцогства Мокомо',97:'Королевская птица',98:'Офицер-агент',99:'Королевство Алабаста',100:'Адмирал флота',101:'Армия Пики',
 102:'Армия Диаманте',103:'Тоби Роппо',104:'Джерма 66',105:'Командир Пиратов Белоуса',106:'Фильм «Сильный мир»',107:'Бывшие Пираты Рокса',
 108:'Фильм «Золото»',109:'Фильм «Z»',110:'Фильм «Красный»',111:'Рулевой',112:'Армия Требола',113:'МЕЧ',114:'Одиссея',
 115:'Прекрасные пираты',116:'Клуб Барто',117:'Летающие пираты',118:'Командир Революционной армии',119:'Хедлайнер',120:'Лже-Пираты Соломенной Шляпы',
 121:'Эггхед',122:'Серафим',123:'Пираты Великанов',124:'Великан',125:'Спутник',126:'Мировая знать',127:'Пираты Фокси',128:'Пять старейшин',
 129:'Владелец меча великого ранга',130:'Владелец меча высшего ранга'
};
export function filterTagLabel(id,name,language){return language==='ru'&&(ruTags[id]||name)||name;}
const extraConditions={
 'After receiving damage from an enemy which is 30% or more of your max HP':'После получения от врага урона в размере 30% или более от максимального HP',
 'When a damage-dealing Shock infliction has been nullified':'При нейтрализации шока, наносящего урон',
 "When an enemy begins capturing one of your team's Treasure Areas":'Когда враг начинает захватывать сокровище твоей команды',
 "When an enemy captures one of your team's Treasure Areas":'Когда враг захватывает сокровище твоей команды',
 'When attacked by an enemy with the Element you are strong against':'Когда тебя атакует враг с элементом, против которого ты силён',
 'When attacking an enemy with the Element you are strong against':'При атаке врага с элементом, против которого ты силён',
 'When attacking an enemy with the same Element':'При атаке врага с тем же элементом',
 "When upgrading a Medal, \"Happy Halloween! I'm Uta! I'll Trick You!\" Uta's Trick will cause the number of ★s to always be 3 no matter the effect.":'При улучшении медали трюк Уты всегда даёт 3★ независимо от эффекта',
 "When upgrading a Medal, Celestial Dragon's authority will cause the number of ★s to always be 3 no matter the effect.":'При улучшении медали власть Небесного Дракона всегда даёт 3★ независимо от эффекта',
 'When upgrading a Medal, the number of ★s for an assigned Trait may be untrue.':'При улучшении медали отображаемое число ★ трейта может отличаться от фактического'
};
const statusNames={Aflame:'Горение',Freeze:'Заморозка',Shock:'Шок',Tremor:'Тремор',Stun:'Оглушение','Sing-Sing':'Пение','Capture Block':'Блок захвата'};
const tagAlias={'Power users':'Пользователи дьявольских плодов','Long-Range Normal Attacks':'Дальнобойные обычные атаки'};
export function filterConditionLabel(text,lang,tags={}){
 if(lang!=='ru')return text==='Без условия'?'No condition':text;
 if(text==='Без условия')return text;
 const old=conditionLabel(text);if(old!==text)return old;
 if(Object.hasOwn(extraConditions,text))return extraConditions[text];
 const named=text.match(/^When (attacked by a|attacking a|the equipped character is) character type "([^"]+)"(?: enemy)?$/);
 if(named){
  const [verb,tag]=named.slice(1), id=Object.keys(tags).find(k=>tags[k].name===tag);
  const name=tagAlias[tag]||filterTagLabel(id,tag,'ru');
  return (verb==='attacked by a'?'Когда тебя атакует враг с тегом':verb==='attacking a'?'При атаке врага с тегом':'Если у персонажа с медалью есть тег')+' «'+name+'»';
 }
 const status=text.match(/^When (an enemy is inflicted with|attacked by an enemy inflicted with|attacking an enemy inflicted with|the enemy has inflicted you with) (.+)$/);
 if(status){
  const [verb,word]=status.slice(1);
  const lead={'an enemy is inflicted with':'Когда на враге действует статус','attacked by an enemy inflicted with':'Когда тебя атакует враг со статусом','attacking an enemy inflicted with':'При атаке врага со статусом','the enemy has inflicted you with':'Когда враг накладывает на тебя статус'}[verb];
  return lead+' «'+(statusNames[word]||word)+'»';
 }
 const buff=text.match(/^When (attacked by an enemy|attacking an enemy) whose (ATK|DEF) is boosted$/);
 if(buff)return (buff[1].startsWith('attacked')?'Когда тебя атакует враг с усиленной':'При атаке врага с усиленной')+' '+(buff[2]==='ATK'?'атакой':'защитой');
 const gauge=text.match(/^When you are in your (enemy|team)'s Treasure Area and the Treasure Gauge is (\d+)% or (less|more)$/);
 if(gauge)return 'В зоне '+(gauge[1]==='enemy'?'вражеского':'своего')+' сокровища, когда шкала заполнена на '+gauge[2]+'% или '+(gauge[3]==='less'?'меньше':'больше');
 return text;
}
