import {medalData,read} from './preview-db.js';
export async function mountMedals(root){
const $=s=>root.querySelector(s),form=$('form'),build=$('#build');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const notice=s=>$('#notice').textContent=s;
function restore(key){try{return JSON.parse(localStorage.getItem(key))||[]}catch{return []}}
function persist(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{notice('Сохранение в браузере недоступно. Скопируйте ссылку на набор.');return false}}
async function start(){
 const [{items,tags},images]=await Promise.all([medalData(),read('medal-images')]);if(!root.isConnected)return;
 const byId=new Map(items.map(m=>[m.id,m]));
 const parse=ids=>ids.map(Number).filter(id=>byId.has(id)).slice(0,3);
 let selected=parse((new URLSearchParams(location.search).get('set')||'').split(','));
 let visible=36,replace=-1,tab='effects',saved=restore('opbr.sets');
 const fav=new Set(restore('opbr.medals'));
 const image=m=>images[m.id]?'<img decoding="async" loading="lazy" src="'+esc(images[m.id])+'" alt="">':'';
 const normalized=value=>value.toLowerCase().replace(/[\p{P}]+/gu,' ').replace(/\s+/g,' ').trim();
 const names=m=>m.tags.map(t=>tags[t].name).join(' · ');
 for(const [id,t] of Object.entries(tags).sort((a,b)=>a[1].name.localeCompare(b[1].name)))form.elements.tag.add(new Option(t.name,id));
 function menu(index=-1){
  $('#saved').replaceChildren(new Option('Мои наборы ('+saved.length+')',''));
  saved.forEach((ids,i)=>$('#saved').add(new Option(Array.from(new Set(parse(ids))).map(n=>byId.get(n).name.replace(/ Medal$/,'')+(ids.filter(x=>x===n).length>1?' ×'+ids.filter(x=>x===n).length:'')).join(' + '),String(i))));
  $('#saved').value=index<0?'':String(index);
  $('#forget').disabled=index<0;
 }
 function render(){
  const set=selected.map(id=>byId.get(id)),counts={};
  for(const m of set)for(const t of m.tags)counts[t]=(counts[t]||0)+1;
  const active=Object.entries(counts).filter(([,n])=>n>=2);
  const slots=[0,1,2].map(i=>{
   const m=set[i];
   if(!m)return '<div class="slot empty">+ Медаль '+(i+1)+'</div>';
   return '<div class="slot">'+image(m)+'<strong>'+esc(m.name)+'</strong><div><button data-replace="'+i+'" aria-pressed="'+(replace===i)+'">'+(replace===i?'Отмена':'Заменить')+'</button><button data-remove="'+i+'" aria-label="Убрать медаль '+(i+1)+'">×</button></div></div>';
  });
  const summary=active.map(([t,n])=>'<p><b>'+esc(tags[t].name)+' ×'+n+'</b> · '+esc(n===3?tags[t].trio:tags[t].pair)+'</p>').join('');
  build.innerHTML='<div class="slots">'+slots.join('')+'</div>'+
   (set.length?'<div class="tabs"><button data-tab="effects" aria-pressed="'+(tab==='effects')+'">Эффекты</button><button data-tab="tags" aria-pressed="'+(tab==='tags')+'">Теги · '+active.length+'</button></div>'+
   (tab==='effects'?set.map(m=>'<p><b>'+esc(m.name)+'</b> · '+esc(m.trait)+'</p>').join(''):'<p>'+Object.entries(counts).map(([t,n])=>esc(tags[t].name)+' ×'+n).join(' · ')+'</p>')+
   '<h3>Бонусы набора</h3>'+(summary||'<p>Нет совпадающих тегов</p>'):'');
  $('#save').disabled=$('#share').disabled=$('#clear').disabled=!set.length;
  cards();
 }
 function cards(){
  if(!root.isConnected)return;
  const {q,tag,effect}=Object.fromEntries(new FormData(form));
  const re=effect?new RegExp(effect,'i'):null;
  const remaining=selected.filter((_,i)=>i!==replace).map(n=>byId.get(n));
  const common=m=>m.tags.filter(t=>remaining.some(other=>other.tags.includes(t))).length;
  const rows=items.filter(m=>(!form.elements.fav.checked||fav.has(m.id))&&(!tag||m.tags.includes(+tag))&&(!re||re.test(m.trait))&&
   normalized([m.name,m.trait,names(m),...m.variants].join(' ')).includes(normalized(q)));
  if(replace>=0)rows.sort((a,b)=>common(b)-common(a));
  $('#total').textContent=(replace>=0?'Замена для '+byId.get(selected[replace]).name:'Медали')+' · '+rows.length;
  $('#results').innerHTML=(rows.slice(0,visible).map(m=>{
   const chosen=selected.includes(m.id),full=selected.length===3&&replace<0;
   return '<article style="--tone:'+(chosen?'var(--accent)':'var(--border)')+'"><div class="line">'+image(m)+'<h3>'+esc(m.name)+'</h3></div><small>'+esc(names(m))+'</small><p>'+esc(m.trait)+'</p>'+
   (replace>=0?'<b>Общих тегов · '+common(m)+'</b>':'')+
   '<div class="actions"><button data-select="'+m.id+'" aria-pressed="'+chosen+'" '+(full?'disabled':'')+'>'+(replace>=0?'Заменить':chosen?'+ Ещё одну':'+ В набор')+'</button><button data-fav="'+m.id+'" aria-pressed="'+fav.has(m.id)+'">'+(fav.has(m.id)?'★ В избранном':'☆ В избранное')+'</button></div></article>';
  }).join('')||'<p>Нет совпадений</p>')+(rows.length>visible?'<button type="button" class="more-results" data-more>Показать ещё</button>':'');
 }
 function update(){
  replace=-1;notice('');
  const url=new URL(location.href);if(selected.length)url.searchParams.set('set',selected.join(','));else url.searchParams.delete('set');history.replaceState(history.state,'',url);
  menu(saved.findIndex(ids=>ids.join()===selected.join()));render();
 }
 $('#save').onclick=()=>{
  if(!saved.some(a=>a.join()===selected.join()))saved.push([...selected]);
  if(persist('opbr.sets',saved))notice('Набор сохранён в браузере.');
  menu(saved.findIndex(a=>a.join()===selected.join()));
 };
 $('#saved').onchange=e=>{if(e.target.value===''){menu();return}selected=parse(saved[+e.target.value]);update()};
 $('#forget').onclick=()=>{const i=$('#saved').value;if(i==='')return;saved.splice(+i,1);persist('opbr.sets',saved);menu();notice('Набор удалён из сохранённых. Текущий состав оставлен на экране.')};
 $('#share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notice('Ссылка скопирована.')}catch{notice(location.href)}};
 $('#clear').onclick=()=>{selected=[];update()};
 root.addEventListener('click',e=>{
  const data=e.target.dataset;
  if(data.more!=null){visible+=36;cards();return;}
  if(data.fav){
   const id=+data.fav;if(fav.has(id))fav.delete(id);else fav.add(id);
   persist('opbr.medals',[...fav]);cards();
  }else if(data.tab){tab=data.tab;render()}
  else if(data.replace!=null){replace=replace===+data.replace?-1:+data.replace;render();if(replace>=0)form.scrollIntoView()}
  else if(data.remove!=null){selected.splice(+data.remove,1);update()}
  else if(data.select){
   if(replace>=0)selected[replace]=+data.select;else if(selected.length<3)selected.push(+data.select);
   update();notice('В наборе '+selected.length+' из 3');if(selected.length===3)build.scrollIntoView();
  }
 });
 form.oninput=()=>{visible=36;cards()};form.onreset=()=>{visible=36;setTimeout(cards)};form.onsubmit=e=>e.preventDefault();
 menu();render();
}
await start();
}
