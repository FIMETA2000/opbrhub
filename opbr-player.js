(() => {
 'use strict';
 const api=globalThis.OPBRAccountAPI;
 const $=(s,r=document)=>r.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const icon=k=>globalThis.OPBRIcons?.icon(k)||'';
 const uri=s=>typeof s==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=\d+)?$/i.test(s)?s:'';
 const avatarValue=s=>typeof s==='string'&&s.length<=120000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s)?s:'';
 const handle=s=>String(s||'').trim().replace(/^https?:\/\/t\.me\//i,'').replace(/^@/,'').replace(/\/$/,'');
 const items=x=>Array.isArray(x)?[...new Set(x.map(Number).filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,3):[];
 const clean=(p={})=>({name:String(p.name||'').trim().slice(0,30),bio:String(p.bio||'').trim().slice(0,240),telegram:/^[A-Za-z0-9_]{5,32}$/.test(p.telegram||'')?p.telegram:'',game:/^\d{1,20}$/.test(p.game||'')?p.game:'',avatar:avatarValue(p.avatar),characters:items(p.characters),medals:items(p.medals)});
 const empty=()=>clean({});
 const people=(typeof REAL_OPBR!=='undefined'?REAL_OPBR.characters:[]).map(c=>({id:Number(c.id),name:globalThis.OPBRLocale?.name(c)||c.ru||c.name,sub:globalThis.OPBRLocale?.version?.(c)||c.version,img:uri(c.img)}));
 let medalsPromise,epoch=0;
 function getMedals(){
  return medalsPromise??=Promise.all(['medals','medal-images','medal-colors'].map((f,i)=>fetch('data/'+f+'.json').then(r=>{if(!r.ok)throw Error('Не удалось загрузить медали.');return r.json()}).catch(e=>{if(i===0)throw e;return {}})))
  .then(([data,images,colors])=>data.items.map(m=>({id:Number(m.id),name:m.name,img:uri(colors[m.id]||images[m.id])})))
  .catch(e=>{medalsPromise=null;throw e});
 }
 function image(src,alt='',cls=''){return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt)+'" decoding="async">':''}
 function updateTop(){
  const t=$('#player-entry');
  if(t){t.hidden=!(api.local||api.portal);t.href=api.local?'#player':(api.portal?api.portal+'/#player':'#player');}
 }
 function welcome(){
  if(!(api.local||api.portal)||api.session()||api.hasGuest()||location.hash.startsWith('#player')||$('#player-prompt'))return;
  const dlg=document.createElement('dialog');dlg.id='player-prompt';dlg.className='player-dialog';dlg.setAttribute('aria-labelledby','player-welcome-title');
  const base=api.local?'':api.portal+'/';
  dlg.innerHTML='<p class="eyebrow">OPBRBase · Профиль игрока</p><h2 id="player-welcome-title">Собери свою команду</h2><p>Создай профиль с любимыми персонажами и медалями или продолжи как гость.</p><div class="player-welcome-actions"><a class="btn" href="'+esc(base)+'#player/register">Зарегистрироваться</a><button type="button" class="chip" data-guest>Войти гостем</button></div><a class="player-signin" href="'+esc(base)+'#player/login">Уже есть профиль? Войти</a>';
  document.body.append(dlg);dlg.addEventListener('click',e=>{if(e.target.closest('[data-guest]'))api.skip();if(e.target.closest('a,[data-guest]'))dlg.close()});
  dlg.addEventListener('cancel',()=>api.skip());dlg.addEventListener('close',()=>dlg.remove());
  dlg.showModal();
 }
 function auth(root,mode){
  const sign=mode==='register', title=sign?'Создать профиль':'Войти в профиль';
  root.innerHTML='<section class="player-auth"><p class="eyebrow">OPBRBase · Профиль игрока</p><h1>'+title+'</h1><p>'+(sign?'Можно указать выдуманный адрес. Мы не отправляем письма и SMS. Запомни адрес и пароль: восстановление по почте не предусмотрено.':'Используй адрес и пароль, которые выбрал при регистрации.')+'</p><form><label>Почта<input name="email" type="email" autocomplete="username" required maxlength="160" placeholder="pirate@example.com"></label><label>Пароль<input name="password" type="password" autocomplete="'+(sign?'new-password':'current-password')+'" minlength="'+(sign?'8':'1')+'" maxlength="72" required></label><button class="btn" type="submit">'+title+'</button><p class="player-status" role="status"></p></form><p><a class="player-signin" href="#player/'+(sign?'login':'register')+'">'+(sign?'Уже есть профиль? Войти':'Создать новый профиль')+'</a> · <a href="#home" data-guest>Продолжить как гость</a></p></section>';
  $('[data-guest]',root).onclick=api.skip;
  const form=$('form',root);
  form.addEventListener('submit',async e=>{
   e.preventDefault(); const b=$('button',form),status=$('[role=status]',form);
   const f=new FormData(form);b.disabled=true;status.textContent='Подключаюсь…';
   try{await api.authenticate(sign?'register':'login',String(f.get('email')).trim().toLowerCase(),String(f.get('password')));if(location.hash==='#player')mount(root);else location.hash='player';}
   catch(err){status.textContent=err instanceof TypeError?'Не удалось связаться с сервером.':err.message}
   finally{b.disabled=false;$('[name=password]',form).value=''}
  });
 }
 function slots(ids,library,type){
  return Array.from({length:3},(_,i)=>{
   const x=library.find(v=>v.id===ids[i]);
   if(!x)return '<div class="player-slot player-empty"><span>0'+(i+1)+'</span><small>Свободный слот</small></div>';
   const a=type==='characters'?'a':'div';
   return '<'+a+' class="player-slot" '+(a==='a'?'href="#profile/'+x.id+'"':'')+'>'+image(x.img,'')+'<span>'+esc(x.name)+'</span></'+a+'>';
  }).join('');
 }
 function view(root,p,medals){
  const contact=p.telegram?'<a class="chip" href="https://t.me/'+p.telegram+'" target="_blank" rel="noopener noreferrer">Telegram · @'+esc(p.telegram)+'</a>':'';
  root.innerHTML='<section class="player-card"><section class="player-id"><p class="eyebrow">Профиль игрока</p><div class="player-title">'+(p.avatar?image(p.avatar,'','player-avatar'):'<span class="player-avatar player-initial" aria-hidden="true">'+esc((p.name||'П').slice(0,1).toUpperCase())+'</span>')+'<div><h1>'+esc(p.name||'Мой профиль')+'</h1>'+(p.game?'<p class="player-game">ID игрока: <strong>'+esc(p.game)+'</strong></p>':'')+'</div></div><p class="player-bio">'+esc(p.bio||'Расскажи немного о себе.')+'</p><div class="player-links">'+contact+'<button class="btn" type="button" data-edit>Редактировать</button><button class="chip" type="button" data-logout>Выйти</button></div></section><section class="player-favorites"><h2>Любимые персонажи</h2><div class="player-lineup">'+slots(p.characters,people,'characters')+'</div><h2>Любимые медали</h2><div class="player-medals">'+slots(p.medals,medals,'medals')+'</div></section></section>';
  $('[data-edit]',root).onclick=()=>edit(root,p,medals);
  $('[data-logout]',root).onclick=()=>{api.signedOut();api.skip();auth(root,'login')};
 }
 async function avatarFile(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Выбери PNG, JPG или WebP до 8 МБ.');
  const img=await createImageBitmap(file);
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
   ctx.fillStyle='#171923';ctx.fillRect(0,0,256,256);const edge=Math.min(img.width,img.height);
   ctx.drawImage(img,(img.width-edge)/2,(img.height-edge)/2,edge,edge,0,0,256,256);
   const src=avatarValue(canvas.toDataURL('image/jpeg',0.84));
   if(!src)throw Error('Не удалось обработать аватар.');
   return src;
  }finally{img.close()}
 }
 function picker(scope,library,set){
  const list=$('.player-results',scope),selected=$('.player-picked',scope),input=$('input',scope);
  const small=v=>image(v.img,'')+'<span>'+esc(v.name)+(v.sub?'<small>'+esc(v.sub)+'</small>':'')+'</span>';
  const paint=()=>{
   const q=input.value.trim().toLocaleLowerCase('ru');
   const shown=q?library.filter(v=>(v.name+' '+(v.sub||'')).toLocaleLowerCase('ru').includes(q)).slice(0,24):library.slice(0,12);
   selected.innerHTML=set.length?set.map(id=>{const v=library.find(x=>x.id===id);return v?'<button type="button" class="chip" data-remove="'+id+'" aria-label="Убрать '+esc(v.name)+'">'+esc(v.name)+' ×</button>':''}).join(''):'<p>Выбрано 0 из 3</p>';
   list.innerHTML=shown.map(v=>'<button type="button" class="player-result" data-add="'+v.id+'" aria-pressed="'+set.includes(v.id)+'" '+(set.length===3&&!set.includes(v.id)?'disabled':'')+'>'+small(v)+'</button>').join('')||'<p>Ничего не найдено.</p>';
  };
  scope.addEventListener('click',e=>{
   const b=e.target.closest('button[data-add],button[data-remove]');if(!b)return;
   const id=Number(b.dataset.add||b.dataset.remove),i=set.indexOf(id);
   if(i>=0)set.splice(i,1);else if(set.length<3)set.push(id);
   paint();($('[data-add="'+id+'"]',list)||input).focus();
  });
  input.addEventListener('input',paint);paint();
 }
 function edit(root,p,medals){
  const draft=clean(p);
  root.innerHTML='<section class="player-edit"><p class="eyebrow">Профиль игрока</p><h1>Редактировать профиль</h1><form><div class="player-fields"><label>Имя<input name="name" maxlength="30" required value="'+esc(draft.name)+'"></label><label>ID в игре<input name="game" inputmode="numeric" pattern="[0-9]{1,20}" maxlength="20" value="'+esc(draft.game)+'"></label><label>Telegram<input name="telegram" maxlength="65" value="'+esc(draft.telegram)+'" placeholder="@username или t.me/username"></label><label>Фото профиля<input type="file" accept="image/jpeg,image/png,image/webp"><button type="button" class="chip" data-clear-avatar>Убрать фото</button></label><label class="player-description">Описание<textarea name="bio" maxlength="240" rows="3">'+esc(draft.bio)+'</textarea></label><div class="player-edit-avatar"></div></div><div class="player-pickers">'+[['characters','Любимые персонажи'],['medals','Любимые медали']].map(([id,label])=>'<fieldset id="pick-'+id+'"><legend>'+label+' · до 3</legend><input aria-label="Поиск: '+label+'" placeholder="Поиск по названию"><div class="player-picked"></div><div class="player-results"></div></fieldset>').join('')+'</div><div class="player-links"><button class="btn" type="submit">Сохранить</button><button type="button" class="chip" data-back>Отмена</button></div><p class="player-status" role="status"></p></form></section>';
  const form=$('form',root),status=$('[role=status]',root),file=$('input[type=file]',form),button=$('button[type=submit]',form);
  const avatar=()=>{$('.player-edit-avatar',form).innerHTML=image(draft.avatar,'Фото профиля','player-avatar')};
  let pickVersion=0;
  avatar();
  file.onchange=async()=>{const n=++pickVersion;if(!file.files.length){button.disabled=false;return}button.disabled=true;try{const next=await avatarFile(file.files[0]);if(n===pickVersion){draft.avatar=next;avatar();status.textContent=''}}catch(e){if(n===pickVersion)status.textContent=e.message}finally{if(n===pickVersion)button.disabled=false}};
  $('[data-clear-avatar]',form).onclick=()=>{pickVersion++;file.value='';draft.avatar='';avatar();button.disabled=false};
  $('[data-back]',form).onclick=()=>view(root,p,medals);
  picker($('#pick-characters',form),people,draft.characters);picker($('#pick-medals',form),medals,draft.medals);
  form.onsubmit=async e=>{
   e.preventDefault();const f=new FormData(form),telegram=handle(f.get('telegram'));
   if(telegram&&!/^[A-Za-z0-9_]{5,32}$/.test(telegram)){status.textContent='Укажи имя пользователя Telegram или ссылку t.me/username.';return;}
   if(!String(f.get('name')).trim()){status.textContent='Укажи имя.';return;}
   button.disabled=true;status.textContent='Сохраняю…';
   try{const v=clean(await api.profile(clean({...draft,name:f.get('name'),game:f.get('game'),bio:f.get('bio'),telegram})));if(form.isConnected)view(root,v,medals)}
   catch(e){status.textContent=e.message}
   finally{button.disabled=false}
  };
 }
 async function mount(root,mode){
  const turn=++epoch;
  $('#player-prompt')?.close();
  if(!api.local){
   root.innerHTML=api.portal?'<section class="player-auth"><h1>Профиль игрока</h1><a class="btn" href="'+esc(api.portal)+'/#player">Открыть профиль</a></section>':'<section class="player-auth"><h1>Профиль игрока</h1><p>Регистрация ещё не подключена. Остальные разделы открыты гостям.</p><a class="btn" href="#home">На главную</a></section>';
   return;
  }
  if(!api.session()){auth(root,mode==='register'?'register':'login');return;}
  root.innerHTML='<p class="player-auth" role="status">Загружаю профиль…</p>';
  try{const [p,ms]=await Promise.all([api.profile(),getMedals()]);if(turn===epoch&&location.hash.startsWith('#player'))view(root,clean(p),ms)}
  catch(e){if(turn!==epoch||!location.hash.startsWith('#player'))return;if(!api.session()){auth(root,'login');return}root.innerHTML='<section class="player-auth"><h1>Профиль игрока</h1><p role="status">'+esc(e.message)+'</p><button class="btn" type="button">Повторить</button></section>';$('button',root).onclick=()=>mount(root,mode)}
 }
 globalThis.OPBRPlayer={mount,init:()=>{updateTop();welcome()}};
})();