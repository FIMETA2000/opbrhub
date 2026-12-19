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
 items.push(Object.freeze({id:'gem-prism-drift',ru:'Призматический поток',en:'Prism Drift',asset:'assets/profile/gem-prism-drift.webp',videoBase:'assets/profile/gem-prism-drift',position:'50% 50%',currency:'gems',price:90,rarity:'epic',kind:'animated'}));
 items.push(
  Object.freeze({id:'new-year-festive-castle',ru:'Праздничный замок',en:'Holiday Castle',asset:'assets/profile/new-year-festive-castle.webp',position:'63% 50%',currency:'new-year',price:5,rarity:'epic',kind:'photo'}),
  Object.freeze({id:'new-year-snowbound-castle',ru:'Заснеженный замок',en:'Snowbound Castle',asset:'assets/profile/new-year-snowbound-castle.webp',position:'35% 51%',currency:'new-year',price:1,rarity:'common',kind:'photo'})
 );
 const sources=Object.freeze({
  'new-year':Object.freeze({asset:'assets/shop/tokens/new-year.png',ru:'За новогодние токены',en:'For New Year tokens'}),
  halloween:Object.freeze({asset:'assets/shop/tokens/halloween.png',ru:'За хэллоуинские токены',en:'For Halloween tokens'}),
  gems:Object.freeze({asset:'assets/shop/gem.png',ru:'За гемы',en:'For gems'}),
  achievement:Object.freeze({asset:'assets/shop/achievement-cup.webp',ru:'За достижение',en:'From an achievement'})
 });
 globalThis.OPBRTokenCosmetics=Object.freeze({items:Object.freeze(items),sources});
})();