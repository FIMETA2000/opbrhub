(() => {
 'use strict';
 const api=globalThis.OPBRAccountAPI;
 const mirrorPreview=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
 const $=(s,r=document)=>r.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const icon=k=>globalThis.OPBRIcons?.icon(k)||'';
 const motion=()=>globalThis.OPBRMotionCard;
 const film=()=>globalThis.OPBRProfileFilm;
 const uri=s=>typeof s==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=\d+)?$/i.test(s)?s:'';
 const covers={flag:'Пиратский флаг',navy:'Морской дозор',storm:'Фиолетовый шторм',flame:'Огненный рейд',jade:'Изумрудный прилив',cherry:'Вишнёвый закат',dusk:'Медный сумрак',glacier:'Лазурный лёд',abyss:'Глубокий океан',ink:'Чернильная ночь','copper-forge':'Медная ковка','silver-mist':'Серебряный туман','gold-vault':'Золотая сокровищница','amethyst-prism':'Аметистовая призма'};
 const coversEn={flag:'Pirate flag',navy:'Marine HQ',storm:'Violet storm',flame:'Flame raid',jade:'Jade tide',cherry:'Cherry sunset',dusk:'Copper dusk',glacier:'Glacier',abyss:'Deep ocean',ink:'Ink night','copper-forge':'Copper forge','silver-mist':'Silver mist','gold-vault':'Gold vault','amethyst-prism':'Amethyst prism'};
 const frames={steel:'Сталь',violet:'Аметист',mint:'Неон',ruby:'Рубин',sapphire:'Сапфир',copper:'Медь',pearl:'Перламутр',obsidian:'Обсидиан',rose:'Розовое золото','copper-glow':'Медное свечение','silver-glow':'Серебряное мерцание','gold-glow':'Золотой перелив','obsidian-glow':'Обсидиановые искры','gunko-fire':'Бирюзовое пламя'};
 const reservedFrames=new Set(['copper-glow','silver-glow','gold-glow','obsidian-glow','gunko-fire']);
 const frameItem=frame=>frame==='gunko-fire'?'gacha-gunko-frame':reservedFrames.has(frame)?'avatar-'+frame:'';
 const frameFor=(frame,allowed,owned)=>!allowed&&frameItem(frame)&&!owned?.has(frameItem(frame))?'steel':frame;
 const demoFrameKey='opbr.profile.demo.avatar-frame.v1';
 const demoStyleKey='opbr.profile.demo.cosmetics.v2';
 const demoStyle=()=>{try{return JSON.parse(localStorage.getItem(demoStyleKey)||'{}')||{}}catch{return {}}};
 function rememberDemoStyle(patch){try{localStorage.setItem(demoStyleKey,JSON.stringify({...demoStyle(),...patch}))}catch{}}
 function demoGachaOwned(){if(!mirrorPreview)return [];try{return (globalThis.OPBRGachaV3Core?.read()?.owned||[]).filter(id=>typeof id==='string').map(id=>'gacha-'+id)}catch{return []}}
 const demoFrame=()=>{try{return localStorage.getItem(demoFrameKey)||'steel'}catch{return 'steel'}};
 const rememberDemoFrame=frame=>{try{localStorage.setItem(demoFrameKey,frame)}catch{}};

 const tokenCoverIds=new Set(['halloween-pumpkin-plaza','halloween-shadow-castle','halloween-moonlit-village','halloween-midnight-ball','halloween-pumpkin-courtyard','halloween-clocktower','gem-dressrosa-tyrant','gem-soul-king','new-year-festive-castle','new-year-snowbound-castle','pirates-sunflower-field','pirates-drum-island','pirates-coral-reef','pirates-bubble-grove','pirates-colosseum','strawhat-going-merry','blackbeard-hachinosu','egghead-future-island','pixel-gift-square','pixel-frozen-rink','pixel-lantern-woods','pixel-polar-express','pixel-mansion-courtyard','pixel-pumpkin-harvest','pixel-ghost-galleon','pixel-witchwood-trail','pixel-beach']);
 const tokenCoverList=()=>Array.isArray(globalThis.OPBRTokenCosmetics?.items)?
  globalThis.OPBRTokenCosmetics.items.filter(x=>tokenCoverIds.has(x?.id)&&['halloween','gems','new-year','pirates','strawhat','blackbeard','egghead'].includes(x.currency)):[];
 const animatedTokenCover=id=>tokenCoverList().some(x=>x.id===id&&!!x.pixel);
 const demoCoverKey='opbr.profile.demo.token-cover.v1';
 function demoCover(){try{const id=localStorage.getItem(demoCoverKey);return tokenCoverIds.has(id)?id:'flag';}catch{return 'flag';}}
 function rememberDemoCover(id){try{if(tokenCoverIds.has(id))localStorage.setItem(demoCoverKey,id);else localStorage.removeItem(demoCoverKey);}catch{}}
 function tokenCoverArt(id){
  const item=tokenCoverList().find(x=>x.id===id);
  if(!item)return '';
  if(item.pixel&&id==='pixel-'+item.pixel&&/^[a-z0-9-]+$/.test(item.pixel)&&item.asset==='assets/pixel-profile/'+item.pixel+'.webp'){
   return '<span class="pixel-profile-stage" data-pixel-profile="'+item.pixel+'" aria-hidden="true"><img src="'+item.asset+'" alt="" decoding="async" loading="lazy" draggable="false"><canvas width="480" height="160"></canvas></span>';
  }
  const expected=id.startsWith('halloween-')?'assets/profile/halloween/'+id.slice('halloween-'.length)+'.webp':'assets/profile/'+id+'.webp';
  if(item.asset!==expected)return '';
  const pos=String(item.position||'').match(/^(\d{1,3}(?:\.\d+)?%) (\d{1,3}(?:\.\d+)?%)$/);
  const anchor=pos&&parseFloat(pos[1])<=100&&parseFloat(pos[2])<=100?pos[1]+' '+pos[2]:'50% 50%';
  return '<img class="profile-token-backdrop" data-token-backdrop="'+id+'" src="'+expected+'" style="--profile-photo-pos:'+anchor+'" alt="" decoding="async" loading="lazy" draggable="false">';
 }
 const reservedCovers=new Set(['copper-forge','silver-mist','gold-vault','amethyst-prism']);
 const coverFor=(cover,allowed)=>!allowed&&reservedCovers.has(cover)?'flag':cover;
 let gachaOwnership=new Set(),gachaUid='',gachaKnown=false; const gachaHas=id=>mirrorPreview?demoGachaOwned().includes('gacha-'+id):gachaUid&&gachaUid===api.session()?.id&&gachaOwnership.has('gacha-'+id);const canGunko=allowed=>allowed===true||gachaHas('gunko');const specialAvatarId=900000001;const canSpecialAvatar=allowed=>allowed===true||gachaHas('gunko-avatar');const canFilm=(id,allowed)=>id==='off'||allowed===true||gachaHas(id); const stylesFor=(p,allowed)=>allowed?p:{...p,avatarId:p.avatarId===specialAvatarId&&gachaKnown&&!canSpecialAvatar(false)?0:p.avatarId,frame:p.frame==='gunko-fire'&&gachaKnown&&!gachaHas('gunko-frame')?'steel':p.frame,cover:coverFor(p.cover,false),motionCard:(!gachaKnown||canGunko(false))?p.motionCard:'off',motionBackground:(!gachaKnown||canFilm(p.motionBackground,false))?p.motionBackground:'off'};
 const framesEn={steel:'Steel',violet:'Amethyst',mint:'Neon',ruby:'Ruby',sapphire:'Sapphire',copper:'Copper',pearl:'Pearl',obsidian:'Obsidian',rose:'Rose gold','copper-glow':'Copper glow','silver-glow':'Silver shimmer','gold-glow':'Gold sweep','obsidian-glow':'Obsidian sparks','gunko-fire':'Turquoise flame'};
 const tokenEffectIds=new Set(['fx-halloween-pumpkins','fx-halloween-bats','fx-new-year-garlands','fx-new-year-ornaments']);
 const tokenEffectList=()=>Array.isArray(globalThis.OPBRTokenCosmetics?.items)?
  globalThis.OPBRTokenCosmetics.items.filter(x=>tokenEffectIds.has(x?.id)&&x.kind==='effect'&&['halloween','new-year','gems'].includes(x.currency)):[];
 const demoEffectKey='opbr.profile.demo.token-effect.v1';
 function demoEffect(){try{const id=localStorage.getItem(demoEffectKey);return tokenEffectIds.has(id)?id:'shine';}catch{return 'shine';}}
 function rememberDemoEffect(id){try{if(tokenEffectIds.has(id))localStorage.setItem(demoEffectKey,id);else localStorage.removeItem(demoEffectKey);}catch{}}
 const effects={shine:'Золотой блик',embers:'Искры',charge:'Энергия',snow:'Новогодний снег',rain:'Дождь на стекле',cracks:'Трещины на стекле',off:'Без анимации'};
 const effectsEn={shine:'Gold shine',embers:'Embers',charge:'Energy',snow:'Holiday snow',rain:'Rain on glass',cracks:'Cracked glass',off:'No effect'};
 const backgrounds={portrait:'Аватар',lead:'Первый любимый',custom:'Выбрать персонажа',off:'Без персонажа'};
 const choice=(choices,v,fallback)=>Object.hasOwn(choices,v)?v:fallback;
 const handle=s=>String(s||'').trim().replace(/^https?:\/\/t\.me\//i,'').replace(/^@/,'').replace(/\/$/,'');
 const items=x=>{
  const seen=new Set();
  return Array.from({length:3},(_,i)=>{const id=Number(Array.isArray(x)?x[i]:null);if(!Number.isSafeInteger(id)||id<=0||seen.has(id))return null;seen.add(id);return id});
 };
 const occupied=x=>x.filter(Boolean).length;
 const clean=(p={})=>({name:String(p.name||'').trim().slice(0,30),bio:String(p.bio||'').trim().slice(0,240),telegram:/^[A-Za-z0-9_]{5,32}$/.test(p.telegram||'')?p.telegram:'',game:/^\d{1,20}$/.test(p.game||'')?p.game:'',tagline:String(p.tagline||'').trim().slice(0,36),avatarId:Math.max(0,Number.isSafeInteger(Number(p.avatarId))?Number(p.avatarId):0),cover:tokenCoverIds.has(p.cover)?p.cover:choice(covers,p.cover,'flag'),frame:choice(frames,p.frame,'steel'),background:choice(backgrounds,p.background,'portrait'),coverCharacterId:coverArtIds.has(Number(p.coverCharacterId))?Number(p.coverCharacterId):0,effect:tokenEffectIds.has(p.effect)?p.effect:choice(effects,p.effect,p.effect?'off':'shine'),characters:items(p.characters),medals:items(p.medals),motionCard:p.motionCard==='gunko'?'gunko':'off',motionBackground:film()?.choice(p.motionBackground)||'off'});
 const empty=()=>clean({});
 const people=(typeof REAL_OPBR!=='undefined'?REAL_OPBR.characters:[]).map(c=>({id:Number(c.id),name:globalThis.OPBRLocale?.name(c)||c.ru||c.name,sub:globalThis.OPBRLocale?.version?.(c.version)||c.version,img:uri(c.img),search:c.name,favoriteElement:String(c.color||'').toLowerCase()}));
 const coverArtIds=new Set(people.filter(x=>x.img).map(x=>x.id));
 const english=globalThis.OPBRLang?.english===true;
 const specialAvatar={id:specialAvatarId,name:english?'Gunko':'Гунко',sub:english?'Animated avatar':'Анимированная аватарка',img:'assets/profile/gunko-avatar.webp'};
 const avatarPerson=id=>Number(id)===specialAvatarId?specialAvatar:people.find(x=>x.id===id&&x.img);
 let medalsPromise,medalSearch,epoch=0;
 const safeMedalArt=s=>typeof s==='string'&&/^images\/[\w/ .-]+\.(png|webp|jpe?g)$/i.test(s)&&!s.includes('..')?encodeURI(s):uri(s);
 function getMedals(){
  return medalsPromise??=Promise.all(['medals','medal-images','medal-colors'].map((f,i)=>fetch('data/'+f+'.json'+(f==='medal-images'?'?v=2':'')).then(r=>{if(!r.ok)throw Error('Не удалось загрузить медали.');return r.json()}).catch(e=>{if(i===0)throw e;return {}})))
  .then(async ([data,images,colors])=>{
   const files={...images,...colors};
   try{
    const [mod,owners]=await Promise.all([import('./profile-medal-search.js?v=1'),fetch('data/medal-owners.json?v=1').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>({}))]);
    medalSearch=mod;
    return mod.build(data,owners,files,english,safeMedalArt);
   }catch{return data.items.map(m=>({id:Number(m.id),name:m.name,img:safeMedalArt(files[m.id])}));}
  })
  .catch(e=>{medalsPromise=null;throw e});
 }
 function image(src,alt='',cls=''){return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt)+'" decoding="async">':''}
 function avatarArt(person, alt='', cls=''){
  if(person.id===specialAvatarId)return '<picture class="gunko-avatar-art '+cls+'"><source media="(prefers-reduced-motion: reduce)" srcset="assets/profile/gunko-avatar.png"><img src="assets/profile/gunko-avatar.webp" alt="'+esc(alt)+'" decoding="async" draggable="false"></picture>';
  const crop=globalThis.OPBRAvatarCrops?.[person.id];
  if(!crop)return image(person.img,alt,cls);
  const [x,y,side,aspect]=crop, width=aspect/side*100, height=1/side*100;
  const pct=n=>n.toFixed(2)+'%';
  const style='--avatar-art-width:'+pct(width)+';--avatar-art-x:'+pct(50-x*width)+';--avatar-art-y:'+pct(50-y*height);
  return '<span class="player-framed-art '+cls+'" style="'+style+'"><span class="player-framed-square">'+image(person.img,alt)+'</span></span>';
 }
 function updateTop(){
  const t=$('#player-entry'),mail=$('#player-mail-entry');
  if(t){t.hidden=!(api.local||api.portal);t.href=(api.local||mirrorPreview)?'#player':(api.portal?api.portal+'/#player':'#player');}
  if(mail){mail.hidden=!(api.local||api.portal||mirrorPreview);mail.href=api.local||mirrorPreview?'#player/mail':(api.portal?api.portal+'/#player/mail':'#player/mail');}
 }
 const authTr=(ru,en)=>english?en:ru;
 function auth(root,mode,nextRating=false){
  const sign=mode==='register',title=sign?authTr('Создать профиль','Create profile'):authTr('Войти в профиль','Sign in');
  const registerNotice=authTr('Указывай существующую почту, к которой у тебя есть доступ. Если забудешь пароль, сможешь восстановить его по письму.','Use a real email address that you can access. You can recover a forgotten password by email.');
  root.innerHTML='<section class="player-auth"><p class="eyebrow">'+authTr('OPBRBase · Профиль игрока','OPBRBase · Player profile')+'</p><h1>'+title+'</h1><p>'+(sign?registerNotice:authTr('Введи адрес и пароль. На этом устройстве вход запомнится, пока ты сам не выйдешь.','Enter your email and password. Your sign-in stays on this device until you sign out.'))+'</p><form data-player-auth><label>'+authTr('Почта','Email')+'<input name="email" type="email" autocomplete="username" required maxlength="160" placeholder="pirate@example.com"></label><label>'+authTr('Пароль','Password')+'<input name="password" type="password" autocomplete="'+(sign?'new-password':'current-password')+'" minlength="'+(sign?'8':'1')+'" maxlength="72" required></label><button class="btn" type="submit">'+title+'</button>'+(sign?'':'<button class="chip" type="button" data-reset-open>'+authTr('Забыли пароль?','Forgot password?')+'</button>')+'<p class="player-status" role="status"></p></form><p><a class="player-signin" href="#player/'+(sign?'login':'register')+(nextRating?'?next=rating':'')+'">'+(sign?authTr('Уже есть профиль? Войти','Already have a profile? Sign in'):authTr('Создать новый профиль','Create a new profile'))+'</a> · <a href="#home">'+authTr('На главную','Home')+'</a></p></section>';
  const form=$('form',root);
  form.addEventListener('submit',async e=>{
   e.preventDefault();const b=$('button[type=submit]',form),status=$('[role=status]',form),f=new FormData(form);b.disabled=true;status.textContent=authTr('Подключаюсь…','Connecting…');
   try{await api.authenticate(sign?'register':'login',String(f.get('email')).trim().toLowerCase(),String(f.get('password')));if(nextRating)location.hash='player/rating';else if(location.hash==='#player')mount(root);else location.hash='player';}
   catch(err){status.textContent=err instanceof TypeError?authTr('Не удалось связаться с сервером.','Could not reach the server.'):err.message}
   finally{b.disabled=false;$('[name=password]',form).value=''}
  });
  const reset=$('[data-reset-open]',form);if(reset)reset.onclick=()=>recovery(root,nextRating,$('[name=email]',form).value);
 }
 function recovery(root,nextRating,email=''){
  root.innerHTML='<section class="player-auth"><p class="eyebrow">OPBRBase</p><h1>'+authTr('Восстановление пароля','Reset password')+'</h1><p>'+authTr('Введи почту, указанную при регистрации. Мы отправим ссылку для создания нового пароля.','Enter the email you used to register. We will send a link to create a new password.')+'</p><form data-password-reset><label>'+authTr('Почта','Email')+'<input name="email" type="email" autocomplete="email" required maxlength="160" placeholder="pirate@example.com"></label><button class="btn" type="submit" data-reset-submit>'+authTr('Отправить ссылку','Send reset link')+'</button><p class="player-status" role="status" aria-live="polite"></p></form><button class="chip" type="button" data-reset-back>'+authTr('Вернуться ко входу','Back to sign in')+'</button></section>';
  const form=$('form',root),field=$('[name=email]',form),button=$('[data-reset-submit]',form),status=$('[role=status]',form);field.value=email;field.focus();
  $('[data-reset-back]',root).onclick=()=>{const value=field.value;auth(root,'login',nextRating);$('[name=email]',root).value=value};
  let inFlight=false;
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(inFlight)return;inFlight=true;button.disabled=true;status.textContent=authTr('Отправляем запрос…','Sending request…');
   try{await api.resetPassword(field.value,english?'en':'ru');status.textContent=authTr('Если эта почта привязана к аккаунту, письмо со ссылкой придёт в течение нескольких минут. Проверь также папку «Спам».','If this email belongs to an account, a reset link should arrive within a few minutes. Check your spam folder too.');}
   catch(err){status.textContent=err instanceof TypeError?authTr('Не удалось связаться с сервером.','Could not reach the server.'):err.message;}
   finally{inFlight=false;button.disabled=false;}
  });
 }
 const favoriteColors=new Set(['red','green','blue','dark','light']);
 const favoriteShape=['0,0 100,4 96,91 0,87','4,4 100,8 96,95 0,91','4,8 100,12 100,99 0,95'];
 const favoriteFocus=id=>{const crop=globalThis.OPBRAvatarCrops?.[id];const [x,y]=Array.isArray(crop)?crop:[.5,.3];const pos=n=>Math.round(Math.min(100,Math.max(0,n)));return '--favorite-x:'+pos(50+(Number(x||.5)-.5)*200)+'%;--favorite-y:'+pos(12+(Number(y||.3)-.3)*130)+'%';};
 function favoritePortrait(x,i,enabled){const col=favoriteColors.has(x?.favoriteElement)?x.favoriteElement:'empty';const index='<small class="player-slot-index">0'+(i+1)+'</small>';const art=x?'<div class="player-fav-art" style="'+favoriteFocus(x.id)+'">'+image(x.img,'')+'</div><span class="player-fav-caption">'+esc(x.name)+'</span>':'<span class="player-slot-placeholder">'+(enabled?(english?'Choose':'Выбрать'):(english?'Empty':'Свободно'))+'</span>';const edge='<svg class="player-fav-outline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon points="'+favoriteShape[i]+'"/></svg>';return {content:index+art+edge,attr:' data-favorite-position="'+i+'" data-favorite-element="'+col+'"'};}
 function slots(ids,library,type,enabled,panelArt=false){
  return ids.map((id,i)=>{
   const x=library.find(v=>v.id===id);
   const head='<small class="player-slot-index">0'+(i+1)+'</small>';
   const panel=type==='characters'&&panelArt?favoritePortrait(x,i,enabled):null;
   const inner=panel?panel.content:head+(x?image(x.img,'')+'<span>'+esc(x.name)+'</span>':'<span class="player-slot-placeholder">'+(enabled?'Выбрать':'Свободно')+'</span>');
   const cls='player-slot '+(x?'player-slot-filled':'player-empty')+(panel?' player-fav-panel':'');const attr=panel?.attr||'';
   return enabled?'<button class="'+cls+'"'+attr+' type="button" data-fav-kind="'+type+'" data-fav-slot="'+i+'" aria-label="'+esc((type==='characters'?(english?'Character':'Персонаж'):(english?'Medal':'Медаль'))+' '+(i+1)+(x?': '+x.name+(panel&&x.sub?' · '+x.sub:''):'') )+'">'+inner+'</button>':'<div class="'+cls+'"'+attr+'>'+inner+'</div>';
  }).join('');
 }
 function favoriteSection(type,p,library,clickable,panelArt=false){
  return '<section class="player-favorite-group"><h2>'+(type==='characters'?'Любимые персонажи':'Любимые медали')+' <span>'+occupied(p[type])+'/3</span></h2><div class="'+(type==='characters'?'player-lineup':'player-medals')+'">'+slots(p[type],library,type,clickable,panelArt)+'</div></section>';
 }
 function coverMotif(cover){
  if(cover==='amethyst-prism')return '<span class="profile-cover-detail profile-prism-lines" aria-hidden="true"><i></i></span>';
  if(cover!=='gold-vault'&&cover!=='silver-mist')return '';
  const stars=[[64,24,11,-1.7],[72,63,9,-.6],[86,35,16,-2.6],[94,69,10,-1.2],[91,14,13,-3.1]];
  const shines=stars.map(([x,y,r,t])=>'<b class="cover-metal-star" style="--spark-x:'+x+'%;--spark-y:'+y+'%;--spark-r:'+r+'px;--spark-t:'+t+'s"></b>').join('');
  if(cover==='silver-mist')return '<span class="profile-cover-detail profile-silver-sheen" aria-hidden="true"><i class="cover-silver-beam"></i>'+shines+'</span>';
  const coins=[[55,11.8,-.3,9,-22],[64,12.7,-8.5,45,15],[71,10.5,-2.7,72,25],[78,13.2,-10.7,23,-15],[83,11.3,-4.4,51,16],[90,14.7,-7.3,69,-34],[95,12.4,-5.5,33,28]];
  return '<span class="profile-cover-detail profile-gold-coins" aria-hidden="true">'+coins.map(([x,s,p,y,r])=>'<i style="--coin-left:'+x+'%;--coin-speed:'+s+'s;--coin-phase:'+p+'s;--coin-rest:'+y+'%;--coin-tilt:'+r+'deg"></i>').join('')+shines+'</span>';
 }
 function playerFx(effect){return '<span class="player-fx" aria-hidden="true">'+(effect==='embers'?'<i></i>'.repeat(5):'')+'</span>';}
 function materialBackdrop(id){
  if(!reservedCovers.has(id))return '';
  return '<span class="player-showcase profile-procedural-backdrop" data-cover="'+id+'" aria-hidden="true"><span class="player-hero">'+coverMotif(id)+'</span></span>';
 }
 function playerCard(p,medals,preview=false,guest=false,heroOnly=false,titles=null,favoritePanels=true){
  const avatar=avatarPerson(p.avatarId||p.characters.find(Boolean));
  const liveCover=motion()?.choice(p.motionCard)==='gunko', filmKey=liveCover?'gunko-wind':p.motionBackground==='off'&&reservedCovers.has(p.cover)?p.cover:p.motionBackground;
  const animatedBackground=film()?.layer(filmKey)||materialBackdrop(filmKey);
  const tokenFx=tokenEffectIds.has(p.effect)?globalThis.OPBRCoverFX?.layers(p.effect):null;
  const coverEffect=tokenFx?p.effect:animatedBackground?'off':p.effect;
  const fxLayer=(key,html)=>html?'<span class="player-token-fx player-token-fx-'+key+'" aria-hidden="true">'+html+'</span>':'';
  const effectsBehind=tokenFx?fxLayer('back',tokenFx.back):'';
  const decorations=tokenFx?fxLayer('front',tokenFx.front):animatedBackground?'':(motion()?.fx(coverEffect)||playerFx(coverEffect));
  const name=esc(p.name||'Мой профиль');
  const portrait=avatar?avatarArt(avatar,avatar.name,'player-avatar'):'<span class="player-avatar player-initial" aria-hidden="true">'+esc((p.name||'П').slice(0,1).toUpperCase())+'</span>';
  const contact=p.telegram?'<a class="chip" href="https://t.me/'+p.telegram+'" target="_blank" rel="noopener noreferrer">Telegram · @'+esc(p.telegram)+'</a>':'';
  const menu=preview||guest?'':'<nav class="player-community-nav" aria-label="Сообщество игрока"><a class="chip" href="#player/friends">Друзья</a></nav>';
  const titleStrip=!heroOnly&&globalThis.OPBRAchievements?.enabled?globalThis.OPBRAchievements.profileSlots(guest?(titles||[null,null,null]):undefined,!guest&&!preview):'';
  return '<article class="player-showcase'+(preview?' player-compact':guest?' player-public-showcase':' player-own-showcase')+(favoritePanels&&!heroOnly?' profile-favorite-panels':'')+'" data-cover="'+p.cover+'" data-frame="'+p.frame+'" data-player-effect="'+coverEffect+'"><div class="player-hero"'+(liveCover?' data-motion-enabled':'')+(animatedBackground?' data-profile-film="'+filmKey+'"':'')+(tokenFx?' data-purchased-cover-fx="'+coverEffect+'"':'')+(tokenFx||liveCover||animatedBackground||(!animatedBackground&&['snow','rain','cracks'].includes(coverEffect))?' data-animated-cover':'')+'>'+(animatedBackground||tokenCoverArt(p.cover)||coverMotif(p.cover))+effectsBehind+decorations+'<div class="player-hero-copy"><p class="player-kicker">OPBRBase / Карточка игрока</p><div class="player-identity"><div class="player-ring">'+portrait+'</div><div class="player-name">'+(preview?'<h3>'+name+'</h3>':'<h1>'+name+'</h1>')+(p.tagline&&!globalThis.OPBRAchievements?.enabled?'<p class="player-tagline">'+esc(p.tagline)+'</p>':'')+'</div></div>'+(p.game?'<div class="player-game">ID игрока: <strong>'+esc(p.game)+'</strong></div>':'')+'</div></div>'+titleStrip+(heroOnly?'</article>':'<section class="player-collection">'+favoriteSection('characters',p,people,!guest,favoritePanels)+favoriteSection('medals',p,medals,!guest)+'</section>'+(!guest?'<div class="player-info"><div><p class="player-bio">'+esc(p.bio||'Расскажи немного о себе.')+'</p>'+(!preview?contact:'')+'</div>'+(!preview?'<div class="player-links"><button class="btn" type="button" data-edit>Редактировать профиль</button></div>':'')+'</div>':'')+menu+'</article>');
 }
 const logoutButton='<button type="button" class="chip" data-logout>Выйти из аккаунта</button>';
 function bindLogout(root){
  $('[data-logout]',root).onclick=()=>{
   api.signedOut();
   if(location.hash==='#player/login')mount(root,'login');else location.hash='player/login';
  };
 }
 function renderAdminBadge(root){$('.player-name h1',root)?.insertAdjacentHTML('afterend','<span class="player-admin-badge" title="Владелец OPBRBase"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M10 2.3 16.5 5v4.6c0 3.4-2.6 6.2-6.5 8.1-3.9-1.9-6.5-4.7-6.5-8.1V5L10 2.3Z" stroke="currentColor" stroke-width="1.5"/><path d="m10 6.2 1 2.2 2.4.3-1.8 1.7.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.7L9 8.4l1-2.2Z" fill="currentColor"/></svg>Админ</span>');}
 function view(root,p,medals,allowed=false){
  p=stylesFor(p,allowed);
  root.innerHTML='<div class="player-account-layout"><div class="player-session-bar">'+logoutButton+'</div>'+playerCard(p,medals)+'</div>';
  const page=$('.player-showcase',root);
  motion()?.bind(root);
  $('[data-edit]',root).onclick=()=>edit(root,p,medals,undefined,allowed);
  const menu=$('.player-community-nav',root),accountId=api.session()?.id;
  if(menu&&accountId)globalThis.OPBRMailAPI?.owner().then(allowed=>{
   if(allowed!==true||!page.isConnected||api.session()?.id!==accountId)return;
   menu.insertAdjacentHTML('beforeend','<a class="chip" href="#player/moderation">Модерация</a>');
   menu.insertAdjacentHTML('beforeend','<a class="chip" href="#player/visits">'+(english?'Site visits':'Посещения')+'</a>');
   menu.insertAdjacentHTML('beforeend','<a class="chip" href="#player/support-queue">'+(english?'Support submissions':'Заявки на саппорт')+'</a>');
   renderAdminBadge(page);
   globalThis.OPBRPublicCard?.ensureOwnerBadge().catch(()=>{});
  }).catch(()=>{});
  bindLogout(root);
  page.addEventListener('click',e=>{
   const slot=e.target.closest('button[data-fav-slot]');if(!slot)return;
   const kind=slot.dataset.favKind,index=Number(slot.dataset.favSlot);
   favoriteDialog(kind,p[kind],kind==='characters'?people:medals,index,async(ids,focused)=>{
    const next=clean(await api.profile({[kind]:ids},kind));
    if(page.isConnected){view(root,next,medals,allowed);requestAnimationFrame(()=>$('[data-fav-kind="'+kind+'"][data-fav-slot="'+focused+'"]',root)?.focus({preventScroll:true}));}
   },slot);
  });
 }
 function showVisitor(root,p,medals,accountId){
  const social=globalThis.OPBRSocialView;
  if(!social?.mount||api.session()?.id!==accountId)return;
  motion()?.dispose(root);
  const style={cover:p.cover,frame:p.frame,background:p.background,coverCharacterId:p.coverCharacterId,effect:p.effect,characters:p.characters,medals:p.medals,motionCard:p.motionCard,motionBackground:p.motionBackground};
  social.mount(root,{authenticated:true,previewCard:{nick:p.name,avatarId:p.avatarId,style,ownerBadge:true}});
 }
 function favoriteDialog(type,ids,library,initial,apply,opener){
  const dlg=document.createElement('dialog'),char=type==='characters', chosen=items(ids);
  let active=initial,saving=false,current=library,rendered=0;
  const config=char?null:medalSearch?.options(library,english);
  const filterSelect=(key,label,rows)=>'<label>'+esc(label)+'<select data-player-medal-filter="'+key+'"><option value="">'+esc(config.words.all)+'</option>'+rows.map(([v,text])=>'<option value="'+esc(v)+'">'+esc(text)+'</option>').join('')+'</select></label>';
  const filterMarkup=config?'<div class="player-medal-refine" role="group" aria-label="'+esc(config.words.label)+'">'+filterSelect('type',config.words.type,[['character',config.words.char],['event',config.words.event]])+filterSelect('tag',config.words.tag,config.tags)+filterSelect('effect',config.words.effect,config.effects)+'<button class="chip" type="button" data-player-medal-reset>'+esc(config.words.reset)+'</button></div><p class="player-medal-count" data-player-medal-count aria-live="polite"></p>':'';
  const tabTitle=char?'Выбери персонажей':'Выбери медали';
  dlg.className='player-dialog player-favorite-dialog';
  dlg.setAttribute('aria-labelledby','player-favorite-title');
  dlg.innerHTML='<div class="player-dialog-top"><div><p class="eyebrow">Твоя подборка</p><h2 id="player-favorite-title">'+tabTitle+'</h2></div><button class="chip player-dialog-close" type="button" aria-label="Закрыть" data-dialog-cancel>×</button></div><div><div class="player-modal-slots" role="group" aria-label="Три слота избранного"></div><p class="player-slot-status" role="status"></p><label class="player-library-search">'+icon('search')+'Поиск<input type="search" placeholder="'+(char?'Имя или версия персонажа':(english?'Medal or character name':'Медаль или имя персонажа'))+'" autocomplete="off"></label>'+filterMarkup+'</div><div class="player-results-scroll"><div class="player-dialog-catalog"></div><button class="chip player-more-favorites" type="button">Показать ещё</button></div><div class="player-dialog-actions"><p role="alert"></p><button type="button" class="chip" data-dialog-cancel>Отмена</button><button type="button" class="btn" data-dialog-done>Готово</button></div>';
  const bar=$('.player-modal-slots',dlg),status=$('.player-slot-status',dlg),search=$('input',dlg),list=$('.player-dialog-catalog',dlg),scroll=$('.player-results-scroll',dlg),more=$('.player-more-favorites',dlg),done=$('[data-dialog-done]',dlg),notice=$('[role=alert]',dlg);
  const row=v=>image(v.img,'')+'<span>'+esc(v.name)+(v.sub?'<small>'+esc(v.sub)+'</small>':'')+'</span>';
  const lookup=new Map(library.map(x=>[x.id,x]));
  const phase=(n)=>'<small>Слот '+(n+1)+'</small>';
  function update(){
   bar.innerHTML=chosen.map((id,i)=>{
    const v=lookup.get(id);
    return '<div class="player-modal-slot"><button class="player-modal-target" type="button" data-modal-slot="'+i+'" aria-pressed="'+(active===i)+'">'+phase(i)+(v?row(v):'<span>Пусто</span>')+'</button>'+(v?'<button class="player-modal-clear" type="button" data-modal-clear="'+i+'" aria-label="Убрать '+esc(v.name)+' из слота '+(i+1)+'">×</button>':'')+'</div>';
   }).join('');
   status.textContent='Слот '+(active+1)+' · '+(chosen[active]?'выбери замену':'выбери из списка');
   list.querySelectorAll('[data-candidate]').forEach(b=>{
    const i=chosen.indexOf(Number(b.dataset.candidate));
    b.setAttribute('aria-pressed',String(i>=0));$('.player-in-slot',b).textContent=i>=0?'Слот '+(i+1):'';
   });
  }
  function next(){
   const page=current.slice(rendered,rendered+40);
   list.insertAdjacentHTML('beforeend',page.map(x=>'<button type="button" class="player-candidate" data-candidate="'+x.id+'" aria-pressed="false">'+image(x.img,'')+'<span>'+esc(x.name)+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</span><small class="player-in-slot"></small></button>').join(''));
   list.querySelectorAll('img').forEach(x=>x.loading='lazy');rendered+=page.length;more.hidden=rendered>=current.length;update();
  }
  function filter(){
   const needle=search.value.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
   const controls=config?[...dlg.querySelectorAll('[data-player-medal-filter]')]:[];
   const filters=Object.fromEntries(controls.map(e=>[e.dataset.playerMedalFilter,e.value]));
   current=config?medalSearch.search(library,needle,filters):needle?library.filter(v=>(v.name+' '+(v.sub||'')+' '+(v.search||'')).toLocaleLowerCase('ru').replace(/ё/g,'е').includes(needle)):library;
   if(config){
    $('[data-player-medal-count]',dlg).textContent=config.words.count+': '+current.length;
    $('[data-player-medal-reset]',dlg).disabled=!needle&&!controls.some(x=>x.value);
   }
   rendered=0;list.innerHTML=current.length?'':'<p>Ничего не найдено.</p>';scroll.scrollTop=0;next();
  }
  search.addEventListener('input',filter);more.onclick=next;
  if(config){
   const controls=[...dlg.querySelectorAll('[data-player-medal-filter]')];
   controls.forEach(x=>x.addEventListener('change',filter));
   $('[data-player-medal-reset]',dlg).onclick=()=>{search.value='';controls.forEach(x=>x.value='');filter();search.focus();};
  }
  scroll.addEventListener('scroll',()=>{if(!more.hidden&&scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<155)next()},{passive:true});
  function quit(){if(!saving)dlg.close();}
  dlg.addEventListener('click',e=>{
   if(saving)return;
   const button=e.target.closest('button');
   if(!button)return;
   if(button.matches('[data-dialog-cancel]')){quit();return;}
   if(button.matches('[data-modal-slot]')){active=Number(button.dataset.modalSlot);update();$('[data-modal-slot="'+active+'"]',bar)?.focus();return;}
   if(button.matches('[data-modal-clear]')){active=Number(button.dataset.modalClear);chosen[active]=null;update();$('[data-modal-slot="'+active+'"]',bar)?.focus();return;}
   if(button.matches('[data-candidate]')){
    const id=Number(button.dataset.candidate),old=chosen.indexOf(id);
    if(old!==active){if(old>=0)chosen[old]=chosen[active]||null;chosen[active]=id;update();}
   }
  });
  const abort=()=>{if(dlg.open)dlg.close();};
  dlg.addEventListener('cancel',e=>{if(saving)e.preventDefault()});
  dlg.addEventListener('close',()=>{window.removeEventListener('hashchange',abort);dlg.remove();if(opener?.isConnected)opener.focus({preventScroll:true})});
  done.onclick=async()=>{
   if(saving)return;
   saving=true;done.disabled=true;notice.textContent='Сохраняю…';dlg.setAttribute('aria-busy','true');
   try{await apply([...chosen],active);if(dlg.open)dlg.close()}
   catch(e){notice.textContent=e?.message||'Не удалось сохранить. Попробуй ещё раз.'}
   finally{saving=false;done.disabled=false;dlg.removeAttribute('aria-busy')}
  };
  document.body.append(dlg);filter();dlg.showModal();window.addEventListener('hashchange',abort,{once:true});$('[data-modal-slot="'+active+'"]',bar)?.focus({preventScroll:true});
 }
 async function pickFavorites(type,ids,opener,onApply){
  if(!['characters','medals'].includes(type)||typeof onApply!=='function')return;
  const library=type==='characters'?people:await getMedals();
  if(!opener?.isConnected||document.querySelector('dialog.player-favorite-dialog[open]'))return;
  const selected=items(ids), first=selected.findIndex(v=>!v);
  favoriteDialog(type,selected,library,first<0?0:first,async next=>{if(opener.isConnected)onApply(next,library);},opener);
 }
 function customizationPicker(scope,draft,change,{field='avatarId',automatic=true,canSpecial=()=>false}={}){
  const list=$('.player-avatar-results',scope),search=$('[data-avatar-search]',scope),more=$('[data-avatar-more]',scope),status=$('[data-avatar-value]',scope);
  const pool=(field==='avatarId'?[specialAvatar,...people]:people).filter(x=>x.img);
  const rarity=automatic?globalThis.OPBRProfileRarity:null;
  const selectedRarity=()=>scope.closest('[data-editor-panel]')?.querySelector('[data-rarity-filter=avatar]')?.dataset.rarityCurrent||'all';
  let limit=18;
  const auto=()=>{const lead=pool.find(x=>x.id===draft.characters.find(Boolean));return '<button class="player-portrait-choice player-portrait-auto" type="button" data-portrait="0" aria-pressed="'+(!draft.avatarId)+'">'+(lead?avatarArt(lead):'<span class="player-portrait-silhouette" aria-hidden="true">'+icon('profile')+'</span>')+'<span class="player-portrait-caption">'+(english?'Auto avatar':'Авто-аватар')+'<small>'+(english?'First favorite':'Первый любимый персонаж')+'</small></span></button>'};
  const paint=()=>{
   const q=search.value.trim().toLocaleLowerCase('ru');
   const level=selectedRarity();
   const matches=pool.filter(v=>(!q||(v.name+' '+v.sub+' '+v.search).toLocaleLowerCase('ru').includes(q))&&(level==='all'||rarity?.rarity('avatar',v.id)===level));
   const showAuto=!q&&automatic&&level==='all';
   const cur=pool.find(x=>x.id===draft[field]);
   status.textContent=cur?cur.name+' · '+cur.sub:automatic?(english?'Auto: first favorite':'Авто: первый любимый персонаж'):(english?'No character selected':'Персонаж не выбран');
   list.innerHTML=(showAuto?auto():'')+(matches.slice(0,limit).map(v=>{const locked=v.id===specialAvatarId&&!canSpecial();return '<button class="player-portrait-choice'+(locked?' is-locked':'')+'" type="button" '+(locked?'data-try-style="avatarId" data-try-value="'+v.id+'"':'data-portrait="'+v.id+'"')+(rarity?.attr('avatar',v.id)||'')+' aria-pressed="'+(!locked&&draft[field]===v.id)+'">'+avatarArt(v)+(rarity?.badge('avatar',v.id)||'')+'<span class="player-portrait-caption">'+esc(v.name)+'<small>'+esc(v.sub)+(locked?' · '+(english?'Preview only':'Только просмотр'):'')+'</small></span></button>'}).join('')||'<p role="status">'+(english?'No matching characters.':'Нет персонажей с такими фильтрами.')+'</p>');
   more.hidden=matches.length<=limit;
  };
  search.addEventListener('input',()=>{limit=18;paint()});
  search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(search.value.trim())list.querySelector('button[data-portrait]')?.click();}});
  more.onclick=()=>{const n=limit;limit+=18;paint();list.children[n+(automatic&&!search.value.trim()&&selectedRarity()==='all'?1:0)]?.focus()};
  scope.addEventListener('click',e=>{
   const b=e.target.closest('button[data-portrait]');if(!b)return;
   if(Number(b.dataset.portrait)===specialAvatarId&&!canSpecial())return;
   draft[field]=Number(b.dataset.portrait);paint();change();
   (list.querySelector('[data-portrait="'+draft[field]+'"]')||b).focus({preventScroll:true});
  });
  paint();return (reset=false)=>{if(reset)limit=18;paint()};
 }
 function edit(root,p,medals,startTab,allowed=false,demo=false){
  root.opbrChatFrameDemoDispose?.();root.opbrChatFrameDemoDispose=null;
  root.opbrTokenCoverDispose?.();
  let ownedTokenCovers=new Set(),ownedFrames=new Set([...gachaOwnership,...(demo?demoGachaOwned():[])].filter(id=>[...reservedFrames].some(frame=>frameItem(frame)===id)));
  const draft=stylesFor(clean(p),allowed);
  if(demo){if(draft.avatarId===specialAvatarId&&!canSpecialAvatar(false))draft.avatarId=365;if(draft.motionCard==='gunko'&&!canGunko(false))draft.motionCard='off';if(!canFilm(draft.motionBackground,false))draft.motionBackground='off';}
  if(reservedCovers.has(draft.cover)){if(draft.motionBackground==='off')draft.motionBackground=draft.cover;draft.cover='flag';}
  const tr=(ru,en)=>english?en:ru;
  const rarity=globalThis.OPBRProfileRarity;
  const panel=(key,title,content,opened=false)=>'<section id="player-tab-'+key+'" data-editor-panel="'+key+'"'+(opened?'':' hidden')+'><h2>'+title+'</h2>'+(['cover','effect'].includes(key)?'<p class="meta" data-static-cover-note hidden>'+(key==='effect'?tr('Обычные эффекты скрываются при анимированном фоне. Купленные эффекты видны и с ним.','Standard effects are hidden with an animated background. Purchased effects still appear.') :tr('Анимированный фон временно скрывает это оформление.','The animated background temporarily hides this cover setting.'))+'</p>':'')+(rarity?.toolbar(key)||'')+content+'</section>';
  const currentArt=()=>{
   const id=draft.avatarId||draft.characters.find(Boolean),character=avatarPerson(id);
   return character?avatarArt(character,'','player-avatar'):'<span class="player-avatar player-initial">'+icon('profile')+'</span>';
  };
  const swatch=(key,value)=>{
   if(key==='frame')return '<span class="player-showcase look-card-demo look-ring-demo" data-frame="'+value+'" aria-hidden="true"><span class="player-ring" data-look-art="frame">'+currentArt()+'</span></span>';
   const effect=key==='effect'?value:'off',fx=key==='effect'&&!tokenEffectIds.has(value)?(motion()?.fx(effect)||playerFx(effect)):'';
   return '<span class="player-showcase look-card-demo look-banner-demo" data-cover="'+(key==='cover'?value:'navy')+'" data-player-effect="'+effect+'" aria-hidden="true"><span class="player-hero"'+(fx?' data-animated-cover':'')+'>'+(key==='cover'?(tokenCoverArt(value)||coverMotif(value)):'')+fx+'<span class="look-banner-glyph"><i></i><i></i><i></i></span></span></span>';
  };
  const lockedIcon='<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>';
  const tiles=(key,title,labels)=>{
   const ordered=Object.entries(labels).filter(([id])=>key!=='cover'||!reservedCovers.has(id));
   ordered.sort(([a],[b])=>(key==='effect'?Number(b==='off')-Number(a==='off'):0)||((rarity?.rank(key,a)??0)-(rarity?.rank(key,b)??0)));
   return '<div class="profile-film-options profile-look-options look-options-'+key+'" role="group" aria-label="'+title+'">'+ordered.map(([value,label])=>{
    const paidFrame=key==='frame'&&frameItem(value),token=key==='cover'&&tokenCoverIds.has(value)||key==='effect'&&tokenEffectIds.has(value),locked=!allowed&&(token?!ownedTokenCovers.has(value):paidFrame&&!ownedFrames.has(paidFrame)||key==='cover'&&reservedCovers.has(value));
    const art='<span class="profile-film-swatch profile-look-swatch">'+swatch(key,value)+(rarity?.badge(key,value)||'')+'<span class="profile-look-title">'+esc(label)+'</span>'+(locked?'<span class="profile-film-lock" title="'+tr('Только просмотр','Preview only')+'" aria-hidden="true">'+lockedIcon+'</span>':'')+'</span>';
    const tag=rarity?.attr(key,value)||'';
    if(locked)return '<button type="button" class="profile-film-option profile-look-option is-locked"'+tag+' data-try-style="'+key+'" data-try-value="'+value+'" aria-pressed="false" aria-label="'+tr('Посмотреть: ','Preview: ')+esc(label)+'">'+art+'</button>';
    return '<label class="profile-film-option profile-look-option"'+tag+'><input type="radio" name="'+key+'" value="'+value+'" '+(draft[key]===value?'checked ':'')+'aria-label="'+esc(label)+'">'+art+'</label>';
   }).join('')+'</div>';
  };

  const tokenLabels=(currency,animated=false)=>Object.fromEntries(tokenCoverList().filter(x=>x.currency===currency&&!!x.pixel===animated).map(x=>[x.id,String(english?x.en:x.ru)]));
  const photoGroups={
   halloween:tr('Хэллоуинские фотофоны','Halloween photo backgrounds'),
   gems:tr('Фотофоны за гемы','Gem photo backgrounds'),
   'new-year':tr('Новогодние фотофоны','New Year photo backgrounds'),
   pirates:tr('Пираты','Pirates'),strawhat:tr('Соломенные шляпы','Straw Hats'),
   blackbeard:tr('Пираты Чёрной Бороды','Blackbeard Pirates'),egghead:tr('Эггхед','Egghead')
  };
  const tokenTitle=currency=>photoGroups[currency]||'';
  const tokenCoverGroup=(animated=false)=>Object.entries(photoGroups).map(([currency,title])=>{
   const labels=tokenLabels(currency,animated);if(!Object.keys(labels).length)return '';
   return '<section class="player-token-cover-group"><h3>'+title+'</h3><div data-token-cover-tiles="'+currency+'" data-animated-token-group="'+animated+'">'+tiles('cover',title,labels)+'</div></section>';
  }).join('');
  const effectGroups={halloween:tr('Хэллоуин','Halloween'),'new-year':tr('Новый год','New Year')};
  const effectLabels=currency=>Object.fromEntries(tokenEffectList().filter(x=>x.currency===currency).map(x=>[x.id,String(english?x.en:x.ru)]));
  const tokenEffectGroup=()=>Object.entries(effectGroups).map(([currency,title])=>{
   const labels=effectLabels(currency);if(!Object.keys(labels).length)return '';
   return '<section class="player-token-cover-group player-token-effect-group"><h3>'+title+'</h3><div data-token-effect-tiles="'+currency+'">'+tiles('effect',title,labels)+'</div></section>';
  }).join('');

  const groups=[
   ['avatar',tr('Аватарка','Avatar'),tr('Персонаж из игры','Character portrait'),'profile'],
   ['frame',tr('Рамка аватарки','Avatar frame'),tr('Цвет и свечение','Color and glow'),'traits'],
   ['chat-frame',tr('Рамка чата','Chat frame'),tr('Оформление сообщений','Message appearance'),'traits'],
   ['cover',tr('Обложка','Cover'),tr('Цвет и оформление','Base style'),'all'],
   ['effect',tr('Эффект обложки','Cover effect'),tr('Снег, дождь и блики','Snow, rain and shine'),'skills'],
   ['backdrop',tr('Анимированный фон','Animated background'),tr('Фон обложки','Cover backdrop'),'unit-media'],
   ['titles',tr('Титулы','Titles'),tr('Полученные достижения','Unlocked achievements'),'traits'],['about',tr('О себе','About'),tr('Ник и ссылки','Nickname and links'),'profile']
  ];
  root.innerHTML='<section class="player-editor"><div class="player-editor-heading"><p class="eyebrow">Настрой свою карточку</p><h1>Облик игрока</h1></div><div class="player-session-bar">'+logoutButton+'</div><div class="player-editor-grid"><form class="player-workbench"><div class="player-editor-tabs" role="group" aria-label="Разделы редактора">'+groups.map(([key,label,desc,glyph],i)=>'<button type="button" class="chip" data-editor-tab="'+key+'" aria-pressed="'+(i===0)+'" aria-controls="player-tab-'+key+'"><span class="player-tab-ico">'+icon(glyph)+'</span><span><strong>'+label+'</strong><small>'+desc+'</small></span></button>').join('')+'</div>'+panel('avatar',tr('Аватарка','Avatar'),"<section class=\"player-portrait-picker\"><h3>Аватар из игры</h3><p class=\"player-selected-portrait\" data-avatar-value></p><div class=\"player-search-row\"><input type=\"search\" data-avatar-search aria-label=\"Найти персонажа для аватара\" placeholder=\"Искать по имени или версии\"></div><div class=\"player-avatar-results\"></div><button type=\"button\" class=\"chip\" data-avatar-more>Показать ещё</button></section>",true)+panel('frame',tr('Рамка аватарки','Avatar frame'),'<div data-owned-frames>'+tiles('frame',tr('Рамка аватара','Avatar frame'),english?framesEn:frames)+'</div>')+panel('chat-frame',tr('Рамка чата','Chat frame'),'<div data-chat-frame-demo></div>')+panel('cover',tr('Обложка','Cover'),'<div class="player-cover-chooser" role="region" aria-label="'+tr('Список фонов обложки','List of cover backgrounds')+'">'+tiles('cover',tr('Обложка','Cover'),english?coversEn:covers)+tokenCoverGroup()+'</div>')+panel('effect',tr('Эффект обложки','Cover effect'),'<div class="player-cover-chooser player-effect-chooser" role="region" aria-label="'+tr('Список эффектов','List of effects')+'">'+tiles('effect',tr('Эффект обложки','Cover effect'),english?effectsEn:effects)+tokenEffectGroup()+'</div>')+(film()?.panel(draft.motionCard==='gunko'?'gunko':draft.motionBackground,id=>id==='gunko'?canGunko(allowed):canFilm(id,allowed),materialBackdrop)||'').replace('</section>',tokenCoverGroup(true)+'</section>')+panel('titles',tr('Титулы','Titles'),'<div data-title-editor></div>')+'<section id="player-tab-about" data-editor-panel="about" hidden><h2>О себе</h2><div class="player-fields"><label>Имя<input name="name" maxlength="30" aria-describedby="player-nick-hint" required value="'+esc(draft.name)+'" placeholder="Твой ник"><small id="player-nick-hint" class="player-nick-hint">Уникальный ник: латиница, кириллица, цифры, пробел, точка, дефис и подчёркивание. Сменить ник можно раз в 7 дней.</small></label><label>ID в игре<input name="game" inputmode="numeric" pattern="[0-9]{1,20}" maxlength="20" value="'+esc(draft.game)+'"></label><label>Telegram<input name="telegram" maxlength="65" value="'+esc(draft.telegram)+'" placeholder="@username или t.me/username"></label><label class="player-description">Описание<textarea name="bio" maxlength="240" rows="3">'+esc(draft.bio)+'</textarea></label></div></section><div class="player-links"><button class="btn" type="submit">Сохранить</button><button type="button" class="chip" data-back>Отмена</button></div><p class="player-status" role="status"></p></form><aside class="player-preview"><h2>Предпросмотр</h2><p class="player-preview-hint">Чтобы изменить подборку, нажми на слот персонажа или медали.</p><p class="player-preview-hint">Другим игрокам видны ник, оформление и подборки. Описание, Telegram и игровой ID остаются в твоём профиле.</p><div class="player-locked-preview" data-locked-preview-notice hidden><p role="status">'+tr('Только предпросмотр. В профиле не сохранится.','Preview only. This won’t be saved to your profile.')+'</p><button type="button" class="chip" data-clear-style-preview>'+tr('Сбросить предпросмотр','Clear preview')+'</button></div><section class="profile-item-source" data-profile-item-source data-no-l10n aria-label="'+tr('Как получить предмет','How to get this item')+'" hidden></section><button type="button" class="chip player-photo-return" data-photo-return hidden>'+tr('← К выбору фона','← Back to backgrounds')+'</button><div data-player-preview></div></aside></div></section>';
  bindLogout(root);
  const form=$('form',root),status=$('.player-status',root),button=$('button[type=submit]',form);
  if(demo){
   const banner='<div class="player-locked-preview" data-no-l10n><p><strong>'+tr('Тестовый профиль на зеркале','Mirror demo profile')+'</strong> · '+tr('Выбор полученных предметов и титулов хранится только в этом браузере. Предпросмотр закрытых предметов не сохраняется.','Owned cosmetic choices and titles are stored only in this browser. Locked previews are not saved.')+'</p>'+(api.portal?'<a class="chip" href="'+esc(api.portal)+'/#player">'+tr('Мой профиль на основном сайте','My profile on the main site')+'</a>':'')+'</div>';
   root.querySelector('.player-session-bar').innerHTML=banner+'<a class="chip" href="#achievements">'+tr('Достижения и титулы','Achievements and titles')+' →</a>';
   button.hidden=false;button.textContent=tr("Сохранить тест","Save demo");
   $('[data-back]',form).textContent=tr('Сбросить просмотр','Reset preview');
  }
  let activeTab='avatar',trial=null,trialButton=null,photoReturn=null,sourceChoice=null,backgroundTouched=false;
  const sourceBox=$('[data-profile-item-source]',root);
  function paintSource(){
   const info=sourceChoice&&rarity?.sourceInfo(sourceChoice.key,sourceChoice.value);
   if(!info){sourceBox.replaceChildren();sourceBox.hidden=true;return;}
   sourceBox.hidden=false;
   sourceBox.innerHTML='<div><strong>'+esc(info.name)+'</strong><p>'+esc(info.text)+'</p></div>'+(info.href?'<a class="chip" href="'+esc(info.href)+'">'+tr('Перейти в магазин','Go to shop')+'</a>':'');
  }
  function selectSource(input){
   const key=input?.name||input?.dataset.tryStyle,value=input?.value&&input.type==='radio'?input.value:input?.dataset.tryValue;
   if(!key||!value){sourceChoice=null;paintSource();return false;}
   const kind=key==='avatarId'?'avatar':key==='motionBackground'?(value==='gunko'?'motion':'backdrop'):key==='motionCard'?'motion':key;
   if(!rarity?.sourceInfo(kind,value)){sourceChoice=null;paintSource();return false;}
   if(sourceChoice?.input!==input){sourceChoice={key:kind,value,input};paintSource();}
   return true;
  }
  const photoReturnButton=$('[data-photo-return]',root);
  const photoScroll=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
  photoReturnButton.onclick=()=>{
   if(!photoReturn?.isConnected){photoReturnButton.hidden=true;return;}
   photoReturn.scrollIntoView({block:'nearest',inline:'nearest',behavior:photoScroll()});
   photoReturn.focus({preventScroll:true});photoReturnButton.hidden=true;
  };
  const showTab=key=>{
   if(key==='motion')key='backdrop';
   if(activeTab!==key){trial=null;trialButton=null;sourceChoice=null;paintSource();}
   if(activeTab!==key){photoReturn=null;photoReturnButton.hidden=true;}
   activeTab=key;
   form.querySelectorAll('[data-editor-panel]').forEach(e=>e.hidden=e.dataset.editorPanel!==key);
   form.querySelectorAll('[data-editor-tab]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.editorTab===key)));
 if(key==='titles')globalThis.OPBRAchievements?.mountEditor($('[data-title-editor]',form),paint);
 if(key==='chat-frame'){const host=$('[data-chat-frame-demo]',form);if(host&&!host.dataset.chatMounted){host.dataset.chatMounted='true';const mounted=globalThis.OPBRChatFrameDemo?.mount(host);root.opbrChatFrameDemoDispose=()=>mounted?.destroy();}}
   paint();
  };
  const model=()=>{
   const f=new FormData(form),selectedBackground=f.get('motionBackground'),backgroundPick=selectedBackground??(draft.motionCard==='gunko'?'gunko':draft.motionBackground),keepBackground=!allowed&&!gachaKnown&&!backgroundTouched;
   return clean({...draft,avatarId:draft.avatarId===specialAvatarId&&!allowed&&gachaKnown&&!canSpecialAvatar(false)?0:draft.avatarId,name:f.get('name'),game:f.get('game'),bio:f.get('bio'),telegram:handle(f.get('telegram')),tagline:draft.tagline,cover:coverFor(f.get('cover')||draft.cover,allowed),frame:f.has('frame')?frameFor(f.get('frame'),allowed,ownedFrames):draft.frame,effect:f.get('effect')||draft.effect,motionCard:keepBackground?draft.motionCard:backgroundPick==='gunko'&&canGunko(allowed)?'gunko':'off',motionBackground:keepBackground?draft.motionBackground:backgroundPick==='gunko'?(!backgroundTouched&&draft.motionCard==='gunko'?draft.motionBackground:'off'):canFilm(backgroundPick,allowed)?backgroundPick:'off'});
  };
  let sampleKey='';
  const paint=()=>{
   const host=$('[data-player-preview]',root),p=model(),nextSample=draft.avatarId+':'+draft.characters.find(Boolean);
    form.querySelector('#player-tab-backdrop')?.toggleAttribute('data-pixel-selected',animatedTokenCover(p.cover)&&p.motionBackground==='off'&&p.motionCard==='off');
   if(sampleKey!==nextSample){sampleKey=nextSample;for(const swatch of form.querySelectorAll('[data-look-art]')){swatch.innerHTML=currentArt();}}
   if(trial){p[trial.key]=trial.key==='avatarId'?Number(trial.value):trial.value;if(trial.key==='cover'&&animatedTokenCover(trial.value)){p.motionBackground='off';p.motionCard='off';}if(trial.key==='motionBackground')p.motionCard='off';if(trial.key==='motionCard')p.motionBackground='off';}
   form.querySelectorAll('[data-static-cover-note]').forEach(note=>note.hidden=p.motionBackground==='off'&&p.motionCard==='off'&&!animatedTokenCover(p.cover));
   $('[data-locked-preview-notice]',root).hidden=!trial;
   form.querySelectorAll('button[data-try-style]').forEach(b=>b.setAttribute('aria-pressed',String(b===trialButton)));
   motion()?.dispose(host);host.innerHTML=playerCard(p,medals,true);
    if(demo){const left=globalThis.OPBRAchievements?.currentSlots?.()?.[0],badge=globalThis.OPBRAchievements?.chatBadge(left)||'';host.insertAdjacentHTML('beforeend','<div class="player-demo-chat" data-no-l10n><small>'+tr('Предпросмотр в чате','Chat preview')+'</small><span class="opbr-chat-sender"><b>'+esc(p.name)+'</b>'+badge+'</span></div>');}
   host.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));
   motion()?.bind(host);
  };
  form.querySelectorAll('[data-editor-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.editorTab));
  form.addEventListener('invalid',e=>{const panel=e.target.closest('[data-editor-panel]');if(panel)showTab(panel.dataset.editorPanel)},true);
  form.addEventListener('input',e=>{if(e.target.name&&e.target.type!=='radio'&&e.target.type!=='checkbox')paint()});
  form.addEventListener('change',e=>{if(e.target.name){
   if(e.target.name==='motionBackground'){backgroundTouched=true;const chosen=form.querySelector('input[name=cover]:checked');if(chosen&&animatedTokenCover(chosen.value)){const base=form.querySelector('input[name=cover][value=flag]');if(base)base.checked=true;}}
    if(e.target.name==='cover'&&animatedTokenCover(e.target.value)){backgroundTouched=true;const off=form.querySelector('input[name=motionBackground][value=off]');if(off)off.checked=true;}
   trial=null;trialButton=null;
   if(e.target.type==='radio')selectSource(e.target);
   if(demo&&e.target.name==='frame'){rememberDemoFrame(e.target.value);if(e.target.value!=='steel')globalThis.OPBRAchievements?.recordFlag('stylist');}
    if(demo&&e.target.name==='motionBackground'){const v=e.target.value;rememberDemoStyle({motionCard:v==='gunko'?'gunko':'off',motionBackground:v==='gunko'?'off':v});if(v!=='off')globalThis.OPBRAchievements?.recordFlag('stylist');}
   if(demo&&e.target.name==='effect'&&(!tokenEffectIds.has(e.target.value)||ownedTokenCovers.has(e.target.value))){rememberDemoEffect(e.target.value);if(e.target.value!=='off'&&e.target.value!=='shine')globalThis.OPBRAchievements?.recordFlag('stylist');}
   if(demo&&e.target.name==='cover'){
    const value=e.target.value;
    if(!tokenCoverIds.has(value)||ownedTokenCovers.has(value)){rememberDemoCover(value);if(value!=='flag')globalThis.OPBRAchievements?.recordFlag('stylist');if(animatedTokenCover(value))rememberDemoStyle({motionCard:'off',motionBackground:'off'});}
   }
   paint();
  }});
  form.addEventListener('click',e=>{
   const radio=e.target.closest('input[type=radio]');
    if(radio?.name==='motionBackground'&&radio.value==='off'&&animatedTokenCover(form.querySelector('input[name=cover]:checked')?.value)){const base=form.querySelector('input[name=cover][value=flag]');if(base)base.checked=true;backgroundTouched=true;trial=null;trialButton=null;paint();}
   const picked=radio?.matches('input[name="cover"],input[name="effect"]')?radio:null;
   const hasSource=radio&&selectSource(radio);
   if(e.detail>0&&hasSource&&matchMedia('(max-width:790px)').matches){
    requestAnimationFrame(()=>{if(!form.isConnected||sourceChoice?.input!==radio)return;
     const edge=sourceBox.getBoundingClientRect();
     if(edge.top<0||edge.bottom>innerHeight)sourceBox.scrollIntoView({block:'nearest',behavior:photoScroll()});
    });
   }
   const isPhoto=picked?.name==='cover'&&tokenCoverIds.has(picked.value),isEffect=picked?.name==='effect'&&tokenEffectIds.has(picked.value);
   if(e.detail>0&&!hasSource&&(isPhoto||isEffect)&&matchMedia('(max-width:790px)').matches){
    requestAnimationFrame(()=>{
     if(!form.isConnected||activeTab!==(isPhoto&&animatedTokenCover(picked.value)?'backdrop':picked.name)||!picked.checked)return;
     const hero=$('[data-player-preview] .player-hero',root),edge=hero?.getBoundingClientRect();
     if(!edge||edge.top<innerHeight&&edge.bottom>0)return;
     photoReturn=picked;photoReturnButton.hidden=false;
     photoReturnButton.textContent=isEffect?tr('← К выбору эффекта','← Back to effects'):tr('← К выбору фона','← Back to backgrounds');
     photoReturnButton.scrollIntoView({block:'start',inline:'nearest',behavior:photoScroll()});
    });
   }
   const source=e.target.closest('button[data-try-style]');
   if(!source||!form.contains(source))return;
   const key=source.dataset.tryStyle,value=source.dataset.tryValue;
   const tokenTrial=key==='frame'&&!allowed&&frameItem(value)&&!ownedFrames.has(frameItem(value))||(key==='cover'&&tokenCoverIds.has(value)||key==='effect'&&tokenEffectIds.has(value))&&!ownedTokenCovers.has(value);
   const showcaseTrial=!allowed&&(key==='avatarId'&&Number(value)===specialAvatarId&&!canSpecialAvatar(false)||key==='motionCard'&&value==='gunko'||key==='motionBackground'&&value!=='off'&&film()?.choice(value)===value);
   if(allowed||(!tokenTrial&&!showcaseTrial))return;
   if(trialButton===source){trial=null;trialButton=null;sourceChoice=null;paintSource();paint();return}
   const showsSource=selectSource(source);
   trial={key,value};trialButton=source;paint();
   const host=showsSource?sourceBox:$('[data-locked-preview-notice]',root);
   const edge=host.getBoundingClientRect();
   if(edge.top<0||edge.bottom>innerHeight)host.scrollIntoView({block:'start',behavior:'instant'});
  });
  $('[data-clear-style-preview]',root).onclick=()=>{
   const source=trialButton;trial=null;trialButton=null;sourceChoice=null;paintSource();paint();source?.focus();
  };
  $('[data-back]',form).onclick=()=>demo?mount(root,'preview'):view(root,p,medals,allowed);
  const repaintAvatar=customizationPicker($('#player-tab-avatar .player-portrait-picker',form),draft,()=>{if(demo){rememberDemoStyle({avatarId:draft.avatarId});globalThis.OPBRAchievements?.recordFlag('stylist');}trial=null;trialButton=null;paint();},{canSpecial:()=>canSpecialAvatar(allowed)});
  rarity?.bind(form,()=>repaintAvatar(true),()=>{if(sourceChoice?.input.closest('[data-rarity-item]')?.hidden){sourceChoice=null;paintSource();}if(trialButton?.hidden){trial=null;trialButton=null;paint()}});
  motion()?.bind(form);
  const preview=$('[data-player-preview]',root);
  const editFavorite=e=>{
   const source=e.currentTarget;
   const slot=e.target.closest('button[data-fav-slot]');if(!slot)return;
   const kind=slot.dataset.favKind,index=Number(slot.dataset.favSlot);
   favoriteDialog(kind,draft[kind],kind==='characters'?people:medals,index,async(ids,focused)=>{
    if(!demo&&p.name){p=clean(await api.profile({[kind]:ids},kind));draft[kind]=p[kind];}
    else draft[kind]=items(ids);
    if(kind==='characters'){repaintAvatar();if(demo&&draft.characters.filter(Boolean).length===3)globalThis.OPBRAchievements?.recordFlag('fan');}
    paint();status.textContent=demo?tr('Подборка обновлена только в предпросмотре.','Favorites changed in the preview only.'):p.name?'Подборка сохранена.':'Подборка будет сохранена вместе с профилем.';
    requestAnimationFrame(()=>$('[data-fav-kind="'+kind+'"][data-fav-slot="'+focused+'"]',source)?.focus({preventScroll:true}));
   },slot);
  };
  preview.addEventListener('click',editFavorite);
  const tokenRegions=[...form.querySelectorAll('[data-token-cover-tiles]')],effectRegions=[...form.querySelectorAll('[data-token-effect-tiles]')],filmRegion=$('[data-token-film-options]',form),frameRegion=$('[data-owned-frames]',form),tokenApi=globalThis.OPBRTokens;
  if(!allowed&&(tokenRegions.length||effectRegions.length||frameRegion)&&typeof tokenApi?.owned==='function'&&(!demo||tokenApi.demo===true)){
   const controller=new AbortController();
   root.opbrTokenCoverDispose=()=>controller.abort();
   let ownRevision=0;
   const loadOwned=async()=>{
    const v=++ownRevision;
    try{
     const inventory=await tokenApi.owned();const owned=Array.isArray(inventory)?[...new Set([...inventory,...(demo?demoGachaOwned():[])])]:inventory;
     if(!form.isConnected||controller.signal.aborted||v!==ownRevision||!Array.isArray(owned))return;
     const before=new FormData(form),selected=before.get('cover')||draft.cover,selectedEffect=before.get('effect')||draft.effect,selectedFrame=before.get('frame')||draft.frame;
     gachaUid=api.session()?.id;gachaKnown=true;gachaOwnership=new Set(owned);ownedFrames=new Set(owned.filter(id=>[...reservedFrames].some(frame=>frameItem(frame)===id)));
     if(draft.avatarId===specialAvatarId&&!canSpecialAvatar(allowed))draft.avatarId=0;repaintAvatar();
     draft.frame=frameFor(selectedFrame,allowed,ownedFrames);
      if(demo){filmRegion.innerHTML=film()?.options(draft.motionCard==='gunko'?'gunko':draft.motionBackground,id=>id==='gunko'?canGunko(allowed):canFilm(id,allowed),materialBackdrop)||'';}
     if(frameRegion)frameRegion.innerHTML=tiles('frame',tr('Рамка аватара','Avatar frame'),english?framesEn:frames);
     ownedTokenCovers=new Set(owned.filter(id=>tokenCoverIds.has(id)||tokenEffectIds.has(id)));
     draft.cover=tokenCoverIds.has(selected)&&!ownedTokenCovers.has(selected)?'flag':selected;
     draft.effect=tokenEffectIds.has(selectedEffect)&&!ownedTokenCovers.has(selectedEffect)?'off':selectedEffect;
     for(const region of tokenRegions)region.innerHTML=tiles('cover',tokenTitle(region.dataset.tokenCoverTiles),tokenLabels(region.dataset.tokenCoverTiles,region.dataset.animatedTokenGroup==='true'));
     for(const region of effectRegions)region.innerHTML=tiles('effect',effectGroups[region.dataset.tokenEffectTiles],effectLabels(region.dataset.tokenEffectTiles));
     const checked=$('input[name="cover"][value="'+draft.cover+'"]',form);
     if(checked)checked.checked=true;
     const checkedEffect=$('input[name="effect"][value="'+draft.effect+'"]',form);
     if(checkedEffect)checkedEffect.checked=true;
     if(sourceChoice&&!sourceChoice.input.isConnected){sourceChoice=null;paintSource();}
     for(const region of [...tokenRegions,...effectRegions,filmRegion,frameRegion].filter(Boolean)){
      const current=$('[data-rarity-current]',region.closest('[data-editor-panel]'))?.dataset.rarityCurrent||'all';
      for(const item of region.querySelectorAll('[data-rarity-item]'))item.hidden=current!=='all'&&current!==item.dataset.rarityItem;
     }
     if(trial){
      trialButton=[...form.querySelectorAll('button[data-try-style]')].find(b=>b.dataset.tryStyle===trial.key&&b.dataset.tryValue===trial.value);
      if(!trialButton)trial=null;
     }
     paint();
    }catch{}
   };
   window.addEventListener('opbr:tokens-changed',loadOwned,{signal:controller.signal});
   window.addEventListener('hashchange',()=>controller.abort(),{once:true,signal:controller.signal});
   void loadOwned();
  }
  if(startTab)showTab(startTab);else paint();
  form.onsubmit=async e=>{
   e.preventDefault();if(demo){const q=model();rememberDemoStyle({avatarId:q.avatarId,motionCard:q.motionCard,motionBackground:q.motionBackground,characters:q.characters,medals:q.medals});status.textContent=tr('Сохранено в тестовом профиле.','Saved in the demo profile.');return;}const telegram=handle(new FormData(form).get('telegram'));const next=model();
   if(telegram&&!next.telegram){showTab('about');status.textContent='Укажи имя пользователя Telegram или ссылку t.me/username.';$('[name=telegram]',form).focus();return}
   if(!next.name){showTab('about');status.textContent='Укажи имя.';$('[name=name]',form).focus();return}
   button.disabled=true;status.textContent='Сохраняю…';
   try{const v=clean(await api.profile(next,'editor'));if(form.isConnected){view(root,v,medals,allowed);$('[data-edit]',root)?.focus()}}
   catch(e){status.textContent=e.message;if(e.code==="NICK_TAKEN"||e.code==="NICK_INVALID"||e.code==="NICK_COOLDOWN"){showTab("about");$("[name=name]",form).focus()}}
   finally{button.disabled=false}
  };
 }
 async function mount(root,mode){
  const turn=++epoch;
 if(mode==='achievements'&&globalThis.OPBRAchievements?.enabled){globalThis.OPBRAchievements.mount(root);return;}
  if(mode==='rating'&&(api.local||mirrorPreview)){globalThis.OPBRSiteRating?.mount(root,{demo:mirrorPreview});return;}
  if(mode==='rules'){globalThis.OPBRSocialView?.rules(root);return;}
  if(/^card\/[0-9a-f-]{36}$/.test(mode||'')){globalThis.OPBRSocialView?.mount(root,{id:mode.slice(5),authenticated:api.local&&!!api.session()});return;}
  if(!api.local){
   if(mirrorPreview&&/^mail(?:\?|$)/.test(mode||'')){
    globalThis.OPBRMailView?.mount(root,{demo:true,tab:new URLSearchParams(String(mode).split('?')[1]||'').get('tab')||''});
    return;
   }
   if(mirrorPreview&&(!mode||/^(preview|edit|effects|frames|titles|backdrop|avatar|chat-frame)(?:\?.*)?$/.test(mode))){
    root.innerHTML='<p class="player-auth" role="status">'+(english?'Loading demo…':'Загружаю тестовый профиль…')+'</p>';
    const library=await getMedals().catch(()=>[]);
    if(turn===epoch)edit(root,clean({name:english?'Demo player':'Тестовый игрок',avatarId:365,characters:[365],cover:demoCover(),effect:demoEffect(),frame:demoFrame(),...demoStyle()}),library,mode==='effects'?'effect':mode==='frames'?'frame':mode?.startsWith('titles')?'titles':mode==='backdrop'?'backdrop':mode==='avatar'?'avatar':mode==='chat-frame'?'chat-frame':'cover',false,true);
    return;
   }
   if(api.portal){
    // Accounts are scoped to the Firebase origin. Never carry credentials between hosts.
    const destination=new URL('/',api.portal);
    destination.hash=location.hash;
    location.replace(destination.href);
    return;
   }
   root.innerHTML='<section class="player-auth"><h1>Профиль игрока</h1><p>Регистрация ещё не подключена. Остальные разделы открыты гостям.</p><a class="btn alt" href="#home">На главную</a></section>';
   return;
  }
  const [pageMode='',search='']=String(mode||'').split('?');
  if(!api.session()){auth(root,pageMode==='register'?'register':'login',new URLSearchParams(search).get('next')==='rating');return;}
  if(pageMode==='support-queue'){
   root.innerHTML='<p class="player-auth" role="status">'+(english?'Checking access…':'Проверяем доступ…')+'</p>';
   const owner=await globalThis.OPBRMailAPI?.owner().catch(()=>false);
   if(turn!==epoch||location.hash!=='#player/support-queue')return;
   if(owner===true&&globalThis.OPBRCommunitySupport)globalThis.OPBRCommunitySupport.moderation(root);
   else root.innerHTML='<section class="player-auth"><h1>'+(english?'Support submissions':'Заявки на саппорт')+'</h1><p>'+(english?'Only the site owner can open this page.':'Раздел доступен только владельцу сайта.')+'</p><a class="btn alt" href="#player">'+(english?'Back to profile':'В профиль')+'</a></section>';
   return;
  }
  if(pageMode==='visits'){
   const title=english?'Site visits':'Посещения сайта';
   const permission=english?'Only the site owner can open this page.':'Этот раздел доступен только владельцу сайта.';
   root.innerHTML='<p class="player-auth" role="status">'+(english?'Checking access…':'Проверяем доступ…')+'</p>';
   const owner=await globalThis.OPBRMailAPI?.owner().catch(()=>false);
   if(turn!==epoch||location.hash!=='#player/visits')return;
   if(owner===true&&!globalThis.OPBRVisits&&document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
   if(turn!==epoch||location.hash!=='#player/visits')return;
   if(owner===true&&globalThis.OPBRVisits)globalThis.OPBRVisits.mount(root,{owner:true});
   else root.innerHTML='<section class="player-auth"><h1>'+title+'</h1><p role="status">'+(owner===true?(english?'Visit statistics are temporarily unavailable.':'Статистика временно недоступна.'):permission)+'</p><a class="btn alt" href="#player">'+(english?'Back to profile':'В профиль')+'</a></section>';
   return;
  }
  if(pageMode==='moderation'){
   root.innerHTML='<p class="player-auth" role="status">Проверяем доступ…</p>';
   const owner=await globalThis.OPBRMailAPI?.owner().catch(()=>false);
   if(turn!==epoch||location.hash!=='#player/moderation')return;
   if(owner===true)globalThis.OPBRSocialView?.moderation(root,{owner:true});
   else root.innerHTML='<section class="player-auth"><h1>Модерация</h1><p>Этот раздел доступен только владельцу сайта.</p><a class="btn alt" href="#player">Вернуться в профиль</a></section>';
   return;
  }
  if(pageMode==='friends'){
   globalThis.OPBRFriendsView?.mount(root);
   return;
  }
  if(pageMode==='mail'){
   root.innerHTML='<p class="player-auth" role="status">Загружаем почту…</p>';
   try{
    const owner=await globalThis.OPBRMailAPI?.owner().catch(()=>false);
    if(turn===epoch&&/^#player\/mail(?:\?|$)/.test(location.hash)){
     if(!globalThis.OPBRMailView)throw Error('Почта пока недоступна.');
     globalThis.OPBRMailView.mount(root,{owner:owner===true,to:new URLSearchParams(search).get('to')||'',tab:new URLSearchParams(search).get('tab')||''});
    }
   }catch(e){if(turn===epoch&&/^#player\/mail(?:\?|$)/.test(location.hash))root.innerHTML='<section class="player-auth"><h1>Почта</h1><p role="status">'+esc(e.message)+'</p><a class="btn alt" href="#player">Вернуться в профиль</a></section>'}
   return;
  }
  root.innerHTML='<p class="player-auth" role="status">Загружаю профиль…</p>';
  try{const inVisitorView=globalThis.OPBRVisitorView?.enabled();const role=inVisitorView?globalThis.OPBRMailAPI?.ownerActual():globalThis.OPBROwnerStyle?.allowed();const uid=api.session()?.id;const [p,ms,allowed,entitlements]=await Promise.all([api.profile(),getMedals(),role?.catch(()=>false),globalThis.OPBRTokens?.owned?.().catch(()=>null),globalThis.OPBRAchievements?.selectedSlots?.().catch(()=>null)]);if(uid!==api.session()?.id)return;gachaUid=uid;gachaKnown=Array.isArray(entitlements);gachaOwnership=new Set(gachaKnown?entitlements:[]);if(turn===epoch&&location.hash.startsWith('#player')){const profile=clean(p);if(profile.name){if(inVisitorView&&allowed===true)showVisitor(root,profile,ms,api.session()?.id);else if(pageMode==='edit'||pageMode==='effects'||pageMode==='frames'||pageMode==='titles'||pageMode==='backdrop'||pageMode==='motion')edit(root,profile,ms,pageMode==='effects'?'effect':pageMode==='frames'?'frame':pageMode==='titles'?'titles':pageMode==='backdrop'||pageMode==='motion'?'backdrop':'cover',allowed===true);else{view(root,profile,ms,!inVisitorView&&allowed===true);globalThis.OPBRPublicCard?.refresh()?.catch(()=>{});}}else edit(root,profile,ms,'about',allowed===true)}}
  catch(e){if(turn!==epoch||!location.hash.startsWith('#player'))return;if(!api.session()){auth(root,'login');return}root.innerHTML='<section class="player-auth"><h1>Профиль игрока</h1><p role="status">'+esc(e.message)+'</p><button class="btn" type="button">Повторить</button></section>';$('button',root).onclick=()=>mount(root,mode)}
 }
 async function publicCard(root,card){
  const profile=clean({...card.style,name:card.nick,avatarId:card.avatarId});
  const medals=profile.medals.some(Boolean)?await getMedals().catch(()=>[]):[];
  if(root.isConnected){
   root.innerHTML=playerCard(profile,medals,false,true,false,Array.isArray(card.style?.titles)?card.style.titles:[null,card.style?.title||null,null]);
   motion()?.bind(root);
   if(card.ownerBadge===true)renderAdminBadge(root);
  }
 }
 window.addEventListener('opbr:account-storage',()=>{
  const mode=location.hash.match(/^#player(?:\/(.*))?$/)?.[1]??(location.hash==='#player'?'':null);
  if(mode===null||mode==='rules'||mode.startsWith('card/'))return;
  $('dialog.player-favorite-dialog[open]')?.close();
  const root=$('#page');if(root)mount(root,mode);
 });
 // Storefront previews only read an own profile. Each root rejects stale asynchronous fills.
 const storefrontVisits=new WeakMap();
 function disposeStorefrontPreview(root){
  if(!root||root.nodeType!==1)return;
  storefrontVisits.delete(root);
  motion()?.dispose(root);
  root.replaceChildren();
 }
 async function storefrontPreview(root,product){
  if(!root?.isConnected)return false;
  const item=globalThis.OPBRTokenCosmetics?.items?.find(x=>x.id===product?.id&&x.kind===product?.kind);
  if(!item)return false;
  let change;
  if(item.kind==='avatar-frame'&&frameItem(item.style)===item.id)change={frame:item.style};
  else if(item.kind==='photo'&&tokenCoverIds.has(item.id))change={cover:item.id,motionBackground:'off',motionCard:'off'};
  else if(item.kind==='effect'&&tokenEffectIds.has(item.id))change={effect:item.id};
  else return false;
  const visit={};
  storefrontVisits.set(root,visit);
  const identity=api?.local?api.session()?.id:'';
  let data,readTimer;
  if(identity){
   try{
    data=await Promise.race([api.profile(),new Promise(resolve=>{readTimer=setTimeout(resolve,2400)})]);
   }catch{}finally{clearTimeout(readTimer);}
   if(identity!==api.session()?.id)data=null;
  }
  if(!root.isConnected||storefrontVisits.get(root)!==visit)return false;
  const base=data?.name?data:{name:english?'Your profile':'Твой профиль',avatarId:365,cover:'navy',effect:'off'};
  // Permit only fields that are already shown on the public visitor card.
  const visible=clean({...Object.fromEntries(['name','avatarId','tagline','cover','frame','effect','characters','medals','motionCard','motionBackground'].map(key=>[key,base[key]])),...change,background:'off'});
  const foundMedals=visible.medals.some(Boolean)?getMedals().catch(()=>[]):Promise.resolve([]);
  const medals=await foundMedals;
  if(!root.isConnected||storefrontVisits.get(root)!==visit||identity&&identity!==api.session()?.id)return false;
  motion()?.dispose(root);
  root.innerHTML=playerCard(visible,medals,false,true,false,null,false);
  motion()?.bind(root);
  return true;
 }
 globalThis.OPBRPlayer={mount,publicCard,pickFavorites,init:updateTop,storefrontPreview,disposeStorefrontPreview};
})();