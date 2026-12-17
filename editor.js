import {roster,medalData} from './database.js';
const $=s=>document.querySelector(s),kind=$('#kind'),item=$('#item'),fields=$('#fields'),status=$('#status');
if(!['127.0.0.1','localhost'].includes(location.hostname)){
 document.querySelector('main').textContent='Редактор запускается локально через editor.cmd в папке проекта.';
 throw Error('Local editor only');
}
const [{characters},guides,{profiles,traits},original]=await roster();
const {items,tags}=await medalData();
let edits=structuredClone(original),draft,art;
const colors=['Red','Green','Blue','Dark','Light'];
const roles=['Attacker','Runner','Defender'];
const base={characters:characters.map(c=>({
 id:c.id,name:c.name,ru:guides[c.id]?.ru||'',version:c.version,stars:c.stars,category:c.category,color:c.color,role:c.role,date:c.date,tags:c.tags,boost:c.boost||'',stats:c.stats||'',
 skills:c.skills.map(v=>v.name),descriptions:profiles[c.id].skills,groups:profiles[c.id].groups.map(g=>g.map(k=>traits[k]))
})),medals:items,news:[]};
const lines=s=>s.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
const opts=(items)=>[...new Set(items)].sort();
const stringify=()=>JSON.stringify(edits,null,2)+'\n';
function records(){
 const a=new Map(base[kind.value].map(v=>[v.id,v]));
 for(const v of edits[kind.value])a.set(v.id,v);
 return [...a.values()];
}
function choose(id){
 const q=$('#search').value.toLowerCase();
 item.replaceChildren(new Option('+ Новая запись',''));
 for(const v of records()){
  const label=[v.name||v.title,v.version,v.ru].filter(Boolean).join(' · ');
  if(label.toLowerCase().includes(q))item.add(new Option(label,v.id));
 }
 item.value=String(id||'');
 show();
}
function field(name,label,value='',type='text',required=false){
 const l=document.createElement('label'),el=document.createElement(Array.isArray(type)?'select':type==='area'?'textarea':'input');
 l.textContent=label;
 el.name=name;el.required=required;
 if(Array.isArray(type)){for(const t of type)el.add(new Option(t,t))}
 else if(type!=='area')el.type=type;
 if(type!=='file')el.value=value??'';
 l.append(el);fields.append(l);return el;
}
function invalidate(){draft=null;$('#keep').disabled=true;$('#preview').textContent=''}
function show(){
 invalidate();fields.replaceChildren();
 const v=records().find(v=>v.id===+item.value)||{};
 art=v.art||'';
 if(kind.value==='news'){
  field('title','Заголовок',v.title,'text',true);field('date','Дата',v.date,'date',true);field('body','Текст объявления',v.body,'area',true);
 }else{
  field('name','Название',v.name,'text',true);
  if(kind.value==='characters'){
   field('ru','Русское имя',v.ru);field('version','Версия',v.version,'text',true);
   field('category','Категория',v.category||'Extreme',opts(characters.map(c=>c.category)));
   field('stars','Редкость',v.stars||4,[2,3,4]);field('date','Дата релиза',v.date,'date');
   field('color','Цвет',v.color||'Red',opts(characters.map(c=>c.color)));
   field('role','Класс',v.role||'Attacker',opts(characters.map(c=>c.role)));
   field('boost','Командный бонус',v.boost);field('stats','Характеристики с указанием уровня',v.stats,'area');
   field('tags','Теги, каждый с новой строки',v.tags?.join('\n'),'area');
   const upload=field('picture','Арт PNG, JPEG или WebP до 500 КБ','','file');upload.accept='image/png,image/jpeg,image/webp';
   for(let i=0;i<2;i++){field('s'+i,'Навык '+(i+1),v.skills?.[i],'text',true);field('d'+i,'Описание '+(i+1),v.descriptions?.[i],'area')}
   for(const [i,label] of ['Character Traits','Trait 1','Trait 2','Boost 1','Boost 2'].entries())field('g'+i,label+' · по одному на строку',v.groups?.[i].join('\n'),'area');
  }else{
   field('trait','Уникальный трейт',v.trait,'area',true);
   const el=field('tags','Теги · Ctrl для нескольких','',[],true);
   el.multiple=true;el.size=12;
   for(const [id,t] of Object.entries(tags).sort((a,b)=>a[1].name.localeCompare(b[1].name)))el.add(new Option(t.name,id,false,v.tags?.includes(+id)));
  }
 }
 const button=document.createElement('button');button.textContent='Предпросмотр';fields.append(button);
}
fields.oninput=invalidate;
fields.onsubmit=async e=>{
 e.preventDefault();invalidate();
 const form=new FormData(fields),f=Object.fromEntries(form);
 const id=+item.value||Math.max(900000000,...records().map(v=>v.id))+1;
 const updated=new Date().toISOString().slice(0,10);
 if(kind.value==='characters'){
  if(f.picture.size){
   if(f.picture.size>500000||!['image/png','image/jpeg','image/webp'].includes(f.picture.type))return status.textContent='Проверьте формат и размер арта';
   art=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(f.picture)});
  }
  draft={id,updated,name:f.name,ru:f.ru,version:f.version,category:f.category,stars:+f.stars,date:f.date||null,role:f.role,color:f.color,boost:f.boost,stats:f.stats,tags:lines(f.tags),skills:[f.s0,f.s1],descriptions:[f.d0,f.d1],groups:[0,1,2,3,4].map(i=>lines(f['g'+i])),art};
 }else if(kind.value==='medals')draft={id,updated,name:f.name,trait:f.trait,tags:form.getAll('tags').map(Number)};
 else draft={id,updated,...f};
 $('#preview').textContent=Object.entries(draft).filter(([k,v])=>k!=='art'&&v).map(([,v])=>Array.isArray(v)?v.flat().join('\n'):v).join('\n');
 if(draft.art){const img=new Image();img.src=draft.art;$('#preview').prepend(img)}
 $('#keep').disabled=false;
};
$('#keep').onclick=()=>{
 if(!draft)return;
 const a=edits[kind.value],i=a.findIndex(v=>v.id===draft.id);
 if(i<0)a.push(draft);else a[i]=draft;
 status.textContent='Черновик обновлён. Сохраните его в проект перед закрытием.';
 $('#search').value='';choose(draft.id);
};
$('#export').onclick=()=>{
 const a=document.createElement('a');a.download='edits.json';a.href=URL.createObjectURL(new Blob([stringify()],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#save').onclick=async()=>{
 try{
  const handle=await showSaveFilePicker({suggestedName:'edits.json',types:[{description:'JSON',accept:{'application/json':['.json']}}]});
  if(handle.name!=='edits.json')throw Error('Выберите data/edits.json');
  const writer=await handle.createWritable();await writer.write(stringify());await writer.close();status.textContent='Файл сохранён. Откройте локальный сайт для проверки.';
 }catch(e){status.textContent=e.message}
};
$('#import').onchange=async e=>{
 try{
  const incoming=JSON.parse(await e.target.files[0].text());
  for(const k of Object.keys(base)){
   const ids=new Set();
   if(!Array.isArray(incoming[k]))throw Error(k);
   for(const v of incoming[k]){
    if(!Number.isSafeInteger(v.id)||ids.has(v.id))throw Error(k);
    ids.add(v.id);
    if(k==='characters'&&(!v.name||!v.version||!v.role.split('-').every(r=>roles.includes(r))||!v.color.split('-').every(c=>colors.includes(c))||!Array.isArray(v.tags)||!Array.isArray(v.skills)||v.skills.length!==2||!Array.isArray(v.groups)||v.groups.length!==5||!v.groups.every(Array.isArray)||!Array.isArray(v.descriptions)||v.art&&!/^data:image\/(png|jpeg|webp);base64,/.test(v.art)))throw Error(k);
    if(k==='medals'&&(!v.name||!v.trait||!v.tags.every(t=>Object.hasOwn(tags,t))))throw Error(k);
    if(k==='news'&&(!v.title||!v.date||!v.body))throw Error(k);
   }
  }
  edits=incoming;choose();status.textContent='Импортировано в черновик.';
 }catch(e){status.textContent='Ошибка импорта. '+e.message}
};
$('#controls').onsubmit=e=>e.preventDefault();
kind.onchange=()=>{$('#search').value='';choose()};
$('#search').oninput=()=>choose();item.onchange=show;choose();
