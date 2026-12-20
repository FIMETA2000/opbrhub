(() => {
'use strict';
const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
const mirror=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const live=location.origin==='https://opbrbase.web.app';
const examples=[
 ['halloween','Хеллоуин','Halloween'],
 ['pirates','Пираты','Pirates'],
 ['roger','Пираты Роджера','Roger Pirates'],
 ['whitebeard','Пираты Белоуса','Whitebeard Pirates'],
 ['egghead','Эггхед','Egghead'],
 ['strawhat','Пираты Мугивары','Straw Hat Pirates'],
 ['film-red','Фильм RED','Film RED'],
 ['redhair','Пираты Рыжеволосого','Red Hair Pirates'],
 ['marine','Дозорные','Marines'],
 ['blackbeard','Пираты Чёрной Бороды','Blackbeard Pirates'],
 ['cooks','Повара','Cooks'],
 ['new-year','Новый год','New Year']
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
const cooldownWindow=3*24*60*60*1000;
const demoBalances=Object.create(null),demoTrials=new Map(),liveTrials=new Map(),demoOwned=new Set();
const demoMode=mirror?new URLSearchParams(location.search).get('shopDemo')||'':'';
let demoGemTotal=12,demoGemSpent=0;const demoSeeds=Object.create(null);
const previousSampleSeeds=Object.freeze({gems:190,halloween:6,'new-year':6,pirates:5,strawhat:1,blackbeard:2,egghead:1});
const items=()=>globalThis.OPBRTokenCosmetics?.items||[];
const itemFor=id=>items().find(row=>row.id===id);
const saleItems=currency=>items().filter(x=>x.currency===currency&&x.source!=='achievement');
const sampleTotal=currency=>saleItems(currency).reduce((total,x)=>total+x.price,0);
const validOwned=list=>Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&itemFor(id)))]:[];
const demoGemBalance=()=>Math.max(0,demoGemTotal-demoGemSpent);
const demoStorage='opbr.tokens.mirror.v2';
const showcase=mirror&&['tokenDemo','tokenHiddenDemo','tokenFoundDemo'].some(k=>new URLSearchParams(location.search).get(k)==='1');
function readSample(){
 if(!mirror||showcase)return;
 try{
  const old=JSON.parse(sessionStorage.getItem(demoStorage)||'{}');
  for(const [id,r] of (Array.isArray(old.trials)?old.trials:[]).slice(-150)){
   if(/^\d{1,10}$/.test(id)&&r&&stamp(r.retryAt)>clock()&&['found','miss','claimed'].includes(r.status))demoTrials.set(id,r);
  }
  Object.assign(demoBalances,normalize(old.balances));
  for(const id of validOwned(old.owned))demoOwned.add(id);
  demoGemTotal=validCount(old.gemTotal)?old.gemTotal:12;
  demoGemSpent=validCount(old.gemSpent)?old.gemSpent:0;
  const raw=old.seedTotals;
  if(raw&&typeof raw==='object')for(const [id,n] of Object.entries(raw))if((id==='gems'||tokens.has(id))&&validCount(n))demoSeeds[id]=n;
  for(const id of (Array.isArray(old.seeds)?old.seeds:[]))if((id==='gems'||tokens.has(id))&&!Object.hasOwn(demoSeeds,id))demoSeeds[id]=previousSampleSeeds[id]||0;
  if(old.giftsSeeded===true)demoSeeds.halloween??=6;if(old.gemsSeeded===true)demoSeeds.gems??=190;if(old.newYearSeeded===true)demoSeeds['new-year']??=6;
 }catch{}
 const seed=sampleTotal(demoMode),oldSeed=demoSeeds[demoMode]||0;
 if(seed>oldSeed){
  if(demoMode==='gems')demoGemTotal=oldSeed?demoGemTotal+(seed-oldSeed):Math.max(seed,demoGemTotal);
  else demoBalances[demoMode]=(demoBalances[demoMode]||0)+seed-oldSeed;
  demoSeeds[demoMode]=seed;saveSample();
 }
}
function saveSample(){
 if(!mirror||showcase)return;
 try{
  const trials=[...demoTrials].filter(([,r])=>stamp(r.retryAt)>clock()).slice(-150);
  sessionStorage.setItem(demoStorage,JSON.stringify({trials,balances:normalize(demoBalances),owned:[...demoOwned],gemTotal:demoGemTotal,gemSpent:demoGemSpent,seedTotals:{...demoSeeds}}));
 }catch{}
}
function pendingMarker(user,id){return 'opbr.tokens.pending.v2:'+user+':'+id;}
function storePending(user,id,until=0){
 try{
  const k=pendingMarker(user,id);
  if(until)sessionStorage.setItem(k,String(until));else sessionStorage.removeItem(k);
 }catch{}
}
function hasPending(user,id){
 try{return Number(sessionStorage.getItem(pendingMarker(user,id)))>clock();}catch{return false;}
}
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
const eligibilityTitle=()=>tr('Этот персонаж может дать токен','This character can drop a token');
const eligibilityCopy=()=>tr('Шанс найти токен: 5%. Новая попытка у этого персонажа раз в 3 дня. Обновление страницы возвращает уже выпавший, но не подобранный токен.','5% chance to find a token. A new attempt for this character is available every three days. Reloading restores an already found but unclaimed token.');
let eligibilityID=0;
function profileBadge(root,id){
 const host=root.querySelector('.fighter-tokens');if(!host)return;
 void getRoster().then(roster=>{
  if(!host.isConnected||!roster?.[id]?.some(k=>tokens.has(k))||host.querySelector('[data-token-eligible]'))return;
  const wrap=el('span','opbr-token-eligibility');wrap.dataset.tokenEligible=id;wrap.dataset.noL10n='';
  const chip=el('button','opbr-token-skull-button');chip.type='button';
  chip.setAttribute('aria-label',eligibilityTitle());chip.setAttribute('aria-expanded','false');
  const tip=el('span','opbr-token-eligibility-tip');tip.id='opbr-token-eligibility-'+(++eligibilityID);tip.setAttribute('role','tooltip');
  chip.setAttribute('aria-describedby',tip.id);tip.append(el('strong','',eligibilityTitle()),el('span','',eligibilityCopy()));
  chip.append(image('shop'));wrap.append(chip,tip);host.append(wrap);
  const fit=()=>{
   const x=wrap.getBoundingClientRect(),width=Math.min(265,innerWidth-24),mid=x.left+x.width/2;
   wrap.style.setProperty('--token-tooltip-shift',Math.max(12+width/2-mid,Math.min(0,innerWidth-12-width/2-mid))+'px');
  };
  const set=open=>{wrap.classList.toggle('is-open',open);chip.setAttribute('aria-expanded',String(open));};
  chip.addEventListener('pointerenter',fit);chip.addEventListener('focus',fit);chip.addEventListener('blur',()=>set(false));
  chip.onclick=()=>{fit();set(!wrap.classList.contains('is-open'));};
  chip.addEventListener('keydown',e=>{if(e.key==='Escape'){set(false);chip.blur();}});
 });
}
function catalogBadges(root){
 if(!root?.querySelector('.real-unit-link'))return;
 void getRoster().then(roster=>{
  if(!root.isConnected||!roster)return;
  for(const a of root.querySelectorAll('.real-unit-link')){
   const m=/^#profile\/(\d{1,10})$/.exec(a.getAttribute('href')||'');const id=m?.[1]||(a.hash==='#akainu'?'178':'');
   const header=a.querySelector('.unit-copy h3');
   if(!header||!roster[id]?.some(k=>tokens.has(k))||header.querySelector('.opbr-token-catalog-badge'))continue;
   const icon=el('span','opbr-token-catalog-badge');icon.dataset.noL10n='';icon.dataset.tokenEligible=id;icon.title=eligibilityTitle();
   icon.setAttribute('role','img');icon.setAttribute('aria-label',eligibilityTitle());icon.append(image('shop'));header.append(icon);
  }
 });
}
async function request(path,body){
 const base=endpoint(),who=uid();if(!base||!who)throw Error('TOKEN_AUTH');
 const auth=await account().identity();if(auth?.id!==who||!auth.token||uid()!==who)throw Error('TOKEN_AUTH');
 const r=await fetch(base+path,{method:body?'POST':'GET', credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+auth.token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(uid()!==who)throw Error('TOKEN_AUTH');
 if(path==='/buy'&&r.status===409){const data=await r.json();if(data?.status==='price_changed')return data;}
 if(!r.ok)throw Error(r.status===503?'PRICE_UNAVAILABLE':'TOKEN_REQUEST');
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
  if(uid()===who)walletCache={who,balances,owned:validOwned(data.owned??data.shopOwned),gemSpent:validCount(data.gemSpent)?data.gemSpent:0,at:clock()};
  return balances;
 });const entry={who,job};walletPending=entry;
 try{return await job;}finally{if(walletPending===entry)walletPending=null;}
}
async function owned(){
 if(mirror)return [...demoOwned];
 if(!endpoint()||!uid())return [];
 const who=uid();await wallet(walletCache?.who===who&&!Array.isArray(walletCache.owned));
 return uid()===who&&walletCache?.who===who?[...(walletCache.owned||[])]:[];
}
async function gemSpent(){
 if(mirror)return demoGemSpent;
 if(!endpoint()||!uid())return 0;
 const who=uid();await wallet(walletCache?.who===who&&!validCount(walletCache.gemSpent));
 return uid()===who&&walletCache?.who===who?walletCache.gemSpent||0:0;
}
let buying=false;
async function buy(id,shown){
 const item=itemFor(id);if(!item||item.source==='achievement'||buying||!Number.isSafeInteger(shown)||shown<1)throw Error('TOKEN_BUY');
 if(mirror){
  if(demoOwned.has(id))return 'owned';
  if(item.currency==='gems'){
   if(demoGemBalance()<shown)return 'insufficient';
   demoGemSpent+=shown;
  }else{
   if((demoBalances[item.currency]||0)<shown)return 'insufficient';
   demoBalances[item.currency]-=shown;
  }
  demoOwned.add(id);saveSample();announce();
  window.dispatchEvent(new Event('opbr:gems-changed'));
  return 'purchased';
 }
 if(!endpoint()||!uid())throw Error('TOKEN_AUTH');
 buying=true;
 try{
  const who=uid(),result=await request('/buy',{itemId:id,expectedPrice:shown});
  if(result?.status==='price_changed'&&result.itemId===id&&result.currency===item.currency)return 'price_changed';
  if(!['purchased','owned','insufficient'].includes(result.status)||result.itemId!==id)throw Error('TOKEN_BUY');
  walletCache={who,balances:normalize(result.balances),owned:validOwned(result.owned??result.shopOwned),gemSpent:validCount(result.gemSpent)?result.gemSpent:0,at:clock()};
  announce();window.dispatchEvent(new Event('opbr:gems-changed'));return result.status;
 }finally{buying=false;}
}
function productName(item){return tr(item.ru,item.en);}
const ruUnits=new Intl.PluralRules('ru');
function priceUnit(currency,count){
 const form=ruUnits.select(count);
 if(currency==='gems')return tr(form==='one'?'гем':form==='few'?'гема':'гемов',count===1?'gem':'gems');
 return tr(form==='one'?'токен':form==='few'?'токена':'токенов',count===1?'token':'tokens');
}
const resolvedPrice=item=>globalThis.OPBRShopPrices?.current(item)||{base:item.price,sale:0,effective:item.price};
function paintPrice(node,item,price){
 const symbol=item.currency==='gems'?el('img',''):image(item.currency);
 if(item.currency==='gems'){symbol.src='assets/shop/gem.png';symbol.alt='';}
 const old=price.sale?el('del','opbr-market-old-price',String(price.base)):null;
 node.dataset.sale=String(Boolean(old));
 node.setAttribute('aria-label',old?tr('Обычная цена: ','Regular price: ')+price.base+'. '+tr('Со скидкой: ','Sale price: ')+price.effective+' '+priceUnit(item.currency,price.effective):
  tr('Цена: ','Price: ')+price.effective+' '+priceUnit(item.currency,price.effective));
 node.replaceChildren(symbol,...(old?[old]:[]),el('b','',String(price.effective)),el('span','',priceUnit(item.currency,price.effective)));
}
let repaintLiveShopPrices=null;
window.addEventListener('opbr:shop-price-expiry',()=>repaintLiveShopPrices?.());
const saleDates={
 ru:new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Kyiv',day:'numeric',month:'long',year:'numeric'}),
 en:new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',day:'numeric',month:'long',year:'numeric'})
};
function saleDate(price){
 if(!price.sale||!price.ends)return '';
 const date=saleDates[globalThis.OPBRLang?.english?'en':'ru'].format(price.ends-1);
 return tr('До ','Through ')+date+tr(' включительно (Киев)',' (Kyiv time)');
}
function saleTiming(){
 const box=el('div','opbr-market-sale-timing'),date=el('time','opbr-market-sale-end'),remaining=el('span','opbr-market-sale-remaining');
 remaining.setAttribute('role','timer');remaining.setAttribute('aria-live','off');
 box.hidden=true;box.append(date,remaining);return {box,date,remaining};
}
function paintSaleTiming({box,date,remaining},price,now=Date.now()){
 const delta=price.ends-now,when=delta>0?saleDate(price):'';
 box.hidden=!when;
 if(!when){date.textContent='';date.removeAttribute('datetime');remaining.textContent='';return Infinity;}
 date.dateTime=new Date(price.ends).toISOString();
 if(date.textContent!==when)date.textContent=when;
 const minutes=Math.floor(delta/60000),h=Math.floor(minutes/60),m=minutes%60;
 const time=minutes<1?tr('меньше минуты','less than a minute'):(h?h+' '+tr('ч','h')+' ':'')+m+' '+tr('мин','min');
 const label=tr('Осталось: ','Time left: ')+time;
 if(remaining.textContent!==label)remaining.textContent=label;
 return minutes<1?delta:(delta%60000)+1;
}
function paintSale(flag,price){
 flag.hidden=!price.sale;flag.title=saleDate(price);
 if(price.sale){
  const pct=Math.floor((price.base-price.sale)*100/price.base);
  flag.textContent=tr('Скидка','Sale')+(pct?' −'+pct+'%':'');
 }
}
function effectPreview(item,thumb=false){
 const canvas=el('div',thumb?'opbr-market-effect-art':'opbr-market-effect-demo');
 canvas.dataset.coverFxPreview=item.id;canvas.setAttribute('aria-hidden','true');
 const fx=globalThis.OPBRCoverFX?.layers(item.id);
 if(fx)canvas.innerHTML=String(fx.back||'')+String(fx.front||'');
 const context=el('div','opbr-market-effect-card-context'),name=el('span');
 name.append(el('small','',tr('Карточка игрока','Player profile')),el('strong','',tr('Игрок OPBRBase','OPBRBase player')));
 context.append(el('i'),name);canvas.append(context);
 return canvas;
}
const catalogGroups=[['background','Обложки','Covers'],['effect','Эффекты','Effects'],['avatar-frame','Рамки аватара','Avatar frames'],['site-design','Оформление сайта','Site designs']];
const catalogGroup=item=>['effect','avatar-frame','site-design'].includes(item.kind)?item.kind:'background';
const rarityText={common:'Common',rare:'Rare',epic:'Epic',legendary:'Legendary',arcane:'Arcane'};
const visualStyle=item=>item.kind==='avatar-frame'||item.kind==='site-design';
function stylePreview(item,thumb=false){
 const view=el('div','opbr-market-look'+(thumb?' is-thumb':''));view.dataset.look=item.style;view.dataset.lookKind=item.kind;view.setAttribute('aria-hidden','true');
 if(/^winter-(alpine|aurora|harbor|garden)$/.test(item.style)&&item.asset){
  const img=el('img','opbr-market-winter-thumb');img.src=item.asset;img.alt='';img.loading='lazy';img.decoding='async';view.append(img);
 }else if(item.kind==='avatar-frame'){
  const portrait=el('span','opbr-market-look-ring');portrait.append(el('span','', 'OP'));view.append(portrait);
 }else{
  const panel=el('span','opbr-market-look-page');const bar=el('strong','', 'OPBRBase');const tiles=el('span','opbr-market-look-tiles');tiles.append(el('i'),el('i'),el('i'));panel.append(bar,tiles);view.append(panel);
 }
 return view;
}
const previews=new WeakMap();
function openRichPreview(item,dialog){
 const theme=item.kind==='site-design';
 const root=el('div',theme?'opbr-market-theme-host':'opbr-market-profile-host');
 root.dataset.storefrontPreview=item.id;
 const teardown=new AbortController();
 let observe;
 const clean=()=>{
  teardown.abort();observe?.disconnect();
  if(!theme)globalThis.OPBRPlayer?.disposeStorefrontPreview?.(root);
  root.replaceChildren();
 };
 previews.set(dialog,clean);
 const page=dialog.closest('#page');
 if(page&&typeof MutationObserver==='function'){
  observe=new MutationObserver(()=>{if(!dialog.isConnected){clean();previews.delete(dialog);}});
  observe.observe(page,{childList:true});
 }
 if(theme){
  const themeFor=Object.freeze({'site-copper-forge':'copper','site-silver-mist':'silver','site-gold-vault':'gold','site-amethyst-prism':'diamond','site-lavender-snow':'lavender-snow','site-winter-alpine':'winter-alpine','site-winter-aurora':'winter-aurora','site-winter-harbor':'winter-harbor','site-winter-garden':'winter-garden'});
  const home=globalThis.OPBRHomeView;
  const snapshot=Object.hasOwn(themeFor,item.id)?home?.themeSnapshot?.(themeFor[item.id]):'';
  const itemUpdate=home?.latestSnapshot?.();
  const frame=el('iframe','opbr-market-theme-frame');frame.title=tr('Предпросмотр оформления: ','Theme preview: ')+productName(item);
  frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';
  frame.srcdoc=snapshot||'<!doctype html><p>'+tr('Предпросмотр оформления недоступен.','Theme preview unavailable.')+'</p>';
  frame.addEventListener('load',()=>{
   void Promise.resolve(itemUpdate).then(item=>{if(!teardown.signal.aborted&&frame.isConnected)frame.contentWindow?.postMessage({type:'opbr:theme-public-release',item},'*');});
  },{once:true,signal:teardown.signal});
  window.addEventListener('message',event=>{
   if(event.origin==='null'&&event.source===frame.contentWindow&&event.data?.type==='opbr:theme-preview-close'&&dialog.open)dialog.close();
  },{signal:teardown.signal});
  root.append(frame);
 }
 return {root,load(){
  if(theme)return;
  const fallback=()=>{
   if(teardown.signal.aborted||!root.isConnected)return;
   globalThis.OPBRPlayer?.disposeStorefrontPreview?.(root);
   const status=el('p','opbr-market-preview-info',tr('Предпросмотр в профиле недоступен.','Profile preview is unavailable.'));
   const art=visualStyle(item)?stylePreview(item):item.kind==='effect'?effectPreview(item):el('img','opbr-market-full-media');
   if(item.kind==='photo'){art.src=item.asset;art.alt=productName(item);if(item.position)art.style.objectPosition=item.position;}
   root.replaceChildren(status,art);
  };
  const loader=el('p','opbr-market-preview-info',tr('Загрузка предпросмотра профиля…','Loading profile preview…'));loader.setAttribute('role','status');root.append(loader);
  Promise.resolve().then(()=>teardown.signal.aborted?false:globalThis.OPBRPlayer?.storefrontPreview?.(root,item))
   .then(ok=>{if(!ok)fallback();else loader.remove();},fallback);
 }};
}
function productPreview(item,dialog,opener){
 previews.get(dialog)?.();previews.delete(dialog);
 const rich=item.kind==='site-design'||item.kind==='avatar-frame'||item.kind==='effect'||item.kind==='photo'?openRichPreview(item,dialog):null;
 let motion=null;
 const media=rich?.root||(item.kind==='animated'?el('video','opbr-market-full-media'):el('img','opbr-market-full-media'));
 if(item.kind==='animated'){
  media.poster=item.asset;media.playsInline=true;media.defaultMuted=media.muted=true;media.loop=true;media.controls=true;media.preload='metadata';
  motion=el('button','chip opbr-market-play',tr('Смотреть анимацию','Play animation'));motion.type='button';
  const sync=()=>{motion.textContent=media.paused?tr('Смотреть анимацию','Play animation'):tr('Пауза','Pause');};
  media.addEventListener('play',sync);media.addEventListener('pause',sync);
  motion.onclick=()=>{if(media.paused)void media.play().catch(sync);else media.pause();};
  for(const [ext,type] of [['webm','video/webm'],['mp4','video/mp4']]){
   const src=document.createElement('source');src.src=item.videoBase+'.'+ext;src.type=type;media.append(src);
  }
 }else if(!rich){media.src=item.asset;media.alt=productName(item);media.decoding='async';}
 if(item.position)media.style.objectPosition=item.position;
 const close=el('button','chip',tr('Закрыть','Close'));close.type='button';close.autofocus=true;close.onclick=()=>dialog.close();
 const title=el('h3','',productName(item));title.id='opbr-market-preview-title';
 dialog.setAttribute('aria-labelledby',title.id);
 const head=el('header','opbr-market-dialog-head');head.append(title,close);const summary=el('div','opbr-market-preview-price'),cost=el('span','opbr-market-price'),tag=el('span','opbr-market-sale-badge'),timing=saleTiming();
 dialog.opbrPreviewPrice=()=>{
  const active=resolvedPrice(item);
  paintPrice(cost,item,active);paintSale(tag,active);
 };
 dialog.opbrPreviewTiming=now=>paintSaleTiming(timing,resolvedPrice(item),now);
 dialog.opbrPreviewPrice();dialog.opbrPreviewTiming(Date.now());summary.append(cost,tag,timing.box);dialog.replaceChildren(head,summary,media);if(motion)dialog.append(motion);if(!dialog.open)dialog.showModal();
 dialog.opbrPreviewOpener=opener;rich?.load();
 if(motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)void media.play().catch(()=>{});
}

