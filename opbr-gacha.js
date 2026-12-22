(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const key='opbr.gacha.mirror.v1',START=1500,PITY=80,MAX_HISTORY=160;
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const RARITIES=Object.freeze([
 {id:'common',label:'Common',odds:65,color:'#9bb6cb'},
 {id:'rare',label:'Rare',odds:20,color:'#4fcffb'},
 {id:'epic',label:'Epic',odds:10,color:'#bc92ff'},
 {id:'legendary',label:'Legendary',odds:4,color:'#f9cb63'},
 {id:'arcane',label:'Arcane',odds:1,color:'#ff8ee0'}
]);
const rarityMap=new Map(RARITIES.map((r,i)=>[r.id,{...r,rank:i}]));
const TOKENS=Object.freeze([
 ['halloween','Хеллоуин','Halloween'],['pirates','Пираты','Pirates'],['roger','Роджер','Roger'],['whitebeard','Белоус','Whitebeard'],
 ['egghead','Эггхед','Egghead'],['strawhat','Мугивары','Straw Hat'],['uta','Film RED','Film RED'],['redhair','Рыжеволосые','Red Hair'],
 ['marine','Дозор','Marine'],['blackbeard','Чёрная Борода','Blackbeard'],['cooks','Коки','Cooks'],['new-year','Новый год','New Year']
]);
const tokenMap=new Map(TOKENS.map(t=>[t[0],t]));
const COIN='assets/shop/gem.png';
const ITEMS=Object.freeze([
 {id:'gem5',rarity:'common',bp:1800,kind:'gem',qty:5},
 {id:'gem10',rarity:'common',bp:1400,kind:'gem',qty:10},
 {id:'gem15',rarity:'common',bp:800,kind:'gem',qty:15},
 {id:'token1',rarity:'common',bp:1200,kind:'token',qty:1},
 {id:'shards8',rarity:'common',bp:1000,kind:'shard',qty:8},
 {id:'night-deck',rarity:'common',bp:300,kind:'cosmetic',dupe:20,ru:'Ночная палуба',en:'Night Deck',art:'night-deck'},
 {id:'gem20',rarity:'rare',bp:500,kind:'gem',qty:20},
 {id:'gem30',rarity:'rare',bp:400,kind:'gem',qty:30},
 {id:'gem40',rarity:'rare',bp:300,kind:'gem',qty:40},
 {id:'token2',rarity:'rare',bp:300,kind:'token',qty:2},
 {id:'token3',rarity:'rare',bp:200,kind:'token',qty:3},
 {id:'copper-forge',rarity:'rare',bp:300,kind:'cosmetic',dupe:40,ru:'Медная ковка',en:'Copper Forge',art:'copper'},
 {id:'silver-mist',rarity:'epic',bp:600,kind:'cosmetic',dupe:100,ru:'Серебряный туман',en:'Silver Mist',art:'silver'},
 {id:'shards40',rarity:'epic',bp:400,kind:'shard',qty:40},
 {id:'gold-vault',rarity:'legendary',bp:400,kind:'cosmetic',dupe:200,ru:'Золотая сокровищница',en:'Gold Vault',art:'gold'},
 {id:'gunko',rarity:'arcane',bp:100,kind:'cosmetic',dupe:500,ru:'Гунко · 2.5D',en:'Gunko · 2.5D',art:'gunko'}
]);
const itemMap=new Map(ITEMS.map(i=>[i.id,i]));
const EXCHANGES=Object.freeze([
 {id:'night-deck',price:80,item:'night-deck'},
 {id:'copper-forge',price:150,item:'copper-forge'},
 {id:'silver-mist',price:360,item:'silver-mist'},
 {id:'gold-vault',price:750,item:'gold-vault'},
 {id:'gem25',price:50,kind:'gem',qty:25,rarity:'common'},
 {id:'token1x',price:15,kind:'token',qty:1,rarity:'common'}
]);
const exchangeMap=new Map(EXCHANGES.map(e=>[e.id,e]));
const PREVIEWS=Object.freeze({common:'gem10',rare:'copper-forge',epic:'silver-mist',legendary:'gold-vault',arcane:'gunko'});
const durations=Object.freeze({common:720,rare:1050,epic:1550,legendary:2050,arcane:2600});
const int=n=>Number.isSafeInteger(n)&&n>=0;
function secureRand(n){const x=new Uint32Array(1),bound=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(x);}while(x[0]>=bound);return x[0]%n;}
function fresh(gems=START){return {gems,shards:0,pity:0,draws:0,gunkoWins:0,owned:[],tokens:Object.fromEntries(TOKENS.map(t=>[t[0],0])),history:[],lastBatch:[]};}
function validResult(r){return r&&typeof r==='object'&&itemMap.has(r.id)&&int(r.no)&&r.no>0&&int(r.ts)&&r.ts<=8640000000000000&&typeof r.duplicate==='boolean'&&typeof r.guaranteed==='boolean'&&int(r.shardGain)&&(!r.token||tokenMap.has(r.token));}
function read(){
 const raw=localStorage.getItem(key);if(!raw)return fresh();
 const s=JSON.parse(raw);
 if(!s||!['gems','shards','pity','draws','gunkoWins'].every(k=>int(s[k]))||s.pity>=PITY||!Array.isArray(s.owned)||new Set(s.owned).size!==s.owned.length||!s.owned.every(x=>itemMap.get(x)?.kind==='cosmetic')||!s.tokens||!TOKENS.every(t=>int(s.tokens[t[0]]))||!Array.isArray(s.history)||s.history.length>MAX_HISTORY||!s.history.every(validResult)||!Array.isArray(s.lastBatch)||s.lastBatch.length>10||!s.lastBatch.every(validResult))throw Error('INVALID_STATE');
 return s;
}
function sample(roll){
 if(!Number.isInteger(roll)||roll<0||roll>=10000)throw Error('Invalid random draw');
 let at=0;for(const i of ITEMS){at+=i.bp;if(roll<at)return i;}throw Error('Invalid odds table');
}
function applyItem(s,i,rand=secureRand,guaranteed=false,now=Date.now()){
 const out={id:i.id,no:++s.draws,ts:now,duplicate:false,guaranteed,shardGain:0};
 if(i.id==='gunko'){s.pity=0;s.gunkoWins++;}else s.pity++;
 if(i.kind==='gem')s.gems+=i.qty;
 else if(i.kind==='shard'){s.shards+=i.qty;out.shardGain=i.qty;}
 else if(i.kind==='token'){const id=TOKENS[rand(TOKENS.length)]?.[0];if(!id)throw Error('Invalid token draw');s.tokens[id]+=i.qty;out.token=id;}
 else if(s.owned.includes(i.id)){s.shards+=i.dupe;out.duplicate=true;out.shardGain=i.dupe;}
 else s.owned.push(i.id);
 return out;
}
function pull(s,count,rand=secureRand,now=Date.now()){
 if(![1,10].includes(count))return {state:s,error:'INVALID'};
 const cost=count===1?50:450;if(s.gems<cost)return {state:s,error:'INSUFFICIENT_GEMS'};
 const draft=structuredClone(s),results=[];draft.gems-=cost;
 for(let n=0;n<count;n++){
  const guaranteed=draft.pity===PITY-1,i=guaranteed?itemMap.get('gunko'):sample(rand(10000));
  results.push(applyItem(draft,i,rand,guaranteed,now));
 }
 draft.lastBatch=results;draft.history=[...results.slice().reverse(),...draft.history].slice(0,MAX_HISTORY);
 return {state:draft,results,cost};
}
function exchange(s,id,rand=secureRand){
 const e=exchangeMap.get(id);if(!e)return {state:s,error:'INVALID'};
 if(e.item&&s.owned.includes(e.item))return {state:s,error:'OWNED'};
 if(s.shards<e.price)return {state:s,error:'INSUFFICIENT_SHARDS'};
 const draft=structuredClone(s);draft.shards-=e.price;
 let token=null;if(e.item)draft.owned.push(e.item);
 else if(e.kind==='gem')draft.gems+=e.qty;
 else{token=TOKENS[rand(TOKENS.length)]?.[0];if(!token)throw Error('Invalid token draw');draft.tokens[token]+=e.qty;}
 return {state:draft,exchange:e,token};
}
function refill(s){const next=structuredClone(s);next.gems+=START;return {state:next};}
async function transact(action,arg){
 if(!enabled)throw Error('MIRROR_ONLY');
 if(!navigator.locks)throw Error('LOCKS_UNAVAILABLE');
 return navigator.locks.request(key,()=>{
  const current=read(),out=action==='pull'?pull(current,arg):action==='exchange'?exchange(current,arg):action==='refill'?refill(current):{state:current,error:'INVALID'};
  if(!out.error)localStorage.setItem(key,JSON.stringify(out.state));return out;
 });
}
const fmt=n=>n.toLocaleString(tr('ru-RU','en-US'));
const gem=(cl='ga-icon')=>'<img class="'+cl+'" src="'+COIN+'" alt="">';
const shard=()=>'<span class="ga-shard-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="m24 2 15 9 3 19-18 16L6 30l3-19z" fill="#b27af6" stroke="#e2c5ff" stroke-width="2"/><path d="m24 2 8 14-8 30-8-30z" fill="#f5d8ff"/><path d="m9 11 7 5-10 14m33-19-7 5 10 14" fill="none" stroke="#7646bd" stroke-width="2"/></svg></span>';
function name(i,r){
 if(i.kind==='cosmetic')return tr(i.ru,i.en);
 if(i.kind==='gem')return tr('Гемы','Gems')+' ×'+i.qty;
 if(i.kind==='shard')return tr('Осколки','Shards')+' ×'+i.qty;
 const t=r?.token&&tokenMap.get(r.token);return (t?tr(t[1],t[2]):tr('Случайный токен','Random token'))+' ×'+i.qty;
}
function art(i,r={},animate=false){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(i.kind==='gem')return '<div class="ga-art ga-resource ga-gem-art">'+gem('ga-big-gem')+'<b>×'+i.qty+'</b></div>';
 if(i.kind==='shard')return '<div class="ga-art ga-resource ga-shard-art">'+shard()+'<b>×'+i.qty+'</b></div>';
 if(i.kind==='token'){const t=tokenMap.has(r.token)?r.token:'shop';return '<div class="ga-art ga-resource ga-token-art"><img src="assets/shop/tokens/'+t+'.png" alt=""><b>×'+i.qty+'</b></div>';}
 if(i.art==='gunko')return '<div class="ga-art ga-scene ga-gunko"><img class="ga-scene-poster" src="assets/profile/gunko-scene.webp" alt="">'+(animate&&!reduced?'<video class="ga-scene-video" poster="assets/profile/gunko-scene.webp" autoplay muted loop playsinline preload="metadata" aria-hidden="true"><source src="assets/profile/gunko-scene.webm" type="video/webm"><source src="assets/profile/gunko-scene.mp4" type="video/mp4"></video>':'')+'<img class="ga-character" src="assets/profile/gunko-close.png" alt="'+tr('Гунко','Gunko')+'"></div>';
 if(i.art==='night-deck')return '<div class="ga-art ga-scene ga-deck"><img class="ga-scene-poster" src="assets/profile/night-deck.webp" alt="">'+(animate&&!reduced?'<video class="ga-scene-video" poster="assets/profile/night-deck.webp" autoplay muted loop playsinline preload="metadata" aria-hidden="true"><source src="assets/profile/night-deck.webm" type="video/webm"><source src="assets/profile/night-deck.mp4" type="video/mp4"></video>':'')+'</div>';
 return '<div class="ga-art ga-material ga-material-'+i.art+'"><img src="assets/material-'+i.art+'.svg" alt=""><i></i><span class="ga-material-emblem"><img src="assets/opbr-flag.svg" alt=""></span></div>';
}
function badge(rarity){return '<span class="ga-rarity" data-rarity="'+rarity+'">'+rarityMap.get(rarity).label+'</span>';}
function resultCard(r,index){
 const i=itemMap.get(r.id);
 return '<article class="ga-result-card" data-rarity="'+i.rarity+'" data-ga-result="'+r.id+'"><div class="ga-result-top">'+badge(i.rarity)+'<small>#'+(index+1)+'</small></div>'+art(i,r)+'<h3>'+name(i,r)+'</h3>'+(r.guaranteed?'<span class="ga-guaranteed">'+tr('Гарантировано (80-я)','Guaranteed (80th)')+'</span>':'')+(r.duplicate?'<span class="ga-dupe">'+tr('Дубликат','Duplicate')+' · '+shard()+' +'+r.shardGain+'</span>':i.kind==='cosmetic'?'<span class="ga-unlock">'+tr('Новый предмет','New item')+'</span>':'')+'</article>';
}
function template(){
 return '<section class="ga" data-opbr-gacha data-no-l10n><header class="ga-hero"><div class="ga-hero-scene"><img src="assets/profile/gunko-scene.webp" alt=""></div><img class="ga-hero-character" src="assets/profile/gunko-close.png" alt="'+tr('Гунко','Gunko')+'"><div class="ga-hero-copy"><div class="ga-kicker">OPBRBASE / TREASURE SUMMON</div><div class="ga-featured">'+badge('arcane')+' <span>'+tr('ЛИМИТИРОВАННАЯ НАГРАДА','FEATURED REWARD')+'</span></div><h1>'+tr('Гача сокровищ','Treasure Gacha')+'</h1><p>'+tr('Испытай удачу и собери уникальные оформления профиля. Главный приз — живая карточка Гунко 2.5D.','Try your luck and collect exclusive profile cosmetics. The featured reward is Gunko’s living 2.5D card.')+'</p><div class="ga-hero-target"><strong>1%</strong> '+tr('шанс Гунко · гарантия на 80-й попытке','Gunko chance · guaranteed at 80 pulls')+'</div></div></header>'
 +'<div class="ga-demo"><b>TEST SERVER</b><span>'+tr('Тестовая гача. Баланс, предметы и награды не связаны с основным сайтом. Реальных платежей нет.','Demo gacha. Balance, inventory and rewards are separate from the live site. No real payments.')+'</span><button type="button" data-ga-refill>'+tr('+1500 тестовых гемов','+1500 demo gems')+'</button></div>'
 +'<div class="ga-wallet"><div><small>'+tr('Тестовые гемы','Demo gems')+'</small><b data-ga-gems>'+gem()+' —</b></div><div><small>'+tr('Осколки','Shards')+'</small><b data-ga-shards>'+shard()+' —</b></div><div><small>'+tr('До гарантии Гунко','Gunko pity')+'</small><b data-ga-pity>— / 80</b><span class="ga-meter"><i data-ga-meter></i></span></div></div>'
 +'<nav class="ga-nav" aria-label="'+tr('Разделы гачи','Gacha sections')+'">'+[['draw','Призыв','Summon'],['rates','Шансы','Odds'],['exchange','Обмен','Exchange'],['inventory','Коллекция','Collection'],['history','История','History']].map(([k,ru,en])=>'<button type="button" data-ga-tab="'+k+'" aria-pressed="'+(k==='draw')+'">'+tr(ru,en)+'</button>').join('')+'</nav><p class="ga-message" data-ga-message role="status" hidden></p>'
 +'<div data-ga-tabpage="draw"><div class="ga-draw-layout"><div class="ga-stage" data-ga-stage data-phase="idle" data-rarity="arcane"><div class="ga-portal"></div><div class="ga-stage-fx" aria-hidden="true"></div><div class="ga-stage-content" data-ga-stage-content></div><button class="ga-skip" type="button" data-ga-skip hidden>'+tr('Пропустить','Skip')+' →</button></div><aside class="ga-controls"><div><div class="ga-kicker">'+tr('СОКРОВИЩНИЦА','TREASURY')+'</div><h2>'+tr('Открыть награду','Open reward')+'</h2><p>'+tr('Одна попытка — 50 гемов. Десять попыток со скидкой 50 гемов.','One pull costs 50 gems. Ten pulls save 50 gems.')+'</p></div><button class="ga-pull ga-pull-single" type="button" data-ga-pull="1"><span>'+tr('Открыть ×1','Pull ×1')+'</span><b>'+gem()+' 50</b></button><button class="ga-pull ga-pull-ten" type="button" data-ga-pull="10"><span>'+tr('Открыть ×10','Pull ×10')+'<small>'+tr('Выгода 50 гемов','Save 50 gems')+'</small></span><b>'+gem()+' 450</b></button><div class="ga-pity-note" data-ga-pity-note></div><div class="ga-preview"><h3>'+tr('Предпросмотр эффектов','Preview effects')+'</h3><p>'+tr('Бесплатная анимация, без награды и изменения гарантии.','Free animations, no reward and no pity changes.')+'</p><div>'+RARITIES.map(r=>'<button type="button" data-ga-preview="'+r.id+'" data-rarity="'+r.id+'">'+r.label+'</button>').join('')+'</div></div></aside></div><div data-ga-results class="ga-results" hidden></div></div>'
 +'<div class="ga-panel" data-ga-tabpage="rates" data-ga-rates hidden></div><div class="ga-panel" data-ga-tabpage="exchange" data-ga-exchanges hidden></div><div class="ga-panel" data-ga-tabpage="inventory" data-ga-inventory hidden></div><div class="ga-panel" data-ga-tabpage="history" data-ga-history hidden></div></section>';
}
function rarityHeader(r){return '<div class="ga-odds-heading" data-rarity="'+r.id+'">'+badge(r.id)+'<b>'+r.odds.toFixed(0)+'%</b></div>';}
function rates(){
 return '<div class="ga-panel-title"><h2>'+tr('Точные шансы выпадения','Exact drop rates')+'</h2><p>'+tr('Шансы обычной попытки. На 80-й попытке без Гунко она гарантирована. После любой Гунко счётчик обнуляется.','Standard pull rates. Gunko is guaranteed on pull 80 without her. Any Gunko resets pity.')+'</p></div><div class="ga-odds-summary">'+RARITIES.map(r=>rarityHeader(r)).join('')+'</div><div class="ga-odds-grid">'+RARITIES.map(r=>'<section class="ga-odds-section" data-rarity="'+r.id+'">'+rarityHeader(r)+'<div>'+ITEMS.filter(i=>i.rarity===r.id).map(i=>'<div class="ga-odds-row"><span>'+name(i)+(i.kind==='cosmetic'?' <small>· '+tr('дубликат','duplicate')+' +'+i.dupe+' '+tr('осколков','shards')+'</small>':'')+'</span><b>'+(i.bp/100).toLocaleString(tr('ru-RU','en-US'),{maximumFractionDigits:2})+'%</b></div>').join('')+'</div></section>').join('')+'</div><details class="ga-token-odds"><summary>'+tr('Точные шансы каждого вида токена','Exact odds for each token type')+'</summary><div class="ga-token-odds-row ga-token-odds-head"><span>'+tr('Тип токена','Token type')+'</span><b>×1</b><b>×2</b><b>×3</b></div>'+TOKENS.map(t=>'<div class="ga-token-odds-row"><span><img src="assets/shop/tokens/'+t[0]+'.png" alt="">'+tr(t[1],t[2])+'</span><b>1%</b><b>0.25%</b><b>1/6%</b></div>').join('')+'<p class="ga-note">'+tr('1/6% = 0,1666…%. Это доли общих шансов 12%, 3% и 2%, а не дополнительные награды.','1/6% = 0.1666…%. These are subdivisions of the 12%, 3% and 2% rates, not extra prizes.')+'</p></details><p class="ga-note">'+tr('Сумма вероятностей: 100%. Токен выбирается равновероятно из 12 видов. Дубликаты оформлений автоматически превращаются в осколки.','Total probability: 100%. Token type is chosen uniformly from 12 types. Duplicate cosmetics automatically convert to shards.')+'</p><p class="ga-note">'+tr('Открытия ×10 считаются как 10 отдельных попыток. Гарантия срабатывает на нужной позиции внутри серии.','A ten-pull counts as 10 individual pulls. Pity triggers at the correct position within the batch.')+'</p>';
}
function exchanges(s){
 return '<div class="ga-panel-title"><h2>'+tr('Обмен осколков','Shard exchange')+'</h2><p>'+tr('Осколки из гачи и дубликатов можно обменять на нужные предметы. Гунко доступна только из призыва.','Exchange shards from pulls and duplicates for selected items. Gunko is summon-only.')+'</p></div><div class="ga-exchange-grid">'+EXCHANGES.map(e=>{const i=e.item?itemMap.get(e.item):e;const owned=e.item&&s.owned.includes(e.item);return '<article class="ga-result-card" data-rarity="'+i.rarity+'">'+badge(i.rarity)+art(i)+'<h3>'+name(i)+'</h3><button type="button" data-ga-exchange="'+e.id+'" '+(owned||s.shards<e.price?'disabled':'')+'>'+ (owned?tr('Уже получено','Owned'):shard()+' '+e.price+' · '+tr('Обменять','Exchange'))+'</button></article>';}).join('')+'</div>';
}
function inventory(s){
 return '<div class="ga-panel-title"><h2>'+tr('Моя коллекция','My collection')+'</h2><p>'+tr('Тестовые предметы хранятся только в этом браузере.','Demo items are stored in this browser only.')+'</p></div><h3>'+tr('Оформления профиля','Profile cosmetics')+' · '+s.owned.length+' / 5</h3><div class="ga-exchange-grid">'+ITEMS.filter(i=>i.kind==='cosmetic').map(i=>'<article class="ga-result-card '+(s.owned.includes(i.id)?'is-owned':'is-locked')+'" data-rarity="'+i.rarity+'">'+badge(i.rarity)+art(i)+'<h3>'+name(i)+'</h3><span class="'+(s.owned.includes(i.id)?'ga-unlock':'ga-locked')+'">'+(s.owned.includes(i.id)?tr('Получено','Owned'):tr('Не получено','Not owned'))+'</span></article>').join('')+'</div><h3>'+tr('Токены','Tokens')+'</h3><div class="ga-token-grid">'+TOKENS.map(t=>'<article><img src="assets/shop/tokens/'+t[0]+'.png" alt=""><span>'+tr(t[1],t[2])+'</span><b>'+fmt(s.tokens[t[0]])+'</b></article>').join('')+'</div>';
}
function history(s){
 const dt=n=>new Date(n).toLocaleString(tr('ru-RU','en-US'),{dateStyle:'short',timeStyle:'short'});
 return '<div class="ga-panel-title"><h2>'+tr('История призыва','Pull history')+'</h2><p>'+tr('Всего попыток: ','Total pulls: ')+fmt(s.draws)+' · '+tr('Гунко получена: ','Gunko obtained: ')+fmt(s.gunkoWins)+' · '+tr('Последние 160 наград','Last 160 rewards')+'</p></div>'+(s.history.length?'<div class="ga-history-list">'+s.history.map(r=>{const i=itemMap.get(r.id);return '<article data-rarity="'+i.rarity+'">'+art(i,r)+'<div>'+badge(i.rarity)+'<b>'+name(i,r)+'</b><small>'+dt(r.ts)+(r.duplicate?' · '+tr('дубликат','duplicate')+' +'+r.shardGain:'')+(r.guaranteed?' · '+tr('гарантия','guaranteed'):'')+'</small></div><strong>#'+r.no+'</strong></article>';}).join('')+'</div>':'<p class="ga-empty">'+tr('История пока пуста.','No pulls yet.')+'</p>');
}
function mount(root){
 const area=root?.matches?.('[data-opbr-gacha]')?root:root?.querySelector?.('[data-opbr-gacha]');
 if(!area||!enabled)return;
 root.opbrGachaDispose?.();
 const ac=new AbortController(),opts={signal:ac.signal},stage=area.querySelector('[data-ga-stage]'),content=area.querySelector('[data-ga-stage-content]'),fx=area.querySelector('.ga-stage-fx'),results=area.querySelector('[data-ga-results]'),skip=area.querySelector('[data-ga-skip]'),message=area.querySelector('[data-ga-message]');
 let s,tab='draw',busy=false,charging=false,disposed=false,timer=0,revealPlan=null;
 const cleanup=()=>{if(disposed)return;disposed=true;clearTimeout(timer);ac.abort();area.querySelectorAll('video').forEach(v=>v.pause());if(root.opbrGachaDispose===cleanup)delete root.opbrGachaDispose;};
 root.opbrGachaDispose=cleanup;
 const notice=(text,bad=false)=>{message.hidden=!text;message.textContent=text;message.classList.toggle('is-error',bad);};
 function idle(){
  stage.dataset.phase='idle';stage.dataset.rarity='arcane';fx.innerHTML='';
  content.innerHTML='<div class="ga-seal"><div class="ga-seal-core"><img src="assets/opbr-flag.svg" alt=""></div><div class="ga-seal-mark">OPBRBASE</div></div><div class="ga-idle-text"><b>'+tr('Сокровища ждут','Treasures await')+'</b><span>'+tr('Выбери 1 или 10 попыток','Choose 1 or 10 pulls')+'</span></div>';skip.hidden=true;
 }
 function showStats(){
  if(!s||disposed)return;
  area.querySelector('[data-ga-gems]').innerHTML=gem()+' '+fmt(s.gems);
  area.querySelector('[data-ga-shards]').innerHTML=shard()+' '+fmt(s.shards);
  area.querySelector('[data-ga-pity]').textContent=s.pity+' / '+PITY;
  area.querySelector('[data-ga-meter]').style.width=(s.pity/PITY*100)+'%';
  area.querySelector('[data-ga-pity-note]').textContent=s.pity===PITY-1?tr('Следующая попытка гарантированно даст Гунко!','Your next pull guarantees Gunko!'):tr('До гарантии: ','Until guarantee: ')+(PITY-s.pity)+' '+tr('попыток','pulls');
  area.querySelectorAll('[data-ga-pull]').forEach(b=>b.disabled=busy||charging||s.gems<(b.dataset.gaPull==='1'?50:450));
  area.querySelectorAll('[data-ga-refill],[data-ga-preview]').forEach(b=>b.disabled=busy||charging);
  if(tab==='exchange')area.querySelector('[data-ga-exchanges]').innerHTML=exchanges(s);
  if(tab==='inventory')area.querySelector('[data-ga-inventory]').innerHTML=inventory(s);
  if(tab==='history')area.querySelector('[data-ga-history]').innerHTML=history(s);
 }
 function showBatch(list){
  results.hidden=!list?.length;
  results.innerHTML=list?.length?'<div class="ga-results-head"><h2>'+tr('Последние полученные награды','Latest rewards obtained')+' · '+list.length+'</h2><span>'+tr('Тестовый баланс уже обновлён','Demo balance updated')+'</span></div><div class="ga-result-grid">'+list.map(resultCard).join('')+'</div>':'';
 }
 function particles(rarity){
  const count=rarity==='arcane'?30:rarity==='legendary'?24:rarity==='epic'?18:rarity==='rare'?12:7;
  return '<div class="ga-rays"></div><div class="ga-pulse"></div><div class="ga-rings"><i></i><i></i><i></i></div>'+Array.from({length:count},(_,i)=>'<i class="ga-particle" style="--angle:'+(i*360/count+11*Math.sin(i))+'deg;--dist:'+(95+(i%7)*17)+'px;--delay:'+((i%5)*.065)+'s;--size:'+(3+i%4)+'px"></i>').join('');
 }
 function reveal(){
  if(!revealPlan||disposed)return;
  clearTimeout(timer);const plan=revealPlan;revealPlan=null;charging=false;stage.dataset.phase='revealed';skip.hidden=true;
  const i=itemMap.get(plan.feature.id);
  content.innerHTML='<div class="ga-feature-card" data-rarity="'+i.rarity+'"><div class="ga-feature-top">'+badge(i.rarity)+(plan.preview?'<span class="ga-demo-tag">'+tr('ПРЕДПРОСМОТР','PREVIEW')+'</span>':plan.feature.guaranteed?'<span class="ga-guaranteed">'+tr('ГАРАНТИЯ','GUARANTEE')+'</span>':'')+'</div>'+art(i,plan.feature,true)+'<div class="ga-feature-name"><b>'+name(i,plan.feature)+'</b><span>'+ (plan.preview?tr('Ничего не начислено','No reward granted'):plan.feature.duplicate?tr('Дубликат: ','Duplicate: ')+plan.feature.shardGain+' '+tr('осколков','shards'):i.kind==='cosmetic'?tr('Новый предмет коллекции','New collection item'):tr('Награда получена','Reward obtained'))+'</span></div></div>';
  if(!plan.preview)showBatch(plan.list);
  showStats();
 }
 function animate(list,preview=false){
  const feature=list.reduce((best,r)=>rarityMap.get(itemMap.get(r.id).rarity).rank>rarityMap.get(itemMap.get(best.id).rarity).rank?r:best,list[0]),i=itemMap.get(feature.id);
  clearTimeout(timer);stage.dataset.rarity=i.rarity;stage.dataset.phase='charge';charging=true;revealPlan={list,feature,preview};skip.hidden=false;
  fx.innerHTML=particles(i.rarity);
  content.innerHTML='<div class="ga-seal ga-seal-charging"><div class="ga-seal-core"><img src="assets/opbr-flag.svg" alt=""></div><div class="ga-seal-mark">OPBRBASE</div></div><div class="ga-idle-text"><b>'+tr('Открываем сокровище…','Opening treasure…')+'</b><span>'+ (preview?tr('Бесплатный предпросмотр','Free preview'):list.length===10?tr('Десять наград готовы','Ten rewards are ready'):tr('Одна награда готова','One reward is ready'))+'</span></div>';
  showStats();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;requestAnimationFrame(()=>{if(disposed||tab!=='draw')return;const r=stage.getBoundingClientRect();if(r.top<56||r.top>innerHeight-170||r.bottom>innerHeight+90)stage.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});});
  if(reduce){reveal();return;}
  timer=setTimeout(reveal,durations[i.rarity]);
 }
 function selectTab(k){
  if(!['draw','rates','exchange','inventory','history'].includes(k))return;
  tab=k;area.querySelectorAll('[data-ga-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gaTab===k)));area.querySelectorAll('[data-ga-tabpage]').forEach(p=>p.hidden=p.dataset.gaTabpage!==k);
  if(k==='rates')area.querySelector('[data-ga-rates]').innerHTML=rates();showStats();
 }
 async function act(action,arg){
  if(disposed||busy||charging||!s)return;
  busy=true;showStats();notice('');
  try{
   const out=await transact(action,arg);if(disposed)return;s=out.state;
   if(out.error){notice(out.error==='INSUFFICIENT_GEMS'?tr('Недостаточно тестовых гемов.','Not enough demo gems.'):out.error==='INSUFFICIENT_SHARDS'?tr('Недостаточно осколков.','Not enough shards.'):tr('Этот предмет уже получен или недоступен.','This item is already owned or unavailable.'),true);return;}
   if(action==='pull'){busy=false;animate(out.results);}
   else if(action==='exchange'){const i=out.exchange.item?itemMap.get(out.exchange.item):out.exchange;notice(tr('Обмен завершён: ','Exchange completed: ')+name(i,{token:out.token}));}
   else if(action==='refill')notice(tr('Тестовый баланс пополнен. Реального платежа нет.','Demo balance topped up. No real payment.'));
  }catch{notice(tr('Не удалось сохранить тестовое состояние. Разреши хранилище сайта и обнови страницу.','Could not save demo state. Allow site storage and reload.'),true);}
  finally{busy=false;showStats();}
 }
 area.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.gaTab){selectTab(b.dataset.gaTab);return;}
  if(b.hasAttribute('data-ga-skip')){reveal();return;}
  if(b.dataset.gaPreview&&PREVIEWS[b.dataset.gaPreview]&&!busy&&!charging){notice('');animate([{id:PREVIEWS[b.dataset.gaPreview],duplicate:false,guaranteed:false}],true);return;}
  if(b.dataset.gaPull)void act('pull',Number(b.dataset.gaPull));
  else if(b.dataset.gaExchange)void act('exchange',b.dataset.gaExchange);
  else if(b.hasAttribute('data-ga-refill'))void act('refill');
 },opts);
 window.addEventListener('storage',e=>{if(e.key!==key||disposed)return;try{s=read();showStats();if(!charging)showBatch(s.lastBatch);}catch{notice(tr('Не удалось прочитать тестовое состояние.','Could not read demo state.'),true);}},opts);
 try{s=read();idle();showStats();showBatch(s.lastBatch);}
 catch{idle();notice(tr('Не удалось загрузить тестовую гачу. Проверь хранилище сайта.','Could not load demo gacha. Check site storage.'),true);area.querySelectorAll('[data-ga-pull],[data-ga-refill],[data-ga-preview]').forEach(b=>b.disabled=true);}
 return cleanup;
}
globalThis.OPBRGacha=Object.freeze({enabled,template,mount,mechanics:Object.freeze({fresh,pull,exchange,refill,sample,ITEMS,EXCHANGES,RARITIES,TOKENS})});
})();
