(() => {
'use strict';
const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
const mirror=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const live=location.origin==='https://opbrbase.web.app';
const examples=[
 ['halloween','Хеллоуин','Halloween','Мория, Перона, Рюма и другие хэллоуинские персонажи.','Moria, Perona, Ryuma and other Halloween characters.'],
 ['pirates','Пираты','Pirates','Карибу, Бартоломео, Кавендиш и другие пираты без отдельной категории.','Caribou, Bartolomeo, Cavendish and other pirates without a dedicated category.'],
 ['roger','Пираты Роджера','Roger Pirates','Участники команды Гол Д. Роджера.','Members of Gol D. Roger’s crew.'],
 ['whitebeard','Пираты Белоуса','Whitebeard Pirates','Белоус и участники его команды.','Whitebeard and members of his crew.'],
 ['egghead','Эггхед','Egghead','Персонажи, связанные с Эггхедом в соответствующих версиях.','Character versions associated with Egghead.'],
 ['strawhat','Пираты Мугивары','Straw Hat Pirates','Луффи и команда Мугивар.','Luffy and the Straw Hat crew.'],
 ['film-red','Фильм RED','Film RED','Ута, Луффи, Шанкс, Нами, Усопп, Чоппер, Бекман и Ясопп в версиях FILM RED.','FILM RED versions of Uta, Luffy, Shanks, Nami, Usopp, Chopper, Beckman and Yasopp.'],
 ['redhair','Пираты Рыжеволосого','Red Hair Pirates','Шанкс, Бекман, Ясопп и другие участники команды.','Shanks, Beckman, Yasopp and other members of the crew.'],
 ['marine','Дозорные','Marines','На страницах морских дозорных.','On Marine character pages.'],
 ['blackbeard','Пираты Чёрной Бороды','Blackbeard Pirates','Тич и участники его команды.','Teach and members of his crew.'],
 ['cooks','Повара','Cooks','Санджи, Зефф и другие повара.','Sanji, Zeff and other cooks.'],
 ['new-year','Новый год','New Year','Праздничные версии Чоппера, Фрэнки и Робин (Happy Holiday).','Happy Holiday versions of Chopper, Franky and Robin.']
];
const tokens=new Map(examples.map(row=>[row[0],row]));
const spotIDs={skills:['#skills'],traits:['#traits'],support:['#support'],medals:['#build','#player-medal-sets'],reviews:['#character-reviews'],overview:['.fighter-copy']};
const spots=Object.keys(spotIDs);
const label=id=>tr(tokens.get(id)?.[1],tokens.get(id)?.[2]);
const itemLabel=id=>id==='new-year'?tr('Новогодний токен','New Year Token'):label(id);
const demoTokens=Object.freeze({'96':'new-year','216':'film-red','296':'redhair'});
const account=()=>globalThis.OPBRAccountAPI;
const uid=()=>account()?.session()?.id||'';
function endpoint(){
 if(!live)return null;
 try{const u=new URL(globalThis.OPBRPlayerConfig?.tokenApiUrl);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash?u.href.replace(/\/$/,''):null;}catch{return null;}
}
const clock=()=>Date.now(), stamp=x=>typeof x==='number'?x:Date.parse(x);
const demoBalances=Object.create(null),demoTrials=new Map(),liveTrials=new Map();
let walletCache=null, walletPending=null, rosterJob=null;
const empty=()=>Object.fromEntries(examples.map(([id])=>[id,0]));
const validCount=n=>Number.isSafeInteger(n)&&n>=0;
const normalize=input=>Object.fromEntries(examples.map(([id])=>[id,validCount(input?.[id])?input[id]:0]));
function image(id,cls=''){
 const img=document.createElement('img');img.alt='';img.width=128;img.height=128;
 img.decoding='async';img.src='assets/shop/tokens/'+(id==='film-red'?'uta':id)+'.png';if(cls)img.className=cls;return img;
}
function el(tag,cls='',text=''){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;
}
function huntText(id){
 const row=tokens.get(id);
 return tr(row[3]+' Взаимодействуй с разными блоками страницы: шанс появления тайника 5% за попытку.',''+row[4]+' Interact with different areas on the page: a 5% chance of a hidden token per attempt.');
}
async function request(path,body){
 const base=endpoint(),who=uid();if(!base||!who)throw Error('TOKEN_AUTH');
 const auth=await account().identity();if(auth?.id!==who||!auth.token||uid()!==who)throw Error('TOKEN_AUTH');
 const r=await fetch(base+path,{method:body?'POST':'GET', credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok||uid()!==who)throw Error('TOKEN_REQUEST');
 return r.json();
}
function announce(){
 window.dispatchEvent(new Event('opbr:tokens-changed'));
}
let foundTimer=null;
function clearFind(){
 clearTimeout(foundTimer);foundTimer=null;
 document.querySelector('.opbr-found-toast')?.remove();
}
function showFound(token,{demoOnly=false}={}){
 if(!tokens.has(token))return;
 clearFind();
 const toast=el('aside','opbr-found-toast');toast.dataset.noL10n='';
 toast.setAttribute('aria-label',tr('Находка токена','Token find'));
 const copy=el('div','opbr-found-copy');
 copy.setAttribute('role','status');copy.setAttribute('aria-live','polite');
 copy.append(el('p','',tr('Токен найден','Token found')),el('strong','',itemLabel(token)));
 if(demoOnly)copy.append(el('small','',tr('Предпросмотр · баланс не изменился','Preview · balance unchanged')));
 else if(mirror)copy.append(el('small','',tr('Тестовый токен','Demo token')));
 const amount=el('b','opbr-found-value','+1');
 const actions=el('div','opbr-found-actions'), shop=el('a','chip',tr('В магазин','Open shop')), close=el('button','chip',tr('Закрыть','Dismiss'));
 shop.href='#shop/tokens/'+token;close.type='button';close.onclick=clearFind;
 actions.append(shop,close);toast.append(image(token,'opbr-found-image'),copy,amount,actions);
 document.body.append(toast);
 if(!demoOnly){
  const dismiss=()=>{if(!toast.matches(':hover,:focus-within'))clearFind();else foundTimer=setTimeout(dismiss,1500);};
  foundTimer=setTimeout(dismiss,9000);
 }
}
async function wallet(){
 if(mirror)return normalize(demoBalances);
 const who=uid();if(!endpoint()||!who)return null;
 if(walletCache?.who===who&&clock()-walletCache.at<30000)return walletCache.balances;
 if(walletPending?.who===who)return walletPending.job;
 const job=request('/balance').then(data=>{
  const balances=normalize(data.balances);
  if(uid()===who)walletCache={who,balances,at:clock()};
  return balances;
 });const entry={who,job};walletPending=entry;
 try{return await job;}finally{if(walletPending===entry)walletPending=null;}
}
function panel(root,key){
 const selected=key==='uta'?'film-red':tokens.has(key)?key:'';
 const heading=el('header','opbr-token-heading');
 const h=el('h2','',selected?label(selected):tr('За токены','For tokens'));
 heading.append(h);
 if(selected&&(mirror||uid())){
  const balance=el('div','opbr-token-selected-wallet');const amount=el('strong','','—');
  amount.dataset.tokenBalance=selected;
  balance.append(image(selected),el('span','',tr('Мои токены','My tokens')),amount);
  heading.append(balance);
 }
 const small=el('p','opbr-token-lead',selected?huntText(selected):tr('Токены спрятаны на страницах персонажей. У каждой категории свои находки.','Tokens are hidden on character pages. Each category has its own finds.'));
 root.replaceChildren(heading,small);
 if(mirror){
  const film=selected==='film-red',year=selected==='new-year';
  const demoCharacter=year?'96':film?'216':'296';
  const link=el('a','chip opbr-token-demo-link',year?tr('Попробовать поиск у Чоппера','Try the hunt on Chopper'):film?tr('Попробовать поиск у Уты','Try the hunt on Uta'):tr('Попробовать поиск у Шанкса','Try the hunt on Shanks'));
  link.href='?tokenDemo=1#profile/'+demoCharacter;
  const preview=el('a','chip opbr-token-demo-link',tr('Как выглядит находка','Preview a token find'));
  preview.href='?tokenFoundDemo=1#profile/'+(year?'96':'216');
  const hidden=el('a','chip opbr-token-demo-link',tr('Посмотреть спрятанный токен','Preview a hidden token'));
  hidden.href='?tokenHiddenDemo=1#profile/'+(year?'96':'216');
  const links=el('div','opbr-token-demo-links');links.append(link,hidden,preview);
  root.append(el('p','opbr-token-note',tr('Зеркало: находки и счётчики тестовые.','Mirror: finds and counters are for testing.')),links);
 }else if(!uid()){
  const a=el('a','chip',tr('Войти, чтобы собирать токены','Sign in to collect tokens'));a.href='#player/login';root.append(a);
 }
 const grid=el('div','opbr-token-grid');root.append(grid);
 for(const [i,[id]] of examples.entries()){
  const card=el('article','opbr-token-card');
  const a=el('a','opbr-token-category');
  a.href='#shop/tokens/'+id;a.append(image(id),el('span','',label(id)));
  if(id===selected)a.setAttribute('aria-current','page');
  const details=el('details','opbr-token-wallet');const counter=el('summary','opbr-token-counter','?');
  const tip=el('div','opbr-token-tooltip',huntText(id));
  tip.id='opbr-token-tip-'+i;counter.setAttribute('aria-describedby',tip.id);counter.setAttribute('aria-label',label(id)+': '+tr('как получить','how to earn'));
  details.append(counter,tip);details.addEventListener('toggle',()=>{if(details.open)grid.querySelectorAll('.opbr-token-wallet[open]').forEach(d=>{if(d!==details)d.open=false;});});card.append(a,details);grid.append(card);
 }
 if(selected){
  const shop=el('section','opbr-token-items');
  shop.append(el('h3','',tr('Товары категории','Category items')),el('p','',tr('Товаров пока нет.','No items yet.')));
  root.append(shop);
 }
 let generation=0;
 async function paint(){
  const ticket=++generation;
  let balances=null;
  try{balances=await wallet();}catch{}
  if(ticket!==generation||!root.isConnected)return;
  const nf=new Intl.NumberFormat(tr('ru','en'));
  root.querySelectorAll('[data-token-balance]').forEach(e=>{
   const n=balances?.[e.dataset.tokenBalance];
   e.textContent=validCount(n)?nf.format(n):'—';
   e.setAttribute('aria-label',tr('Мои токены: ','My tokens: ')+label(e.dataset.tokenBalance)+', '+e.textContent);
  });
 }
 // Fetch balances only inside a category; no counts or wallet requests in the list.
 if(selected&&root.querySelector('[data-token-balance]')){
  root.opbrTokenWallet=paint;void paint();
 }
}
function getRoster(){
 return rosterJob??=fetch('opbr-token-roster.json?v=3',{credentials:'omit',signal:AbortSignal.timeout(8000)})
  .then(r=>{if(!r.ok)throw Error('TOKEN_ROSTER');return r.json();})
  .catch(()=>{rosterJob=null;return null;});
}
function pick(options){
 return options[Math.floor(Math.random()*options.length)];
}
function isDemoExample(id){return mirror&&Object.hasOwn(demoTokens,id)&&new URLSearchParams(location.search).get('tokenDemo')==='1';}
function demoStart(id,eligible){
 if(demoTrials.has(id))return demoTrials.get(id);
 const test=isDemoExample(id);
 const found=(test||Math.random()<0.05)?{status:'found',characterId:id,token:test?demoTokens[id]:pick(eligible),placement:test?'skills':pick(spots),expiresAt:clock()+15*60000}:null;
 const trial=found||{status:'miss'};demoTrials.set(id,trial);return trial;
}
function findPlace(root,placement){
 const section=spotIDs[placement].map(s=>root.querySelector(s)).find(Boolean);
 if(!section)return root.querySelector('.fighter-copy')||root;
 if(placement==='skills'){
  const entries=[...section.querySelectorAll('.skill-detail .detail-body')];if(entries.length)return choosePlacement(entries);
 }
 if(placement==='traits'||placement==='support'){
  const entries=[...section.querySelectorAll('details > :not(summary)')].filter(x=>x.tagName==='DIV'&&!x.closest('[data-community-support]'));if(entries.length)return choosePlacement(entries);
 }
 return section;
}
function choosePlacement(entries){
 // Prefer content the player has exposed, but leave the token inside that section rather than floating on top.
 const visible=entries.filter(e=>!e.closest('details:not([open])'));
 return pick(visible.length?visible:entries);
}
function attachHidden(section,button){
 const excluded='a,button,summary,form,input,label,[contenteditable],[data-no-token]';
 const lines=[...section.querySelectorAll('p,li,td,dd')].filter(e=>
  !e.closest(excluded+', [hidden]')&&!e.querySelector(excluded)&&e.textContent.trim().length>=28
 );
 const displayed=lines.filter(e=>!e.closest('details:not([open])'));
 const target=displayed.length?displayed:lines;
 const candidates=[];
 for(const line of target){
  const walk=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
  for(let t=walk.nextNode();t;t=walk.nextNode()){
   if(t.parentElement?.closest(excluded))continue;
   // Only insert in an existing space; leave the words and punctuation intact.
   for(const hit of t.data.matchAll(/\S[ \t]+(?=\S)/gu)){
    const at=hit.index+1;
    if(at>=8&&t.length-at>=8)candidates.push([t,at]);
   }
  }
  if(candidates.length>=96)break;
 }
 if(candidates.length){
  const [node,offset]=pick(candidates);
  const tail=node.splitText(offset);
  tail.before(button);
  button.dataset.tokenPlacement='inline';
 }else{
  const text=pick(target);
  if(text)text.append(button);
  else{
   const next=section.querySelector(':scope > .section-head,:scope > .medal-notes,:scope > .eyebrow');
   if(next)next.after(button);else section.prepend(button);
  }
  button.dataset.tokenPlacement='block';
 }
}
function validFound(r,id,eligible){
 return r?.status==='found'&&String(r.characterId)===id&&eligible.includes(r.token)&&spots.includes(r.placement)&&stamp(r.expiresAt)>clock()&&(mirror||(typeof r.challenge==='string'&&r.challenge.length>7&&r.challenge.length<1000));
}
function mountProfile(root,id){
 if(!root?.isConnected||root.dataset.opbrTokenMounted==='true'||(!mirror&&(!uid()||!endpoint())))return;
 id=String(id);if(!/^\d{1,10}$/.test(id))return;
 root.dataset.opbrTokenMounted='true';
 if(mirror&&Object.hasOwn(demoTokens,id)&&new URLSearchParams(location.search).get('tokenFoundDemo')==='1'){
  showFound(demoTokens[id],{demoOnly:true});return;
 }
 if(isDemoExample(id)&&!root.querySelector('[data-token-demo-instructions]')){
  const guide=el('p','opbr-token-demo-hunt',tr('Тестовый поиск: открой разные разделы профиля, затем проверь навыки.','Demo hunt: open different profile sections, then check the skills.'));
  guide.dataset.tokenDemoInstructions='';guide.dataset.noL10n='';root.querySelector('.profile-tabs')?.after(guide);
 }
 const actions=new Set();
 const identity=uid(), cacheKey=identity+':'+id;
 const used=()=>mirror?demoTrials.get(id):liveTrials.get(cacheKey);
 let pending=false,lastFail=0,done=false,sceneButton=null;
 function show(r){
  if(!root.isConnected||(!mirror&&uid()!==identity)||sceneButton?.isConnected)return;
  const where=findPlace(root,r.placement);
  const button=el('button','opbr-hidden-token');button.type='button';button.dataset.hiddenToken=r.token;
  button.setAttribute('aria-label',tr('Подобрать: ','Collect: ')+itemLabel(r.token));
  button.dataset.noL10n='';button.append(image(r.token));attachHidden(where,button);sceneButton=button;
  button.onclick=async e=>{
   if(!e.isTrusted||button.disabled)return;
   const old=used();
   if(old?.status!=='found'||(!mirror&&uid()!==identity))return;
   if(stamp(r.expiresAt)<=clock()){button.remove();return;}
   button.disabled=true;
   try{
    if(mirror){demoTrials.set(id,{status:'claimed'});demoBalances[r.token]=(demoBalances[r.token]||0)+1;}
    else{
     const result=await request('/claim',{characterId:id,placement:r.placement,challenge:r.challenge});
     if(result.status!=='claimed'||result.token!==r.token)throw Error('TOKEN_CLAIM');
     liveTrials.set(cacheKey,{status:'claimed',day:new Date().toISOString().slice(0,10)});
     walletCache=result.balances?{who:identity,balances:normalize(result.balances),at:clock()}:null;
    }
    button.remove();
    if(root.isConnected)showFound(r.token);
    announce();
   }catch{if(button.isConnected){button.disabled=false;button.setAttribute('aria-label',tr('Не удалось подобрать. Попробуй снова.','Could not collect. Try again.'));}}
  };
 }
 if(mirror&&Object.hasOwn(demoTokens,id)&&new URLSearchParams(location.search).get('tokenHiddenDemo')==='1'){
  const trial={status:'found',characterId:id,token:demoTokens[id],placement:'skills',expiresAt:clock()+15*60000};
  demoTrials.set(id,trial);show(trial);
  if(sceneButton){
   for(let e=sceneButton.parentElement;e&&e!==root;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
   requestAnimationFrame(()=>sceneButton?.scrollIntoView({block:'center',behavior:'instant'}));
  }
  return;
 }
 function click(e){
  if(!e.isTrusted||!(e.target instanceof Element)||done)return;
  const control=e.target.closest('summary,button,[role=tab]');
  if(!control||!root.contains(control)||control.closest('.opbr-hidden-token,form,[data-character-reviews],[data-player-medal-sets],[data-community-support]'))return;
  const area=control.dataset.section||control.closest('.profile-section')?.id;
  if(!area)return;
  const detail=control.closest('details');
  // Identical repeated clicks or toggling a control back and forth never adds another action.
  const key=control.dataset.section?'jump:'+area:'control:'+area+':'+(detail?.id||control.id||control.textContent.trim().slice(0,150));
  if(actions.size<20)actions.add(key);
  void attempt();
 }
 async function attempt(){
  if(done||pending||actions.size<3||clock()-lastFail<10000||(!mirror&&uid()!==identity))return;
  pending=true;
  try{
   const roster=await getRoster();if(!roster)throw Error('TOKEN_ROSTER');
   const list=roster[id]?.filter(k=>tokens.has(k));
   if(!root.isConnected||(!mirror&&uid()!==identity))return;
   if(!list?.length){done=true;root.removeEventListener('click',click);return;}
   let r=used();
   if(!r||(r.status==='cooldown'&&clock()>=r.retryAt)||(!mirror&&r.day&&r.day!==new Date().toISOString().slice(0,10))){
    r=mirror?demoStart(id,list):await request('/start',{characterId:id});
    if(!mirror){
     if(r.status==='cooldown')r.retryAt=Math.max(clock()+10000,stamp(r.retryAt)||clock()+90000);
     r.day=new Date().toISOString().slice(0,10);
     liveTrials.set(cacheKey,r);
     if(liveTrials.size>384)liveTrials.delete(liveTrials.keys().next().value);
    }
   }
   if(validFound(r,id,list))show(r);
   if(r.status!=='cooldown'){done=true;root.removeEventListener('click',click);}
  }catch{lastFail=clock();}finally{pending=false;}
 }
 root.addEventListener('click',click);
 root.opbrDisposeToken=()=>root.removeEventListener('click',click);
 if(used()?.status==='found'){
  getRoster().then(roster=>{
   const r=used(),list=roster?.[id]||[];
   if(validFound(r,id,list)){done=true;root.removeEventListener('click',click);show(r);}
  });
 }
}
function refreshOpenWallet(){
 document.querySelector('[data-shop-panel]')?.opbrTokenWallet?.();
}
window.addEventListener('opbr:tokens-changed',refreshOpenWallet);
function refreshProfile(){
 const profile=document.querySelector('[data-fighter-page]');
 if(profile?.querySelector('.profile-tabs'))mountProfile(profile,profile.dataset.fighterPage);
 else if(/^#(?:akainu|profile\/178)$/.test(location.hash)&&document.querySelector('#page .profile-tabs'))mountProfile(document.querySelector('#page'),178);
}
window.addEventListener('opbr:community-auth',()=>{
 walletCache=null;walletPending=null;liveTrials.clear();refreshOpenWallet();
 const root=document.querySelector('[data-fighter-page]')||document.querySelector('#page');
 if(root?.dataset.opbrTokenMounted){root.opbrDisposeToken?.();root.querySelector('.opbr-hidden-token')?.remove();delete root.dataset.opbrTokenMounted;}
 refreshProfile();
});
globalThis.OPBRTokens=Object.freeze({panel,mountProfile,clearFind,icon:()=>image('shop','opbr-shop-token-icon')});
})();