(()=>{
 'use strict';
 const U=/^[0-9a-f-]{36}$/, C=/^[1-9][0-9]{0,8}$/;
 const account=()=>globalThis.OPBRAccountAPI;
 const cfg=globalThis.OPBRPlayerConfig||{};
 const db=/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||'')?'projects/'+cfg.projectId+'/databases/(default)/documents':'';
 const base=db?'https://firestore.googleapis.com/v1/'+db:'';
 const loginUrl=()=>account()?.local?'#player/login':(account()?.portal||cfg.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
 const signed=()=>Boolean(account()?.local&&account()?.session?.()?.id);
 const fail=(message)=>new Error(message);
 async function request(path,{data,token,missing=false}={}){
  if(!base)throw fail('Отзывы пока недоступны.');
  const headers={...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})};
  const r=await fetch(base+path,{method:data?'POST':'GET',headers,...(data?{body:JSON.stringify(data)}:{}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(missing&&r.status===404)return null;
  if(r.ok)return r.json();
  if(r.status===401)throw fail('Войди в профиль ещё раз.');
  if(r.status===403&&token)throw fail('Не удалось сохранить. Между публикациями нужна минута. Проверь также ограничения аккаунта.');
  throw fail(data&&path===':commit'?'Не удалось сохранить отзыв. Попробуй ещё раз.':'Не удалось загрузить отзывы. Попробуй ещё раз.');
 }
 const parent=id=>'/community_character_reviews/'+id;
 const name=(id,card)=>db+parent(id)+'/entries/'+card;
 function decode(d,id){
  const prefix=db+parent(id)+'/entries/';
  if(!d?.name?.startsWith(prefix))return null;
  const card=d.name.slice(prefix.length), f=d.fields||{}, text=f.text?.stringValue;
  const updated=f.updatedAt?.timestampValue;
  if(!U.test(card)||typeof text!=='string'||!Number.isFinite(Date.parse(updated)))return null;
  return {card,nick:f.nick?.stringValue||'Игрок OPBRBase',text,pros:f.pros?.stringValue||'',cons:f.cons?.stringValue||'',updated,
   created:f.createdAt?.timestampValue};
 }
 async function page(id,after){
  const structuredQuery={from:[{collectionId:'entries'}],orderBy:['updatedAt','__name__'].map(fieldPath=>({field:{fieldPath},direction:'DESCENDING'})),limit:16};
  if(after)structuredQuery.startAt={before:false,values:[{timestampValue:after.updated},{referenceValue:name(id,after.card)}]};
  const response=await request(parent(id)+':runQuery',{data:{structuredQuery}});
  if(!Array.isArray(response))throw fail('Не удалось загрузить отзывы.');
  const all=response.flatMap(r=>{const d=decode(r.document,id);return d?[d]:[]});
  return {items:all,next:all.length>=16?all.at(-1):null};
 }
 async function identify(){
  const s=await account()?.identity?.();
  if(!signed()||!s?.token||s.id!==account()?.session?.()?.id)throw fail('Войди в профиль, чтобы оставить отзыв.');
  return s;
 }
 const sv=stringValue=>({stringValue});
 const serverTime=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
 async function save(id,values){
  const text=values.text.trim(),pros=values.pros.trim(),cons=values.cons.trim();
  if(Array.from(text).length<3)throw fail('Напиши хотя бы три символа.');
  if(Array.from(text).length>1200||Array.from(pros).length>300||Array.from(cons).length>300)throw fail('Отзыв слишком длинный.');
  if([text,pros,cons].some(v=>/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v)))throw fail('В тексте есть недопустимые символы.');
  const [s,card]=await Promise.all([identify(),globalThis.OPBRPublicCard?.forChat()]);
  if(!U.test(card?.id||'')||!card.nick)throw fail('Сначала сохрани ник в профиле.');
  const previous=await request(parent(id)+'/entries/'+card.id,{missing:true});
  if(s.id!==account()?.session?.()?.id)throw fail('Сессия изменилась. Войди ещё раз.');
  const fields={nick:sv(card.nick),text:sv(text),pros:sv(pros),cons:sv(cons)};
  if(previous?.fields?.createdAt?.timestampValue)fields.createdAt=previous.fields.createdAt;
  const editing=Boolean(previous), post={update:{name:name(id,card.id),fields},currentDocument:editing?{updateTime:previous.updateTime}:{exists:false},updateTransforms:[...(!editing?[serverTime('createdAt')]:[]),serverTime('updatedAt')]};
  const rate={update:{name:db+'/community_character_review_rate/'+s.id,fields:{card:sv(card.id),character:sv(id)}},updateTransforms:[serverTime('lastAt')]};
  await request(':commit',{token:s.token,data:{writes:[post,rate]}});
  return card.id;
 }
 async function remove(id,card){
  const s=await identify();
  await request(':commit',{token:s.token,data:{writes:[{delete:name(id,card),currentDocument:{exists:true}}]}});
 }
 const el=(type,cls,text)=>{const n=document.createElement(type);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const btn=(label,cls='btn alt')=>{const b=el('button',cls,label);b.type='button';return b;};
 const date=new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeStyle:'short'});
 function mount(root,id){
  id=String(id);
  if(!root||!C.test(id)||root.dataset.reviewMounted)return;
  root.dataset.reviewMounted='true';
  const lead=el('div','opbr-review-intro'), copy=el('p','','Поделись опытом игры за этого персонажа.');
  const open=btn('Оставить отзыв','btn'); const signin=el('a','btn alt','Войти, чтобы написать');
  lead.append(copy,open,signin);
  const form=el('form','opbr-review-form');form.hidden=true;open.setAttribute('aria-expanded','false');
  function field(label, key,max,required){
   const holder=el('label','opbr-review-field',label),n=el('textarea');n.name=key;n.maxLength=max;n.rows=required?4:2;n.required=required;
   if(required)n.minLength=3;
   holder.append(n);return [holder,n];
  }
  const [textLabel,text]=field('Комментарий','text',1200,true),[plusLabel,pros]=field('Плюсы · необязательно','pros',300,false),[minusLabel,cons]=field('Минусы · необязательно','cons',300,false);
  const extra=el('details','opbr-review-optional');
  const extraFields=el('div','opbr-review-extra');extraFields.append(plusLabel,minusLabel);
  extra.append(el('summary','','Добавить плюсы и минусы'),extraFields);
  const formActions=el('div','opbr-review-actions'), send=btn('Опубликовать','btn');send.type='submit';
  const cancel=btn('Отмена'), note=el('p','opbr-review-note');note.setAttribute('role','status');formActions.append(send,cancel);
  form.append(textLabel,extra,formActions);
  const list=el('div','opbr-review-list');list.setAttribute('aria-label','Комментарии игроков');
  const more=btn('Показать ещё'), listNote=el('p','opbr-review-note');listNote.setAttribute('role','status');
  more.hidden=true;root.append(lead,form,note,listNote,list,more);
  let records=[],next=null, mine='',owner=false, busy=false, loading=false, writing=false, epoch=0, stopped=false;
  const updateAuth=()=>{const allowed=signed();open.hidden=!allowed;signin.hidden=allowed;signin.href=loginUrl();if(!allowed){form.hidden=true;open.setAttribute('aria-expanded','false');mine='';owner=false;}};
  let user='';
  async function syncRole(){
   const stamp=++epoch, uid=account()?.session?.()?.id||'';
   if(uid!==user){user=uid;mine='';owner=false;form.reset();form.hidden=true;open.setAttribute('aria-expanded','false');}
   updateAuth();
   if(!signed()){draw();return;}
   const [card,isOwner]=await Promise.all([globalThis.OPBRPublicCard?.ensure(false).catch(()=>null),globalThis.OPBRMailAPI?.owner().catch(()=>false)]);
   if(stopped||!root.isConnected||stamp!==epoch||uid!==account()?.session?.()?.id)return;
   if(card?.id)mine=card.id;
   owner=isOwner===true;draw();
  }
  function draw(){
   const frag=document.createDocumentFragment();
   for(const row of records){
    const card=el('article','opbr-review-card'),head=el('header','opbr-review-card-head');
    const who=el('a','opbr-review-author',row.nick);who.href='#player/card/'+row.card;
    const created=el('time','',date.format(new Date(row.updated)));created.dateTime=row.updated;
    head.append(who,created);card.append(head,el('p','opbr-review-text',row.text));
    if(row.pros||row.cons){
     const details=el('details','opbr-review-breakdown');
     const summary=el('summary','',row.pros&&row.cons?'Плюсы и минусы':row.pros?'Плюсы':'Минусы');
     const bits=el('dl','opbr-review-points');
     for(const [label,value] of [['Плюсы',row.pros],['Минусы',row.cons]])if(value){
      const block=el('div','opbr-review-point');block.append(el('dt','',label),el('dd','',value));bits.append(block);
     }details.append(summary,bits);card.append(details);
    }
    if(signed()&&(mine===row.card||owner)){
     const actions=el('div','opbr-review-actions');
     if(mine===row.card){const edit=btn('Редактировать');edit.onclick=()=>editForm(row);actions.append(edit);}
     const del=btn('Удалить');let armed=false;del.onclick=async()=>{
      if(!armed){armed=true;del.textContent='Подтвердить удаление';return;}
      if(writing)return;
      writing=true;del.disabled=true;
      try{await remove(id,row.card);if(!stopped){note.textContent='Отзыв удалён.';await load(true);}}
      catch(e){if(!stopped)note.textContent=e.message;}finally{writing=false;del.disabled=false;}
     };actions.append(del);card.append(actions);
    }
    frag.append(card);
   }
   list.replaceChildren(frag);
   open.textContent=records.some(x=>x.card===mine)?'Мой отзыв':'Оставить отзыв';
  }
  function editForm(row){
   if(!signed()||writing)return;
   form.hidden=false;open.setAttribute('aria-expanded','true');
   text.value=row?.text||'';pros.value=row?.pros||'';cons.value=row?.cons||'';extra.open=Boolean(row?.pros||row?.cons);
   send.textContent=row?'Сохранить изменения':'Опубликовать';note.textContent='';text.focus();
  }
  open.onclick=async()=>{
   if(busy||writing)return;
   busy=true;open.disabled=true;
   try{
    const uid=account()?.session?.()?.id;
    const card=await globalThis.OPBRPublicCard?.ensure(false);
    if(stopped||uid!==account()?.session?.()?.id)return;
    if(card?.id)mine=card.id;
    const r=records.find(item=>item.card===mine)||(mine?decode(await request(parent(id)+'/entries/'+mine,{missing:true}),id):null);
    if(!stopped&&uid===account()?.session?.()?.id)editForm(r);
   }catch(e){if(!stopped)note.textContent=e.message;}finally{busy=false;open.disabled=false;}
  };
  cancel.onclick=()=>{form.hidden=true;open.setAttribute('aria-expanded','false');open.focus();};
  form.onsubmit=async e=>{
   e.preventDefault();if(writing)return;
   const uid=account()?.session?.()?.id;
   writing=true;send.disabled=true;note.textContent='Сохраняю…';
   try{
    const author=await save(id,{text:text.value,pros:pros.value,cons:cons.value});
    if(stopped||uid!==account()?.session?.()?.id)return;
    mine=author;form.reset();form.hidden=true;open.setAttribute('aria-expanded','false');note.textContent='Отзыв опубликован.';
    await load(true);
   }catch(e){if(!stopped&&uid===account()?.session?.()?.id)note.textContent=e.message;}finally{writing=false;send.disabled=false;}
  };
  async function load(reset){
   if(stopped||!root.isConnected)return;
   if(loading){if(reset)setTimeout(()=>load(true),250);return;}
   loading=true;more.disabled=true;
   listNote.textContent='Загружаю отзывы…';
   try{
    const result=await page(id,reset?null:next);
    if(stopped||!root.isConnected)return;
    records=reset?result.items:[...new Map([...records,...result.items].map(x=>[x.card,x])).values()];
    next=result.next;
    more.textContent='Показать ещё';more.hidden=!next;more.onclick=()=>void load(false);
    listNote.textContent=records.length?'':'Пока нет отзывов. Твой может быть первым.';
    draw();
   }catch(e){
    if(!stopped){listNote.textContent=e.message;more.textContent='Повторить загрузку';more.hidden=false;more.onclick=()=>void load(reset);}
   }finally{loading=false;more.disabled=false;}
  }
  let intersection, started=false;
  const auth=()=>{if(!root.isConnected){dispose();return;}void syncRole();};
  function dispose(){stopped=true;intersection?.disconnect();window.removeEventListener('opbr:community-auth',auth);}
  root.opbrReviewDispose=dispose;
  window.addEventListener('opbr:community-auth',auth);
  updateAuth();
  const start=()=>{intersection?.disconnect();if(started||!root.isConnected)return;started=true;void load(true);auth();};
  root.opbrReviewStart=start;
  if(typeof IntersectionObserver==='function'){intersection=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))start();},{rootMargin:'240px'});intersection.observe(root);}else start();
 }
 globalThis.OPBRUnitReviews=Object.freeze({mount});
})();
