(() => {
 'use strict';
 const mailEnglish=globalThis.OPBRLang?.english===true;
 const tr=(ru,en)=>mailEnglish?en:ru;
 const demoRewards=[];
 const titles={friends:tr('Заявки в друзья','Friend requests'),rating:tr('Оценки сайта','Site ratings'),bugs:tr('Баг-репорты','Bug reports'),inbox:'Входящие',sent:'Отправленные',myWishes:'Мои пожелания',compose:'Написать',rewards:globalThis.OPBRLang?.english?'Rewards':'Награды',review:'Отзывы',wish:'Пожелания',publish:'Рассылка'};
 const empty={rating:tr('Оценок сайта пока нет.','No site ratings yet.'),inbox:'Входящих сообщений пока нет.',sent:'Ты ещё никому не писал.',myWishes:'У тебя пока нет отправленных пожеланий.',review:'Отзывов пока нет.',wish:'Пожеланий пока нет.'};
 const failures={
  unauthorized:'Войди в профиль, чтобы открыть почту.',
  unauthenticated:'Войди в профиль, чтобы открыть почту.',
  forbidden:'У тебя нет доступа к этому разделу.',
  permission_denied:'У тебя нет доступа к этому разделу.',
  not_found:'Не нашёл игрока с таким ником. Проверь написание.',
  unknown_user:'Не нашёл игрока с таким ником. Проверь написание.',
  user_not_found:'Не нашёл игрока с таким ником. Проверь написание.',
  recipient_not_found:'Не нашёл игрока с таким ником. Проверь написание.',
  self:'Нельзя отправить сообщение самому себе.',
  self_message:'Нельзя отправить сообщение самому себе.',
  invalid_recipient:'Проверь ник получателя.',
  invalid_message:'Проверь текст сообщения.',
  invalid_title:'Введи заголовок рассылки.',
  invalid:'Проверь заполненные поля.',
  blocked:'Сообщение этому игроку отправить не удалось.',
  rate_limit:'Сообщения отправляются слишком часто. Попробуй чуть позже.',
  too_many_requests:'Сообщения отправляются слишком часто. Попробуй чуть позже.',
  offline:'Проверь подключение и попробуй ещё раз.',
  unavailable:'Почта временно недоступна. Попробуй чуть позже.'
 };
 const failed=(e,fallback='Операция не удалась. Попробуй ещё раз.')=>{
  const raw=typeof e==='string'?e:e?.code??e?.error?.code??e?.error??e?.reason??e?.status;
  const key=String(raw??'').split('/').at(-1).trim().toLowerCase().replace(/[- ]/g,'_');
  return failures[key]||fallback;
 };
 const messageFailure=result=>{
  if(result==null||result===true||result?.ok===true||result?.success===true)return null;
  if(result===false)return 'failed';
  const candidate=typeof result==='string'?result:result.code??result.error??result.reason??result.status;
  if(candidate==null)return result?.ok===false||result?.success===false?'failed':null;
  return ['ok','success','sent','published','created'].includes(String(candidate).toLowerCase())?null:candidate;
 };
 const node=(name,cls,text)=>{
  const n=document.createElement(name);
  if(cls)n.className=cls;
  if(text!=null)n.textContent=String(text);
  return n;
 };
 const asDate=value=>{
  if(value==null||value==='')return null;
  if(typeof value?.toDate==='function')value=value.toDate();
  else if(typeof value==='object'&&!(value instanceof Date)){
   const seconds=value.seconds??value._seconds;
   if(!Number.isFinite(seconds))return null;
   value=seconds*1000;
  }
  const d=new Date(value);
  return Number.isFinite(d.getTime())?d:null;
 };
 const dateFormatter=new Intl.DateTimeFormat(globalThis.OPBRLang?.language||'ru',{dateStyle:'medium',timeStyle:'short'});
 const unreadTabs=['inbox','friends','review','wish','bugs','rating'];
 function paintUnread(tabs,counts={}){
  for(const dot of tabs.querySelectorAll('[data-mail-unread]')){
   const key=dot.dataset.mailUnread,n=counts[key]||0;
   dot.hidden=n<=0;
   dot.parentElement.setAttribute('aria-label',titles[key]+(n>0?': есть непрочитанные сообщения':''));
  }
 }
 window.addEventListener('opbr:mail-unread',e=>{
  for(const tabs of document.querySelectorAll('.opbr-mail-tabs'))paintUnread(tabs,e.detail);
 });
 let serial=0;
 function mount(root,{owner=false,to="",tab="",demo=false}={}){
  if(!root||typeof root.replaceChildren!=='function')throw new TypeError('Mailbox root is required');
  if(typeof root.opbrMailDispose==='function')root.opbrMailDispose();
  owner=owner===true;
  const id='opbr-mail-'+(++serial);
  const gems=globalThis.OPBRGemShop?.live===true;
  const keys=demo?['rewards','bugs','rating']:['inbox','friends','sent','myWishes','compose',...(gems?['rewards','bugs']:[]),...(owner?['review','wish','rating','publish']:[])];
  const shell=node('section','opbr-mail');shell.setAttribute('aria-labelledby',id+'-heading');
  const back=node('a','opbr-mail-back','← Назад в профиль');back.href='#player';
  const title=node('h1','opbr-mail-heading','Почта');title.id=id+'-heading';
  const intro=node('p','opbr-mail-intro','Личные сообщения и рассылки OPBRBase.');
  if(demo){back.href='#shop';back.textContent=tr('← К магазину','← Back to shop');title.textContent=tr('Почта','Mail');intro.textContent=tr('Демо: награды и проверка баг-репортов. Ничего не отправляется на сайт.','Demo: rewards and bug review. Nothing is sent to the live site.');}
  const head=node('header','opbr-mail-head');head.append(back,title,intro);
  const tabs=node('div','opbr-mail-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Разделы почты');
  const panel=node('div','opbr-mail-panel');panel.id=id+'-panel';panel.setAttribute('role','tabpanel');panel.tabIndex=0;
  const buttons=new Map();
  const composeState={to:typeof to==='string'?to.slice(0,30):'',text:''};const publishState={title:'',text:''};
  let active='',generation=0,disposed=false;
  for(const key of keys){
   const tab=node('button','opbr-mail-tab',titles[key]);tab.type='button';tab.id=id+'-'+key;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
   if(unreadTabs.includes(key)){
    const dot=node('span','opbr-mail-tab-unread');dot.dataset.mailUnread=key;
    dot.hidden=true;dot.setAttribute('aria-hidden','true');tab.append(dot);
   }
   tab.addEventListener('click',()=>select(key));
   tabs.append(tab);buttons.set(key,tab);
  }
  tabs.addEventListener('keydown',e=>{
   const start=keys.indexOf([...buttons].find(([,b])=>b===document.activeElement)?.[0]);
   if(start<0)return;
   const index=e.key==='Home'?0:e.key==='End'?keys.length-1:e.key==='ArrowRight'?(start+1)%keys.length:e.key==='ArrowLeft'?(start+keys.length-1)%keys.length:-1;
   if(index<0)return;
   e.preventDefault();select(keys[index]);buttons.get(keys[index]).focus();
  });
  shell.append(head,tabs,panel);root.replaceChildren(shell);
  if(!demo)paintUnread(tabs,globalThis.OPBRMailBadge?.counts());
  function alive(ticket){return !disposed&&ticket===generation&&root.contains(shell);}
  function select(key){
   if(disposed||!buttons.has(key))return;
   active=key;const ticket=++generation;
   for(const [k,tab] of buttons){tab.setAttribute('aria-selected',String(k===key));tab.tabIndex=k===key?0:-1;}
   panel.setAttribute('aria-labelledby',buttons.get(key).id);panel.removeAttribute('aria-busy');
   panel.opbrGemBugsDispose?.();
   if(key==='rating'&&demo){
    const score=globalThis.OPBRSiteRating?.demoRating();
    panel.replaceChildren(score?ratingDetails(score):status(empty.rating));
   }else if(key==='rewards'){
    if(demo){
     const history=node('div','opbr-mail-demo-reward-list');
     for(const reward of demoRewards){
      const item=node('p','opbr-mail-demo-reward');
      item.append(node('b','', '+'+reward.amount),node('span','',reward.title));history.append(item);
     }
     const sample=node('div');panel.replaceChildren(history,sample);void globalThis.OPBRGemShop?.mail(sample,{demo:true});
    }else void globalThis.OPBRGemShop?.mail(panel);
   }else if(key==='bugs'){
    const bugs=globalThis.OPBRGemBugs;
    if(!bugs){showFailure(tr('Баг-репорты пока недоступны.','Bug reports are unavailable.'),key);return;}
    bugs.mount(panel,{owner:owner||demo,demo,onDemoAward:reward=>{demoRewards.unshift(reward);},onSeen:stamp=>{
     if(stamp&&alive(ticket))globalThis.OPBRMailBadge?.seen('bugs',[{stamp}]);
    }});
   }else if(key==='compose'||key==='publish')renderForm(key,ticket);else if(key==='friends')void renderFriends(ticket);else void renderList(key,ticket);
  }
  function ratingDetails(scores){
   const values=node('dl','opbr-mail-rating-values');
   for(const [name,label] of globalThis.OPBRSiteRating?.names()||[]){
    const pair=node('div');pair.append(node('dt','',label),node('dd','',scores[name]+' / 5'));values.append(pair);
   }
   return values;
  }
  function status(text,role='status'){
   const p=node('p','opbr-mail-status',text);p.setAttribute('role',role);return p;
  }
  function showFailure(text,key){
   const horizontal=node('div','opbr-mail-error');
   const message=status(text,'alert');const retry=node('button','btn alt','Попробовать снова');retry.type='button';
   retry.addEventListener('click',()=>select(key));horizontal.append(message,retry);
   panel.replaceChildren(horizontal);
  }
  async function renderFriends(ticket){
   panel.setAttribute('aria-busy','true');panel.replaceChildren(status(tr('Загружаем заявки…','Loading requests…')));
   try{
    const social=globalThis.OPBRSocialAPI;
    if(typeof social?.incomingFriends!=='function')throw new Error('unavailable');
    const rows=await social.incomingFriends();
    if(!alive(ticket))return;
    panel.removeAttribute('aria-busy');
    if(!rows.length){panel.replaceChildren(status(tr('Нет входящих заявок в друзья.','No incoming friend requests.')));return;}
    const list=node('ul','opbr-mail-list');
    const open=node('a','btn alt opbr-mail-friend-open',tr('Открыть раздел «Друзья»','Open Friends'));
    open.href='#player/friends';
    const notice=status('');notice.classList.add('opbr-mail-friend-notice');
    for(const x of rows){
     const li=node('li','opbr-mail-item');
     const card=node('article','opbr-mail-message');
     card.dataset.systemNotice='true';
     const head=node('header','opbr-mail-message-head');
     const profile=node('a','opbr-mail-message-title',x.nick||tr('Игрок OPBRBase','OPBRBase player'));
     profile.href='#player/card/'+encodeURIComponent(x.id);
     head.append(profile);
     const date=asDate(x.createdAt);
     if(date){const time=node('time','opbr-mail-time',dateFormatter.format(date));time.dateTime=date.toISOString();head.append(time);}
     card.append(head,node('p','opbr-mail-text',tr('Хочет добавить тебя в друзья.','Wants to add you as a friend.')));
     const actions=node('div','opbr-mail-friend-actions');
     const openProfile=node('a','opbr-mail-friend-profile',tr('Открыть профиль','Open profile'));
     openProfile.href=profile.getAttribute('href');actions.append(openProfile);
     const controls=node('div','opbr-mail-friend-buttons');
     if(!globalThis.OPBRVisitorView?.enabled()){
      const answer=node('button','opbr-mail-friend-answer is-accept');
      const decline=node('button','opbr-mail-friend-answer is-decline');
      const feedback=status('');feedback.classList.add('opbr-mail-friend-feedback');
      let busy=false;
      for(const [button,accept] of [[answer,true],[decline,false]]){
       const label=accept?tr('Принять','Accept'):tr('Отклонить','Decline');
       const icon=node('span','opbr-mail-friend-symbol',accept?'✓':'×');icon.setAttribute('aria-hidden','true');
       button.type='button';button.title=label;button.append(icon,node('span','',label));
       button.addEventListener('click',async()=>{
        if(busy||!alive(ticket)||globalThis.OPBRVisitorView?.enabled())return;
        busy=true;answer.disabled=decline.disabled=true;
        feedback.textContent=tr('Сохраняю ответ…','Saving your response…');
        try{
         await social.answerFriend(x.id,accept);
         if(!alive(ticket))return;
         const next=(li.nextElementSibling||li.previousElementSibling)?.querySelector('.opbr-mail-friend-profile');
         li.remove();
         if(!list.childElementCount){list.remove();panel.append(status(tr('Нет входящих заявок в друзья.','No incoming friend requests.')));}
         notice.textContent=accept?tr('Заявка принята. Игрок добавлен в друзья.','Request accepted. Player added to friends.'):tr('Заявка отклонена.','Request declined.');
         (next||open).focus({preventScroll:true});
        }catch(e){
         if(!alive(ticket))return;
         if(e?.code==='REQUEST_MISSING'){select('friends');return;}
         feedback.textContent=tr('Не удалось ответить. Попробуй ещё раз.','Could not respond. Try again.');
         answer.disabled=decline.disabled=false;
        }finally{busy=false;}
       });
      }
      controls.append(answer,decline);actions.append(controls);card.append(actions,feedback);
     }else card.append(actions);
     li.append(card);list.append(li);
    }
    panel.replaceChildren(open,notice,list);
   }catch{
    if(!alive(ticket))return;
    panel.removeAttribute('aria-busy');
    showFailure(tr('Не удалось загрузить заявки.','Could not load friend requests.'),'friends');
   }
  }
  async function renderList(key,ticket){
   panel.setAttribute('aria-busy','true');panel.replaceChildren(status('Загружаю…'));
   try{
    const api=window.OPBRMailAPI;
    const feedbackKind=['review','wish','rating'].includes(key)?key:null;
    const method=feedbackKind?'feedback':key;
    if(typeof api?.[method]!=='function')throw {code:'unavailable'};
    const response=await api[method](...(feedbackKind?[feedbackKind]:[]));
    if(!alive(ticket))return;
    panel.removeAttribute('aria-busy');
    const list=Array.isArray(response)?response:[response?.items,response?.data,response?.data?.items,response?.rows].find(Array.isArray);
    if(!list)throw response||{code:'unavailable'};
    const records=list.filter(x=>x&&typeof x==='object'&&(!feedbackKind||x.kind===feedbackKind)).map((x,index)=>({x,index,date:asDate(x.createdAt)}))
     .sort((a,b)=>(b.date?.getTime()??0)-(a.date?.getTime()??0)||a.index-b.index);
    if(!records.length){panel.replaceChildren(status(empty[key]));return;}
    const items=node('ul','opbr-mail-list');
    for(const {x,date} of records){
     const li=node('li','opbr-mail-item');
     const card=node('article','opbr-mail-message');
     const cardHead=node('header','opbr-mail-message-head');
     const nick=typeof x.nick==='string'?x.nick.trim():'';
     const bulletin=key==='inbox'&&x.kind==='bulletin';
     const wishNotice=key==='inbox'&&x.kind==='wish';
     const charNotice=key==='inbox'&&x.kind==='character';
     const medalNotice=key==='inbox'&&x.kind==='medal-set'&&x.ownerNotice===true;
     const welcome=key==='inbox'&&x.kind==='welcome';
     const english=globalThis.OPBRLang?.language==='en';
     const charLabel={comment:'Новый комментарий о персонаже',reply:x.ownerNotice?'Новый ответ под персонажем':'Ответ на твой комментарий',like:'Твой комментарий получил лайк',dislike:'Твой комментарий получил дизлайк'}[x.event]||'Уведомление о комментарии';
     const label=welcome?tr('Приветственный подарок: 300 гемов','Welcome gift: 300 gems'):medalNotice?(english?'New player medal set':'Новый сет медалей от игрока'):charNotice?charLabel:wishNotice?(x.event==='answer'?'Ответ на твоё пожелание':'Пожелание рассмотрено'):key==='myWishes'?'Пожелание':bulletin?(typeof x.title==='string'&&x.title.trim()?x.title:'Рассылка OPBRBase'):nick||'Игрок OPBRBase';
     if(welcome||medalNotice||charNotice||wishNotice||key==='myWishes')card.dataset.systemNotice='true';
     cardHead.append(node('h2','opbr-mail-message-title',label));
     if(bulletin)cardHead.append(node('span','opbr-mail-time','Рассылка'));
     if(date){const time=node('time','opbr-mail-time',dateFormatter.format(date));time.dateTime=date.toISOString();cardHead.append(time);}
     card.append(cardHead);
     if(key==='rating'&&x.ratings)card.append(ratingDetails(x.ratings));
     if(welcome){
      const copy=node('p','opbr-mail-text',tr('300 гемов уже на твоём балансе. Подарок начисляется один раз.','300 gems are already in your balance. This gift is awarded once.'));
      copy.dataset.noL10n='';card.append(copy);
      if(buttons.has('rewards')){
       const open=node('button','btn alt opbr-mail-reply',tr('К наградам','View rewards'));open.type='button';open.onclick=()=>select('rewards');card.append(open);
      }
     }else if(typeof x.text==='string'&&x.text.trim())card.append(node('p','opbr-mail-text',x.text));
     if(charNotice&&/^[1-9][0-9]{0,8}$/.test(x.character||'')){
      const c=typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(item=>String(item.id)===x.character):null;
      if(c)card.append(node('p','opbr-mail-text',globalThis.OPBRLocale?.name(c)||c.name));
      const slug=/^[0-9a-f-]{36}$/.test(x.review||'')?'/'+x.review:'';
      const reply=slug&&/^[0-9a-f-]{36}$/.test(x.subject||'')?'/'+x.subject:'';
      const link=node('a','btn alt opbr-mail-reply','К комментарию');link.href='#profile/'+x.character+'/reviews'+slug+reply;card.append(link);
     }
     if(medalNotice&&/^[1-9][0-9]{0,8}$/.test(x.character||'')&&/^[0-9a-f-]{36}$/.test(x.subject||'')){
      const c=typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(item=>String(item.id)===x.character):null;
      const displayName=c?(globalThis.OPBRLocale?.name(c)||c.name):'';
      const summary=[displayName,x.title].filter(Boolean).join(' · ');
      if(summary)card.append(node('p','opbr-mail-text',summary));
      const link=node('a','btn alt opbr-mail-reply',english?'Open medal set':'Открыть сет');
      link.href='#profile/'+x.character+'/medal-sets/'+x.subject;card.append(link);
     }
     if(wishNotice){
      if(x.event==='review'){const notice=node('p','opbr-mail-text','Владелец OPBRBase рассмотрел твоё пожелание.');notice.dataset.opbrUi='1';card.append(notice);}
      const link=node('button','btn alt opbr-mail-reply','Мои пожелания');link.type='button';
      link.onclick=()=>select('myWishes');card.append(link);
     }
     if(key==='wish'||key==='myWishes'){
      const chip=node('span','opbr-wish-state',x.reviewed?'✓ Рассмотрено':'Ожидает рассмотрения');
      chip.dataset.reviewed=String(x.reviewed);cardHead.append(chip);
      if(x.answer){const answer=node('div','opbr-wish-answer');answer.append(node('strong','','Ответ владельца'),node('p','opbr-mail-text',x.answer));card.append(answer);}
      if(owner&&key==='wish'&&(!x.reviewed||!x.answer))wishActions(card,x,ticket);
     }
     if(key==='inbox'&&!welcome&&!bulletin&&!wishNotice&&!charNotice&&nick){
      const reply=node('button','btn alt opbr-mail-reply','Ответить');reply.type='button';
      reply.onclick=()=>{composeState.to=nick;select('compose');panel.querySelector('textarea')?.focus();};
      card.append(reply);
     }
     li.append(card);items.append(li);
    }
    panel.replaceChildren(items);
    if(key==='inbox'||feedbackKind)globalThis.OPBRMailBadge?.seen(key,records.map(r=>r.x));
   }catch(e){
    if(!alive(ticket))return;
    panel.removeAttribute('aria-busy');showFailure(failed(e,'Не удалось загрузить раздел.'),key);
   }
  }
  function wishActions(card,item,ticket){
   const actions=node('div','opbr-wish-actions');
   const form=node('form','opbr-wish-form');form.hidden=true;
   const input=node('textarea','opbr-wish-input');input.required=true;input.rows=3;input.maxLength=800;
   input.setAttribute('aria-label','Ответ на пожелание');input.placeholder='Напиши ответ автору пожелания';
   const send=node('button','btn','Отправить ответ');send.type='submit';
   const output=status('');output.classList.add('opbr-wish-result');
   form.append(input,send);let busy=false;
   const mark=node('button','btn alt','✓ Отметить рассмотренным');mark.type='button';
   const reply=node('button','btn alt','Ответить');reply.type='button';reply.setAttribute('aria-expanded','false');
   async function save(answer){
    if(busy)return;
    busy=true;mark.disabled=send.disabled=reply.disabled=true;
    output.textContent='Сохраняю…';output.removeAttribute('data-error');
    try{
     await globalThis.OPBRMailAPI.handleWish(item,answer);
     if(alive(ticket))select('wish');
    }catch(e){
     if(alive(ticket)){output.dataset.error='true';output.textContent=failed(e,'Не удалось сохранить. Обнови список и попробуй снова.');}
    }finally{busy=false;mark.disabled=send.disabled=reply.disabled=false;}
   }
   mark.onclick=()=>void save();
   reply.onclick=()=>{form.hidden=!form.hidden;reply.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)input.focus();};
   form.onsubmit=e=>{e.preventDefault();if(input.value.trim())void save(input.value);else input.focus();};
   if(!item.reviewed)actions.append(mark);
   if(!item.answer)actions.append(reply,form);
   actions.append(output);card.append(actions);
  }
  const formField=(form,label,control,help='')=>{
   const group=node('div','opbr-mail-field');const text=node('label','',label);text.htmlFor=control.id;
   group.append(text,control);
   if(help){const p=node('p','opbr-mail-help',help);p.id=control.id+'-help';control.setAttribute('aria-describedby',p.id);group.append(p);}
   form.append(group);
  };
  function renderForm(key,ticket){
   const announce=key==='publish',method=announce?'publish':'send',draft=announce?publishState:composeState,labelKey=announce?'title':'to';
   const form=node('form','opbr-mail-form');
   const primary=node('input');primary.id=id+'-'+labelKey;primary.name=labelKey;
   primary.required=true;primary.type='text';primary.maxLength=announce?100:40;primary.autocomplete='off';primary.value=draft[labelKey];
   primary.placeholder=announce?'Например, вышла новая версия сайта':'Точный ник игрока';
   formField(form,announce?'Заголовок':'Кому',primary,announce?'Рассылка появится во «Входящих» у игроков.':'Укажи ник ровно так, как он написан в профиле игрока.');
   const body=node('textarea');body.id=id+'-text-'+key;body.name='text';body.rows=6;body.required=true;body.maxLength=2000;body.value=draft.text;
   formField(form,announce?'Текст новости':'Сообщение',body);
   const actions=node('div','opbr-mail-form-actions');const submit=node('button','btn',announce?'Опубликовать рассылку':'Отправить');submit.type='submit';
   const output=status('');output.classList.add('opbr-mail-form-status');
   actions.append(submit,output);form.append(actions);panel.replaceChildren(form);
   let busy=false;
   primary.addEventListener('input',()=>{draft[labelKey]=primary.value;primary.setCustomValidity('');});
   body.addEventListener('input',()=>{draft.text=body.value;body.setCustomValidity('');});
   form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;
    const target=primary.value.trim(), text=body.value.trim();
    if(!target){primary.setCustomValidity(announce?'Введи заголовок.':'Укажи ник игрока.');primary.reportValidity();return;}
    if(!text){body.setCustomValidity('Напиши текст.');body.reportValidity();return;}
    busy=true;submit.disabled=true;output.textContent=announce?'Публикую…':'Отправляю…';output.removeAttribute('data-error');
    try{
     const api=window.OPBRMailAPI;
     if(typeof api?.[method]!=='function')throw {code:'unavailable'};
     const result=await api[method]({[labelKey]:target,text});
     const err=messageFailure(result);
     if(err)throw err;
     if(draft[labelKey].trim()===target&&draft.text.trim()===text){draft[labelKey]='';draft.text='';}
     if(!alive(ticket))return;
     output.textContent=announce?'Рассылка опубликована.':'Сообщение отправлено.';
     if(primary.value.trim()===target&&body.value.trim()===text){primary.value='';body.value='';}
    }catch(error){
     if(!alive(ticket))return;
     output.dataset.error='true';output.textContent=failed(error,announce?'Не удалось опубликовать рассылку.':'Не удалось отправить сообщение.');
    }finally{busy=false;if(alive(ticket))submit.disabled=false;}
   });
  }
  const dispose=()=>{panel.opbrGemBugsDispose?.();disposed=true;generation++;if(root.opbrMailDispose===dispose)delete root.opbrMailDispose;};
  root.opbrMailDispose=dispose;select(composeState.to?'compose':tab==='wishes'?'myWishes':buttons.has(tab)?tab:demo?'rewards':'inbox');
  return dispose;
 }
 window.OPBRMailView=Object.freeze({mount});
})();
