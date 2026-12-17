const $=s=>document.querySelector(s), form=$('form'), params=new URLSearchParams(location.search);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const colors={Green:['Зелёный','#56d398'],Blue:['Синий','#60afff'],Dark:['Тёмный','#b096f6'],Light:['Светлый','#f8fafc'],Red:['Красный','#ff7179']};
const read=key=>{try{return new Set(JSON.parse(localStorage.getItem('opbr.'+key)||'[]'))}catch{return new Set()}};
const saved={fav:read('fav'),compare:read('compare')};
const single=params.has('id'),compare=params.get('mode')==='compare',favorites=params.has('fav');
const yearOf=c=>c.date?.slice(0,4)||(c.source==='pick'?'Без даты':'Старт');
const group={
 EX:c=>c.category==='Extreme',BF:c=>c.category.includes('Bounty Festival'),
 Step:c=>c.category.includes('Step Up'),Low:c=>c.stars<4,Free:c=>c.category.includes('Free'),Cola:c=>c.category==='Cola'
};
const load=async name=>{
 const r=await fetch('data/'+name+'.json');
 if(!r.ok)throw Error(r.status);
 return r.json();
};
async function start(){
 const [{characters,sources},guides,{details,extra}]=await Promise.all([load('characters'),load('guides'),load('details')]);
 characters.push(...extra);
 for(const c of characters)Object.assign(c,details[c.id]);
 const names=new Map(characters.filter(c=>guides[c.id]).map(c=>[c.name,guides[c.id].ru]));
 const years=[...new Set(characters.map(yearOf))].sort((a,b)=>(+a||0)-(+b||0));
 for(let i=1;i<=12;i++)form.elements.month.add(new Option(new Date(2020,i-1).toLocaleString('ru',{month:'long'}),String(i).padStart(2,'0')));
 for(const t of [...new Set(characters.flatMap(c=>c.tags))].sort())form.elements.tag.add(new Option(t,t));
 for(const field of form.elements)field.value=params.get(field.name)||'';
 $('#filters').hidden=single||compare;
 $('footer').innerHTML='Источник · <a href="'+escape(sources.sheet)+'">OPBR Characters Database</a> · <a href="https://www.pickmeup.pro/database/characters">PickMeUp — навыки, теги и названия</a> · Импорт '+escape(characters[0].updated)+'. Старт — версия доступна с запуска игры, точная дата в таблице не указана. Избранное и сравнение сохраняются в этом браузере.';
 function card(c){
  const g=guides[c.id]||{},ru=g.ru||names.get(c.name),date=c.date?c.date.split('-').reverse().join('.'):c.source==='pick'?'Без даты':'Старт игры';
  const button=(key,label)=>'<button data-key="'+key+'" data-id="'+c.id+'" aria-pressed="'+saved[key].has(c.id)+'">'+label+'</button>';
  const image=g.img?'<img loading="lazy" alt="" src="'+escape(g.img)+'">':'<span class="number">#'+c.id+'</span>';
  const tags=c.tags.map(t=>'<a class="more" href="?tag='+encodeURIComponent(t)+'">'+escape(t)+'</a>').join(' ');
  return '<article class="'+(single?'profile':'')+'" style="--tone:'+colors[c.color.split('-')[0]][1]+'">'+
   '<a class="line" href="?id='+c.id+'">'+image+'<div><small><b>'+escape(c.category)+'</b> · '+date+'</small><h3>'+escape(c.name)+'</h3>'+escape(c.version)+'</div></a>'+
   '<p>'+c.stars+' ★ · '+c.color.split('-').map(x=>colors[x][0]).join(' / ')+' · '+escape(c.role)+'</p>'+
   (ru?'<strong>'+escape(ru)+'</strong>':'')+
   (single||compare?'<p>Командный бонус · '+escape(c.boost||'—')+'</p>'+c.skills.map((s,i)=>'<div><b>Skill '+(i+1)+'</b> · '+escape(s.name)+(s.power?.some(v=>v!=null)?'<p>Сила попадания по уровням · '+s.power.map(v=>escape(v??'—')).join(' / ')+'</p>':'')+'</div>').join('')+'<div class="actions">'+(tags||'Теги не указаны')+'</div>':'')+
   (single?'<p>Базовый профиль №'+c.id+'. '+(g.guide?'Навыки и трейты см. в гайде.':'Подробные характеристики, описания навыков и трейты ещё не добавлены.')+'</p>':'')+
   '<div class="actions">'+(g.guide?'<a class="more" href="'+escape(g.guide)+'">Гайд</a>':'')+
   button('fav',saved.fav.has(c.id)?'★ В избранном':'☆ В избранное')+button('compare',saved.compare.has(c.id)?'Убрать из сравнения':'+ Сравнить')+'</div></article>';
 }
 function draw(){
  const {q='',group:k,role,color,month,tag,order}=Object.fromEntries(new FormData(form));
  const year=params.get('year');
  const rows=characters.filter(c=>{
   if(single)return String(c.id)===params.get('id');
   if(compare)return saved.compare.has(c.id);
   const words=[c.name,c.version,c.category,...c.tags,...c.skills.map(s=>s.name),names.get(c.name),guides[c.id]?.aliases].join(' ').toLowerCase();
   return (!favorites||saved.fav.has(c.id))&&(!k||group[k](c))&&c.role.includes(role)&&c.color.includes(color)&&
    (!month||c.date?.slice(5,7)===month)&&(!tag||c.tags.includes(tag))&&q.trim().toLowerCase().split(/\s+/).every(w=>words.includes(w));
  });
  const counts=years.map(y=>rows.filter(c=>yearOf(c)===y).length);
  $('#years').innerHTML=years.map((y,i)=>'<button aria-pressed="'+(y===year)+'" data-year="'+y+'" style="--size:'+100*counts[i]/Math.max(...counts,1)+'%">'+y+' <span>'+counts[i]+'</span></button>').join('');
  const list=rows.filter(c=>single||compare||!year||yearOf(c)===year).sort((a,b)=>a.source!==b.source?(a.source==='pick'?1:-1):((a.date||'').localeCompare(b.date||'')||a.id-b.id)*(order==='asc'?1:-1));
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
