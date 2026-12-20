(() => {
 'use strict';
 const selector='#opbr-community-panel-chat .opbr-community-message:not([data-send-state]) a.opbr-chat-sender';
 const idFrom=a=>a?.getAttribute('href')?.match(/^#player\/card\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/)?.[1];
 const find=t=>t instanceof Element?t.closest(selector):null;
 const cfg=globalThis.OPBRPlayerConfig;
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(cfg?.projectId||'')||!('showPopover' in HTMLElement.prototype))return;
 const fields=['nick','avatarId','style.characters','style.medals','style.cover','style.frame'];
 const base='https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents/community_cards/';
 const query=new URLSearchParams(fields.map(f=>['mask.fieldPaths',f]));
 const entries=new Map();
 const create=(tag,klass,value)=>{
  const n=document.createElement(tag);
  if(klass)n.className=klass;
  if(value)n.textContent=value;
  return n;
 };
 const str=v=>typeof v?.stringValue==='string'?v.stringValue:'';
 const unit=v=>typeof REAL_OPBR==='object'?REAL_OPBR.characters.find(c=>c.id===Number(v?.integerValue)):null;
 const art=u=>typeof u?.img==='string'&&/^(?:images|assets)\/[a-z0-9_.\/ -]+\.(?:webp|png|jpe?g|avif)(?:\?v=\d+)?$/i.test(u.img)&&!u.img.includes('..')?u.img:'';
 const key=v=>/^[a-z0-9-]{1,64}$/.test(str(v))?str(v):'';
 let current=null,tip=null,observer=null,x=0,y=0,medalCatalog=null;
 function readMedalCatalog(){
  if(medalCatalog)return medalCatalog;
  const get=path=>fetch(path,{credentials:'omit',mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(7500)})
   .then(r=>{if(!r.ok)throw Error('Medal artwork unavailable');return r.json()});
  medalCatalog=Promise.all([get('data/medal-images.json?v=2'),get('data/medal-colors.json').catch(()=>({}))])
   .then(([images,colors])=>({...images,...colors})).catch(()=>{medalCatalog=null;return {}});
  return medalCatalog;
 }
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const portrait=(parent,src,fallback)=>{
  parent.textContent=fallback;
  if(!src)return;
  const img=create('img');
  img.alt='';img.decoding='async';
  img.addEventListener('error',()=>{img.remove()},{once:true});
  img.src=src;
  parent.append(img);
 };
 async function read(id,signal){
  const cached=entries.get(id);
  if(cached?.until>Date.now())return cached.data;
  const response=await fetch(base+id+'?'+query,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(7500)])});
  if(!response.ok)return null;
  const f=(await response.json()).fields;
  const nick=str(f?.nick).trim().slice(0,60);
  if(!nick)return null;
  const s=f.style?.mapValue?.fields||{};
  const favorites=(s.characters?.arrayValue?.values||[]).slice(0,3).map(unit).filter(Boolean);
  const medals=(s.medals?.arrayValue?.values||[]).slice(0,3).map(v=>Number(v?.integerValue)).filter(id=>Number.isSafeInteger(id)&&id>0);
  const data={nick,medals,photo:art(unit(f.avatarId))||art(favorites[0]),favorites,cover:key(s.cover),frame:key(s.frame)};
  if(entries.size>=80)entries.delete(entries.keys().next().value);
  entries.set(id,{data,until:Date.now()+60000});
  return data;
 }
 function position(entry){
  if(!tip)return;
  const chat=entry.dialog.getBoundingClientRect(),a=entry.anchor.getBoundingClientRect();
  const vw=document.documentElement.clientWidth,vh=window.innerHeight;
  const available=Math.floor(chat.left-20);
  tip.style.setProperty('--chat-card-available',available>=208?available+'px':'100vw');
  const w=tip.offsetWidth,h=tip.offsetHeight;
  const left=chat.left>=w+20?chat.left-w-12:(a.right+w+20<=vw?a.right+12:Math.max(8,a.left-w-12));
  const top=Math.min(Math.max(8,a.top+(a.height-h)/2),Math.max(8,vh-h-8));
  tip.style.left=Math.min(left,Math.max(8,vw-w-8))+'px';tip.style.top=top+'px';
 }
 function hide(){
  if(!current)return;
  clearTimeout(current.timer);
  current.ctl?.abort();
  observer?.disconnect();
  observer=null;current=null;
  if(tip){tip.hidePopover();tip.remove();tip=null}
 }
 function check(){
  if(!current)return;
  const anchor=find(document.elementFromPoint(x,y));
  if(!current.dialog.open||idFrom(anchor)!==current.id||anchor?.closest('dialog')!==current.dialog){hide();return;}
  current.anchor=anchor;
  position(current);
 }
 function appendMedals(entry,data,container){
  if(!data.medals.length)return;
  const row=create('div','opbr-chat-card-preview-medals');
  container.append(row);
  void readMedalCatalog().then(catalog=>{
   if(current!==entry||!container.isConnected)return;
   for(const id of data.medals){
    const src=art({img:catalog[id]});
    if(!src)continue;
    const medal=create('span');
    portrait(medal,src,'');
    row.append(medal);
   }
   if(!row.childElementCount){row.remove();if(!container.childElementCount)container.remove();}
   position(entry);
  });
 }
 function display(entry,data){
  tip=create('aside','opbr-chat-card-preview player-showcase');
  tip.setAttribute('popover','manual');tip.setAttribute('aria-hidden','true');
  tip.dataset.cover=data.cover;tip.dataset.frame=data.frame;
  const cover=globalThis.OPBRTokenCosmetics?.items?.find(item=>item.kind==='photo'&&item.id===data.cover&&item.asset);
  const head=create('div','opbr-chat-card-preview-head');
  if(cover?.asset&&/^(?:images|assets)\/[a-z0-9_./-]+\.(?:avif|jpe?g|png|webp)$/i.test(cover.asset)&&!cover.asset.includes('..')){
   head.style.backgroundImage='linear-gradient(110deg,#0a1421ee,#0a142196),url("'+cover.asset+'")';
  }
  head.append(create('div','opbr-chat-card-preview-label',tr('Карточка игрока','Player profile')));
  const identity=create('div','opbr-chat-card-preview-identity');
  const photo=create('span','opbr-chat-card-preview-photo');
  portrait(photo,data.photo,Array.from(data.nick).slice(0,2).join('').toUpperCase());
  const name=create('div','opbr-chat-card-preview-name',data.nick);
  if(entry.anchor.querySelector('.opbr-chat-owner-nick')){
   name.append(create('small','opbr-chat-card-preview-badge',tr('Админ','Admin')));
  }
  identity.append(photo,name);head.append(identity);tip.append(head);
  const favorites=data.favorites.filter(u=>art(u));
  if(favorites.length||data.medals.length){
   const section=create('div','opbr-chat-card-preview-favorites');
   if(favorites.length){
    const row=create('div','opbr-chat-card-preview-portraits');
    for(const unit of favorites){const tile=create('span');portrait(tile,art(unit),'');row.append(tile)}
    section.append(row);
   }
   tip.append(section);
   appendMedals(entry,data,section);
  }
  entry.dialog.append(tip);tip.showPopover();position(entry);
 }
 async function load(entry){
  check();
  if(current!==entry)return;
  entry.ctl=new AbortController();
  try{
   const data=await read(entry.id,entry.ctl.signal);
   if(current!==entry||!data)return;
   check();
   if(current===entry)display(entry,data);
  }catch{}
 }
 function begin(a){
  const id=idFrom(a),dialog=a?.closest('#opbr-community-dialog[open]');
  if(!id||!dialog)return;
  if(current?.id===id&&current.dialog===dialog){current.anchor=a;return;}
  hide();
  const entry={id,dialog,anchor:a};
  current=entry;
  entry.timer=setTimeout(()=>void load(entry),1000);
  observer=new MutationObserver(check);
  observer.observe(dialog,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','data-community-view']});
 }
 function over(e){
  if(e.pointerType!=='mouse')return;
  x=e.clientX;y=e.clientY;
  const a=find(e.target);
  if(a)begin(a);else if(current)hide();
 }
 function out(e){
  if(e.pointerType!=='mouse'||!current||!find(e.target))return;
  const next=find(e.relatedTarget);
  if(next===current.anchor)return;
  if(next){x=e.clientX;y=e.clientY;begin(next);}
  else hide();
 }
 document.addEventListener('pointerover',over,true);
 document.addEventListener('pointermove',over,true);
 document.addEventListener('pointerout',out,true);
 document.addEventListener('scroll',check,true);
 document.addEventListener('pointerdown',hide,true);
 document.addEventListener('pointercancel',hide,true);
 document.addEventListener('visibilitychange',hide);
 window.addEventListener('resize',check);
 window.addEventListener('blur',hide);
 window.addEventListener('hashchange',hide);
})();
