(() => {
 'use strict';
 const SUBTITLES=['Что нового','Исправлено','Удалено'];
 const SYMBOLS=[['•','Белая точка'],['✅','Готово'],['🛠️','Инструменты'],['🐞','Ошибка'],['✨','Новинка'],['🗑️','Удалено'],['⚠️','Важно'],['📌','Закрепить']];
 const cleanBody=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').join('\n'):typeof v==='string'?v:'';
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=String(text);return el;};
 const control=(text,click,cls='btn alt')=>{const b=make('button',cls,text);b.type='button';b.addEventListener('click',click);return b;};
 const datePattern=/^\d{4}-\d{2}-\d{2}$/;
 function realDate(value){
  if(typeof value!=='string'||!datePattern.test(value))return false;
  const t=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value;
 }
 function today(){
  const d=new Date(), pad=x=>String(x).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
 }
 let serial=0;
 function mount(section,{entries=[],owner=false,onSave}={}){
  if(!section||typeof section.prepend!=='function')return ()=>{};
  if(typeof section.opbrUpdatesEditorDispose==='function')section.opbrUpdatesEditorDispose();
  if(owner!==true||typeof onSave!=='function')return ()=>{};
  const map=new Map();
  for(const x of Array.isArray(entries)?entries:[]){
   if(!x||typeof x.id!=='string'||!x.id||map.has(x.id))continue;
   map.set(x.id,{id:x.id,title:typeof x.title==='string'?x.title:'',date:realDate(x.date)?x.date:today(),body:cleanBody(x.body)});
  }
  const tools=make('div','opbr-updates-tools');
  const toolbar=make('div','opbr-updates-toolbar');
  const panel=make('section','opbr-updates-panel');panel.hidden=true;panel.id='opbr-updates-panel-'+(++serial);
  const live=make('p','opbr-updates-live');live.setAttribute('role','status');
  const added=[];let disposed=false,active=null;
  const button=control('Новое обновление',()=>open(null,button),'btn opbr-updates-new');
  button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');
  toolbar.append(button);tools.append(toolbar,panel,live);section.prepend(tools);
  const attached=new Set();
  for(const el of section.querySelectorAll('[data-update-id]')){
   const entry=map.get(el.dataset.updateId);
   if(!entry||attached.has(entry.id))continue;
   attached.add(entry.id);
   const slot=make('div','opbr-updates-edit-slot');
   const edit=control('Редактировать',()=>open(entry.id,edit));
   edit.setAttribute('aria-label','Редактировать: '+(entry.title||entry.date));
   edit.setAttribute('aria-controls',panel.id);
   slot.append(edit);el.append(slot);added.push(slot);
  }
  const remaining=[...map.values()].filter(x=>!attached.has(x.id));
  if(remaining.length){
   const wrap=make('div','opbr-updates-pick');const select=make('select');select.id=panel.id+'-existing';
   const label=make('label','','Запись для редактирования');label.htmlFor=select.id;wrap.append(label,select);
   for(const x of remaining){const opt=make('option','',x.date+' · '+(x.title||'Без заголовка'));opt.value=x.id;select.append(opt);}
   const edit=control('Редактировать',()=>open(select.value,edit));edit.setAttribute('aria-controls',panel.id);wrap.append(edit);toolbar.append(wrap);
  }
  function open(id,trigger){
   if(disposed||active?.busy)return;
   const entry=id?map.get(id):null;if(id&&!entry)return;
   if(active)close(false);
   panel.hidden=false;live.textContent='';button.setAttribute('aria-expanded',String(!entry));
   if(trigger!==button)trigger.setAttribute('aria-expanded','true');
   const heading=make('h2','',entry?'Редактировать обновление':'Новое обновление');heading.id=panel.id+'-heading';panel.setAttribute('aria-labelledby',heading.id);
   const form=make('form','opbr-updates-form');
   const title=make('input');title.type='text';title.name='title';title.maxLength=100;title.required=true;title.value=entry?.title||'';
   const date=make('input');date.type='date';date.name='date';date.required=true;date.value=entry?.date||today();
   const content=(entry?.body||'').replace(/\r\n?/g,'\n');
   const [first,...tail]=content.split('\n');
   const existing=SUBTITLES.find(s=>s.toLowerCase()===first.trim().toLowerCase());
   const subtitle=make('select');subtitle.name='subtitle';
   for(const v of ['',...SUBTITLES]){const opt=make('option','',v||'Без подзаголовка');opt.value=v;subtitle.append(opt);}
   subtitle.value=entry?(existing||''):'Что нового';
   const body=make('textarea');body.name='body';body.required=true;body.rows=7;
   body.value=existing?tail.join('\n').trimStart():content;
   body.placeholder='Пиши с новой строки. Кнопка • добавляет пункт списка.';
   const updateLimit=()=>{body.maxLength=4000-(subtitle.value?subtitle.value.length+1:0);body.setCustomValidity('');};
   subtitle.addEventListener('change',updateLimit);updateLimit();
   const field=(text,input,note)=>{
    const wrap=make('div','opbr-updates-field');const label=make('label','',text);input.id=panel.id+'-'+input.name;label.htmlFor=input.id;wrap.append(label,input);
    if(note){const small=make('small','',note);small.id=input.id+'-hint';input.setAttribute('aria-describedby',small.id);wrap.append(small);}
    input.addEventListener('input',()=>input.setCustomValidity(''));return wrap;
   };
   const inputs=make('div','opbr-updates-fields');
   inputs.append(field('Заголовок',title,'До 100 символов.'),field('Дата',date));
   const text=field('Текст обновления',body,'Значки вставляются в текст. Нажми •, чтобы начать пункт списка.');
   const symbols=make('div','opbr-updates-symbols');symbols.setAttribute('role','group');symbols.setAttribute('aria-label','Значки для текста');
   const set=(value,start,end,position)=>{
    if(body.value.length-(end-start)+value.length>body.maxLength){body.setCustomValidity('Для значка не осталось места.');body.reportValidity();return;}
    body.focus({preventScroll:true});
    body.setRangeText(value,start,end,'end');if(position!==undefined)body.setSelectionRange(position,position);
    body.dispatchEvent(new Event('input',{bubbles:true}));
   };
   for(const [symbol,label] of SYMBOLS){
    const mark=control(symbol,()=>{
     const start=body.selectionStart,end=body.selectionEnd;
     if(symbol!=='•'){set(symbol,start,end);return;}
     const from=start===0?0:body.value.lastIndexOf('\n',start-1)+1;
     if(/^•(?:\s|$)/u.test(body.value.slice(from)))return body.focus({preventScroll:true});
     set('• ',from,from,start+2);
    },'chip opbr-updates-symbol');
    mark.title=label;mark.setAttribute('aria-label',label);symbols.append(mark);
   }
   text.insertBefore(symbols,body);
   body.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||body.selectionStart!==body.selectionEnd)return;
    const start=body.selectionStart,from=body.value.lastIndexOf('\n',start-1)+1;
    const remaining=body.value.indexOf('\n',start),lineEnd=remaining<0?body.value.length:remaining;
    if(start!==lineEnd||!/^•\s/u.test(body.value.slice(from,start)))return;
    e.preventDefault();
    if(body.value.slice(from+2,start).trim())set('\n• ',start,start);
    else set('',from,start,from);
   });
   const actions=make('div','opbr-updates-actions');
   const save=make('button','btn','Сохранить');save.type='submit';
   const cancel=control('Отмена',()=>close(true));
   actions.append(save,cancel);
   const output=make('p','opbr-updates-live');output.setAttribute('role','status');
   const record={busy:false,trigger};active=record;
   form.append(inputs,field('Подзаголовок',subtitle),text,actions,output);panel.replaceChildren(heading,form);
   panel.scrollIntoView({block:'nearest'});title.focus({preventScroll:true});
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(record.busy||active!==record||disposed)return;
    const payload={id:entry?.id||'',title:title.value.trim(),date:date.value,body:[subtitle.value,body.value.replace(/\r\n?/g,'\n').trim()].filter(Boolean).join('\n')};
    const invalid=!payload.title||payload.title.length>100?[title,'Введи заголовок до 100 символов.']:!realDate(payload.date)?[date,'Проверь дату.']:!body.value.trim()||payload.body.length>4000?[body,'Введи текст до 4 000 символов.']:null;
    if(invalid){const [input,message]=invalid;input.setCustomValidity(message);input.reportValidity();return;}
    record.busy=true;save.disabled=true;cancel.disabled=true;output.textContent='Сохраняю…';delete output.dataset.error;
    try{
     const result=await onSave(payload);
     if(result?.ok===false||result?.error)throw result;
     if(disposed||active!==record||!section.contains(tools))return;
     record.busy=false;
     const savedId=typeof result?.id==='string'?result.id:payload.id;
     if(savedId)map.set(savedId,{...payload,id:savedId});
     close(true);live.textContent='Обновление сохранено.';
    }catch(err){
     if(disposed||active!==record||!section.contains(tools))return;
     const key=String(err?.code??err?.status??'').toLowerCase();
     output.textContent=/unauth|forbid|permission/i.test(key)?'Нет прав на сохранение. Войди под аккаунтом владельца.':'Не удалось сохранить. Текст остался в форме, можно попробовать ещё раз.';
     output.dataset.error='true';record.busy=false;save.disabled=false;cancel.disabled=false;
    }
   });
  }
  function close(focus){
   if(!active||active.busy)return;
   const {trigger}=active;active=null;panel.hidden=true;panel.replaceChildren();button.setAttribute('aria-expanded','false');
   if(trigger!==button)trigger.removeAttribute('aria-expanded');
   if(focus&&trigger.isConnected)trigger.focus({preventScroll:true});
  }
  function dispose(){disposed=true;active=null;tools.remove();for(const slot of added)slot.remove();if(section.opbrUpdatesEditorDispose===dispose)delete section.opbrUpdatesEditorDispose;}
  section.opbrUpdatesEditorDispose=dispose;
  return dispose;
 }
 window.OPBRUpdatesEditor=Object.freeze({mount});
})();
