import {medalData,read} from './database.js';
const $=s=>document.querySelector(s),form=$('form'),build=$('#build');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const storeKey='opbr.medals';
async function start(){
 const [{items,tags},images]=await Promise.all([medalData(),read('medal-images')]);
 const byId=new Map(items.map(m=>[m.id,m]));
 const selected=new Set((new URLSearchParams(location.search).get('set')||'').split(',').map(Number).filter(id=>byId.has(id)).slice(0,3));
 const fav=new Set();
 try{for(const id of JSON.parse(localStorage.getItem(storeKey)||'[]'))fav.add(id)}catch{}
 for(const [id,t] of Object.entries(tags).sort((a,b)=>a[1].name.localeCompare(b[1].name)))form.elements.tag.add(new Option(t.name,id));
 const names=m=>m.tags.map(t=>tags[t].name).join(' · ');
 function render(){
  const counts={},set=Array.from(selected,id=>byId.get(id));
  for(const m of set)for(const t of m.tags)counts[t]=(counts[t]||0)+1;
  const active=Object.entries(counts).filter(([,n])=>n>=2);
  build.innerHTML='<h2>Набор · '+set.length+'/3</h2><div class="line">'+set.map(m=>'<button data-remove="'+m.id+'">'+esc(m.name)+' ×</button>').join('')+'</div>'+
   (set.length?'<h3>Совпадения тегов</h3>'+(active.map(([t,n])=>'<p><b>'+esc(tags[t].name)+' ×'+n+'</b> · '+esc(n===3?tags[t].trio:tags[t].pair)+'</p>').join('')||'<p>Пока нет совпадений</p>')+
   '<h3>Уникальные трейты</h3>'+set.map(m=>'<p>'+esc(m.name)+' · '+esc(m.trait)+'</p>').join('')+'<small>Бонусы показаны по отдельности. Ограничения, дополнительные характеристики и итоговые проценты не рассчитаны.</small>':'');
  const {q,tag,effect}=Object.fromEntries(new FormData(form));
  const rows=items.filter(m=>(!form.elements.fav.checked||fav.has(m.id))&&(!tag||m.tags.includes(+tag))&&(!effect||new RegExp(effect,'i').test(m.trait))&&
   [m.name,m.trait,names(m),...m.variants].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  $('#total').textContent='Медали · '+rows.length;
  $('#results').innerHTML=rows.map(m=>'<article style="--tone:'+(selected.has(m.id)?'#ffac47':'#395475')+'"><div class="line">'+(images[m.id]?'<img loading="lazy" src="'+encodeURI(images[m.id])+'" alt="">':'')+'<h3>'+esc(m.name)+'</h3></div><small>'+esc(names(m))+'</small><p>'+esc(m.trait)+'</p><div class="actions"><button data-select="'+m.id+'" aria-pressed="'+selected.has(m.id)+'" '+(set.length===3&&!selected.has(m.id)?'disabled':'')+'>'+(selected.has(m.id)?'Убрать':'+ В набор')+'</button><button data-fav="'+m.id+'" aria-pressed="'+fav.has(m.id)+'">'+(fav.has(m.id)?'★ В избранном':'☆ В избранное')+'</button></div></article>').join('')||'<p>Нет совпадений</p>';
 }
 document.addEventListener('click',e=>{
  const {select,remove,fav:id}=e.target.dataset;
  if(id){
   if(fav.has(+id))fav.delete(+id);else fav.add(+id);
   try{localStorage.setItem(storeKey,JSON.stringify([...fav]))}catch{alert('Хранилище недоступно')}
  }else if(select||remove){
   const key=+(select||remove);
   if(selected.has(key))selected.delete(key);else if(selected.size<3)selected.add(key);
   history.replaceState(null,'',location.pathname+(selected.size?'?set='+[...selected].join(','):''));
  }else return;
  render();
 });
 form.oninput=render;
 form.onreset=()=>setTimeout(render);
 form.onsubmit=e=>e.preventDefault();
 render();
}
start().catch(e=>{$('#total').textContent='Не удалось загрузить медали';console.error(e)});
