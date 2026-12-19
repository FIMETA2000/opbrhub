(()=>{
'use strict';
const g=globalThis, A=()=>g.OPBRCommunitySupportAPI;
const tr=(ru,en)=>g.OPBRLang?.language==='en'?en:ru;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=c=>g.OPBRLocale?.name(c)||c.name||'';
const ver=c=>g.OPBRLocale?.version(c.version)||c.version||'';
const profile=id=>Number(id)===178?'#akainu':'#profile/'+Number(id);
const art=c=>/^(?:images|assets)\/[a-z0-9_.\/ -]+\.(?:webp|png|jpe?g|avif)(?:\?v=[0-9]+)?$/i.test(c?.img||'')&&!c.img.includes('..')?'<img src="'+esc(c.img)+'" alt="" loading="lazy" decoding="async">':'';
const btn=(a,text,alt=true)=>'<button type="button" class="btn'+(alt?' alt':'')+'" data-support-action="'+a+'">'+text+'</button>';
const byId=()=>new Map(A().roster().map(x=>[Number(x.id),x]));
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function card(r,{moderation=false,state=false}={}){
 const units=byId(), char=units.get(Number(r.character)), builderLink=!moderation&&r.status!=='pending'&&r.status!=='declined'?g.OPBRSupportBuilder?.linkFor?.(r.ids):'', st={pending:tr('На рассмотрении','Pending'),approved:tr('Одобрено','Approved'),declined:tr('Отклонено','Declined')};
 return '<article class="box cs-card"><header><div><h4>'+esc(r.title)+'</h4><p class="meta"><a href="#player/card/'+esc(r.author)+'">'+esc(r.nick)+'</a>'+(moderation&&char?' · <a href="'+profile(char.id)+'">'+esc(name(char))+' · '+esc(ver(char))+'</a>':'')+'</p></div>'+(state&&st[r.status]?'<span class="cs-state" data-state="'+r.status+'">'+st[r.status]+'</span>':'')+'</header><ol class="cs-mini">'+r.ids.map(id=>{const c=units.get(id);return '<li>'+(c?'<a href="'+profile(id)+'" title="'+esc(name(c)+' · '+ver(c))+'">'+art(c)+'<span>'+esc(name(c))+'</span></a>':'<span>#'+id+'</span>')+'</li>';}).join('')+'</ol>'+(r.note?'<p class="cs-note">'+esc(r.note)+'</p>':'')+(moderation?'<footer>'+btn('approve',tr('Одобрить и опубликовать','Approve and publish'),false)+btn('decline',tr('Отклонить','Decline'))+'</footer>':builderLink?'<footer><a class="btn alt" href="'+esc(builderLink)+'">'+tr('Открыть в конструкторе','Open in support builder')+'</a></footer>':'')+'</article>';
}
function markup(id){
 return '<div class="cs-community" data-community-support="'+Number(id)+'"><div class="cs-head"><div><h3>'+tr('Саппорт сообщества','Community support')+'</h3><p class="meta">'+tr('Здесь публикуются подборки, одобренные админом.','Lineups are shown here after admin approval.')+'</p></div><div class="cs-actions">'+btn('propose',tr('Предложить свой саппорт','Suggest a lineup'),false)+'<span data-cs-mine></span>'+(g.OPBRSupportBuilder?'<a class="btn alt" href="#support">'+tr('Собрать саппорт','Build a lineup')+'</a>':'')+'</div></div><div data-cs-message class="meta" role="status"></div><div data-cs-records></div><details class="cs-public"><summary>'+tr('Одобренные подборки','Approved lineups')+'</summary><div class="cs-list" data-cs-list></div><p class="meta" data-cs-status role="status"></p><div data-cs-more></div></details></div>';
}
function build(host,id,done){
 if(host.querySelector('dialog.cs-dialog'))return;
 const dlg=document.createElement('dialog');dlg.className='cs-dialog';dlg.setAttribute('aria-labelledby','cs-form-title');
 const close=()=>{dlg.close();dlg.remove();};
 if(!A().viewer()){
  dlg.innerHTML='<div class="cs-dialog-head"><h3 id="cs-form-title">'+tr('Предложить свой саппорт','Suggest a lineup')+'</h3>'+btn('close',tr('Закрыть','Close'))+'</div><p>'+tr('Войди в профиль, чтобы отправить подборку. Смотреть одобренные подборки можно и без входа.','Sign in to submit a lineup. You can browse approved lineups without signing in.')+'</p><a class="btn" href="'+esc(A().login())+'">'+tr('Войти в профиль','Sign in')+'</a>';
  host.append(dlg);dlg.querySelector('button').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();return;
 }
 const units=byId();
 const entries=[...units.values()].map(c=>[c,norm([c.name,c.ru,c.aliases,c.jp,c.en,c.nameEn,c.version,name(c),ver(c)].filter(Boolean).join(' '))]);
 const saved=[...new Set((g.OPBRSupportBuilder?.savedLineup?.()||[]).map(Number))].filter(id=>units.has(id)).slice(0,10);
 let ids=[],cap=24,busy=false;
 dlg.innerHTML='<form class="cs-form"><div class="cs-dialog-head"><h3 id="cs-form-title">'+tr('Предложить свой саппорт','Suggest a lineup')+'</h3>'+btn('close',tr('Закрыть','Close'))+'</div><p class="meta">'+tr('Выбери 10 разных версий персонажей. До одобрения подборку увидите только ты и владелец сайта.','Pick 10 different character versions. Only you and the site owner can see it before approval.')+'</p><label>'+tr('Название подборки','Lineup title')+'<input name="title" required minlength="3" maxlength="64" placeholder="'+tr('Например: Зоны и стойкость','e.g. Treasure defense')+'"></label>'+(saved.length?'<div class="cs-actions">'+btn('import',tr('Взять из конструктора','Use builder lineup'))+'</div>':'')+'<div class="cs-selected" aria-label="'+tr('Выбранные персонажи','Selected characters')+'" data-cs-selected></div><label>'+tr('Поиск по имени или версии','Search by name or version')+'<input type="search" name="search" placeholder="Luffy / Луффи" autocomplete="off"></label><div class="cs-grid" data-cs-grid></div><div data-cs-picker-more></div><label>'+tr('Почему этот саппорт хорош? (необязательно)','Why does this lineup work? (optional)')+'<textarea name="note" maxlength="500" rows="2"></textarea></label><div class="cs-form-footer"><button type="submit" class="btn" disabled>'+tr('Отправить на рассмотрение','Submit for review')+'</button><span data-cs-form-status role="status" aria-live="polite"></span></div></form>';
 const q=s=>dlg.querySelector(s), form=q('form'), search=form.elements.search, count=q('[data-cs-selected]'), grid=q('[data-cs-grid]'), more=q('[data-cs-picker-more]'), send=q('[type=submit]'), feedback=q('[data-cs-form-status]');
 function paint(focus){
  count.innerHTML='<b>'+ids.length+'/10</b>'+Array.from({length:10},(_,i)=>{
   const c=units.get(ids[i]);return c?'<button type="button" data-cs-unit="'+ids[i]+'" title="'+esc(name(c))+'" aria-label="'+esc(tr('Убрать ','Remove ')+name(c))+'">'+art(c)+'<span aria-hidden="true">×</span></button>':'<span class="cs-slot" aria-hidden="true">'+(i+1)+'</span>';
  }).join('');
  const terms=norm(search.value).split(' ').filter(Boolean), found=entries.filter(([c,key])=>terms.every(x=>key.includes(x)||String(c.id)===x));
  grid.innerHTML=found.slice(0,cap).map(([c])=>{const picked=ids.includes(Number(c.id));return '<button type="button" data-cs-unit="'+Number(c.id)+'" aria-pressed="'+picked+'"'+(!picked&&ids.length>=10?' disabled':'')+'>'+art(c)+'<span><strong>'+esc(name(c))+'</strong><small>'+esc(ver(c))+'</small></span></button>';}).join('');
  if(!found.length)grid.innerHTML='<p class="meta">'+tr('Никого не нашли.','No characters found.')+'</p>';
  more.innerHTML=cap<found.length?btn('characters',tr('Ещё персонажи','More characters')):'';
  send.disabled=busy||ids.length!==10;
  if(focus){const b=dlg.querySelector('.cs-grid [data-cs-unit="'+focus+'"]:not(:disabled)');(b||search).focus({preventScroll:true});}
 }
 search.addEventListener('input',()=>{cap=24;paint();});
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const unit=Number(b.dataset.csUnit);
  if(units.has(unit)){
   if(ids.includes(unit))ids=ids.filter(n=>n!==unit);else if(ids.length<10)ids.push(unit);
   paint(unit);return;
  }
  if(b.dataset.supportAction==='import'){if(!ids.length||confirm(tr('Заменить выбранных персонажей составом из конструктора?','Replace your current picks with the builder lineup?'))){ids=[...saved];paint();}return;}
  if(b.dataset.supportAction==='characters'){cap+=24;paint();(more.querySelector('button')||search).focus({preventScroll:true});}
  if(b.dataset.supportAction==='close')close();
 });
 dlg.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close();});
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||ids.length!==10)return;
  busy=true;send.disabled=true;feedback.textContent=tr('Отправляем…','Submitting…');
  try{await A().submit(id,{title:form.elements.title.value,note:form.elements.note.value,ids:[...ids]});close();done();}
  catch(e){feedback.textContent=e.message;}
  finally{busy=false;send.disabled=ids.length!==10;}
 });
 host.append(dlg);paint();dlg.showModal();
}
function mount(host){
 if(!host||host.dataset.mounted||!A())return;host.dataset.mounted='1';
 const id=host.dataset.communitySupport, q=s=>host.querySelector(s), outer=q('details');
 const list=q('[data-cs-list]'), status=q('[data-cs-status]'), more=q('[data-cs-more]'), records=q('[data-cs-records]'), message=q('[data-cs-message]');
 let next=null, loaded=false, busy=false, seq=0;
 const auth=()=>{++seq;records.replaceChildren();q('[data-cs-mine]').innerHTML=A().viewer()?btn('mine',tr('Мои заявки','My submissions')):'';};
 const controller=new AbortController();
 g.addEventListener('opbr:community-auth',auth,{signal:controller.signal});host.opbrSupportDispose=()=>controller.abort();
 auth();
 async function pub(){
  if(busy)return;busy=true;status.textContent=tr('Загружаем…','Loading…');more.replaceChildren();
  try{const out=await A().list(id,next);if(!host.isConnected)return;
   list.insertAdjacentHTML('beforeend',out.rows.map(r=>card(r)).join(''));next=out.next;loaded=true;
   status.textContent=list.children.length?'':tr('Одобренных подборок пока нет.','No approved lineups yet.');
   if(next)more.innerHTML=btn('more',tr('Ещё подборки','More lineups'));
  }catch{status.textContent=tr('Не удалось загрузить подборки.','Could not load lineups.');more.innerHTML=btn('more',tr('Повторить','Retry'));}
  finally{busy=false;}
 }
 outer.addEventListener('toggle',()=>{if(outer.open&&!loaded)void pub();});
 async function mine(){
  const t=++seq;records.textContent=tr('Загружаем заявки…','Loading submissions…');
  try{const rows=await A().mine(id);if(t!==seq||!host.isConnected)return;records.innerHTML=rows.length?rows.map(r=>card(r,{state:true})).join(''):'<p class="meta">'+tr('Для этого персонажа у тебя пока нет заявок.','You have no submissions for this character.')+'</p>';}
  catch(e){if(t===seq)records.textContent=e.message;}
 }
 host.opbrSupportPropose=()=>build(host,id,()=>{message.textContent=tr('Саппорт отправлен на рассмотрение.','Lineup submitted for review.');if(records.childNodes.length)void mine();});
 host.addEventListener('click',e=>{
  if(e.target.closest('dialog'))return;
  const a=e.target.closest('[data-support-action]')?.dataset.supportAction;
  if(a==='propose')host.opbrSupportPropose();
  if(a==='mine')void mine();
  if(a==='more')void pub();
 });
}
function moderation(root){
 const uid=g.OPBRAccountAPI?.session?.()?.id;
 root.innerHTML='<section class="cs-moderation"><div class="cs-head"><div><h1>'+tr('Заявки на саппорт','Support submissions')+'</h1><p class="meta">'+tr('Подборка появится на странице персонажа только после твоего одобрения.','A lineup appears on the character page only after you approve it.')+'</p></div><div class="cs-actions"><a class="btn alt" href="#player">'+tr('В профиль','Back to profile')+'</a>'+btn('refresh',tr('Обновить','Refresh'))+'</div></div><p class="meta" data-cs-moderation-status role="status"></p><div data-cs-queue class="cs-list"></div></section>';
 const page=root.querySelector('section'), status=page.querySelector('[role=status]'), list=page.querySelector('[data-cs-queue]'), refresh=page.querySelector('[data-support-action=refresh]');
 const live=()=>page.isConnected&&g.OPBRAccountAPI?.session?.()?.id===uid;
 const controller=new AbortController();page.opbrSupportDispose=()=>controller.abort();
 g.addEventListener('opbr:community-auth',()=>{if(!live()&&page.isConnected){list.replaceChildren();refresh.disabled=true;status.textContent=tr('Сессия изменилась. Открой раздел заново.','Session changed. Reopen this page.');}},{signal:controller.signal});
 let pending=false;
 function lock(v){pending=v;refresh.disabled=v;list.querySelectorAll('button').forEach(b=>b.disabled=v);}
 async function refreshList(result=''){
  if(pending)return;lock(true);status.textContent=tr('Загружаем…','Loading…');
  try{const rows=await A().queue();if(!live())return;
   list.innerHTML=rows.map(r=>card(r,{moderation:true})).join('');
   const empty=rows.length?'':tr('Новых заявок нет.','No pending submissions.');
   status.textContent=[result,empty].filter(Boolean).join(' ');
   [...list.children].forEach((node,i)=>node.addEventListener('click',async e=>{
    const a=e.target.closest('[data-support-action]')?.dataset.supportAction;
    if(pending||!['approve','decline'].includes(a))return;
    if(a==='decline'&&!confirm(tr('Отклонить эту подборку?','Decline this lineup?')))return;
    lock(true);status.textContent=tr('Сохраняем решение…','Saving decision…');
    try{await A().resolve(rows[i],a==='approve');if(!live())return;lock(false);await refreshList(a==='approve'?tr('Подборка опубликована.','Lineup published.'):tr('Заявка отклонена.','Submission declined.'));}
    catch(e){if(live())status.textContent=e.message;}
    finally{if(live())lock(false);}
   }));
  }catch(e){if(live())status.textContent=e.message;}
  finally{if(live())lock(false);}
 }
 refresh.onclick=()=>refreshList();void refreshList();
}
g.OPBRCommunitySupport=Object.freeze({markup,mount,moderation});
})();
