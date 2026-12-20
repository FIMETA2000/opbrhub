(() => {
  'use strict';
  const mount = () => {
    if (document.querySelector('.opbr-community-dock')) return;
    const element = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const btn = (label, cls) => {
      const node = element('button', cls, label); node.type = 'button'; return node;
    };
    const format = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
    const dock = element('aside', 'opbr-community-dock');
    dock.setAttribute('aria-label', 'Сообщество OPBRBase');
    const chatButton = btn('Чат', 'opbr-community-launch');
    chatButton.classList.add('opbr-chat-launch');
    const dot = element('span','opbr-chat-unread-dot');dot.hidden=true;dot.setAttribute('aria-hidden','true');chatButton.append(dot);
    const feedbackButton = document.getElementById('opbr-feedback-entry') || btn('Отзывы', 'opbr-community-launch');
    feedbackButton.setAttribute('aria-label', 'Пожелания и отзывы');
    for (const item of [chatButton, feedbackButton]) {
      item.setAttribute('aria-haspopup', 'dialog');
      item.setAttribute('aria-controls', 'opbr-community-dialog');
      item.setAttribute('aria-expanded', 'false');
    }
    const presence = element('span', 'opbr-community-presence', 'Онлайн: —');
    presence.hidden = true;
    presence.title = 'Пользователи, вошедшие в аккаунт и недавно активные на сайте';
    presence.setAttribute('aria-live', 'off');
    dock.append(chatButton, presence);
    if (!feedbackButton.isConnected) dock.append(feedbackButton);
    feedbackButton.hidden = false;
    const dialog = element('dialog', 'opbr-community-dialog');
    dialog.id = 'opbr-community-dialog';
    dialog.setAttribute('aria-labelledby', 'opbr-community-title');
    const head = element('header', 'opbr-community-head');
    const headText = element('div');
    const eyebrow = element('p', 'opbr-community-eyebrow', 'OPBRBASE');
    const heading = element('h2', '', 'Сообщество');
    heading.id = 'opbr-community-title';
    headText.append(eyebrow, heading);
    const close = btn('×', 'opbr-community-close');
    close.setAttribute('aria-label', 'Закрыть сообщество');
    head.append(headText, close);
    const chatPanel = element('section', 'opbr-community-panel');
    const feedbackPanel = element('section', 'opbr-community-panel');
    chatPanel.id='opbr-community-panel-chat';
    feedbackPanel.id='opbr-community-panel-feedback';
    for(const panel of [chatPanel,feedbackPanel])panel.setAttribute('aria-labelledby',heading.id);
    const chatSub = element('p', 'opbr-community-copy', 'Общий чат для игроков OPBRBase. ');
    const rules = element('a','opbr-community-rules','Правила сайта');rules.href='#player/rules';rules.addEventListener('click',()=>closePanel());chatSub.append(rules);
    const aboutBot=element('span','',globalThis.OPBRLang?.english
      ? ' Some bot replies may use Cloudflare AI.'
      : ' Для части ответов бот может использовать Cloudflare AI.');
    aboutBot.setAttribute('data-no-l10n','');chatSub.append(aboutBot);
    const chatState = element('p', 'opbr-community-state');
    chatState.setAttribute('role', 'status');
    const pinBox=element('aside','opbr-chat-pin');pinBox.hidden=true;pinBox.setAttribute('aria-label','Закреплённое сообщение');
    const messages = element('div', 'opbr-community-messages');
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-label', 'Сообщения чата');
    messages.setAttribute('aria-live', 'off');
    messages.tabIndex = 0;
    const feedSub = element('p', 'opbr-community-copy', 'Отзывы и пожелания видит только владелец сайта. В общем чате они не появятся.');
    const makeForm = (isChat) => {
      const guest = element('div', 'opbr-community-guest');
      const guestText = element('p', 'opbr-community-copy');
      const portal = element('a', 'opbr-community-secondary', 'Войти в аккаунт');
      portal.href = '#player/login';
      guest.append(guestText, portal);
      const form = element('form', 'opbr-community-form');
      const status = element('p', 'opbr-community-state');
      status.setAttribute('role', 'status');
      const textLabel = element('label', 'opbr-community-label', isChat ? 'Сообщение' : 'Что хотите рассказать?');
      textLabel.htmlFor = 'opbr-community-text-' + (isChat ? 'chat' : 'feedback');
      const input = element('textarea', 'opbr-community-input');
      input.id = textLabel.htmlFor;
      input.name = 'text'; input.required = true;
      if(isChat)input.setAttribute('enterkeyhint','send');
      input.rows = isChat ? 2 : 4;
      input.maxLength = isChat ? 500 : 2000;
      input.placeholder = isChat ? 'Напишите сообщение…' : 'Напишите ваш отзыв или пожелание…';
      let kind = null;
      if (!isChat) {
        const label = element('label', 'opbr-community-label', 'Тип сообщения');
        kind = element('select', 'opbr-community-input');
        kind.id = 'opbr-community-feedback-kind'; kind.name = 'kind'; label.htmlFor = kind.id;
        for (const [value, title] of [['review','Отзыв'],['wish','Пожелание']]) {
          const option = element('option', '', title); option.value = value; kind.append(option);
        }
        form.append(label, kind);
      }
      const action = btn(isChat ? 'Отправить' : 'Отправить владельцу', 'opbr-community-primary');
      action.type = 'submit';
      form.append(textLabel, input, action);
      form.hidden = true;
      return { guest, guestText, portal, form, input, kind, action, status, pending: false };
    };
    const chat = makeForm(true), feedback = makeForm(false);
    const replyDraft=element('div','opbr-chat-reply-draft');replyDraft.hidden=true;
    const replyDraftText=element('div','opbr-chat-reply-draft-text');
    const clearReply=btn('×','opbr-chat-reply-cancel');clearReply.setAttribute('aria-label','Отменить ответ');
    const ratingLink=element('a','opbr-community-secondary',globalThis.OPBRLang?.english?'Rate the site':'Оценка сайта');
    ratingLink.href='#player/rating';ratingLink.addEventListener('click',()=>closePanel());
    const myWishes=element('a','opbr-community-secondary','Мои пожелания и статусы');
    myWishes.href='#player/mail?tab=wishes';myWishes.addEventListener('click',()=>closePanel());
    replyDraft.append(replyDraftText,clearReply);chat.form.prepend(replyDraft);
    let selectedReply=null;
    function chooseReply(row){
      selectedReply=row||null;replyDraft.hidden=!row;
      replyDraftText.textContent=row?'Ответ для '+row.nick+': '+row.text:'';
    }
    clearReply.addEventListener('click',()=>{chooseReply(null);chat.input.focus();});
    const retryKey=(text,replyTo,color)=>JSON.stringify([text,replyTo||'',color||'']);
    chatPanel.append(chatSub, pinBox, chatState, messages, chat.guest, chat.form, chat.status);
    feedbackPanel.append(feedSub, feedback.guest, feedback.form, feedback.status,myWishes,ratingLink);
    dialog.append(head, chatPanel, feedbackPanel);
    document.body.append(dock, dialog);
    const enableMovement = () => {
      const key='opbr.chat.dock-position.v1';
      const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
      const hint=globalThis.OPBRLang?.english?'Drag to move. Alt + arrows to move, Alt + Home to reset.':'Перетащи кнопку. Alt + стрелки: переместить, Alt + Home: вернуть.';
      chatButton.title=hint; chatButton.setAttribute('aria-description',hint);
      let pos=null, drag=null, swallow=0;
      try {const p=JSON.parse(localStorage.getItem(key));if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))pos={x:clamp(p.x,0,1),y:clamp(p.y,0,1)};}catch{}
      const range=()=>{const r=dock.getBoundingClientRect(),d=document.documentElement;return [Math.max(0,d.clientWidth-r.width-16),Math.max(0,d.clientHeight-r.height-16)];};
      const draw=()=>{
        if(!pos){dock.removeAttribute('data-dock-custom');return;}
        dock.dataset.dockCustom='true';
        const [w,h]=range();
        dock.style.setProperty('--chat-left',(8+pos.x*w)+'px');
        dock.style.setProperty('--chat-top',(8+pos.y*h)+'px');
      };
      const place=(x,y)=>{
        dock.dataset.dockCustom='true';
        const [w,h]=range();
        pos={x:clamp(x-8,0,w)/(w||1),y:clamp(y-8,0,h)/(h||1)};draw();
      };
      const save=()=>{try{if(pos)localStorage.setItem(key,JSON.stringify(pos));else localStorage.removeItem(key);}catch{}};
      chatButton.addEventListener('pointerdown',e=>{
        if(drag||!e.isPrimary||e.button!==0)return;
        const r=dock.getBoundingClientRect();
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,prev:pos,moved:false};swallow=0;
        try{chatButton.setPointerCapture(e.pointerId);}catch{}
      });
      window.addEventListener('pointermove',e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const x=e.clientX-drag.x,y=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(x,y)<8)return;
        drag.moved=true;dock.dataset.dockDragging='true';place(drag.left+x,drag.top+y);
      });
      const end=(e,cancel)=>{
        if(!drag||e.pointerId!==drag.id)return;
        const g=drag;drag=null;dock.removeAttribute('data-dock-dragging');
        if(!g.moved)return;
        swallow=performance.now()+600;
        if(cancel){pos=g.prev;draw();}else save();
      };
      window.addEventListener('pointerup',e=>end(e,false));
      window.addEventListener('pointercancel',e=>end(e,true));
      chatButton.addEventListener('lostpointercapture',e=>end(e,true));
      chatButton.addEventListener('click',e=>{
        if(e.detail>0&&swallow>performance.now()){e.preventDefault();e.stopImmediatePropagation();swallow=0;}
      },true);
      chatButton.addEventListener('keydown',e=>{
        if(!e.altKey||e.ctrlKey||e.metaKey)return;
        if(e.key==='Home'){e.preventDefault();pos=null;draw();save();return;}
        const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
        if(!d)return;
        e.preventDefault();const r=dock.getBoundingClientRect();place(r.left+d[0],r.top+d[1]);save();
      });
      window.addEventListener('resize',draw);
      if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(dock);
      draw();
    };
    enableMovement();

    let current = 'chat', trigger = null, api = null, unsubscribeChat = null, unsubscribePresence = null;
    let backgroundAccount = '', unsubscribeUnread = null;
    let listenToken = 0, authToken = 0, chatListening = false, chatPopulated = false, lastRows = [], blocked = new Set();
    const localMessages = new Map(), retryIds = new Map();
    let localAuthor = '', restoredId = '';
    let deleteTarget='', deleting='', ownCardId='', ownCardUid='', cardRead=null;
    let owner=false, ownerKey='', ownerReadAt=0, ownerPending=false, pinned=null, pinTimer=null, pinReadToken=0, pinBusy=false;
    const appColor=element('select','opbr-chat-color');
    const labelColor=element('label','','Цвет текста');appColor.id='opbr-chat-color';labelColor.htmlFor=appColor.id;
    for(const [value,label]of [['','Обычный'],['gold','Золотой'],['mint','Мятный'],['sky','Голубой'],['rose','Розовый'],['lilac','Сиреневый'],['peach','Персиковый']]){
      const o=element('option','',label);o.value=value;appColor.append(o);
    }
    const adminTools=element('div','opbr-chat-admin-tools');adminTools.hidden=true;
    const picker=element('details','opbr-chat-emoji-picker');picker.append(element('summary','','😊 Эмодзи'));
    const emojiGrid=element('div','opbr-chat-emoji-grid');
    for(const emoji of ['😀','😂','🤣','❤️','🔥','👍','👎','😎','💀','😭','🙌','🤔','😅','👀','💯','✨','🏴‍☠️','⚓','⚔️','🏆','🎉','💬','🚀','⚡','👑','🫡','🤝','✅','❗','🍖','🌊','💥']){
      const button=btn(emoji,'opbr-chat-emoji');button.setAttribute('aria-label','Вставить '+emoji);
      button.addEventListener('click',()=>{
        const input=chat.input,start=input.selectionStart,end=input.selectionEnd;
        const next=input.value.slice(0,start)+emoji+input.value.slice(end);
        if(Array.from(next).length>280){setStatus(chat.status,'Максимум 280 символов.','error');return;}
        input.setRangeText(emoji,start,end,'end');input.dispatchEvent(new Event('input',{bubbles:true}));picker.open=false;input.focus();
      });emojiGrid.append(button);
    }
    picker.append(emojiGrid);adminTools.append(labelColor,appColor,picker);
    chat.input.before(adminTools);
    const colorValue=v=>['gold','mint','sky','rose','lilac','peach'].includes(v)?v:'';
    const visiblePin=()=>pinned?.row&&!blocked.has(pinned.row.authorId)&&!blocked.has(pinned.row.nick.toLowerCase());
    function jumpToMessage(id){
      const target=[...messages.children].find(n=>n.dataset.chatId===id);
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
    }
    function paintPin(){
      const row=visiblePin()?api?.currentIdentity?.(pinned.row)||pinned.row:null;
      if(!row&&(!owner||!pinned)){pinBox.hidden=true;pinBox.replaceChildren();return;}
      const copy=element('div','opbr-chat-pin-copy');
      copy.append(element('strong','','📌 Закреплено'+(row?' · '+row.nick:'')));
      const quote=element('p','',row?row.text:'Сообщение удалено или недоступно');
      if(row?.color)quote.dataset.chatColor=colorValue(row.color);
      copy.append(quote);pinBox.replaceChildren(copy);
      if(row&&lastRows.some(m=>m.id===pinned.id)){
        const jump=btn('К сообщению','opbr-chat-pin-button');
        jump.onclick=()=>jumpToMessage(pinned.id);pinBox.append(jump);
      }
      if(owner){
        const remove=btn('Открепить','opbr-chat-pin-button');
        remove.disabled=pinBusy;remove.onclick=()=>void changePin(null);
        pinBox.append(remove);
      }
      pinBox.hidden=false;
    }
    function schedulePin(){
      clearTimeout(pinTimer);
      if(chatListening&&dialog.open&&current==='chat'&&!document.hidden)pinTimer=setTimeout(()=>void syncPin(),22000);
    }
    async function syncPin(){
      if(!chatListening||!dialog.open||current!=='chat'||document.hidden)return;
      const key=++pinReadToken;
      try{
        const next=await api?.readPin?.();
        if(key!==pinReadToken)return;
        const previous=pinned?.id; pinned=next||null;
        if(previous!==pinned?.id&&chatPopulated&&owner)readMessages(lastRows);
        else paintPin();
      }catch{}finally{if(key===pinReadToken)schedulePin();}
    }
    async function changePin(id){
      if(!owner||pinBusy)return;
      pinBusy=true;paintPin();
      try{
        await api.setPin(id,pinned);
        await syncPin();
        setStatus(chat.status,id?'Сообщение закреплено.':'Сообщение откреплено.','success');
      }catch{
        await syncPin();setStatus(chat.status,'Не удалось изменить закреп. Попробуй ещё раз.','error');
      }finally{pinBusy=false;paintPin();}
    }
    function canDelete(row){
      if(!row||row.localState||!memberId())return false;
      const worker=globalThis.OPBRSocialAPI;
      if(owner&&typeof worker?.removeChat==='function')return true;
      const known=globalThis.OPBRPublicCard?.peek?.()?.id||(memberId()===ownCardUid?ownCardId:'');
      return !!known&&row.authorId===known&&typeof worker?.removeOwnChat==='function';
    }
    function syncChatCard(){
      const uid=memberId();
      if(ownCardUid!==uid){ownCardUid=uid;ownCardId='';cardRead=null;}
      if(!uid||ownCardId||cardRead||typeof globalThis.OPBRPublicCard?.ensure!=='function')return;
      const pending=globalThis.OPBRPublicCard.ensure(false).then(card=>{
        if(cardRead!==pending||uid!==memberId()||!card?.id)return;
        ownCardId=card.id;if(chatPopulated)readMessages(lastRows);
      }).catch(()=>{}).finally(()=>{if(cardRead===pending)cardRead=null;});
      cardRead=pending;
    }
    async function deleteChat(row){
      if(!canDelete(row)||deleting||deleteTarget!==row.id)return;
      const remover=owner?globalThis.OPBRSocialAPI?.removeChat:globalThis.OPBRSocialAPI?.removeOwnChat;
      if(typeof remover!=='function')return;
      const ownerAt=memberId();
      deleting=row.id;readMessages(lastRows);
      try{
        await remover(row.id);
        localMessages.delete(row.id);
        const oldPin=pinned?.id===row.id?pinned:null;
        lastRows=lastRows.filter(r=>r.id!==row.id);
        if(selectedReply?.id===row.id)chooseReply(null);
        if(deleteTarget===row.id)deleteTarget='';
        api?.forgetChat?.(row.id);
        if(oldPin&&ownerAt===memberId()&&owner){
          pinned=null;
          if(oldPin.updateTime)await api?.setPin?.(null,oldPin).catch(()=>{});
        }
        readMessages(lastRows);void syncPin();
        setStatus(chat.status,'Сообщение удалено.','success');
      }catch(e){
        setStatus(chat.status,e?.message||'Не удалось удалить сообщение.','error');
      }finally{
        deleting='';if(deleteTarget===row.id)deleteTarget='';if(chatPopulated)readMessages(lastRows);
      }
    }
    async function syncOwner(){
      const uid=memberId();
      syncChatCard();
      if(ownerKey!==uid){ownerKey=uid;owner=false;ownerReadAt=0;ownerPending=false;deleteTarget='';appColor.value='';adminTools.hidden=true;}
      if(!uid||ownerPending||Date.now()-ownerReadAt<60000)return;
      ownerPending=true;
      try{
        const isOwner=await globalThis.OPBRMailAPI?.owner?.();
        if(uid!==ownerKey)return;
        ownerReadAt=Date.now();
        if(owner!==(isOwner===true)){
          owner=isOwner===true;adminTools.hidden=!owner;
          if(chatPopulated)readMessages(lastRows);else paintPin();
        }
      }catch{}finally{if(uid===ownerKey)ownerPending=false;}
    }
    const findApi = () => window.OPBRCommunityAPI ?? null;
    const accountUrl = () => {
      const fallback = '#player/login';
      try {
        const raw = typeof api?.portal === 'function' ? api.portal() : api?.portal;
        if (typeof raw !== 'string' || !raw.trim()) return fallback;
        const url = new URL(raw, window.location.href);
        if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === window.location.origin)) return url.href;
      } catch {}
      return fallback;
    };
    function setStatus(node, message, kind = '') {
      node.textContent = message;
      node.dataset.status = kind;
    }
    function setPresence(n) {
      const count = Number.isSafeInteger(n) && n >= 0 ? n : null;
      const label = count === null ? '—' : count >= 200 ? '200+' : String(count);
      presence.textContent = 'Онлайн: ' + label;
      presence.classList.toggle('has-count', count !== null);
      presence.title = count === null ? 'Данные об онлайне пока недоступны' : 'Активные браузеры за последние 3 минуты: ' + label;
      presence.setAttribute('aria-label', presence.title);
    }
    function release(fn) { try { if (typeof fn === 'function') fn(); } catch {} }
    function stopChat() {
      ++listenToken; ++pinReadToken;clearTimeout(pinTimer);pinTimer=null;
      release(unsubscribeChat); unsubscribeChat = null;
      chatListening = false;
    }
    function consumeVisibleChat(){
     if(!dialog.open||current!=='chat'||document.hidden)return;
     if(messages.scrollHeight-messages.scrollTop-messages.clientHeight>36)return;
     const last=lastRows.at(-1);if(last?.time)window.OPBRChatUnread?.mark(last.time);
    }
    messages.addEventListener('scroll',consumeVisibleChat,{passive:true});
    let botPhoto=globalThis.OPBRBotProfile?.portrait(), ownerCardId='', ownerCardReadAt=0;
    const syncBotPhoto=style=>{const next=globalThis.OPBRBotProfile?.portrait(style);if(next&&next!==botPhoto){botPhoto=next;if(lastRows.length)readMessages(lastRows);}};
    window.addEventListener('opbr:bot-profile-changed',()=>syncBotPhoto());
    function readMessages(list, jumpToEnd = false) {
      if (!Array.isArray(list)) return;
      const atEnd = jumpToEnd || !chatPopulated || messages.scrollHeight - messages.scrollTop - messages.clientHeight <= 40;
      const previousScroll = messages.scrollTop;
      const frag = document.createDocumentFragment();
      lastRows=list;
      for(const row of list){
        if(!row?.id)continue;
        const previous=localMessages.get(row.id);
        localMessages.delete(row.id);
        if(previous?.localState==='failed'){
          if(restoredId===row.id&&chat.input.value===row.text)chat.input.value='';
          if(restoredId===row.id)restoredId='';
          if(!chat.pending&&chat.status.dataset.status==='error')setStatus(chat.status,'Сообщение отправлено.','success');
        }
        const key=retryKey(row.text,row.replyTo,row.color);
        if(retryIds.get(key)===row.id)retryIds.delete(key);
      }
      const rows=[...list,...localMessages.values()];
      const valid = rows.filter(row => row && typeof row.nick === 'string' && typeof row.text === 'string' && row.text.trim() && (row.localState || (!blocked.has(row.authorId) && !blocked.has(row.nick.toLowerCase()))))
        .sort((a,b)=>(Date.parse(a.time)||0)-(Date.parse(b.time)||0)).slice(-80);
      const originals=new Map(valid.filter(r=>!r.localState).map(r=>[r.id,r]));
      for (const row of valid) {
        const isBot=globalThis.OPBRBotIdentity?.matches(row)===true;
        if(isBot)globalThis.OPBRBotProfile?.get().then(syncBotPhoto);
        const item = element('article', 'opbr-community-message'+(isBot?' opbr-chat-is-bot':''));
        const meta = element('div', 'opbr-community-message-meta');
        const validAuthor=/^[0-9a-f-]{36}$/.test(row.authorId||'');
        const sender = element(validAuthor?'a':'span', 'opbr-chat-sender');
        if(validAuthor){sender.href='#player/card/'+row.authorId;sender.addEventListener('click',()=>closePanel())}
        const avatar=element('span','opbr-chat-avatar');
        const unit=typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(c=>c.id===row.avatarId):null;
        const initials=()=>{avatar.textContent=Array.from(row.nick).slice(0,2).join('').toUpperCase();};
        const unitPhoto=unit?.img&&/^(?:images|assets)\/[a-z0-9_.\/ -]+\.(?:webp|png|jpe?g|avif)(?:\?v=\d+)?$/i.test(unit.img)&&!unit.img.includes('..')?unit.img:'';
        const photo=isBot&&botPhoto?botPhoto:unitPhoto;
        if(photo){
         const portrait=element('img');portrait.alt='';portrait.loading='lazy';portrait.decoding='async';
         portrait.addEventListener('error',initials,{once:true});portrait.src=photo;avatar.append(portrait);
        }else initials();
        avatar.setAttribute('aria-hidden','true');
        const isOwner=!row.localState&&Boolean(ownerCardId)&&row.authorId===ownerCardId;
        const nick = element('strong', isOwner?'opbr-chat-owner-nick':'', row.nick.slice(0, 60));
        if(isBot){const label=element('span','opbr-bot-name-stack'),badge=element('span','opbr-bot-badge','BOT');badge.title=globalThis.OPBRLang?.english?'Unofficial OPBRBase bot':'Неофициальный бот OPBRBase';label.append(badge,nick);sender.append(avatar,label);}
        else sender.append(avatar,nick);
        meta.append(sender);
        if (typeof row.time === 'string' || typeof row.time === 'number' || row.time instanceof Date) {
          const t = new Date(row.time);
          if (Number.isFinite(t.getTime())) {
            const when = element('time', '', format.format(t));
            when.dateTime = t.toISOString(); when.title = t.toLocaleString('ru'); meta.append(when);
          }
        }
        if(row.localState){
          item.dataset.sendState=row.localState;
          meta.append(element('span','opbr-chat-delivery',row.localState==='pending'?'Отправляется…':'Не подтверждено'));
        }
        item.dataset.chatId=row.id;
        if(!row.localState&&memberId()&&/^[0-9a-f-]{36}$/.test(row.id||'')){
          const reply=btn('↩ Ответить','opbr-chat-reply');
          reply.addEventListener('click',()=>{chooseReply(row);chat.input.focus();});meta.append(reply);
          if(owner&&pinned?.id!==row.id){
            const pin=btn('📌','opbr-chat-pin-button');pin.title='Закрепить';pin.setAttribute('aria-label','Закрепить сообщение '+row.nick);pin.onclick=()=>void changePin(row.id);meta.append(pin);
          }
          if(canDelete(row)){
            const remove=btn('Удалить','opbr-chat-delete');remove.setAttribute('aria-label','Удалить сообщение '+row.nick);
            remove.setAttribute('aria-expanded',String(deleteTarget===row.id));remove.disabled=!!deleting;
            remove.onclick=()=>{
              deleteTarget=deleteTarget===row.id?'':row.id;readMessages(lastRows);
              const active=[...messages.children].find(el=>el.dataset.chatId===row.id);
              active?.querySelector(deleteTarget===row.id?'.opbr-chat-delete-confirm button':'.opbr-chat-delete')?.focus({preventScroll:true});
            };
            meta.append(remove);
          }
        }
        item.append(meta);
        if(row.replyTo){
          const source=originals.get(row.replyTo);
          const quote=source?btn('','opbr-chat-quote'):element('div','opbr-chat-quote');
          if(source){
            quote.append(element('strong','',source.nick),element('span','',source.text));
            quote.addEventListener('click',()=>{
              const target=[...messages.children].find(n=>n.dataset.chatId===source.id);
              if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
            });
          }else quote.textContent='Ответ на более раннее или недоступное сообщение';
          item.append(quote);
        }
        const text=element('p','opbr-chat-message-text',row.text.slice(0,2000));
        if(row.color)text.dataset.chatColor=colorValue(row.color);
        item.append(text);
        if(canDelete(row)&&deleteTarget===row.id){
          const confirm=element('div','opbr-chat-delete-confirm');
          const yes=btn(deleting?'Удаляю…':'Удалить у всех','opbr-chat-delete');
          const no=btn('Отмена','opbr-chat-pin-button');yes.disabled=no.disabled=!!deleting;
          yes.onclick=()=>void deleteChat(row);
          no.onclick=()=>{deleteTarget='';readMessages(lastRows);[...messages.children].find(el=>el.dataset.chatId===row.id)?.querySelector('.opbr-chat-delete')?.focus({preventScroll:true});};
          confirm.append(yes,no);item.append(confirm);
        }
        frag.append(item);
      }
      messages.replaceChildren(frag);
      chatPopulated = true;
      setStatus(chatState, valid.length ? '' : 'Пока нет сообщений.');
      messages.scrollTop = atEnd ? messages.scrollHeight : previousScroll;
      paintPin();consumeVisibleChat();
    }
    function startChat() {
      if (!dialog.open || current !== 'chat' || chatListening) return;
      if (typeof api?.onChat !== 'function') {
        setStatus(chatState, 'Чат пока недоступен.', 'error'); return;
      }
      chatListening = true;
      void syncOwner();void syncPin();
      const callbackToken = ++listenToken;
      setStatus(chatState, chatPopulated ? '' : 'Подключение к чату…');
      try {
        unsubscribeChat = api.onChat(list => {
          if (listenToken !== callbackToken)return;
          readMessages(list);
          if(Date.now()-ownerCardReadAt>=30000){
           ownerCardReadAt=Date.now();
           globalThis.OPBRSocialAPI?.ownerCardId?.().then(id=>{
            const next=/^[0-9a-f-]{36}$/.test(id||'')?id:'';
            if(ownerCardId!==next){ownerCardId=next;if(dialog.open&&current==='chat')readMessages(lastRows);}
           }).catch(()=>{});
          }
        }, () => {
          if (listenToken === callbackToken) setStatus(chatState, 'Не удалось загрузить чат. Попробуйте открыть панель заново.', 'error');
        });
      } catch {
        chatListening = false;
        setStatus(chatState, 'Не удалось подключиться к чату.', 'error');
      }
    }
    async function refreshAuth() {
      const request = ++authToken;
      const worker = api;
      let allowed = false;
      if (typeof worker?.canPost === 'function') {
        try { allowed = (await worker.canPost()) === true; } catch {}
      }
      if (request !== authToken) return;
      const url = accountUrl();
      for (const state of [chat, feedback]) {
        const ready = typeof worker?.[state === chat ? 'sendChat' : 'sendFeedback'] === 'function';
        state.portal.href = url;
        state.portal.hidden = !ready || allowed;
        const open = allowed && ready;
        state.form.hidden = !open;
        state.guest.hidden = open;
        state.guestText.textContent = ready ?
          (state === chat ? 'Войдите, чтобы написать в чат.' : 'Войдите, чтобы отправить отзыв или пожелание.') :
          (state === chat ? 'Отправка сообщений пока недоступна.' : 'Форма отзывов пока недоступна.');
      }
    }
    function memberId() {
      const account = window.OPBRAccountAPI;
      try { return account?.local ? account.session()?.id || '' : ''; }
      catch { return ''; }
    }
    function syncBackground() {
      const id = memberId();
      if (id !== backgroundAccount) {
        release(unsubscribePresence); unsubscribePresence = null;
        release(unsubscribeUnread); unsubscribeUnread = null;
        backgroundAccount = id;
        setPresence(null);
        dot.hidden = true; chatButton.setAttribute('aria-label', 'Чат');
      }
      presence.hidden = !id;
      if (!id) return; // Guests only read the chat while its dialog is open.
      const active = api;
      if (!unsubscribePresence && typeof active?.onPresence === 'function') {
        try {
          unsubscribePresence = active.onPresence(count => {
            if (active === api && id === memberId()) setPresence(count);
          });
        } catch {}
      }
      if (!unsubscribeUnread) {
        unsubscribeUnread = window.OPBRChatUnread?.subscribe(unread => {
          if (id !== memberId()) return;
          dot.hidden = !unread;
          chatButton.setAttribute('aria-label', unread ? 'Чат: новые сообщения' : 'Чат');
        }) || null;
      }
    }
    function refreshApi() {
      const next = findApi();
      if (next !== api) {
        stopChat(); release(unsubscribePresence); unsubscribePresence = null;
        chatPopulated = false; messages.replaceChildren(); setPresence(null);
        api = next;
      }
      const author=memberId();
      if(author!==localAuthor){
        localAuthor=author;localMessages.clear();retryIds.clear();restoredId='';chooseReply(null);
        if(chatListening){void syncOwner();paintPin();}
        if(chatPopulated)readMessages(lastRows);
      }
      syncBackground();
      startChat();
      void refreshAuth();
    }
    function select(key) {
      if (key !== current && current === 'chat') stopChat();
      current = key;
      dialog.dataset.communityView = key;
      chatPanel.hidden = key !== 'chat';
      feedbackPanel.hidden = key !== 'feedback';
      heading.textContent = key === 'feedback' ? 'Пожелания и отзывы' : 'Чат';
      if (dialog.open) {
        chatButton.setAttribute('aria-expanded', String(key === 'chat'));
        feedbackButton.setAttribute('aria-expanded', String(key === 'feedback'));
      }
      startChat();
      void refreshAuth();
    }
    let queuedOwnerChat=null;
    chat.input.addEventListener('input',()=>{restoredId='';});
    chat.input.addEventListener('keydown',event=>{
      if(event.key!=='Enter'||event.shiftKey||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||event.keyCode===229)return;
      event.preventDefault();
      const text=chat.input.value.trim();
      if(event.repeat||!text||chat.form.hidden)return;
      if(chat.pending){
        if(owner&&memberId()){
          queuedOwnerChat={uid:memberId(),text};
          setStatus(chat.status,globalThis.OPBRLang?.english?'Next message queued.':'Следующее сообщение в очереди.');
        }
        return;
      }
      if(!chat.action.disabled)chat.form.requestSubmit(chat.action);
    });
    for (const state of [chat, feedback]) {
      state.form.addEventListener('submit', async event => {
        event.preventDefault();
        if (state.pending) return;
        const value = state.input.value.trim();
        if (!value || value.length > state.input.maxLength) {
          setStatus(state.status, 'Введите сообщение.', 'error'); state.input.focus(); return;
        }
        const worker = api;
        const isChat=state===chat, author=isChat?memberId():'';
        let preview, delivered=false;
        const replyTarget=isChat?selectedReply:null;
        const replyTo=replyTarget?.id||'', color=isChat&&owner?colorValue(appColor.value):'', key=retryKey(value,replyTo,color);
        if(isChat&&author){
          for(const [id,row] of localMessages)if(row.localState==='failed')localMessages.delete(id);
          const card=window.OPBRPublicCard?.peek();
          const id=retryIds.get(key)||window.crypto.randomUUID();
          preview={id,nick:card?.nick||'Ты',text:value,time:new Date().toISOString(),authorId:card?.id,avatarId:card?.displayAvatarId??card?.avatarId,replyTo,color,localState:'pending'};
          localMessages.set(id,preview);
          restoredId='';state.input.value='';chooseReply(null);
          readMessages(lastRows,true);
        }
        state.pending = true; state.action.disabled = true;
        setStatus(state.status, 'Отправляем…');
        try {
          if (typeof worker?.canPost !== 'function' || await worker.canPost() !== true) {
            throw new Error('Для отправки нужно войти в аккаунт.');
          }
          const result = state === chat ? await worker.sendChat(value,preview?.id,replyTo,color) :
            await worker.sendFeedback({ kind: state.kind.value === 'wish' ? 'wish' : 'review', text: value });
          if (result === false || result?.ok === false || result?.error) throw new Error('send');
          if(preview&&author!==memberId())return;
          delivered=true;
          if(preview){
            retryIds.delete(key);
            if(localMessages.has(preview.id)){
              localMessages.set(preview.id,{...preview,...result,time:result.time||preview.time,localState:''});
              while(localMessages.size>30)localMessages.delete(localMessages.keys().next().value);
            }
            readMessages(lastRows);
          }else if(state.input.value.trim()===value)state.input.value='';
          setStatus(state.status, isChat ? 'Сообщение отправлено.' : 'Спасибо! Сообщение отправлено владельцу сайта.', 'success');
        } catch (error) {
          if(preview&&author!==memberId())return;
          if(preview&&!localMessages.has(preview.id)){
            delivered=true;
            setStatus(state.status,'Сообщение отправлено.','success');
          }else{
            if(preview){
              retryIds.set(key,preview.id);
              while(retryIds.size>30)retryIds.delete(retryIds.keys().next().value);
              localMessages.set(preview.id,{...preview,localState:'failed'});
              if(!state.input.value){state.input.value=value;restoredId=preview.id;if(!selectedReply)chooseReply(replyTarget);}
              readMessages(lastRows);
            }
            setStatus(state.status, typeof error?.message==='string'&&error.message!=='send'?error.message:'Не удалось отправить. Попробуйте ещё раз.', 'error');
          }
        } finally {
          state.pending = false; state.action.disabled = false;
          if(isChat&&queuedOwnerChat){
            const next=queuedOwnerChat;queuedOwnerChat=null;
            if(delivered&&owner&&next.uid===memberId()&&dialog.open&&current==='chat'&&!chat.form.hidden&&state.input.value.trim()===next.text){
              queueMicrotask(()=>{if(!state.pending&&owner&&next.uid===memberId()&&dialog.open&&current==='chat'&&state.input.value.trim()===next.text)state.form.requestSubmit(state.action);});
            }
          }
          void refreshAuth();
        }
      });
      state.portal.addEventListener('click', () => {
        let portal; try { portal = new URL(state.portal.href); } catch {}
        if (portal?.origin === location.origin || state.portal.getAttribute('href')?.startsWith('#')) closePanel();
      });
    }

    async function getBlocks(){
     try{const ids=await globalThis.OPBRSocialAPI?.blockedCards();blocked=new Set((ids||[]).map(v=>String(v).toLowerCase()));if(dialog.open&&current==='chat'&&lastRows.length)readMessages(lastRows)}catch{}
    }
    function open(key, button) {
      trigger = button;
      select(key);
      if (!dialog.open) dialog.showModal();
      chatButton.setAttribute('aria-expanded', String(key === 'chat'));
      feedbackButton.setAttribute('aria-expanded', String(key === 'feedback'));
      refreshApi();
      window.OPBRChatUnread?.setOpen(key==='chat');
      if(key==='chat'){void getBlocks();consumeVisibleChat();}
      close.focus();
    }
    chatButton.addEventListener('click', () => open('chat', chatButton));
    feedbackButton.addEventListener('click', () => open('feedback', feedbackButton));
    window.OPBRCommunityOpen = () => chatButton.click();
    function afterClose() {
      deleteTarget='';
      stopChat();
      window.OPBRChatUnread?.setOpen(false);
      chatButton.setAttribute('aria-expanded', 'false');
      feedbackButton.setAttribute('aria-expanded', 'false');
      trigger?.focus();
    }
    function closePanel() {
      if (dialog.open) dialog.close();
      afterClose();
    }
    close.addEventListener('click', closePanel);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closePanel();
    });
    dialog.addEventListener('close', () => { if (!dialog.open && [chatButton, feedbackButton].some(button => button.getAttribute('aria-expanded') === 'true')) afterClose(); });
    window.addEventListener('opbr:community-ready', refreshApi);
    window.addEventListener('opbr:community-auth', refreshApi);
    window.addEventListener('focus', refreshApi);
    window.addEventListener('opbr:card-updated',()=>{api?.refreshIdentity?.();if(chatListening)paintPin();});
    document.addEventListener('visibilitychange',()=>{if(chatListening&&!document.hidden){void syncOwner();void syncPin();}});
    select('chat');
    refreshApi();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
