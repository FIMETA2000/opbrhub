(() => {
 'use strict';
 const api=globalThis.OPBRAccountAPI;
 const $=(s,r=document)=>r.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const icon=k=>globalThis.OPBRIcons?.icon(k)||'';
 const uri=s=>typeof s==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=\d+)?$/i.test(s)?s:'';
 const covers={flag:'Пиратский флаг',navy:'Морской дозор',storm:'Фиолетовый шторм',flame:'Огненный рейд',jade:'Изумрудный прилив'};
 const frames={gold:'Золото',steel:'Сталь',violet:'Аметист',mint:'Неон'};
 const effects={shine:'Золотой блик',embers:'Искры',charge:'Энергия',sand:'Песчаная буря',bats:'Летучие мыши Мории',enel:'Молнии Энеля',haki:'Красная королевская воля',ice:'Лёд',magma:'Магма',wind:'Ветер',quake:'Трещины Белоуса',off:'Без анимации'};
 const backgrounds={portrait:'Аватар',lead:'Первый любимый',off:'Без персонажа'};
 const choice=(choices,v,fallback)=>Object.hasOwn(choices,v)?v:fallback;
 const handle=s=>String(s||'').trim().replace(/^https?:\/\/t\.me\//i,'').replace(/^@/,'').replace(/\/$/,'');
 const items=x=>Array.isArray(x)?[...new Set(x.map(Number).filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,3):[];
 const clean=(p={})=>({name:String(p.name||'').trim().slice(0,30),bio:String(p.bio||'').trim().slice(0,240),telegram:/^[A-Za-z0-9_]{5,32}$/.test(p.telegram||'')?p.telegram:'',game:/^\d{1,20}$/.test(p.game||'')?p.game:'',tagline:String(p.tagline||'').trim().slice(0,36),avatarId:Math.max(0,Number.isSafeInteger(Number(p.avatarId))?Number(p.avatarId):0),cover:choice(covers,p.cover,'flag'),frame:choice(frames,p.frame,'gold'),background:choice(backgrounds,p.background,'portrait'),effect:choice(effects,p.effect,'shine'),characters:items(p.characters),medals:items(p.medals)});
 const empty=()=>clean({});
 const people=(typeof REAL_OPBR!=='undefined'?REAL_OPBR.characters:[]).map(c=>({id:Number(c.id),name:globalThis.OPBRLocale?.name(c)||c.ru||c.name,sub:globalThis.OPBRLocale?.version?.(c.version)||c.version,img:uri(c.img),search:c.name}));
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
 const fxLines={
  enel:'<path d="M27 -8 51 28 38 40 64 48 49 63 78 78 62 99 90 116 M40 39 19 48 27 60 8 72 M64 50 82 39 90 45 106 36 M64 98 52 84 39 92 33 103"/>',
  haki:'<path d="M-4 86 23 72 42 78 51 58 68 63 77 35 105 24 M30 75 14 62 31 49 25 32 M72 51 82 65 99 55 M48 59 40 47 48 32 42 22 55 8 M72 33 63 23 71 7"/>',
  ice:'<path d="M4 105 29 68 43 37 55 66 66 52 87 16 94 57 105 64 M17 85 41 75 59 95 M67 55 82 68 76 94 M31 65 24 47 40 28 M87 19 76 29 70 21"/><path d="M43 38 49 63 41 76 30 69ZM67 54 83 65 90 49 87 16Z"/>',
  wind:'<path d="M-12 35Q25 18 53 34T112 24 M-10 54Q24 37 52 54T109 45 M9 72Q42 56 66 71T110 65 M20 84Q54 81 77 89T111 75"/>',
  quake:'<path d="M66 51 53 47 40 29 25 31 12 1 M66 51 72 33 82 18 78 3 M66 51 88 47 100 33 111 36 M66 51 76 63 72 75 83 103 M66 51 58 65 47 63 26 87 5 96 M48 64 48 82 57 91 M39 27 45 16 40 5 M89 47 97 58 112 58 M28 85 21 72 9 70"/>'
 };
 function playerFx(effect){
  let art='';
  if(effect==='bats')art='<span class="player-bat"></span>'.repeat(5);
  if(fxLines[effect])art='<svg class="player-fx-lines" viewBox="0 0 102 100" preserveAspectRatio="none">'+fxLines[effect]+'</svg>';
  return '<div class="player-fx" aria-hidden="true">'+art+(effect==='embers'||effect==='sand'||effect==='magma'||effect==='ice'?'<i></i>'.repeat(5):'')+'</div>';
 }
 function playerCard(p,medals,preview=false){
  const avatar=people.find(x=>x.id===(p.avatarId||p.characters[0])&&x.img);
  const background=p.background==='off'?null:p.background==='lead'?people.find(x=>x.id===p.characters[0]&&x.img):avatar;
  const name=esc(p.name||'Мой профиль');
  const portrait=avatar?image(avatar.img,avatar.name,'player-avatar'):'<span class="player-avatar player-initial" aria-hidden="true">'+esc((p.name||'П').slice(0,1).toUpperCase())+'</span>';
  const quick=key=>preview?'':'<button type="button" class="chip player-quick-edit" data-edit-favorites="'+key+'">Изменить</button>';
  const contact=p.telegram?'<a class="chip" href="https://t.me/'+p.telegram+'" target="_blank" rel="noopener noreferrer">Telegram · @'+esc(p.telegram)+'</a>':'';
  return '<article class="player-showcase'+(preview?' player-compact':'')+'" data-cover="'+p.cover+'" data-frame="'+p.frame+'" data-player-effect="'+p.effect+'"><div class="player-hero">'+playerFx(p.effect)+(background?'<div class="player-art-veiled" aria-hidden="true">'+image(background.img,'','player-cover-art')+'</div>':'')+'<div class="player-hero-copy"><p class="player-kicker">OPBRBase / Карточка игрока</p><div class="player-identity"><div class="player-ring">'+portrait+'</div><div class="player-name">'+(preview?'<h3>'+name+'</h3>':'<h1>'+name+'</h1>')+(p.tagline?'<p class="player-tagline">'+esc(p.tagline)+'</p>':'')+'</div></div>'+(p.game?'<div class="player-game">ID игрока: <strong>'+esc(p.game)+'</strong></div>':'')+'</div></div><div class="player-info"><div><p class="player-bio">'+esc(p.bio||'Расскажи немного о себе.')+'</p>'+(!preview?contact:'')+'</div>'+(!preview?'<div class="player-links"><button class="btn" type="button" data-edit>Редактировать профиль</button><button class="chip" type="button" data-logout>Выйти</button></div>':'')+'</div><section class="player-collection"><div><h2>Любимые персонажи <span>'+p.characters.length+'/3</span>'+quick('characters')+'</h2><div class="player-lineup">'+slots(p.characters,people,'characters')+'</div></div><div><h2>Любимые медали <span>'+p.medals.length+'/3</span>'+quick('medals')+'</h2><div class="player-medals">'+slots(p.medals,medals,'medals')+'</div></div></section></article>';
 }
 function view(root,p,medals){
  root.innerHTML=playerCard(p,medals);
  $('[data-edit]',root).onclick=()=>edit(root,p,medals);
  root.querySelectorAll('[data-edit-favorites]').forEach(b=>b.onclick=()=>edit(root,p,medals,b.dataset.editFavorites));
  $('[data-logout]',root).onclick=()=>{api.signedOut();api.skip();auth(root,'login')};
 }
 function picker(scope,library,set,onChange=()=>{}){
  const list=$('.player-results',scope),selected=$('.player-picked',scope),input=$('input',scope);
  const feedback=$('.player-picker-status',scope);
  let active=set.length<3?set.length:0;
  const find=id=>library.find(x=>x.id===id);
  const small=v=>image(v.img,'')+'<span>'+esc(v.name)+(v.sub?'<small>'+esc(v.sub)+'</small>':'')+'</span>';
  function paint(message=''){
   const q=input.value.trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
   const found=q?library.filter(v=>(v.name+' '+(v.sub||'')+' '+(v.search||'')).toLocaleLowerCase('ru').replace(/ё/g,'е').includes(q)).slice(0,32):library.slice(0,18);
   selected.innerHTML=Array.from({length:3},(_,i)=>{
    const v=find(set[i]); return '<div class="player-pick-slot"><button type="button" class="player-pick-target" data-target="'+i+'" aria-pressed="'+(i===active)+'" '+(i>set.length?'disabled':'')+'><small>Слот '+(i+1)+'</small>'+(v?image(v.img,''):'')+'<strong>'+esc(v?.name||'Пусто')+'</strong></button>'+(v?'<button type="button" class="player-pick-clear" data-clear="'+i+'" aria-label="Убрать: '+esc(v.name)+'">×</button>':'')+'</div>';
   }).join('');
   const old=find(set[active]);
   feedback.textContent=message||'Слот '+(active+1)+': '+(old?'выбери замену для «'+old.name+'»':'выбери, кого добавить');
   list.innerHTML=found.map(v=>'<button type="button" class="player-result" data-add="'+v.id+'" aria-pressed="'+set.includes(v.id)+'">'+small(v)+'</button>').join('')||'<p>Ничего не найдено.</p>';
  }
  scope.addEventListener('click',e=>{
   const b=e.target.closest('button[data-add],button[data-target],button[data-clear]');if(!b)return;
   if(b.dataset.target!==undefined){
    active=Number(b.dataset.target);paint();$('[data-target="'+active+'"]',selected)?.focus();return;
   }
   if(b.dataset.clear!==undefined){
    active=Number(b.dataset.clear);set.splice(active,1);active=Math.min(active,set.length);
    paint('Позиция удалена. Можно выбрать новую.');onChange();$('[data-target="'+active+'"]',selected)?.focus();return;
   }
   const id=Number(b.dataset.add),v=find(id),i=set.indexOf(id);
   if(!v)return;
   const target=Math.min(active,set.length,2), prev=set[target];
   if(i===target){paint('Уже в слоте '+(target+1)+'.');$('[data-add="'+id+'"]',list)?.focus();return}
   if(i>=0&&prev!==undefined){set[i]=prev;set[target]=id}
   else if(i>=0){set.splice(i,1);set.push(id);active=set.length-1}
   else if(prev!==undefined)set[target]=id;
   else{set.push(id);active=Math.min(set.length,2)}
   paint(v.name+' выбран.');onChange();$('[data-add="'+id+'"]',list)?.focus();
  });
  input.addEventListener('input',()=>paint());paint();
 }
 function customizationPicker(scope,draft,change){
  const list=$('.player-avatar-results',scope),search=$('[data-avatar-search]',scope),more=$('[data-avatar-more]',scope),status=$('[data-avatar-value]',scope);
  const pool=people.filter(x=>x.img);
  let limit=18;
  const paint=()=>{
   const q=search.value.trim().toLocaleLowerCase('ru');
   const matches=q?pool.filter(v=>(v.name+' '+v.sub+' '+v.search).toLocaleLowerCase('ru').includes(q)):pool;
   const cur=pool.find(x=>x.id===draft.avatarId);
   status.textContent=cur?cur.name+' · '+cur.sub:'Авто: первый любимый персонаж';
   list.innerHTML=matches.slice(0,limit).map(v=>'<button class="player-portrait-choice" type="button" data-portrait="'+v.id+'" aria-pressed="'+(draft.avatarId===v.id)+'">'+image(v.img,'')+'<span>'+esc(v.name)+'<small>'+esc(v.sub)+'</small></span></button>').join('')||'<p>Не нашёл персонажа по этому запросу.</p>';
   more.hidden=matches.length<=limit;
  };
  search.addEventListener('input',()=>{limit=18;paint()});
  more.onclick=()=>{const n=limit;limit+=18;paint();list.children[n]?.focus()};
  scope.addEventListener('click',e=>{
   const b=e.target.closest('button[data-portrait]');if(!b)return;
   draft.avatarId=Number(b.dataset.portrait);paint();change();
   (list.querySelector('[data-portrait="'+draft.avatarId+'"]')||b).focus();
  });
  paint();
 }
 function edit(root,p,medals,focusFavorites){
  const draft=clean(p);
  const options=(labels,selected)=>Object.entries(labels).map(([key,label])=>'<option value="'+key+'" '+(key===selected?'selected':'')+'>'+esc(label)+'</option>').join('');
  const selector=(key,title,labels)=>'<label>'+title+'<select name="'+key+'">'+options(labels,draft[key])+'</select></label>';
  const groups=[['design','Стиль'],['about','О себе'],['favorites','Избранное']];
  root.innerHTML='<section class="player-editor"><div class="player-editor-heading"><p class="eyebrow">Настрой свою карточку</p><h1>Облик игрока</h1></div><div class="player-editor-grid"><form class="player-workbench"><div class="player-editor-tabs" role="group" aria-label="Разделы редактора">'+groups.map(([key,label],i)=>'<button type="button" class="chip" data-editor-tab="'+key+'" aria-pressed="'+(i===0)+'" aria-controls="player-tab-'+key+'">'+label+'</button>').join('')+'</div><section id="player-tab-design" data-editor-panel="design"><h2>Оформление</h2><div class="player-fields">'+selector('cover','Обложка',covers)+selector('frame','Рамка аватара',frames)+selector('background','Арт на обложке',backgrounds)+selector('effect','Эффект обложки',effects)+'</div><section class="player-portrait-picker"><h3>Аватар из игры</h3><p class="player-selected-portrait" data-avatar-value></p><div class="player-search-row"><input type="search" data-avatar-search aria-label="Найти персонажа для аватара" placeholder="Искать по имени или версии"><button type="button" class="chip" data-portrait="0">Выбрать авто</button></div><div class="player-avatar-results"></div><button type="button" class="chip" data-avatar-more>Показать ещё</button></section></section><section id="player-tab-about" data-editor-panel="about" hidden><h2>О себе</h2><div class="player-fields"><label>Имя<input name="name" maxlength="30" required value="'+esc(draft.name)+'" placeholder="Твой ник"></label><label>Титул<input name="tagline" maxlength="36" value="'+esc(draft.tagline)+'" placeholder="Например, Фанат Насдзюро"></label><label>ID в игре<input name="game" inputmode="numeric" pattern="[0-9]{1,20}" maxlength="20" value="'+esc(draft.game)+'"></label><label>Telegram<input name="telegram" maxlength="65" value="'+esc(draft.telegram)+'" placeholder="@username или t.me/username"></label><label class="player-description">Описание<textarea name="bio" maxlength="240" rows="3">'+esc(draft.bio)+'</textarea></label></div></section><section id="player-tab-favorites" data-editor-panel="favorites" hidden><h2>Избранное</h2><p>Нажми на нужный слот, затем выбери замену в списке. Крестик освобождает слот.</p><div class="player-pickers">'+[['characters','Персонажи'],['medals','Медали']].map(([id,label])=>'<fieldset id="pick-'+id+'"><legend>'+label+' · до 3</legend><input type="search" aria-label="Поиск: '+label+'" placeholder="Искать"><div class="player-picked"></div><p class="player-picker-status" role="status"></p><div class="player-results"></div></fieldset>').join('')+'</div></section><div class="player-links"><button class="btn" type="submit">Сохранить</button><button type="button" class="chip" data-back>Отмена</button></div><p class="player-status" role="status"></p></form><aside class="player-preview"><h2>Предпросмотр</h2><div data-player-preview></div></aside></div></section>';
  const form=$('form',root),status=$('[role=status]',root),button=$('button[type=submit]',form);
  const showTab=key=>{
   form.querySelectorAll('[data-editor-panel]').forEach(e=>e.hidden=e.dataset.editorPanel!==key);
   form.querySelectorAll('[data-editor-tab]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.editorTab===key)));
  };
  const model=()=>{
   const f=new FormData(form);
   return clean({...draft,name:f.get('name'),game:f.get('game'),bio:f.get('bio'),telegram:handle(f.get('telegram')),tagline:f.get('tagline'),cover:f.get('cover'),frame:f.get('frame'),background:f.get('background'),effect:f.get('effect')});
  };
  const paint=()=>{$('[data-player-preview]',root).innerHTML=playerCard(model(),medals,true);$('[data-player-preview]',root).querySelectorAll('a').forEach(a=>a.removeAttribute('href'))};
  form.querySelectorAll('[data-editor-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.editorTab));
  form.addEventListener('invalid',e=>{const panel=e.target.closest('[data-editor-panel]');if(panel)showTab(panel.dataset.editorPanel)},true);
  form.addEventListener('input',e=>{if(e.target.name)paint()});
  form.addEventListener('change',e=>{if(e.target.name)paint()});
  $('[data-back]',form).onclick=()=>view(root,p,medals);
  customizationPicker($('.player-portrait-picker',form),draft,paint);
  picker($('#pick-characters',form),people,draft.characters,paint);picker($('#pick-medals',form),medals,draft.medals,paint);
  paint();
  if(focusFavorites){showTab('favorites');const target=$('#pick-'+focusFavorites,form);target?.scrollIntoView({block:'nearest'});$('input',target)?.focus({preventScroll:true});}
  form.onsubmit=async e=>{
   e.preventDefault();const telegram=handle(new FormData(form).get('telegram'));const next=model();
   if(telegram&&!next.telegram){showTab('about');status.textContent='Укажи имя пользователя Telegram или ссылку t.me/username.';$('[name=telegram]',form).focus();return}
   if(!next.name){showTab('about');status.textContent='Укажи имя.';$('[name=name]',form).focus();return}
   button.disabled=true;status.textContent='Сохраняю…';
   try{const v=clean(await api.profile(next));if(form.isConnected){view(root,v,medals);$('[data-edit]',root).focus()}}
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