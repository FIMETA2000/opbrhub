import {roster} from './database.js';
const [{characters}]=await roster();
for(const [key,match] of Object.entries({
 ex:c=>c.category==='Extreme',bf:c=>c.category.includes('Bounty Festival'),
 step:c=>c.category.includes('Step Up'),low:c=>c.stars<4
})){
 const count=characters.filter(match).length;
 const word={one:'персонаж',few:'персонажа',many:'персонажей'}[new Intl.PluralRules('ru').select(count)];
 document.querySelector('.'+key+'-card .category-count').textContent=count+' '+word;
}
