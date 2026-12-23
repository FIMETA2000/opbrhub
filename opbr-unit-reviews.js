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
 async function request(path,{data,token,missing=false,denial}={}){
  if(!base)throw fail('Отзывы пока недоступны.');
  const headers={...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})};
  const r=await fetch(base+path,{method:data?'POST':'GET',headers,...(data?{body:JSON.stringify(data)}:{}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(missing&&r.status===404)return null;
  if(r.ok)return r.json();
  if(r.status===401)throw fail('Войди в профиль ещё раз.');
  if(r.status===409||r.status===412)throw Object.assign(fail('Запись только что изменилась. Попробуй ещё раз.'),{code:'RETRY'});
  if(r.status===403&&token)throw Object.assign(fail(denial||'Не удалось сохранить. Между отзывами или их изменениями нужна пауза 60 секунд. Проверь также ограничения аккаунта.'),{http:403});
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
  const writes=[post,rate];
  if(editing&&field(previous,'notice'))fields.notice=sv(field(previous,'notice'));
  if(!editing){
   const n=crypto.randomUUID();fields.notice=sv(n);writes.push(ownerEvent(reviewEvent('comment',id,card.id,'review',card.id),n));
  }
  const commit=next=>request(':commit',{token:s.token,data:{writes:next}});
  if(!editing&&globalThis.OPBRGemActivity)await globalThis.OPBRGemActivity.commit(commit,writes,db,s.id,{source:'review',scope:id,item:card.id});
  else await commit(writes);
  return card.id;
 }
 async function remove(id,card){
  const s=await identify();
  await request(':commit',{token:s.token,data:{writes:[{delete:name(id,card),currentDocument:{exists:true}}]}});
 }

 const rowPath=(id,p)=>parent(id)+'/entries/'+p;
 const childPath=(id,p,r)=>rowPath(id,p)+'/replies/'+r;
 const scorePath=(id,p,s)=>rowPath(id,p)+'/choices/'+s;
 const docFields=o=>Object.fromEntries(Object.entries(o).map(([key,value])=>[key,sv(value)]));
 const timestamp=timestampValue=>({timestampValue});
 const integer=integerValue=>({integerValue:String(integerValue)});
 const field=(doc,key)=>doc?.fields?.[key]?.stringValue||'';
 const stamp=(doc,key)=>doc?.fields?.[key]?.timestampValue||'';
 const pre=d=>d?{updateTime:d.updateTime}:{exists:false};
 const write=(path,fields,clock,currentDocument)=>({update:{name:db+path,fields},...(clock?{updateTransforms:[serverTime(clock)]}:{}),...(currentDocument?{currentDocument}:{})});
 const reviewEvent=(event,id,parentId,subject,actor)=>({character:id,review:parentId,subject,actor,event});
 const ownerEvent=(n,eventId)=>write('/community_review_events/'+eventId,docFields(n),'createdAt',{exists:false});
 const inboxEvent=(n,uid,eventId)=>write('/community_mailboxes/'+uid+'/inbox/review-'+eventId,docFields({...n,kind:'character'}),'createdAt',{exists:false});
 async function recipient(card,session){
  const doc=await request('/community_card_owners/'+card,{token:session.token});
  const uid=field(doc,'uid');
  if(!/^[\w-]{1,128}$/.test(uid))throw fail('Не удалось определить автора комментария.');
  return uid;
 }
 const groups=new Set(['like','dislike','none']);
 function decodeReply(d,id,p){
  const prefix=db+childPath(id,p,'');
  const r=d?.name?.startsWith(prefix)?d.name.slice(prefix.length):'', a=field(d,'author'), created=stamp(d,'createdAt');
  return U.test(r)&&U.test(a)&&created&&field(d,'text')?{card:a,id:r,nick:field(d,'nick'),text:field(d,'text'),created,updated:created}:null;
 }
 async function replyPage(id,root,after){
  const structuredQuery={from:[{collectionId:'replies'}],
   where:{fieldFilter:{field:{fieldPath:'parentAt'},op:'EQUAL',value:timestamp(root.created)}},
   orderBy:[{field:{fieldPath:'__name__'},direction:'DESCENDING'}],limit:25};
  if(after)structuredQuery.startAt={before:false,values:[{referenceValue:db+childPath(id,root.card,after)}]};
  const result=await request(rowPath(id,root.card)+':runQuery',{data:{structuredQuery}});
  if(!Array.isArray(result))throw fail('Не удалось загрузить ответы.');
  const rows=result.flatMap(x=>{const d=decodeReply(x.document,id,root.card);return d?[d]:[]});
  return {rows,next:rows.length===25?rows.at(-1).id:null};
 }
 async function sendReply(id,root,content){
  const text=content.trim();
  if(Array.from(text).length<3||Array.from(text).length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text))throw fail('Ответ должен быть от 3 до 1000 символов.');
  const [s,actor]=await Promise.all([identify(),globalThis.OPBRPublicCard?.forChat()]);
  if(!U.test(actor?.id||''))throw fail('Сначала сохрани ник в профиле.');
  const r=crypto.randomUUID(), event=reviewEvent('reply',id,root.card,r,actor.id);
  const writes=[
   write(childPath(id,root.card,r),{...docFields({author:actor.id,nick:actor.nick,text}),parentAt:timestamp(root.created)},'createdAt',{exists:false}),
   ownerEvent(event,r),
   write('/community_review_reply_rate/'+s.id,docFields({character:id,review:root.card,reply:r}),'lastAt')
  ];
  if(actor.id!==root.card){
   const owner=await request('/community_owner_badge/current',{missing:true}).catch(()=>null);
   if(field(owner,'cardId')!==root.card)writes.push(inboxEvent(event,await recipient(root.card,s),r));
  }
  if(s.id!==account()?.session?.()?.id)throw fail('Сессия изменилась. Войди ещё раз.');
  const commit=next=>request(':commit',{token:s.token,data:{writes:next},denial:'Не удалось отправить ответ. Между ответами нужна пауза 20 секунд.'});
  if(globalThis.OPBRGemActivity)await globalThis.OPBRGemActivity.commit(commit,writes,db,s.id,{source:'reply',scope:id,parent:root.card,item:r});
  else await commit(writes);
 }
 const score=(d,at)=>stamp(d,'epoch')===at?{up:Number(d.fields?.up?.integerValue||0),down:Number(d.fields?.down?.integerValue||0)}:{up:0,down:0};
 function voteState(d,at){
  if(stamp(d,'epoch')!==at)return {value:'none',up:false,down:false};
  const value=field(d,'value');
  return {value:groups.has(value)?value:'none',up:d.fields?.sentUp?.booleanValue===true,down:d.fields?.sentDown?.booleanValue===true};
 }
 async function choices(id,targets,card){
  if(!targets.length)return [];
  const refs=targets.map(x=>db+scorePath(id,x.parent,x.id));
  const lookup=async(paths,token)=>{
   const result=await request(':batchGet',{token,data:{documents:paths}});
   return new Map(Array.isArray(result)?result.filter(x=>x.found).map(x=>[x.found.name,x.found]):[]);
  };
  const [scores,votes]=await Promise.all([lookup(refs),U.test(card||'')&&signed()?identify().then(s=>lookup(refs.map(x=>x+'/votes/'+card),s.token)).catch(()=>new Map()):new Map()]);
  return targets.map((t,i)=>({key:t.parent+'/'+t.id,...score(scores.get(refs[i]),t.created),mine:voteState(votes.get(refs[i]+'/votes/'+card),t.created).value}));
 }
 async function vote(id,target,pick){
  if(!['like','dislike'].includes(pick))return;
  const [s,actor]=await Promise.all([identify(),globalThis.OPBRPublicCard?.forChat()]);
  if(!U.test(actor?.id||'')||actor.id===target.author)throw fail('Нельзя голосовать за свой комментарий.');
  const path=scorePath(id,target.parent,target.id), vPath=path+'/votes/'+actor.id;
  for(let attempt=0;attempt<3;attempt++){
   const [sd,vd]=await Promise.all([request(path,{missing:true}),request(vPath,{token:s.token,missing:true})]);
   const old=voteState(vd,target.created);
   const count=score(sd,target.created), value=old.value===pick?'none':pick;
   const sentUp=old.up||value==='like',sentDown=old.down||value==='dislike';
   const alert=(sentUp!==old.up)||(sentDown!==old.down);
   const eventId=alert?crypto.randomUUID():'';
   const epoch=timestamp(target.created);
   const votes=[write(vPath,{...docFields({value,eventId}),epoch,sentUp:{booleanValue:sentUp},sentDown:{booleanValue:sentDown}},'updatedAt',pre(vd)),
    write(path,{actor:sv(actor.id),epoch,up:integer(count.up+(value==='like')-(old.value==='like')),down:integer(count.down+(value==='dislike')-(old.value==='dislike'))},'updatedAt',pre(sd))];
   if(alert)votes.push(inboxEvent(reviewEvent(value,id,target.parent,target.id,actor.id),await recipient(target.author,s),eventId));
   if(s.id!==account()?.session?.()?.id)throw fail('Сессия изменилась. Войди ещё раз.');
   try{await request(':commit',{token:s.token,data:{writes:votes},denial:'Не удалось сохранить реакцию. Подожди пару секунд и попробуй снова.'});
    const newScore=score(votes[1].update, target.created);
    return {key:target.parent+'/'+target.id,...newScore,mine:value};
   }catch(e){
    if(e.code!=='RETRY'||attempt===2)throw e;
   }
  }
 }
 const el=(type,cls,text)=>{const n=document.createElement(type);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const btn=(label,cls='btn alt')=>{const b=el('button',cls,label);b.type='button';return b;};
 const date=new Intl.DateTimeFormat(globalThis.OPBRLang?.language||'ru',{dateStyle:'medium',timeStyle:'short'});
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
  globalThis.OPBRAchievements?.mountComment(root,id);
  let records=[],next=null, mine='',owner=false, busy=false, loading=false, writing=false, epoch=0, stopped=false;

  let targetReview='',targetReply='';
  const route=location.hash.match(/^#profile\/[1-9][0-9]{0,8}\/reviews(?:\/([0-9a-f-]{36}))?(?:\/([0-9a-f-]{36}))?$/);
  if(route){targetReview=route[1]||'';targetReply=route[2]||'';}
  const threadData=new Map(), drafts=new Map(), reactionData=new Map(), reactionBusy=new Set();
  let replyEditor='',replySending='', scoreRequest=0;
  const targetFor=(root,reply)=>({parent:root.card,id:reply?.id||'review',author:reply?.card||root.card,created:reply?.created||root.created});
  const targetKey=t=>t.parent+'/'+t.id;
  function updateVoteView(actions){
   const k=actions.dataset.reactionTarget, s=reactionData.get(k)||{up:0,down:0,mine:'none'};
   for(const button of actions.querySelectorAll('[data-review-vote]')){
    const like=button.dataset.reviewVote==='like';
    const label=like?'👍 Нравится':'👎 Не нравится';
    button.textContent=(like?'👍 ':'👎 ')+(like?s.up:s.down);
    button.setAttribute('aria-label',label+': '+(like?s.up:s.down));
    button.setAttribute('aria-pressed',String(button.dataset.reviewVote===s.mine));
    button.disabled=!signed()||actions.dataset.reactionAuthor===mine||reactionBusy.has(k);
   }
  }
  function updateVoteViews(){root.querySelectorAll('[data-reaction-target]').forEach(updateVoteView);}
  async function hydrateVotes(){
   const token=++scoreRequest;
   const targets=records.flatMap(r=>[targetFor(r),...(threadData.get(r.card)?.rows||[]).map(child=>targetFor(r,child))]).filter(x=>x.created).slice(0,80);
   try{
    const status=await choices(id,targets,mine);
    if(stopped||token!==scoreRequest)return;
    status.forEach(s=>{if(!reactionBusy.has(s.key))reactionData.set(s.key,s);});updateVoteViews();
   }catch{}
  }
  async function react(t,pick){
   const key=targetKey(t);
   if(reactionBusy.has(key)||!signed()||t.author===mine)return;
   reactionBusy.add(key);updateVoteViews();
   try{
    const result=await vote(id,t,pick);
    if(result&&!stopped)reactionData.set(key,result);
   }catch(e){if(!stopped)note.textContent=e.message;}
   finally{reactionBusy.delete(key);updateVoteViews();}
  }
  function actionsFor(t){
   const group=el('div','opbr-review-reactions');group.dataset.reactionTarget=targetKey(t);group.dataset.reactionAuthor=t.author;
   for(const k of ['like','dislike']){
    const b=btn('', 'opbr-review-vote');b.dataset.reviewVote=k;b.onclick=()=>void react(t,k);group.append(b);
   }
   updateVoteView(group);return group;
  }
  function stateFor(root){
   let s=threadData.get(root.card);
   if(!s||s.origin!==root.created){s={origin:root.created,open:false,loading:false,rows:null,next:null,error:''};threadData.set(root.card,s);}
   return s;
  }
  async function loadThread(root,more=false){
   const t=stateFor(root);
   if(!root.created)return;
   if(t.loading){if(!more)t.reload=true;return;}
   t.loading=true;t.error='';draw();
   try{
    const result=await replyPage(id,root,more?t.next:null);
    if(stopped)return;
    t.rows=[...new Map([...(more?t.rows||[]:[]),...result.rows].map(x=>[x.id,x])).values()].sort((a,b)=>Date.parse(a.created)-Date.parse(b.created)||a.id.localeCompare(b.id));
    t.next=result.next;
   }catch(e){t.error=e.message;}
   finally{
    t.loading=false;if(!stopped){if(t.reload){t.reload=false;void loadThread(root);return;}draw();void hydrateVotes();
     if(targetReply){const anchor=[...list.querySelectorAll('[data-reply-id]')].find(x=>x.dataset.replyId===targetReply);if(anchor){targetReply='';anchor.focus({preventScroll:true});anchor.scrollIntoView({block:'nearest'});}}
    }
   }
  }
  function threadUI(rootReview){
   if(!rootReview.created)return null;
   const state=stateFor(rootReview), wrapper=el('div','opbr-review-thread');
   const strip=el('div','opbr-review-thread-actions');strip.append(actionsFor(targetFor(rootReview)));
   const show=btn(state.open?'Скрыть ответы':'Ответы','opbr-review-vote');show.setAttribute('aria-expanded',String(state.open));
   show.onclick=()=>{
    state.open=!state.open;draw();
    if(state.open&&!state.rows)void loadThread(rootReview);
   };
   strip.append(show);
   if(signed()){
    const reply=btn('↩ Ответить','opbr-review-vote');
    reply.onclick=()=>{
     replyEditor=rootReview.card;state.open=true;draw();
     if(!state.rows)void loadThread(rootReview);
     list.querySelector('[data-reply-input]')?.focus();
    };
    strip.append(reply);
   }
   wrapper.append(strip);
   if(!state.open)return wrapper;
   const container=el('section','opbr-review-thread-content');container.setAttribute('aria-label','Ответы на комментарий');
   if(replyEditor===rootReview.card&&signed()){
    const form=el('form','opbr-review-reply-form');
    const input=el('textarea');input.dataset.replyInput='';input.rows=2;input.maxLength=1000;input.minLength=3;input.required=true;
    input.placeholder='Ответ на комментарий';input.setAttribute('aria-label','Ответ на комментарий');input.value=drafts.get(rootReview.card)||'';
    input.oninput=()=>drafts.set(rootReview.card,input.value);
    const send=btn(replySending===rootReview.card?'Отправляю…':'Отправить','btn');send.type='submit';send.disabled=!!replySending;
    const cancel=btn('Отмена','btn alt');cancel.onclick=()=>{replyEditor='';draw();};
    const replyActions=el('div','opbr-review-actions');replyActions.append(send,cancel);form.append(input,replyActions);
    form.onsubmit=async e=>{
     e.preventDefault();if(replySending)return;
     const val=input.value,uid=account()?.session?.()?.id;replySending=rootReview.card;send.disabled=true;
     try{
      await sendReply(id,rootReview,val);
      if(stopped||uid!==account()?.session?.()?.id)return;
      drafts.delete(rootReview.card);replyEditor='';note.textContent='Ответ отправлен.';void loadThread(rootReview);
     }catch(err){if(!stopped)note.textContent=err.message;}
     finally{replySending='';send.disabled=false;}
    };container.append(form);
   }
   if(state.loading)container.append(el('p','opbr-review-note','Загружаю ответы…'));
   if(state.error){const retry=btn('Повторить','opbr-review-vote');retry.onclick=()=>void loadThread(rootReview);container.append(el('p','opbr-review-note',state.error),retry);}
   if(state.rows?.length){
    const replies=el('div','opbr-review-replies');
    for(const row of state.rows){
     const reply=el('article','opbr-review-answer');reply.dataset.replyId=row.id;reply.tabIndex=-1;
     const h=el('header','opbr-review-card-head');
     const a=el('a','opbr-review-author',row.nick);a.href='#player/card/'+row.card;
     const time=el('time','',date.format(new Date(row.created)));time.dateTime=row.created;
     h.append(a,time);reply.append(h,el('p','opbr-review-text',row.text));const tl=globalThis.OPBRCommentTranslation?.control(row.text);if(tl)reply.append(tl);reply.append(actionsFor(targetFor(rootReview,row)));
     replies.append(reply);
    }container.append(replies);
   }else if(state.rows&&!state.loading)container.append(el('p','opbr-review-note','Ответов пока нет.'));
   if(state.next){const more=btn('Ещё ответы','opbr-review-vote');more.disabled=state.loading;more.onclick=()=>void loadThread(rootReview,true);container.append(more);}
   wrapper.append(container);return wrapper;
  }
  const updateAuth=()=>{const allowed=signed();open.hidden=!allowed;signin.hidden=allowed;signin.href=loginUrl();if(!allowed){form.hidden=true;open.setAttribute('aria-expanded','false');mine='';owner=false;}};
  let user='';
  async function syncRole(){
   const stamp=++epoch, uid=account()?.session?.()?.id||'';
   if(uid!==user){user=uid;mine='';owner=false;replyEditor='';drafts.clear();reactionData.clear();form.reset();form.hidden=true;open.setAttribute('aria-expanded','false');}
   updateAuth();
   if(!signed()){draw();return;}
   const [card,isOwner]=await Promise.all([globalThis.OPBRPublicCard?.ensure(false).catch(()=>null),globalThis.OPBRMailAPI?.owner().catch(()=>false)]);
   if(stopped||!root.isConnected||stamp!==epoch||uid!==account()?.session?.()?.id)return;
   if(card?.id)mine=card.id;
   owner=isOwner===true;draw();void hydrateVotes();
  }
  function draw(){
   const oldInput=list.contains(document.activeElement)&&document.activeElement.matches('[data-reply-input]')?document.activeElement:null;
   const caret=oldInput?oldInput.selectionStart:null;
   const frag=document.createDocumentFragment();
   for(const row of records){
    const card=el('article','opbr-review-card');card.dataset.reviewId=row.card;card.tabIndex=-1;const head=el('header','opbr-review-card-head');
    const who=el('a','opbr-review-author',row.nick);who.href='#player/card/'+row.card;
    const created=el('time','',date.format(new Date(row.updated)));created.dateTime=row.updated;
    head.append(who,created);card.append(head,el('p','opbr-review-text',row.text));
    const translation=globalThis.OPBRCommentTranslation?.control(row.text);if(translation)card.append(translation);
    if(row.pros||row.cons){
     const details=el('details','opbr-review-breakdown');
     const summary=el('summary','',row.pros&&row.cons?'Плюсы и минусы':row.pros?'Плюсы':'Минусы');
     const bits=el('dl','opbr-review-points');
     for(const [label,value] of [['Плюсы',row.pros],['Минусы',row.cons]])if(value){
      const block=el('div','opbr-review-point');const p=el('dd','',value);block.append(el('dt','',label),p);const translation=globalThis.OPBRCommentTranslation?.control(value);if(translation){const region=el('dd','opbr-review-point-translation');region.append(translation);block.append(region);}bits.append(block);
     }details.append(summary,bits);card.append(details);
    }
    const thread=threadUI(row);if(thread)card.append(thread);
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
   if(caret!==null){const input=list.querySelector('[data-reply-input]');if(input){input.focus({preventScroll:true});input.setSelectionRange(caret,caret);}}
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
    const desired=targetReview;
    if(reset&&desired&&!result.items.some(item=>item.card===desired)){
     const exact=decode(await request(rowPath(id,desired),{missing:true}).catch(()=>null),id);
     if(exact)result.items.unshift(exact);
    }
    if(stopped||!root.isConnected)return;
    records=reset?result.items:[...new Map([...records,...result.items].map(x=>[x.card,x])).values()];
    next=result.next;
    more.textContent='Показать ещё';more.hidden=!next;more.onclick=()=>void load(false);
    listNote.textContent=records.length?'':'Пока нет отзывов. Твой может быть первым.';
    draw();void hydrateVotes();
    if(reset&&targetReview){
     const wanted=targetReview;targetReview='';
     const row=records.find(r=>r.card===wanted), anchor=[...list.querySelectorAll('[data-review-id]')].find(x=>x.dataset.reviewId===wanted);
     if(anchor){anchor.focus({preventScroll:true});anchor.scrollIntoView({block:'start'});}
     if(row&&targetReply){stateFor(row).open=true;void loadThread(row);}
    }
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
  if(route){root.scrollIntoView({block:'start'});start();}
  else if(typeof IntersectionObserver==='function'){intersection=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))start();},{rootMargin:'240px'});intersection.observe(root);}else start();
 }
 globalThis.OPBRUnitReviews=Object.freeze({mount});
})();
