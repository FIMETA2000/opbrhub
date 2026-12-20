(() => {
 'use strict';
 const reasonList=[['harassment','Оскорбления или травля'],['trade','Продажа или обмен аккаунтов и предметов'],['cheats','Читы или их распространение'],['fraud','Обман или мошенничество'],['spam','Спам или реклама'],['privacy','Публикация личных данных'],['other','Другая причина']];
 const reasonLabels=Object.fromEntries(reasonList);
 const labels={none:'В друзья',pending:'Заявка отправлена',incoming:'Принять заявку',accepted:'В друзьях'};
 const messages={
  unauthenticated:'Войди в профиль, чтобы продолжить.',unauthorized:'Войди в профиль, чтобы продолжить.',
  permission_denied:'У тебя нет доступа к этому действию.',forbidden:'У тебя нет доступа к этому действию.',
  not_found:'Карточка игрока не найдена.',player_not_found:'Карточка игрока не найдена.',
  already_exists:'Это действие уже выполнено.',already_pending:'Заявка уже отправлена.',
  rate_limit:'Слишком много попыток. Попробуй чуть позже.',too_many_requests:'Слишком много попыток. Попробуй чуть позже.',
  blocked:'Действие недоступно для этого игрока.',invalid:'Проверь заполненные поля.',
  invalid_image:'Скриншот не удалось обработать.',too_large:'Скриншот слишком большой.',
  unavailable:'Не удалось подключиться. Попробуй ещё раз.'
 };
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{6,100}$/.test(id);
 const rawCode=e=>typeof e==='string'?e:e?.code??e?.error?.code??e?.error??e?.reason??e?.status;
 const errorCode=e=>String(rawCode(e)??'').split('/').at(-1).trim().toLowerCase().replace(/[\s-]/g,'_');
 const friendly=(e,fallback='Не удалось выполнить действие. Попробуй ещё раз.')=>messages[errorCode(e)]||fallback;
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=String(text);return el;};
 const button=(title,fn,cls='btn alt')=>{const b=make('button',cls,title);b.type='button';b.addEventListener('click',fn);return b;};
 const link=(title,to,cls='btn alt')=>{const a=make('a',cls,title);a.href=to;return a;};
 const status=(text='',kind='status')=>{const el=make('p','opbr-social-status',text);el.setAttribute('role',kind);return el;};
 const authError=e=>['unauthenticated','unauthorized','permission_denied','forbidden','sign_in_required','login_required'].includes(errorCode(e));
 const imagePattern=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
 const safeImage=value=>typeof value==='string'&&value.length<=200000&&imagePattern.test(value);
 const timeFormatter=new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeStyle:'short'});
 const timestamp=value=>{
  if(value==null)return null;
  if(typeof value?.toDate==='function')value=value.toDate();
  else if(typeof value==='object'&&!(value instanceof Date)){
   const seconds=value.seconds??value._seconds;
   if(!Number.isFinite(seconds))return null;
   value=seconds*1000;
  }
  const date=new Date(value);return Number.isNaN(+date)?null:date;
 };
 function unwrap(result){
  if(result===false||result?.ok===false||result?.success===false||result?.error)throw result??'failed';
  if(typeof result==='string'&&!['ok','success','sent','created','reported','blocked','unblocked','accepted','declined','muted','removed','pending'].includes(result.toLowerCase()))throw result;
  return result?.data??result;
 }
 async function invoke(method,...args){
  const api=window.OPBRSocialAPI;
  if(typeof api?.[method]!=='function')throw 'unavailable';
  return unwrap(await api[method](...args));
 }
 function connect(root,section){
  const old=root.opbrSocialDispose;if(typeof old==='function')old();
  let current=true;const dispose=()=>{current=false;if(root.opbrSocialDispose===dispose)delete root.opbrSocialDispose;};
  root.opbrSocialDispose=dispose;root.replaceChildren(section);
  return {alive:()=>current&&root.contains(section),dispose};
 }
 let counter=0;
 function base(title,description){
  const section=make('section','opbr-social-ui');
  const head=make('header','opbr-social-head');const h=make('h1','opbr-social-heading',title);h.id='opbr-social-title-'+(++counter);
  section.setAttribute('aria-labelledby',h.id);
  head.append(link('← В профиль','#player','opbr-social-back'),h);if(description)head.append(make('p','opbr-social-muted',description));
  section.append(head);return {section,head,h};
 }
 function imagePath(raw){
  if(typeof raw!=='string'||raw.includes('..')||! /^(?:images|assets)\/[\w.-]+(?:\/[\w.-]+)*\.(?:avif|webp|png|jpe?g)(?:\?v=\d+)?$/i.test(raw))return '';
  return raw;
 }
 function avatar(nick,avatarId,target){
  const id=Number(avatarId);
  const chars=typeof REAL_OPBR!=='undefined'&&Array.isArray(REAL_OPBR.characters)?REAL_OPBR.characters:globalThis.REAL_OPBR?.characters;
  const unit=Number.isSafeInteger(id)&&id>0&&chars?.find(c=>+c.id===id);
  const path=imagePath(unit?.img);
  const initial=make('span','opbr-social-avatar-fallback',Array.from(nick).slice(0,2).join('').toLocaleUpperCase('ru'));initial.setAttribute('aria-hidden','true');
  if(!path){target.append(initial);return;}
  const img=make('img','opbr-social-avatar-img');img.src=path;img.alt='';img.width=88;img.height=88;img.loading='lazy';img.decoding='async';
  img.addEventListener('error',()=>img.replaceWith(initial),{once:true});target.append(img);
 }
 function encodeAtSize(source,area){
  const canvas=make('canvas');
  canvas.width=Math.max(1,Math.round(source.width*area/Math.max(source.width,source.height)));
  canvas.height=Math.max(1,Math.round(source.height*area/Math.max(source.width,source.height)));
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw 'invalid_image';
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
  for(const quality of [.84,.7,.55,.42,.32]){
   const image=canvas.toDataURL('image/jpeg',quality);
   if(safeImage(image))return image;
  }
  return '';
 }
 async function encodeScreenshot(file){
  if(!file)return '';
  if(file.size<12||file.size>16000000)throw 'too_large';
  const sig=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const png=sig[0]===137&&sig[1]===80&&sig[2]===78&&sig[3]===71;
  const jpeg=sig[0]===255&&sig[1]===216&&sig[2]===255;
  const webp=sig[0]===82&&sig[1]===73&&sig[2]===70&&sig[3]===70&&sig[8]===87&&sig[9]===69&&sig[10]===66&&sig[11]===80;
  if(!png&&!jpeg&&!webp)throw 'invalid_image';
  let source,url;
  try{
   if(typeof createImageBitmap==='function')source=await createImageBitmap(file);
   else{
    url=URL.createObjectURL(file);source=new Image();source.src=url;await source.decode();
   }
   if(!source.width||!source.height||source.width*source.height>40000000)throw 'too_large';
   for(let size=Math.min(1200,Math.max(source.width,source.height));size>=Math.min(300,source.width>source.height?source.width:source.height);size=Math.floor(size*.77)){
    const result=encodeAtSize(source,size);if(result)return result;
    if(size<=300)break;
   }
   throw 'too_large';
  }catch(e){throw typeof e==='string'?e:'invalid_image';}
  finally{source?.close?.();if(url)URL.revokeObjectURL(url);}
 }
 function field(parent,name,input,note){
  const wrap=make('div','opbr-social-field');const label=make('label','',name);
  if(!input.id)input.id='opbr-social-field-'+(++counter);
  label.htmlFor=input.id;wrap.append(label,input);
  if(note){const help=make('small','opbr-social-muted',note);help.id=input.id+'-hint';input.setAttribute('aria-describedby',help.id);wrap.append(help);}
  parent.append(wrap);
 }
 function reportForm(section,id,nick,trigger,alive,done){
  const dialog=make('dialog','opbr-social-dialog');
  const form=make('form','opbr-social-form');
  const title=make('h2','', 'Жалоба на '+nick);title.id='opbr-report-heading-'+(++counter);
  dialog.setAttribute('aria-labelledby',title.id);
  form.append(title,make('p','opbr-social-muted','Жалобу увидит только модерация. Не указывай в ней чужие личные данные.'));
  const reason=make('select');reason.name='reason';reason.required=true;
  const placeholder=make('option','','Выбери причину');placeholder.value='';placeholder.disabled=true;placeholder.selected=true;reason.append(placeholder);
  for(const [value,text] of reasonList){const option=make('option','',text);option.value=value;reason.append(option);}
  field(form,'Причина',reason);
  const text=make('textarea');text.name='text';text.rows=5;text.required=true;text.maxLength=1500;text.placeholder='Опиши, что произошло';
  field(form,'Что произошло',text,'Краткий контекст обязателен.');
  const file=make('input');file.type='file';file.name='image';file.accept='image/jpeg,image/png,image/webp';
  field(form,'Скриншот (необязательно)',file,'JPG, PNG или WebP. Изображение будет уменьшено перед отправкой.');
  const preview=make('div','opbr-social-report-preview');
  const attachStatus=status('');
  const output=status('');
  let image='',building=false,busy=false,sequence=0,closed=false;
  const actions=make('div','opbr-social-actions');
  const submit=make('button','btn','Отправить жалобу');submit.type='submit';
  const close=button('Отмена',()=>{if(typeof dialog.close==='function'&&dialog.open)dialog.close();else cleanup();});
  actions.append(submit,close);form.append(preview,attachStatus,output,actions);dialog.append(form);section.append(dialog);
  function cleanup(){if(closed)return;closed=true;sequence++;dialog.remove();if(alive())trigger.focus();}
  dialog.addEventListener('close',cleanup,{once:true});
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.open=true;
  reason.focus();
  file.addEventListener('change',async()=>{
   const n=++sequence;image='';preview.replaceChildren();attachStatus.textContent='';building=false;submit.disabled=busy;
   if(!file.files?.[0])return;
   building=true;submit.disabled=true;attachStatus.textContent='Готовлю скриншот…';
   try{
    const next=await encodeScreenshot(file.files[0]);
    if(n!==sequence||closed||!alive())return;
    image=next;
    const img=make('img');img.src=image;img.alt='Подготовленный скриншот';
    const remove=button('Убрать скриншот',()=>{file.value='';file.dispatchEvent(new Event('change'));});
    preview.append(img,remove);attachStatus.textContent='Скриншот готов.';
   }catch(e){
    if(n!==sequence||closed||!alive())return;
    file.value='';attachStatus.textContent=friendly(e,'Не удалось обработать скриншот. Можно отправить жалобу без него.');
   }finally{if(n===sequence&&!closed){building=false;submit.disabled=busy;}}
  });
  text.addEventListener('input',()=>text.setCustomValidity(''));
  form.addEventListener('submit',async e=>{
   e.preventDefault();
   if(busy||building||closed||!Object.hasOwn(reasonLabels,reason.value))return;
   const message=text.value.trim();
   if(!message){text.setCustomValidity('Опиши, что произошло.');text.reportValidity();return;}
   if(!validId(id))return;
   busy=true;submit.disabled=true;output.textContent='Отправляю жалобу…';
   try{
    await invoke('report',{id,reason:reason.value,text:message,...(image?{image}:{})});
    if(!alive()||closed)return;
    done('Жалоба отправлена модерации.');
    if(typeof dialog.close==='function'&&dialog.open)dialog.close();else cleanup();
   }catch(e){if(alive()&&!closed)output.textContent=friendly(e,'Не удалось отправить жалобу.');}
   finally{busy=false;if(!closed)submit.disabled=building;}
  });
 }
 function mount(root,{id,authenticated,previewCard,onBack}={}){
  const preview=!!previewCard,en=globalThis.OPBRLang?.english===true;
  const view=base(preview?(en?'Visitor view':'Вид посетителя'):'Карточка игрока',preview?(en?'This is how your profile looks to a signed-in visitor. Actions are inactive in preview.':'Так профиль видит вошедший игрок. Кнопки здесь для предпросмотра и ничего не отправляют.'):undefined);const live=status(preview?'':'Загружаю карточку…');
  if(preview){view.section.dataset.visitorView='';const back=button(en?'Back to my profile':'Вернуться в мой профиль',()=>onBack?.(),'chip');back.dataset.exitVisitor='';const oldBack=view.head.querySelector('.opbr-social-back');if(onBack)oldBack?.replaceWith(back);else oldBack?.remove();}
  view.section.append(live);const state=connect(root,view.section);
  const showMessage=text=>{if(state.alive())live.textContent=text;};
  if(!preview&&!validId(id)){showMessage('Карточка игрока не найдена.');return state.dispose;}
  void (async()=>{
   let card;
   try{card=preview?previewCard:await invoke('card',id);}
   catch(e){if(state.alive())showMessage(friendly(e,'Не удалось открыть карточку игрока.'));return;}
   if(!state.alive())return;
   const nick=typeof card?.nick==='string'?card.nick.trim():'';
   if(!nick){showMessage('Карточка игрока не найдена.');return;}
   live.textContent='';
   const row=make('div','opbr-social-card opbr-social-deck');
   const skin=make('div','opbr-social-custom');
   row.append(skin);view.section.insertBefore(row,live);
   const isBot=globalThis.OPBRBotIdentity?.matches(card)===true, bot=globalThis.OPBRBotProfile;
   async function renderSkin(prefs){
    if(!state.alive())return;
    const shown=prefs?{...card,style:{...card.style,cover:prefs.cover,frame:prefs.frame,...(prefs.characters?{characters:prefs.characters}:{}),...(prefs.medals?{medals:prefs.medals}:{})}}:card;
    if(globalThis.OPBRPlayer?.publicCard)await globalThis.OPBRPlayer.publicCard(skin,shown);
    else {const photo=make('div','opbr-social-avatar');avatar(nick,card.avatarId,photo);skin.replaceChildren(photo,make('h2','opbr-social-nick',nick));}
    if(isBot&&bot&&state.alive()){
     let photo=skin.querySelector('img.player-avatar,.opbr-social-avatar-img');
     const framed=skin.querySelector('.player-framed-art.player-avatar');if(framed){photo=make('img','player-avatar');framed.replaceWith(photo);}
     if(!photo){const blank=skin.querySelector('.player-initial,.opbr-social-avatar-fallback');if(blank){photo=make('img',blank.classList.contains('player-initial')?'player-avatar':'opbr-social-avatar-img');blank.replaceWith(photo);}}
     if(photo){photo.src=bot.portrait(prefs);photo.alt='';photo.classList.add('opbr-bot-profile-photo');}
    }
   }
   const prefs=isBot&&bot?await bot.get():null;
   if(!state.alive())return;await renderSkin(prefs);if(!state.alive())return;
   if(isBot){
    const about=make('div','opbr-social-bot-about');
    about.append(make('span','opbr-bot-badge','BOT'));
    const bio=make('p','opbr-bot-bio',prefs?.bio||'');bio.hidden=!prefs?.bio;about.append(bio);
    about.append(make('p','',en?'Ask a question in the public chat, for example “What is Stagger?”. You can also mention @TanaP or reply directly.':'В общем чате можно написать «помогите» или «подскажите, что такое Stagger?». Можно также упомянуть @TanaP или ответить на его сообщение.'));
    row.append(about);
    if(prefs)bot.editor(about,{...prefs,characters:prefs.characters??card.style?.characters,medals:prefs.medals??card.style?.medals},async next=>{bio.textContent=next.bio;bio.hidden=!next.bio;await renderSkin(next);});
   }
   if(!preview&&!isBot&&globalThis.OPBRGuide?.matchupEditorStatus){
    const roles=globalThis.OPBRGuide, area=make('div','opbr-social-actions opbr-social-editor-role');
    const wording=(ru,english)=>en?english:ru;
    void (async()=>{
     const [initial,owner]=await Promise.all([
      roles.matchupEditorStatus(id),
      authenticated===true&&card.own!==true&&Promise.resolve().then(()=>globalThis.OPBRMailAPI?.owner?.()).catch(()=>false)
     ]);
     if(!state.alive()||(!initial&&!owner))return;
     let enabled=initial;
     const badge=make('span','chip',wording('Редактор','Editor'));
     badge.title=wording('Может менять только контру и контрпики','Can edit character matchups only');
     const notice=status('');
     const toggle=button('',async()=>{
      const next=!enabled;
      const question=next?wording('Дать игроку «'+nick+'» право менять контру и контрпики?','Allow '+nick+' to edit character matchups?'):wording('Снять звание «Редактор» у игрока «'+nick+'»?','Remove the Editor role from '+nick+'?');
      if(!confirm(question))return;
      toggle.disabled=true;
      try{
       await roles.setMatchupEditor(id,next);
       enabled=next;drawRole();
       notice.textContent=next?wording('Звание выдано.','Editor role granted.'):wording('Звание снято.','Editor role removed.');
      }catch{
       notice.textContent=wording('Не удалось изменить право. Обнови профиль и попробуй снова.','Could not change access. Reload this profile and try again.');
      }finally{toggle.disabled=false;}
     },'chip');
     function drawRole(){
      badge.hidden=!enabled;
      toggle.textContent=enabled?wording('Снять звание «Редактор»','Remove Editor role'):wording('Выдать звание «Редактор»','Grant Editor role');
     }
     drawRole();
     area.append(badge);if(owner)area.append(toggle,notice);row.append(area);
    })().catch(()=>{});
   }
   if(!preview&&card.own===true)return;
   let relation={friendStatus:'none',blocked:false},signed=authenticated===true,busy=false;
   const actions=make('div','opbr-social-actions opbr-social-card-actions');row.append(actions);
   function draw(){
    if(!state.alive())return;
    actions.replaceChildren();
    if(!signed){actions.append(link('Войти в профиль','#player','btn'),make('p','opbr-social-muted','Войди, чтобы написать, добавить в друзья или отправить жалобу.'));return;}
    const friends=relation.friendStatus||'none',blocked=relation.blocked===true;
    const friend=button(labels[friends]||labels.none,()=>change(friends==='incoming'?'answerFriend':'requestFriend',friends==='incoming'?[id,true]:[id],friends==='incoming'?'Теперь вы друзья.':'Заявка отправлена.'),'btn');
    friend.disabled=busy||blocked||friends==='pending'||friends==='accepted';actions.append(friend);
    if(!blocked&&friends==='incoming'){
     const decline=button('Отклонить',()=>change('answerFriend',[id,false],'Заявка отклонена.'));decline.disabled=busy;actions.append(decline);
    }
    if(blocked)actions.append(make('span','opbr-social-muted','Личные сообщения заблокированы.'));
    else if(!isBot)actions.append(preview?make('button','btn alt','Написать'):link('Написать','#player/mail?to='+encodeURIComponent(nick)));
    const black=button(blocked?'Убрать из чёрного списка':'В чёрный список',()=>change('block',[id,!blocked],blocked?'Игрок убран из чёрного списка.':'Игрок добавлен в чёрный список.'));
    black.disabled=busy;actions.append(black);
    const flag=button('Пожаловаться',()=>{if(!preview&&!view.section.querySelector('dialog'))reportForm(view.section,id,nick,flag,state.alive,showMessage);},'btn alt opbr-social-flag');
    flag.disabled=busy;actions.append(flag);
    if(preview)for(const b of actions.querySelectorAll('button')){b.type='button';b.setAttribute('aria-disabled','true');}
   }
   async function change(name,args,success){
    if(preview||!signed||busy)return;busy=true;draw();showMessage('Сохраняю…');
    try{
     const changed=await invoke(name,...args);if(!state.alive())return;
     if(changed&&typeof changed==='object'&&('friendStatus' in changed||'blocked' in changed))relation={...relation,...changed};
     else if(name==='block')relation={...relation,blocked:args[1]};
     else relation={...relation,friendStatus:name==='requestFriend'?'pending':args[1]?'accepted':'none'};
     showMessage(success);
    }catch(e){if(authError(e))signed=false;showMessage(friendly(e));}
    finally{busy=false;draw();}
   }
   if(preview){draw();view.head.querySelector('[data-exit-visitor]')?.focus();return;}
   if(authenticated===false){draw();return;}
   showMessage('Проверяю доступные действия…');
   try{const data=await invoke('relation',id);if(!state.alive())return;if(data&&typeof data==='object'){relation={...relation,...data};signed=data.authenticated!==false;}else signed=false;showMessage('');}
   catch(e){if(authError(e))signed=false;showMessage(authError(e)?'':friendly(e));}
   draw();
  })();
  return state.dispose;
 }
 function rules(root){
  const {section}=base('Правила сообщества','Для чата, личных сообщений и других разделов OPBRBase.');
  const body=make('div','opbr-social-rules');
  const behavior=make('section','opbr-social-rule');behavior.append(make('h2','','Что запрещено'));
  const list=make('ul');
  for(const text of [
   'Оскорбления, угрозы, травля и унижение других игроков.',
   'Продажа, покупка и обмен аккаунтов, игровых предметов или валюты.',
   'Распространение читов и инструкций по их использованию.',
   'Мошенничество, обман и выдача себя за модератора или другого игрока.',
   'Спам, массовые рассылки и навязчивая реклама.',
   'Публикация личных данных без согласия, в том числе чужих контактов, паролей и переписки.'
  ])list.append(make('li','',text));behavior.append(list);
  const restrictions=make('section','opbr-social-rule');restrictions.append(make('h2','','Ограничения'));
  const levels=make('ol');for(const text of ['Первое нарушение: ограничение на 1 час.','Второе нарушение: на 24 часа.','Третье и последующие нарушения: на 7 дней.'])levels.append(make('li','',text));restrictions.append(levels);
  const reports=make('section','opbr-social-rule');
  reports.append(make('h2','','Как пожаловаться'),make('p','','Открой карточку игрока и нажми «Пожаловаться». Укажи причину и опиши ситуацию. Скриншот можно приложить по желанию.'));
  const bot=make('section','opbr-social-rule');bot.setAttribute('data-no-l10n','');
  const en=globalThis.OPBRLang?.english===true;
  bot.append(make('h2','',en?'Bot replies in public chat':'Ответы бота в общем чате'),
   make('p','',en
    ?'To answer some questions, TanaP BOT may send a short excerpt of the public conversation to Cloudflare AI without account details. It does not send profiles or private messages. Do not post personal information in public chat.'
    :'Для некоторых ответов TanaP BOT может отправить Cloudflare AI короткий отрывок из общего чата без данных аккаунта. Профили и личные сообщения не отправляются. Не публикуй личные данные в общем чате.'));
  body.append(behavior,restrictions,reports,bot);section.append(body);
  return connect(root,section).dispose;
 }
 function asRows(result,property){
  if(Array.isArray(result))return result;
  for(const value of [result?.[property],result?.items,result?.rows])if(Array.isArray(value))return value;
  return [];
 }
 function moderation(root,{owner=false}={}){
  const {section}=base('Модерация сообщества','Закрытый раздел владельца OPBRBase.');
  const live=status(owner?'Загружаю…':'У тебя нет доступа к этому разделу.');
  const feed=make('div','opbr-social-mod');
  section.append(live,feed);const state=connect(root,section);
  if(owner!==true)return state.dispose;
  function controls(card,items){
   const row=make('div','opbr-social-actions');if(!items.length)return;
   for(const [label,method,id,confirmText] of items){
    const control=button(label,async ()=>{
     if(!state.alive())return;
     if(!window.confirm(confirmText))return;
     control.disabled=true;const saved=label;control.textContent='Сохраняю…';live.textContent='';
     try{
      await invoke(method,id);if(!state.alive())return;control.textContent=method==='mute'?'Ограничение применено':'Удалено';live.textContent=control.textContent;
     }catch(e){if(!state.alive())return;control.disabled=false;control.textContent=saved;live.textContent=friendly(e);}
    });row.append(control);
   }
   card.append(row);
  }
  const groups=[
   {title:'Жалобы',method:'reports',empty:'Жалоб пока нет.',schema:'reports'},
   {title:'Сообщения общего чата',method:'moderation',empty:'Сообщений для модерации нет.',schema:'messages'}
  ];
  for(const group of groups){
   if(group.method==='moderation'&&typeof window.OPBRSocialAPI?.moderation!=='function')continue;
   const box=make('section','opbr-social-mod-group');
   const heading=make('h2','',group.title), output=status('Загружаю…');
   box.append(heading,output);feed.append(box);
   void (async()=>{
    try{
     const result=await invoke(group.method);
     if(!state.alive())return;
     const items=asRows(result,group.schema);
     if(!items.length){output.textContent=group.empty;return;}
     output.remove();const list=make('ul','opbr-social-mod-list');box.append(list);
     for(const item of items){
      if(!item||typeof item!=='object')continue;
      const isReport=group.method==='reports', target=isReport?item.targetCard:item.authorId;
      const nick=isReport?item.targetNick:item.nick;
      const title=typeof nick==='string'&&nick.trim()?nick.trim():'Игрок OPBRBase';
      const entry=make('li','opbr-social-mod-row');
      if(validId(target))entry.append(link(title,'#player/card/'+encodeURIComponent(target),'opbr-social-report-target'));
      else entry.append(make('h3','',title));
      const d=timestamp(item.createdAt);
      if(d){const time=make('time','opbr-social-muted',timeFormatter.format(d));time.dateTime=d.toISOString();entry.append(time);}
      if(isReport)entry.append(make('p','opbr-social-report-reason',reasonLabels[item.reason]||'Другая причина'));
      if(typeof item.text==='string')entry.append(make('p','opbr-social-report-text',item.text));
      if(isReport&&safeImage(item.image)){
       const preview=make('details','opbr-social-report-preview');preview.append(make('summary','','Скриншот'));
       const image=make('img');image.src=item.image;image.alt='Скриншот из жалобы';image.loading='lazy';preview.append(image);entry.append(preview);
      }
      const moderationActions=[];
      if(validId(target)&&typeof window.OPBRSocialAPI?.mute==='function')moderationActions.push(['Ограничить чат','mute',target,'Ограничить чат для игрока '+title+'?']);
      const messageId=isReport?item.messageId:item.id;
      if(typeof messageId==='string'&&/^[\w-]{1,128}$/.test(messageId)&&typeof window.OPBRSocialAPI?.removeChat==='function')moderationActions.push(['Удалить из чата','removeChat',messageId,'Удалить это сообщение из общего чата?']);
      controls(entry,moderationActions);
      list.append(entry);
     }
    }catch(e){if(state.alive())output.textContent=friendly(e,'Не удалось загрузить раздел.');}
   })();
  }
  if(typeof window.OPBRSocialAPI?.reports==='function')live.textContent='';
  return state.dispose;
 }
 window.OPBRSocialView=Object.freeze({mount,rules,moderation,encodeScreenshot});
})();
