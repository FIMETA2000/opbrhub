(() => {
 'use strict';
 const rows=[
  ['pumpkin-plaza','Тыквенная площадь','Pumpkin Plaza','62% 55%'],
  ['shadow-castle','Замок теней','Shadow Castle','51% 62%'],
  ['moonlit-village','Лунная деревня','Moonlit Village','56% 58%'],
  ['midnight-ball','Полуночный бал','Midnight Ball','62% 56%'],
  ['pumpkin-courtyard','Тыквенный двор','Pumpkin Courtyard','65% 54%'],
  ['clocktower','Часовая башня','Clocktower','57% 54%']
 ];
 const items=rows.map(([slug,ru,en,position])=>Object.freeze({id:'halloween-'+slug,ru,en,asset:'assets/profile/halloween/'+slug+'.webp',position,currency:'halloween',price:1,rarity:'common',kind:'photo'}));
 items.push(
  Object.freeze({id:'gem-dressrosa-tyrant',ru:'Тиран Дрессрозы',en:'Tyrant of Dressrosa',asset:'assets/profile/gem-dressrosa-tyrant.webp',position:'65% 47%',currency:'gems',price:50,rarity:'rare',kind:'photo'}),
  Object.freeze({id:'gem-soul-king',ru:'Король душ',en:'Soul King',asset:'assets/profile/gem-soul-king.webp',position:'60% 43%',currency:'gems',price:50,rarity:'rare',kind:'photo'})
 );
 items.push(
  Object.freeze({id:'new-year-festive-castle',ru:'Праздничный замок',en:'Holiday Castle',asset:'assets/profile/new-year-festive-castle.webp',position:'63% 50%',currency:'new-year',price:5,rarity:'epic',kind:'photo'}),
  Object.freeze({id:'new-year-snowbound-castle',ru:'Заснеженный замок',en:'Snowbound Castle',asset:'assets/profile/new-year-snowbound-castle.webp',position:'35% 51%',currency:'new-year',price:1,rarity:'common',kind:'photo'})
 );
 const extra=[
  ['pirates','sunflower-field','Подсолнечное поле','Sunflower Field','50% 51%',1,'common'],
  ['pirates','drum-island','Остров Драм','Drum Island','70% 53%',1,'common'],
  ['pirates','coral-reef','Коралловый риф','Coral Reef','59% 55%',1,'common'],
  ['pirates','bubble-grove','Роща пузырей','Bubble Grove','65% 52%',1,'common'],
  ['pirates','colosseum','Колизей','Colosseum','54% 62%',1,'common'],
  ['strawhat','going-merry','Гоинг Мерри','Going Merry','76% 54%',1,'common'],
  ['blackbeard','hachinosu','Хатиносу','Hachinosu','42% 47%',2,'rare'],
  ['egghead','future-island','Эггхед','Egghead','58% 50%',1,'common']
 ];
 for(const [currency,slug,ru,en,position,price,rarity] of extra){
  const id=currency+'-'+slug;
  items.push(Object.freeze({id,ru,en,asset:'assets/profile/'+id+'.webp',position,currency,price,rarity,kind:'photo'}));
 }
 const pixelCovers={
  'gift-square':['winter','Площадь подарков','Gift Square','Большая ёлка, гирлянда над площадью и дым над домиками.','A big tree, street garland and chimney smoke.'],
  'frozen-rink':['winter','Каток под звёздами','Starlit Rink','Два снеговика у катка, праздничные огни и снежные хлопья.','Two snowmen, festive lights and soft snowfall.'],
  'lantern-woods':['winter','Лес фонариков','Lantern Woods','Лесная избушка, тёплые фонари и заснеженные ёлки.','A wooded cabin, lanterns and frosted evergreens.'],
  'polar-express':['winter','Северный экспресс','Northern Express','Поезд с гирляндой, пар из трубы и снежная платформа.','A garland-lit train, steam and a snowy platform.'],
  'mansion-courtyard':['halloween','Особняк при луне','Moonlit Mansion','Свет в окнах и летучие мыши над крышей.','Lit windows and bats above the rooftop.'],
  'pumpkin-harvest':['halloween','Тыквенный урожай','Pumpkin Harvest','Тыквы с огоньками и светлячки над полем.','Glowing pumpkins and fireflies over the field.'],
  'ghost-galleon':['halloween','Корабль-призрак','Ghost Galleon','Холодные фонари и призрачный туман над водой.','Cold lanterns and ghostly mist above the sea.'],
  'witchwood-trail':['halloween','Ведьмин лес','Witchwood Trail','Мерцающие фонари и блуждающие огни среди деревьев.','Flickering lanterns and wandering lights among the trees.'],
  'beach':['beach','Пиратская бухта','Pirate Cove','Пенная кромка прибоя, блики на воде и парус вдали.','Breaking surf, water glints and a distant sail.']
 };
 for(const [slug,[group,ru,en]] of Object.entries(pixelCovers)){
  const beach=group==='beach', currency=beach?'gems':group==='winter'?'new-year':'halloween';
  items.push(Object.freeze({id:'pixel-'+slug,ru,en,asset:'assets/pixel-profile/'+slug+'.webp',position:'55% 50%',currency,price:beach?50:20,rarity:beach?'rare':'legendary',kind:'photo',pixel:slug}));
 }
 const effects=[
  ['fx-halloween-pumpkins','Падающие тыквы','Falling Pumpkins','halloween',3,'rare'],
  ['fx-halloween-bats','Летучие мыши','Bats','halloween',3,'rare'],
  ['fx-new-year-garlands','Новогодние гирлянды','Holiday Garlands','new-year',3,'rare'],
  ['fx-new-year-ornaments','Новогодние игрушки','Holiday Ornaments','new-year',3,'rare']
 ];
 for(const [id,ru,en,currency,price,rarity] of effects)items.push(Object.freeze({id,ru,en,currency,price,rarity,kind:'effect'}));
 const gemLooks=[
  ['site-design','site-copper-forge','copper-forge','Медная кузня','Copper Forge',100,'rare'],
  ['site-design','site-silver-mist','silver-mist','Серебряный туман','Silver Mist',300,'epic'],
  ['site-design','site-lavender-snow','lavender-snow','Лавандовый снег','Lavender Snow',300,'epic'],
  ['site-design','site-gold-vault','gold-vault','Золотая сокровищница','Gold Vault',700,'legendary'],
  ['site-design','site-amethyst-prism','amethyst-prism','Аметистовая призма','Amethyst Prism',1000,'arcane'],
  ['avatar-frame','avatar-copper-glow','copper-glow','Медное сияние','Copper Glow',150,'rare'],
  ['avatar-frame','avatar-silver-glow','silver-glow','Серебряное сияние','Silver Glow',300,'epic'],
  ['avatar-frame','avatar-gold-glow','gold-glow','Золотое сияние','Gold Glow',700,'legendary'],
  ['avatar-frame','avatar-obsidian-glow','obsidian-glow','Обсидиановое сияние','Obsidian Glow',1000,'arcane']
 ];
 for(const [kind,id,style,ru,en,price,rarity] of gemLooks)items.push(Object.freeze({kind,id,style,ru,en,price,rarity,currency:'gems'}));
 const winterThemes=[
  ['alpine','Альпийское Рождество','Alpine Christmas','new-year',20,'legendary'],
  ['aurora','Северное сияние','Northern Lights','gems',200,'epic'],
  ['harbor','Рождественская гавань','Christmas Harbor','new-year',20,'legendary'],
  ['garden','Лавандовый сад','Lavender Garden','gems',200,'epic']
 ];
 for(const [key,ru,en,currency,price,rarity] of winterThemes)items.push(Object.freeze({
  kind:'site-design',id:'site-winter-'+key,style:'winter-'+key,asset:'assets/winter-preview/'+key+'.webp?pixel=2',ru,en,currency,price,rarity
 }));
 const sources=Object.freeze({
  pirates:Object.freeze({asset:'assets/shop/tokens/pirates.png',ru:'За пиратские токены',en:'For Pirate tokens'}),
  strawhat:Object.freeze({asset:'assets/shop/tokens/strawhat.png',ru:'За токены Мугивар',en:'For Straw Hat tokens'}),
  blackbeard:Object.freeze({asset:'assets/shop/tokens/blackbeard.png',ru:'За токены Пиратов Чёрной Бороды',en:'For Blackbeard Pirates tokens'}),
  egghead:Object.freeze({asset:'assets/shop/tokens/egghead.png',ru:'За токены Эггхеда',en:'For Egghead tokens'}),
  'new-year':Object.freeze({asset:'assets/shop/tokens/new-year.png',ru:'За новогодние токены',en:'For New Year tokens'}),
  halloween:Object.freeze({asset:'assets/shop/tokens/halloween.png',ru:'За хэллоуинские токены',en:'For Halloween tokens'}),
  gems:Object.freeze({asset:'assets/shop/gem.png',ru:'За гемы',en:'For gems'}),
  achievement:Object.freeze({asset:'assets/shop/achievement-cup.webp',ru:'За достижение',en:'From an achievement'})
 });
 const levels=Object.freeze(['common','rare','epic','legendary','arcane']);
 const rank=value=>value?Math.max(0,levels.indexOf(value)):-1;
 globalThis.OPBRTokenCosmetics=Object.freeze({items:Object.freeze(items),sources,rank});
})();