import {rank,mainTag,roleName} from './display.js';
import {roster} from './database.js';
const $=s=>document.querySelector(s), form=$('form'), params=new URLSearchParams(location.search);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const colors={Green:['Зелёный','#56d398'],Blue:['Синий','#60afff'],Dark:['Тёмный','#b096f6'],Light:['Светлый','#f8fafc'],Red:['Красный','#ff7179']};
const read=key=>{try{return new Set(JSON.parse(localStorage.getItem('opbr.'+key)||'[]'))}catch{return new Set()}};
const saved={fav:read('fav'),compare:read('compare')};
if(params.has('id')&&!params.has('info')) location.replace('profile.html?id='+encodeURIComponent(params.get('id')));
const single=params.has('id'),compare=params.get('mode')==='compare',favorites=params.has('fav');
const yearOf=c=>c.date?.slice(0,4)||(c.source!=='sheet'?'Без даты':'Старт');
const group={
 EX:c=>c.category==='Extreme',BF:c=>c.category.includes('Bounty Festival'),
 Step:c=>c.category.includes('Step Up'),Low:c=>c.stars<4,Free:c=>c.category.includes('Free'),Cola:c=>c.category==='Cola'
};
const patterns={
 'Игнорирование защиты':/(?:ignor(?:e[sd]?|ing)|disregard(?:ed|s)?) (?:the )?(?:enem(?:y|ies)(?:.s)? )?(?:DEF\b|defense)/i,
 'Игнорирование снижения урона':/(?:ignor(?:e[sd]?|ing)|disregard(?:ed|s)?) (?:the )?(?:enemy.s? )?damage reduction/i,
 'Восстановление HP':/recover.{0,40}HP/i,
 'Перезарядка':/cooldown/i,
 'Отбрасывание':/knockback/i,
 'Щит':/shield/i,
 'Неуязвимость':/invincib/i,
 'Идеальное уклонение':/perfect dodge/i,
 'Контратака':/counter attack|counterattack/i,
 'Захват':/captur/i,
 'Оглушение':/\bstun\b/i,
 'Заморозка':/freeze/i,
 'Шок':/\bshock\b/i,
 'Окаменение':/entrance|petrif/i,
 'Горение':/aflame|incinerate/i,
 'Тремор':/tremor/i
};
const headings=['Character Traits','Trait 1','Trait 2','Boost 1','Boost 2'];
async function start(){
 const [{characters,sources},guides,{profiles,traits}]=await roster();
 for(const label of Object.keys(patterns))form.elements.mechanic.add(new Option(label,label));
 const art=await fetch('data/art.json').then(r=>r.json());
 for(const [id,row] of Object.entries(art))if(row.art&& !guides[id]?.img)guides[id]={img:row.art};
 const translations=await fetch('data/translations.json').then(r=>r.json());
 for(const c of characters)if(translations[c.id]?.ru)guides[c.id]={...guides[c.id],ru:translations[c.id].ru};
 $('#results').classList.toggle('roster',!single&&!compare);
 const names=new Map(characters.filter(c=>guides[c.id]?.ru).map(c=>[c.name,guides[c.id].ru]));
 const years=[...new Set(characters.map(yearOf))].sort((a,b)=>(+a||0)-(+b||0));
 for(let i=1;i<=12;i++)form.elements.month.add(new Option(new Date(2020,i-1).toLocaleString('ru',{month:'long'}),String(i).padStart(2,'0')));
 for(const t of [...new Set(characters.flatMap(c=>c.tags))].sort())form.elements.tag.add(new Option(t,t));
 for(const field of form.elements)field.value=params.get(field.name)||'';
 $('#filters').hidden=single||compare;
 $('footer').innerHTML='Источник · <a href="'+escape(sources.sheet)+'">OPBR Characters Database</a> · <a href="https://www.pickmeup.pro/database/characters">PickMeUp — навыки, теги и названия</a> · Импорт '+escape(characters[0].updated)+'. Старт — версия доступна с запуска игры, точная дата в таблице не указана. Избранное и сравнение сохраняются в этом браузере.';
 function card(c){
  const profile=profiles[c.id];
  const sections=single||compare?profile.groups.map((ids,i)=>ids.length?'<details '+(single?'open':'')+'><summary>'+headings[i]+'</summary>'+ids.map(id=>'<p lang="en">'+escape(traits[id])+'</p>').join('')+'</details>':'').join(''):'';
  const filter=patterns[form.elements.mechanic.value];
  const hit=filter&&!single&&!compare?[...profile.skills.map((s,i)=>filter.test(s)?c.skills[i].name:null),...profile.groups.map((ids,i)=>ids.some(k=>filter.test(traits[k]))?headings[i]:null)].filter(Boolean):[];
  const g=guides[c.id]||{},ru=g.ru||names.get(c.name),date=c.date?c.date.split('-').reverse().join('.'):c.source!=='sheet'?'Без даты':'Старт игры';
  const button=(key,label)=>'<button data-key="'+key+'" data-id="'+c.id+'" aria-pressed="'+saved[key].has(c.id)+'">'+label+'</button>';
  const image=g.img?'<img loading="lazy" alt="" src="'+escape(g.img)+'">':'<span class="number">#'+c.id+'</span>';
  if(!single&&!compare){
   const [style,code]=rank(c),tag=mainTag(c),url=g.guide||'profile.html?id='+c.id;
   return '<article class="unit rank-'+style+'"><a class="line" href="'+escape(url)+'">'+image+'<em>'+code+'</em><div class="copy"><h3>'+escape(c.name)+'</h3><div>'+escape(ru||c.version)+'</div><small>'+(ru?escape(c.version)+' · ':'')+date+'</small></div></a>'+
    '<div class="chips"><span>'+c.color.split('-').map(x=>colors[x][0]).join(' / ')+'</span><span>'+escape(roleName(c.role))+'</span>'+(tag?'<a href="?tag='+encodeURIComponent(tag)+'">'+escape(tag)+'</a>':'')+'</div>'+
    (hit.length?'<small class="match">'+escape(hit.join(' · '))+'</small>':'')+
    '<div class="actions">'+button('fav',saved.fav.has(c.id)?'★ В избранном':'☆ В избранное')+button('compare',saved.compare.has(c.id)?'✓ Убрать':'+ Сравнить')+'</div></article>';
  }
  const tags=c.tags.map(t=>'<a class="more" href="?tag='+encodeURIComponent(t)+'">'+escape(t)+'</a>').join(' ');
  return '<article class="'+(single?'profile':'')+'" style="--tone:'+colors[c.color.split('-')[0]][1]+'">'+
   '<a class="line" href="'+(g.guide||"profile.html?id="+c.id)+'">'+image+'<div><small><b>'+escape(c.category)+'</b> · '+date+'</small><h3>'+escape(c.name)+'</h3>'+escape(c.version)+'</div></a>'+
   '<p>'+c.stars+' ★ · '+c.color.split('-').map(x=>colors[x][0]).join(' / ')+' · '+escape(c.role)+'</p>'+
   (hit.length?'<small>Упоминание · '+escape(hit.join(' · '))+'</small>':'')+(ru?'<strong>'+escape(ru)+'</strong>':'')+
   (single||compare?'<p>Командный бонус · '+escape(c.boost||'—')+'</p>'+c.skills.map((s,i)=>'<div><b>Skill '+(i+1)+'</b> · '+escape(s.name)+'<p lang="en">'+escape(profile.skills[i])+'</p>'+(s.power?.some(v=>v!=null)?'<p>Сила попадания по уровням (не общий урон) · '+s.power.map(v=>escape(v??'—')).join(' / ')+'</p>':'')+'</div>').join('')+'<div class="actions">'+(tags||'Теги не указаны')+'</div>':'')+
   ((single||compare)&&c.stats?'<p>'+escape(c.stats)+'</p>':'')+sections+(single?'<p>Базовый профиль №'+c.id+'. '+(g.guide?'Навыки и трейты см. в гайде.':'Полного перевода пока нет.')+'</p>':'')+
   '<div class="actions">'+(g.guide?'<a class="more" href="'+escape(g.guide)+'">Профиль</a>':'')+
   button('fav',saved.fav.has(c.id)?'★ В избранном':'☆ В избранное')+button('compare',saved.compare.has(c.id)?'Убрать из сравнения':'+ Сравнить')+'</div></article>';
 }
 function draw(){
  const {q='',group:k,role,color,month,tag,order}=Object.fromEntries(new FormData(form));
  const year=params.get('year');
  const pattern=patterns[form.elements.mechanic.value];
  const rows=characters.filter(c=>{
   if(single)return String(c.id)===params.get('id');
   if(compare)return saved.compare.has(c.id);
   const profile=profiles[c.id];
   if(pattern&&![...profile.skills,...profile.groups.flat().map(k=>traits[k])].some(t=>pattern.test(t)))return false;
   const words=[c.name,c.version,c.category,...c.tags,...c.skills.map(s=>s.name),names.get(c.name),guides[c.id]?.aliases].join(' ').toLowerCase();
   return (!favorites||saved.fav.has(c.id))&&(!k||group[k](c))&&c.role.includes(role)&&c.color.includes(color)&&
    (!month||c.date?.slice(5,7)===month)&&(!tag||c.tags.includes(tag))&&q.trim().toLowerCase().split(/\s+/).every(w=>words.includes(w));
  });
  const counts=years.map(y=>rows.filter(c=>yearOf(c)===y).length);
  $('#years').innerHTML=years.map((y,i)=>'<button aria-pressed="'+(y===year)+'" data-year="'+y+'" style="--size:'+100*counts[i]/Math.max(...counts,1)+'%">'+y+' <span>'+counts[i]+'</span></button>').join('');
  const list=rows.filter(c=>single||compare||!year||yearOf(c)===year).sort((a,b)=>(!a.date&&a.source!=='sheet')!==(!b.date&&b.source!=='sheet')?(!a.date&&a.source!=='sheet'?1:-1):((a.date||'').localeCompare(b.date||'')||a.id-b.id)*(order==='asc'?1:-1));
  $('#compare').textContent='Сравнение ('+saved.compare.size+')';
  $('#total').textContent=single?(list[0]?.name||'Версия не найдена'):((compare?'Сравнение':favorites?'Избранное':'Версии')+' · '+list.length);
  $('#results').innerHTML=list.map(card).join('')||'<p>'+(compare?'Добавьте персонажей кнопкой «+ Сравнить».':favorites?'Здесь появятся отмеченные версии.':'Нет совпадений.')+' <a class="more" href="catalog.html">Все версии</a></p>';
 }
 function update(){
  for(const [key,value] of new FormData(form))value?params.set(key,value):params.delete(key);
  history.replaceState(null,'',location.pathname+'?'+params);
  draw();
 }
 form.oninput=update;
 form.onsubmit=e=>e.preventDefault();
 $('#years').onclick=e=>{
  const y=e.target.closest('button')?.dataset.year;
  if(!y)return;
  if(params.get('year')===y)params.delete('year');else params.set('year',y);
  update();
 };
 $('#results').onclick=e=>{
  const {key,id}=e.target.dataset;
  if(!key)return;
  const set=saved[key];
  if(set.has(+id))set.delete(+id);else set.add(+id);
  try{localStorage.setItem('opbr.'+key,JSON.stringify([...set]))}catch{alert('Хранилище браузера недоступно')}
  draw();
 };
 draw();
}
start().catch(e=>{$('#total').textContent='Не удалось загрузить каталог. Обновите страницу.';console.error(e)});