const arrivalSkus=Object.freeze([
 'pixel-gift-square','site-winter-aurora','pixel-pumpkin-harvest','pixel-beach',
 'site-winter-alpine','pixel-frozen-rink','site-winter-harbor','pixel-lantern-woods',
 'site-winter-garden','pixel-polar-express','pixel-mansion-courtyard','pixel-ghost-galleon','pixel-witchwood-trail'
]);
function newArrivals(root){
 const catalog=new Map(items().map(item=>[item.id,item]));
 const cards=arrivalSkus.map(id=>catalog.get(id)).filter(Boolean);
 if(!cards.length)return;
 const section=el('section','opbr-new-arrivals');section.dataset.noL10n='';
 section.setAttribute('aria-labelledby','opbr-new-arrivals-title');
 const head=el('div','opbr-new-arrivals-head');
 const heading=el('h2','',tr('Новинки','New arrivals'));heading.id='opbr-new-arrivals-title';
 const controls=el('div','opbr-new-arrivals-controls');
 const strip=el('ul','opbr-new-arrivals-strip');strip.id='opbr-new-arrivals-strip';
 const modal=el('dialog','opbr-market-dialog');
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  previews.get(modal)?.();previews.delete(modal);
  modal.replaceChildren();
  if(modal.opbrPreviewOpener?.isConnected)modal.opbrPreviewOpener.focus({preventScroll:true});
  modal.opbrPreviewOpener=null;modal.opbrPreviewPrice=null;modal.opbrPreviewTiming=null;
 });
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
 const step=(direction,label,glyph)=>{
  const button=el('button','chip',glyph);button.type='button';
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-controls',strip.id);
  button.onclick=()=>strip.scrollBy({left:direction*Math.max(132,strip.clientWidth*.78),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  controls.append(button);return button;
 };
 const back=step(-1,tr('Предыдущие новинки','Previous arrivals'),'‹');
 const forward=step(1,tr('Следующие новинки','Next arrivals'),'›');
 back.disabled=true;
 const setControls=()=>{
  back.disabled=strip.scrollLeft<=2;
  forward.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
 };
 strip.addEventListener('scroll',setControls,{passive:true});
 for(const item of cards){
  const card=el('li','opbr-new-arrival');card.dataset.newArrival=item.id;
  const preview=el('button','opbr-new-arrival-button');preview.type='button';preview.setAttribute('aria-haspopup','dialog');
  const figure=el('span','opbr-new-arrival-figure');
  if(item.asset){
   const art=el('img');art.alt='';art.src=item.asset;art.loading='lazy';art.decoding='async';art.width=210;art.height=100;
   if(item.position)art.style.objectPosition=item.position;
   figure.append(art);
  }else if(visualStyle(item))figure.append(stylePreview(item,true));
  const accent=el('span','opbr-new-arrival-kind',item.kind==='site-design'?tr('Стиль сайта','Site theme'):tr('Анимированный фон','Animated cover'));
  preview.append(figure,el('strong','opbr-new-arrival-name',productName(item)),accent);
  preview.onclick=()=>{
   productPreview(item,modal,preview);
   const target=el('a','chip opbr-new-arrival-link',tr('Перейти к товару','View in shop'));
   const category=item.currency==='gems'?'gems':'tokens/'+encodeURIComponent(item.currency);
   target.href='#shop/'+category+'?item='+encodeURIComponent(item.id);
   target.onclick=()=>modal.close();
   modal.querySelector('.opbr-market-preview-price')?.append(target);
  };
  card.append(preview);strip.append(card);
 }
 head.append(heading,controls);section.append(head,strip,modal);root.append(section);
 requestAnimationFrame(setControls);
}
function products(root,currency,requestedItem){
 const order=globalThis.OPBRTokenCosmetics?.rank;
 const cards=saleItems(currency).sort((a,b)=>order?order(a.rarity)-order(b.rarity):0);if(!cards.length)return false;
 const region=el('section','opbr-market');region.dataset.noL10n='';
 const groupNav=el('nav','opbr-market-group-nav'),grids=new Map(),sections=[];
 groupNav.setAttribute('aria-label',tr('Разделы каталога','Catalog sections'));
 for(const [key,ru,en] of catalogGroups){
  if(!cards.some(row=>catalogGroup(row)===key))continue;
  const section=el('section','opbr-market-section');section.dataset.marketGroup=key;
  const heading=el('h3','opbr-market-group-title',tr(ru,en));heading.tabIndex=-1;
  const grid=el('div','opbr-market-grid');section.append(heading,grid);grids.set(key,grid);sections.push(section);
  const jump=el('button','chip',tr(ru,en));jump.type='button';jump.dataset.marketJump=key;
  jump.onclick=()=>{heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});};groupNav.append(jump);
 }
 const status=el('p','opbr-market-status');
 status.setAttribute('role','status');status.hidden=true;
 const modal=el('dialog','opbr-market-dialog');
 modal.addEventListener('close',()=>{if(modal.open)return;previews.get(modal)?.();previews.delete(modal);modal.replaceChildren();if(modal.opbrPreviewOpener?.isConnected)modal.opbrPreviewOpener.focus({preventScroll:true});modal.opbrPreviewOpener=null;modal.opbrPreviewPrice=null;});
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
 if(mirror&&!showcase){
  const info=el('p','opbr-market-note',demoMode?tr('Тестовые покупки: валюту на основном сайте не списываем.','Demo purchases: nothing is charged to your real account.'):tr('Тестовые покупки не затрагивают основной сайт.','Demo purchases do not affect the live site.'));
  region.append(info);
  if((demoSeeds[currency]||0)<sampleTotal(currency)){
   const demoLink=el('a','chip opbr-market-demo',tr('Попробовать покупку','Try a purchase'));
   demoLink.href=currency==='gems'?'?shopDemo=gems#shop/gems':'?shopDemo='+currency+'#shop/tokens/'+currency;
   region.append(demoLink);
  }
 }
 if(!mirror&&!endpoint())region.append(el('p','opbr-market-note',tr('Покупки пока не запущены. Фоны можно посмотреть.','Purchases aren’t live yet. You can preview the backgrounds.')));
 if(sections.length>1)region.append(groupNav);
 region.append(...sections,status,modal);root.append(region);
 const actions=new Map();let refreshID=0,waiting=false,priceLoading=Boolean(globalThis.OPBRShopPrices),priceUnavailable=false;
 const openPrices=globalThis.OPBRShopPrices?.editor(region,paintCardPrices);
 let priceActor;
 function priceActorKey(){return globalThis.OPBRVisitorView?.enabled()?'':uid();}
 function refreshPriceOwner(){
  if(!openPrices)return;
  const ownerID=priceActorKey();if(ownerID===priceActor)return;
  priceActor=ownerID;
  region.querySelectorAll('.opbr-market-price-edit').forEach(node=>node.remove());
  const editDialog=region.querySelector('.opbr-shop-price-dialog');if(editDialog?.open)editDialog.close();
  if(!ownerID)return;
  void globalThis.OPBRShopPrices.owner().then(ok=>{
   if(!ok||!region.isConnected||priceActorKey()!==ownerID)return;
   for(const row of actions.values()){
    const edit=el('button','chip opbr-market-price-edit',tr('Изменить цену','Edit price'));edit.type='button';
    edit.setAttribute('aria-label',tr('Изменить цену: ','Edit price: ')+productName(row.item));
    edit.onclick=()=>void globalThis.OPBRShopPrices.owner().then(allowed=>{if(allowed&&region.isConnected&&priceActorKey()===ownerID)openPrices(row.item,edit);});
    row.article.querySelector('.opbr-market-body').append(edit);
   }
  });
 }
 function setStatus(text){status.hidden=!text;status.textContent=text;}
 let clockTimer=0;
 function updateSaleClocks(){
  clearTimeout(clockTimer);clockTimer=0;
  if(!region.isConnected)return;
  const now=Date.now();
  let next=modal.open?modal.opbrPreviewTiming?.(now)??Infinity:Infinity;
  for(const row of actions.values())next=Math.min(next,paintSaleTiming(row.timing,resolvedPrice(row.item),now));
  if(!document.hidden&&Number.isFinite(next))clockTimer=setTimeout(updateSaleClocks,next);
 }
 function paintCardPrices(){
  for(const row of actions.values()){const p=resolvedPrice(row.item);row.shown=p.effective;paintPrice(row.price,row.item,p);paintSale(row.saleTag,p);}
  if(modal.open)modal.opbrPreviewPrice?.();
  updateSaleClocks();
 }
 repaintLiveShopPrices=()=>{if(region.isConnected)paintCardPrices();else repaintLiveShopPrices=null;};
 async function loadPrices(force=false){
  if(!globalThis.OPBRShopPrices)return;
  priceLoading=true;void refresh();
  priceUnavailable=!await globalThis.OPBRShopPrices.load(force);priceLoading=false;
  if(region.isConnected){paintCardPrices();void refresh();if(priceUnavailable&&!force)setStatus(tr('Не удалось обновить цены. Магазин покажет последние известные цены.','Could not refresh prices. The shop is showing the last known prices.'));}
 }
 for(const item of cards){
  const article=el('article','opbr-market-card');article.dataset.cosmetic=item.id;article.dataset.rarity=item.rarity;
  const thumb=el('button','opbr-market-preview');thumb.type='button';
  thumb.setAttribute('aria-label',(item.kind==='animated'?tr('Смотреть анимацию: ','Play animation: '):tr('Посмотреть: ','Preview: '))+productName(item));
  article.dataset.cosmeticKind=item.kind;
  const pic=visualStyle(item)?stylePreview(item,true):item.kind==='effect'?effectPreview(item,true):el('img','');
  if(item.kind!=='effect'&&!visualStyle(item)){pic.loading='lazy';pic.decoding='async';pic.width=420;pic.height=220;pic.alt='';pic.src=item.asset;pic.style.objectPosition=item.position;}
  const badge=el('span','opbr-market-rarity',rarityText[item.rarity]||'Common');
  const saleTag=el('span','opbr-market-sale-badge');saleTag.hidden=true;
  thumb.append(pic,badge,saleTag);
  if(['animated','effect'].includes(item.kind)){
   const action=el('span','opbr-market-motion',item.kind==='animated'?tr('▶ Анимация','▶ Animation'):'▶');action.setAttribute('aria-hidden','true');thumb.append(action);
  }
  thumb.onclick=()=>{productPreview(item,modal,thumb);updateSaleClocks();};
  const body=el('div','opbr-market-body');body.append(el('h3','',productName(item)));
  const price=el('span','opbr-market-price');
  const initialPrice=resolvedPrice(item),timing=saleTiming();paintPrice(price,item,initialPrice);paintSale(saleTag,initialPrice);
  const feedback=el('p','opbr-market-price-feedback');feedback.hidden=true;feedback.setAttribute('role','status');
  const tell=text=>{feedback.hidden=!text;feedback.textContent=text;};
  const footer=el('div','opbr-market-card-actions');
  const button=el('button','chip opbr-market-buy',tr('Купить','Buy'));button.type='button';button.dataset.buyCosmetic=item.id;
  let equip=el('a','chip opbr-market-equip',tr('В профиль','Open profile'));equip.href=item.kind==='effect'?'#player/effects':'#player/edit';equip.hidden=true;
  if(item.kind==='site-design'){const apply=el('button','chip opbr-market-equip',tr('Применить','Apply'));apply.type='button';apply.dataset.shopSiteTheme=item.id;apply.hidden=true;equip=apply;}
  button.onclick=async()=>{
   if(waiting||priceLoading)return;
   const shown=actions.get(item.id)?.shown;
   tell('');waiting=true;actions.forEach(row=>{row.button.disabled=true;});
   try{
    const result=await buy(item.id,shown);
    if(!region.isConnected)return;
    if(result==='price_changed'){
     await loadPrices(true);if(!region.isConnected)return;
     tell(priceUnavailable?tr('Не удалось обновить цену. Обнови страницу перед покупкой.','Could not refresh the price. Reload the page before buying.'):tr('Цена изменилась. Проверь новую цену и нажми «Купить» снова.','The price changed. Review the new price and choose Buy again.'));
     return;
    }
    setStatus(result==='insufficient'?(currency==='gems'?tr('Не хватает гемов.','Not enough gems.'):tr('Не хватает токенов этого раздела.','Not enough tokens for this category.')):(item.kind==='effect'?tr('Эффект доступен в профиле: ','Effect unlocked in your profile: '):item.kind==='site-design'?tr('Оформление куплено: ','Site design unlocked: '):item.kind==='avatar-frame'?tr('Рамка доступна в профиле: ','Avatar frame unlocked: '):tr('Фон доступен в профиле: ','Background unlocked in your profile: '))+productName(item));
   }catch(e){if(region.isConnected)tell(e.message==='PRICE_UNAVAILABLE'?tr('Проверка цены временно недоступна. Попробуй позже.','Pricing is temporarily unavailable. Try again later.'):tr('Не удалось купить фон. Попробуй ещё раз.','Purchase failed. Please try again.'));}
   finally{waiting=false;if(region.isConnected)void refresh();}
  };
  footer.append(price,button,equip);body.append(footer,timing.box,feedback);article.append(thumb,body);grids.get(catalogGroup(item)).append(article);
  actions.set(item.id,{button,equip,article,item,price,saleTag,timing,shown:initialPrice.effective});
 }
 async function refresh(){
  refreshPriceOwner();
  const id=++refreshID;const purchasable=mirror||Boolean(endpoint()&&uid());
  let inventory=[];
  try{if(purchasable)inventory=await owned();}catch{}
  if(id!==refreshID||!region.isConnected)return;
  for(const [sku,row] of actions){
   const have=inventory.includes(sku);row.article.dataset.owned=String(have);
   row.equip.hidden=!have;row.button.hidden=have;
   row.button.disabled=!purchasable||waiting||priceLoading;
   row.button.textContent=priceLoading?tr('Загрузка цены…','Loading price…'):purchasable?tr('Купить','Buy'):tr('Закрыто','Not available');
  }
 }
 const target=actions.get(requestedItem)?.article;
 if(target){
  target.dataset.shopTarget='';target.tabIndex=-1;
  const requestedHash=location.hash;
  requestAnimationFrame(()=>{
   if(!target.isConnected||location.hash!==requestedHash)return;
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  });
 }
 root.opbrMarketRefresh=refresh;
 if(openPrices)void loadPrices();
 void refresh();return true;
}
function panel(root,key,item){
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
 root.replaceChildren(heading);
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
 for(const [id] of examples){
  const card=el('article','opbr-token-card');
  const a=el('a','opbr-token-category');
  a.href='#shop/tokens/'+id;a.append(image(id),el('span','',label(id)));
  if(id===selected)a.setAttribute('aria-current','page');
  card.append(a);grid.append(card);
 }
 if(selected){
  const shop=el('section','opbr-token-items');
  shop.append(el('h3','',tr('Товары категории','Category items')));root.append(shop);
  if(!products(shop,selected,item)){
   const placeholder=el('div','opbr-token-store-empty');
   const icon=image(selected);icon.alt='';icon.setAttribute('aria-hidden','true');
   placeholder.append(icon,el('p','',tr('Ожидаем пополнения','More items coming soon')));shop.append(placeholder);
  }
  else root.opbrMarketRefresh=shop.opbrMarketRefresh;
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
 const previous=demoTrials.get(id);
 if(previous&&stamp(previous.retryAt)>clock())return previous;
 const test=isDemoExample(id),retryAt=clock()+cooldownWindow;
 const found=(test||Math.random()<0.05)?{status:'found',characterId:id,token:test?demoTokens[id]:pick(eligible),placement:test?'skills':pick(spots),expiresAt:retryAt,retryAt}:null;
 const trial=found||{status:'miss',retryAt};demoTrials.set(id,trial);saveSample();return trial;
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
 if(!root?.isConnected)return;
 id=String(id);if(!/^\d{1,10}$/.test(id))return;
 profileBadge(root,id);
 if(root.dataset.opbrTokenMounted==='true'||(!mirror&&(!uid()||!endpoint())))return;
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
    if(mirror){demoTrials.set(id,{status:'claimed',retryAt:stamp(r.retryAt)||clock()+cooldownWindow});demoBalances[r.token]=(demoBalances[r.token]||0)+1;saveSample();}
    else{
     const result=await request('/claim',{characterId:id,placement:r.placement,challenge:r.challenge});
     if(result.status!=='claimed'||result.token!==r.token)throw Error('TOKEN_CLAIM');
     storePending(identity,id);
     liveTrials.set(cacheKey,{status:'claimed',retryAt:stamp(r.retryAt)||stamp(r.expiresAt)||clock()+cooldownWindow});
     const old=walletCache?.who===identity?walletCache:null;
     walletCache=result.balances?{who:identity,balances:normalize(result.balances),owned:result.owned||result.shopOwned?validOwned(result.owned??result.shopOwned):old?.owned,gemSpent:validCount(result.gemSpent)?result.gemSpent:old?.gemSpent,at:clock()}:null;
    }
    button.remove();
    if(root.isConnected)showFound(r.token);
    announce();
   }catch{if(button.isConnected){button.disabled=false;button.setAttribute('aria-label',tr('Не удалось подобрать. Попробуй снова.','Could not collect. Try again.'));}}
  };
 }
 if(mirror&&Object.hasOwn(demoTokens,id)&&new URLSearchParams(location.search).get('tokenHiddenDemo')==='1'){
  const until=clock()+cooldownWindow;
  const trial={status:'found',characterId:id,token:demoTokens[id],placement:'skills',expiresAt:until,retryAt:until};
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
  if(!control||!root.contains(control)||control.closest('.opbr-token-eligibility,.opbr-hidden-token,form,[data-character-reviews],[data-player-medal-sets],[data-community-support]'))return;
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
   if(!r||(Number.isFinite(stamp(r.retryAt))&&clock()>=stamp(r.retryAt))){
    r=mirror?demoStart(id,list):await request('/start',{characterId:id});
    if(!mirror){
     if(r.status==='found')storePending(identity,id,stamp(r.expiresAt));
     const next=stamp(r.retryAt)||stamp(r.expiresAt);
     r.retryAt=next||clock()+(r.status==='cooldown'?90000:cooldownWindow);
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
 if(used()?.status==='found'||(!mirror&&hasPending(identity,id))){
  pending=true;
  void (async()=>{
   try{
    const roster=await getRoster(),list=roster?.[id]||[];
    if(!root.isConnected||!list.length||(!mirror&&uid()!==identity))return;
    let r=used();
    if(!r&&!mirror){
     r=await request('/restore?characterId='+encodeURIComponent(id));
     if(validFound(r,id,list)){
      r.retryAt=stamp(r.expiresAt);liveTrials.set(cacheKey,r);
     }else storePending(identity,id);
    }
    if(validFound(r,id,list)){
     done=true;root.removeEventListener('click',click);show(r);
    }
   }catch{}finally{pending=false;}
  })();
 }
}
function refreshOpenWallet(){
 const panel=document.querySelector('[data-shop-panel]');panel?.opbrTokenWallet?.();panel?.opbrMarketRefresh?.();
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
readSample();
globalThis.OPBRTokens=Object.freeze({panel,products,newArrivals,owned,gemSpent,demoGemBalance,demo:mirror,mountProfile,catalogBadges,clearFind,icon:()=>image('shop','opbr-shop-token-icon')});
})();