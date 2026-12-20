(() => {
 'use strict';
 const d=document, lang=(ru,en)=>d.documentElement.lang==='en'?en:ru;
 const make=(tag,cls='',text='')=>Object.assign(d.createElement(tag),{className:cls,textContent:text});
 const button=(text,cls='chip')=>Object.assign(make('button',cls,text),{type:'button'});
 const groups=[
  ['incoming','Входящие заявки','Incoming requests','Новых заявок пока нет.','No incoming requests.'],
  ['accepted','Друзья','Friends','Здесь появятся игроки после принятия заявки.','Friends appear here once a request is accepted.'],
  ['outgoing','Отправленные заявки','Sent requests','Отправленных заявок пока нет.','No sent requests.']
 ];
 const valid=id=>typeof id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
 const safeId=n=>Number.isInteger(n)&&n>0&&n<1000000000;
 const api=()=>globalThis.OPBRSocialAPI;
 const me=()=>globalThis.OPBRAccountAPI?.session()?.id||'';
 const cache=new Map(),slots=8;
 function catalogue(id){
  const entries=typeof REAL_OPBR==='object'?REAL_OPBR.characters:globalThis.REAL_OPBR?.characters;
  const src=Array.isArray(entries)?entries.find(x=>x.id===id)?.img:'';
  return typeof src==='string'&&/^images\/[\w/.-]+\.(png|webp|jpe?g)(\?v=[0-9]+)?$/i.test(src)?src:'';
 }
 function fields(data){
  const f=data?.fields, nick=f?.nick?.stringValue;
  if(typeof nick!=='string'||!nick.trim()||nick.length>30)return;
  const arts=[f.avatarId,...(f.style?.mapValue?.fields?.characters?.arrayValue?.values||[]).slice(0,3)];
  return {nick,avatarId:arts.map(x=>Number(x?.integerValue)).find(safeId)||0};
 }
 async function cards(ids,alive){
  const cfg=globalThis.OPBRPlayerConfig||{};
  if(!/^[a-z][a-z0-9-]{5,29}$/.test(cfg.projectId||'')||!ids.length)return new Map();
  const db='projects/'+cfg.projectId+'/databases/(default)/documents',base='https://firestore.googleapis.com/v1/'+db,collection='community_cards';
  const mask=['nick','avatarId','style.characters'],read=new Map(),left=[];
  for(const id of [...new Set(ids)].filter(valid)){
   const known=cache.get(id);
   if(known&&known.until>Date.now())read.set(id,known.data);else left.push(id);
  }
  function add(id,f){if(!f)return;cache.set(id,{data:f,until:Date.now()+45000});read.set(id,f);}
  for(let i=0;i<left.length&&alive();i+=12){
   const part=left.slice(i,i+12);
   try{
    const res=await fetch(base+':batchGet',{method:'POST',credentials:'omit',signal:AbortSignal.timeout(6500),headers:{'Content-Type':'application/json'},body:JSON.stringify({documents:part.map(id=>db+'/'+collection+'/'+id),mask:{fieldPaths:mask}})});
    if(!res.ok)throw Error('cards');
    for(const x of await res.json()){
     const id=x.found?.name?.split('/').at(-1);if(part.includes(id))add(id,fields(x.found));
    }
   }catch{
    await Promise.all(part.map(async id=>{
     try{const r=await fetch(base+'/'+collection+'/'+id+'?'+mask.map(x=>'mask.fieldPaths='+x).join('&'),{credentials:'omit',signal:AbortSignal.timeout(5000)});
      if(r.ok)add(id,fields(await r.json()));
     }catch{}
    }));
   }
  }
  return read;
 }
 function paintAvatar(node,nick,id){
  node.replaceChildren(make('span','opbr-friend-initials',nick.slice(0,2).toUpperCase()));
  const src=catalogue(id);
  if(!src)return;
  const pic=elImage();pic.onload=()=>{if(pic.isConnected){node.replaceChildren(pic);pic.classList.add('is-ready');}};
  pic.onerror=()=>pic.remove();node.append(pic);pic.src=src;
 }
 function elImage(){return Object.assign(make('img','opbr-friend-portrait'),{alt:'',width:48,height:48,decoding:'async',loading:'lazy'});}
 function mount(root){
  const owner=me(),sheet=make('section','opbr-friends-page');sheet.dataset.noL10n='';
  const head=make('header','opbr-friends-head'), back=make('a','chip',lang('← В профиль','← Back to profile'));back.href='#player';
  const title=make('h1','',lang('Друзья','Friends')),intro=make('p','meta',lang('Принимай заявки здесь или открой карточку игрока по нику.','Respond here or open a player profile by selecting their name.'));
  const text=make('div');text.append(title,intro);head.append(text,back);
  const status=make('p','opbr-friends-status');status.setAttribute('role','status');
  const sections=make('div','opbr-friends-sections');
  sheet.append(head,status,sections);root.replaceChildren(sheet);
  const limit=Object.fromEntries(groups.map(([k])=>[k,slots]));
  let source=[],version=0,busy=false;
  const alive=()=>sheet.isConnected&&me()===owner&&location.hash.split('?')[0]==='#player/friends';
  async function reply(id,accept,controls){
   if(!alive()||busy||globalThis.OPBRVisitorView?.enabled())return;
   busy=true;controls.forEach(b=>{b.disabled=true;});status.textContent=accept?lang('Принимаю заявку…','Accepting…'):lang('Отклоняю заявку…','Declining…');
   try{
    await api().answerFriend(id,accept);
    if(!alive())return;
    source=accept?source.map(x=>x.id===id?{...x,state:'accepted'}:x):source.filter(x=>x.id!==id);
    status.textContent=accept?lang('Заявка принята. Игрок появился в друзьях.','Request accepted. Player added to friends.'):lang('Заявка отклонена.','Request declined.');
    render();sheet.querySelector('#opbr-friend-heading-incoming')?.focus({preventScroll:true});
   }catch{if(alive()){status.textContent=lang('Не получилось ответить на заявку. Попробуй ещё раз.','Could not respond to the request. Try again.');controls.forEach(b=>{b.disabled=false;});}}
   finally{busy=false;}
  }
  function render(){
   if(!alive())return;
   const current=++version,pending=[];
   sections.replaceChildren(...groups.map(([kind,ru,en,emptyRu,emptyEn])=>{
    const match=source.filter(x=>x.state===kind),section=make('section','opbr-friends-section');
    section.dataset.friendGroup=kind;
    const heading=make('h2','',lang(ru,en));heading.id='opbr-friend-heading-'+kind;heading.tabIndex=-1;
    heading.append(make('span','opbr-friends-count',String(match.length)));section.setAttribute('aria-labelledby',heading.id);section.append(heading);
    if(!match.length){section.append(make('p','meta opbr-friends-empty',lang(emptyRu,emptyEn)));return section;}
    const list=make('ul','opbr-friends-grid');
    for(const entry of match.slice(0,limit[kind])){
     const li=make('li','opbr-friend-card'),who=make('a','opbr-friend-person');li.dataset.friendCard=entry.id;
     who.href='#player/card/'+entry.id;
     const icon=make('span','opbr-friend-avatar'),name=make('span','opbr-friend-name',entry.nick);
     paintAvatar(icon,entry.nick,entry.avatarId);
     const copy=make('span','opbr-friend-copy'),desc=make('small','opbr-friend-caption',kind==='incoming'?lang('Хочет добавить тебя','Wants to add you'):kind==='outgoing'?lang('Ожидает ответа','Awaiting reply'):lang('В друзьях','Friend'));
     copy.append(name,desc);who.append(icon,copy);li.append(who);list.append(li);
     pending.push({id:entry.id,icon,name});
     if(kind==='incoming'&&!globalThis.OPBRVisitorView?.enabled()){
      const actions=make('div','opbr-friend-actions'),yes=button(lang('Принять','Accept'),'btn'),no=button(lang('Отклонить','Decline'));
      yes.onclick=()=>void reply(entry.id,true,[yes,no]);no.onclick=()=>void reply(entry.id,false,[yes,no]);
      actions.append(yes,no);li.append(actions);
     }
    }
    section.append(list);
    if(match.length>limit[kind]){
     const more=button(lang('Показать ещё','Show more'));more.onclick=()=>{limit[kind]+=slots;render();sheet.querySelector('#opbr-friend-heading-'+kind)?.focus({preventScroll:true});};section.append(more);
    }
    return section;
   }));
   void cards(pending.map(x=>x.id),()=>current===version&&alive()).then(currentCards=>{
     if(current!==version||!alive())return;
     for(const item of pending){const f=currentCards.get(item.id);if(f){item.name.textContent=f.nick;paintAvatar(item.icon,f.nick,f.avatarId);}}
   }).catch(()=>{});
  }
  async function load(){
   status.textContent=lang('Загружаю друзей и заявки…','Loading your friends and requests…');
   try{
    if(typeof api()?.friends!=='function')throw Error('missing API');
    const rows=await api().friends();if(!alive())return;
    const unique=new Map();
    for(const x of Array.isArray(rows)?rows:[]){
     if(!valid(x?.id)||!groups.some(([state])=>state===x.state)||typeof x.nick!=='string'||!x.nick.trim())continue;
     const old=unique.get(x.id);
     if(!old||x.state==='accepted'||x.state==='incoming'&&old.state==='outgoing')unique.set(x.id,{...x,nick:x.nick.trim().slice(0,30)});
    }
    source=[...unique.values()];status.textContent='';render();
   }catch{
    if(!alive())return;const retry=button(lang('Повторить','Try again'));retry.onclick=()=>void load();
    status.replaceChildren(d.createTextNode(lang('Не удалось загрузить друзей. ','Could not load your friends. ')),retry);
   }
  }
  void load();
 }
 globalThis.OPBRFriendsView=Object.freeze({mount});
})();