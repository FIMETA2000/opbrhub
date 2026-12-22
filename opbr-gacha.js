(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const key='opbr.gacha.mirror.v2',legacyKey='opbr.gacha.mirror.v1',START=1500,PITY=80,MAX_HISTORY=160;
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
const LEGACY_ITEMS=Object.freeze([
 {id:'gem5',rarity:'common',kind:'gem',qty:5},{id:'gem10',rarity:'common',kind:'gem',qty:10},{id:'gem15',rarity:'common',kind:'gem',qty:15},
 {id:'token1',rarity:'common',kind:'token',qty:1},{id:'shards8',rarity:'common',kind:'shard',qty:8},{id:'night-deck',rarity:'common',kind:'cosmetic',dupe:20,ru:'Ночная палуба',en:'Night Deck',art:'night-deck'},
 {id:'gem20',rarity:'rare',kind:'gem',qty:20},{id:'gem30',rarity:'rare',kind:'gem',qty:30},{id:'gem40',rarity:'rare',kind:'gem',qty:40},
 {id:'token2',rarity:'rare',kind:'token',qty:2},{id:'token3',rarity:'rare',kind:'token',qty:3},{id:'copper-forge',rarity:'rare',kind:'cosmetic',dupe:40,ru:'Медная ковка',en:'Copper Forge',art:'copper'},
 {id:'silver-mist',rarity:'epic',kind:'cosmetic',dupe:100,ru:'Серебряный туман',en:'Silver Mist',art:'silver'},{id:'shards40',rarity:'epic',kind:'shard',qty:40},
 {id:'gold-vault',rarity:'legendary',kind:'cosmetic',dupe:200,ru:'Золотая сокровищница',en:'Gold Vault',art:'gold'},
 {id:'gunko',rarity:'arcane',kind:'cosmetic',dupe:500,ru:'Гунко · 2.5D',en:'Gunko · 2.5D',art:'gunko'}
]);
const ITEMS=Object.freeze([
 {id:'shards2',rarity:'common',bp:4000,kind:'shard',qty:2},
 {id:'shards4',rarity:'common',bp:1500,kind:'shard',qty:4},
 {id:'gem3',rarity:'common',bp:500,kind:'gem',qty:3},
 {id:'gem5',rarity:'common',bp:300,kind:'gem',qty:5},
 {id:'night-deck',rarity:'common',bp:200,kind:'cosmetic',dupe:10,ru:'Ночная палуба',en:'Night Deck',art:'night-deck'},
 {id:'shards8',rarity:'rare',bp:1000,kind:'shard',qty:8},
 {id:'copper-forge',rarity:'rare',bp:600,kind:'cosmetic',dupe:20,ru:'Медная ковка',en:'Copper Forge',art:'copper'},
 {id:'token1',rarity:'rare',bp:300,kind:'token',qty:1},
 {id:'gem10',rarity:'rare',bp:100,kind:'gem',qty:10},
 {id:'silver-mist',rarity:'epic',bp:600,kind:'cosmetic',dupe:50,ru:'Серебряный туман',en:'Silver Mist',art:'silver'},
 {id:'shards15',rarity:'epic',bp:400,kind:'shard',qty:15},
 {id:'gold-vault',rarity:'legendary',bp:400,kind:'cosmetic',dupe:100,ru:'Золотая сокровищница',en:'Gold Vault',art:'gold'},
 {id:'gunko',rarity:'arcane',bp:100,kind:'cosmetic',dupe:200,ru:'Гунко · 2.5D',en:'Gunko · 2.5D',art:'gunko'}
]);
const itemMap=new Map(ITEMS.map(i=>[i.id,i])),legacyMap=new Map(LEGACY_ITEMS.map(i=>[i.id,i]));
const resultItem=r=>(r?.legacy?legacyMap:itemMap).get(r?.id);
const EXCHANGES=Object.freeze([{id:'night-deck',price:50,item:'night-deck'},{id:'copper-forge',price:100,item:'copper-forge'},{id:'silver-mist',price:200,item:'silver-mist'},{id:'gold-vault',price:400,item:'gold-vault'}]);
const exchangeMap=new Map(EXCHANGES.map(e=>[e.id,e]));
const PREVIEWS=Object.freeze({common:'shards4',rare:'copper-forge',epic:'silver-mist',legendary:'gold-vault',arcane:'gunko'});
const durations=Object.freeze({common:950,rare:1350,epic:1900,legendary:2400,arcane:2900});
const int=n=>Number.isSafeInteger(n)&&n>=0;
function secureRand(n){const x=new Uint32Array(1),bound=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(x);}while(x[0]>=bound);return x[0]%n;}
function fresh(gems=START){return {gems,shards:0,pity:0,draws:0,gunkoWins:0,owned:[],tokens:Object.fromEntries(TOKENS.map(t=>[t[0],0])),history:[],lastBatch:[]};}
function validResult(r){return r&&typeof r==='object'&&resultItem(r)&&int(r.no)&&r.no>0&&int(r.ts)&&r.ts<=8640000000000000&&typeof r.duplicate==='boolean'&&typeof r.guaranteed==='boolean'&&int(r.shardGain)&&(!r.token||tokenMap.has(r.token));}
function validate(s){
 if(!s||!['gems','shards','pity','draws','gunkoWins'].every(k=>int(s[k]))||s.pity>=PITY||!Array.isArray(s.owned)||new Set(s.owned).size!==s.owned.length||!s.owned.every(x=>itemMap.get(x)?.kind==='cosmetic')||!s.tokens||!TOKENS.every(t=>int(s.tokens[t[0]]))||!Array.isArray(s.history)||s.history.length>MAX_HISTORY||!s.history.every(validResult)||!Array.isArray(s.lastBatch)||s.lastBatch.length>10||!s.lastBatch.every(validResult))throw Error('INVALID_STATE');
 return s;
}
function migrate(old){
 if(!old)return fresh();
 const s=structuredClone(old);
 if(!Array.isArray(s.history)||!Array.isArray(s.lastBatch))throw Error('INVALID_LEGACY');
 s.history=s.history.map(r=>({...r,legacy:true}));s.lastBatch=s.lastBatch.map(r=>({...r,legacy:true}));
 return validate(s);
}
function read(){
 const raw=localStorage.getItem(key);if(raw)return validate(JSON.parse(raw));
 const old=localStorage.getItem(legacyKey);return old?migrate(JSON.parse(old)):fresh();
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
 const i=resultItem(r);
 return '<article class="ga-result-card" data-rarity="'+i.rarity+'" data-ga-result="'+r.id+'"><div class="ga-result-top">'+badge(i.rarity)+'<small>#'+(index+1)+'</small></div>'+art(i,r)+'<h3>'+name(i,r)+'</h3>'+(r.guaranteed?'<span class="ga-guaranteed">'+tr('Гарантировано (80-я)','Guaranteed (80th)')+'</span>':'')+(r.duplicate?'<span class="ga-dupe">'+tr('Дубликат','Duplicate')+' · '+shard()+' +'+r.shardGain+'</span>':i.kind==='cosmetic'?'<span class="ga-unlock">'+tr('Новый предмет','New item')+'</span>':'')+'</article>';
}
function chest(){
 const rivets=(xs,ys)=>xs.flatMap(x=>ys.map(y=>'<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="#edc579" stroke="#87521d" stroke-width="1"/><circle cx="'+(x-.7)+'" cy="'+(y-.8)+'" r="1" fill="#fff0b5"/>')).join('');
 return '<svg class="ga-chest" viewBox="0 0 560 385" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="'+tr('Сундук сокровищ','Treasure chest')+'"><defs>'
 +'<linearGradient id="gaWood" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#bc7942"/><stop offset=".42" stop-color="#704224"/><stop offset="1" stop-color="#392516"/></linearGradient>'
 +'<linearGradient id="gaWoodD" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#8e522d"/><stop offset="1" stop-color="#261b16"/></linearGradient>'
 +'<linearGradient id="gaLid" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d9a466"/><stop offset=".29" stop-color="#b3773c"/><stop offset=".72" stop-color="#75421f"/><stop offset="1" stop-color="#492a18"/></linearGradient>'
 +'<linearGradient id="gaBrass" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff0a2"/><stop offset=".16" stop-color="#dba94c"/><stop offset=".45" stop-color="#8d5720"/><stop offset=".68" stop-color="#e9bb63"/><stop offset="1" stop-color="#7f4d1f"/></linearGradient>'
 +'<linearGradient id="gaBrassV" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#6f4017"/><stop offset=".18" stop-color="#e0ae54"/><stop offset=".46" stop-color="#ffe9a2"/><stop offset=".7" stop-color="#b4792f"/><stop offset="1" stop-color="#754517"/></linearGradient>'
 +'<radialGradient id="gaInside"><stop stop-color="#fff1ba"/><stop offset=".35" stop-color="#ffe49b"/><stop offset="1" stop-color="#1b1318"/></radialGradient><linearGradient id="gaChestLight" x1=".5" y1="1" x2=".5" y2="0"><stop stop-color="currentColor" stop-opacity=".98"/><stop offset=".4" stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>'
 +'</defs><ellipse cx="281" cy="345" rx="213" ry="27" fill="#000" opacity=".46"/><ellipse cx="281" cy="344" rx="168" ry="17" fill="#02040a" opacity=".33"/>'
 +'<g class="ga-chest-light"><path d="M119 222 22 0h532L422 220Z" fill="url(#gaChestLight)"/><path d="m158 221 42-221h130l63 211Z" fill="url(#gaChestLight)" opacity=".65"/><path d="m208 220-31-220h210l-42 218Z" fill="url(#gaChestLight)" opacity=".65"/></g>'
 +'<path d="M99 218 419 218 474 181 153 181Z" fill="#3c2619" stroke="#2b1a12" stroke-width="4"/><path d="M112 214 414 214 457 185 155 185Z" fill="#150f16" stroke="url(#gaBrass)" stroke-width="5"/><path class="ga-chest-interior" d="M125 209h285l31-20H158Z" fill="url(#gaInside)"/>'
 +'<path d="M420 218 474 181v126l-54 39Z" fill="url(#gaWoodD)" stroke="#251911" stroke-width="4"/><path d="M99 218h321v128H99Z" fill="url(#gaWood)" stroke="#2b1b13" stroke-width="4"/>'
 +'<path d="M103 234h313M103 260h313M103 290h313M103 319h313" stroke="#38251a" stroke-width="3"/><path d="M104 237h312M104 263h312M104 293h312M104 322h312" stroke="#c3874b" stroke-opacity=".35" stroke-width="1.5"/>'
 +'<path d="m423 240 48-32m-48 59 48-32m-48 61 48-33m-48 60 48-33" stroke="#3c271b" stroke-width="3"/><path d="m427 243 45-30m-45 60 45-30m-45 60 45-31" stroke="#aa6d36" stroke-opacity=".3" stroke-width="1.3"/>'
 +'<g stroke="#d69a5c" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"><path d="M170 247q38-6 65 0t72 0m-135 32q32 7 61-1t62 1m-144 26q36-4 76 1t83-2m-144 30q29-7 65-2t70 0M155 250q17 0 25-3m111 31q16-3 29 0m-141 28q15-4 24-1"/><path d="m438 256 22-9m-22 35 21-11m-20 36 24-15"/></g>'
 +'<g stroke="#24160f" stroke-opacity=".32" fill="none"><ellipse cx="291" cy="278" rx="15" ry="5"/><ellipse cx="291" cy="278" rx="9" ry="2.5"/><path d="M277 278h-16m44 0h24"/></g>'
 +'<path d="M94 216h331v15H94Z" fill="url(#gaBrass)" stroke="#664015" stroke-width="2"/><path d="m424 217 52-36v14l-52 36Z" fill="url(#gaBrass)" stroke="#654015" stroke-width="2"/>'
 +'<path d="M94 332h331v17H94Z" fill="url(#gaBrass)" stroke="#664015" stroke-width="2"/><path d="m424 332 52-37v15l-52 38Z" fill="url(#gaBrass)" stroke="#654015" stroke-width="2"/>'
 +'<path d="M115 216h32v133h-32Z" fill="url(#gaBrassV)" stroke="#6b4119" stroke-width="2.5"/><path d="M372 216h31v133h-31Z" fill="url(#gaBrassV)" stroke="#6b4119" stroke-width="2.5"/><path d="m440 204 22-15v128l-22 16Z" fill="url(#gaBrassV)" stroke="#70441b" stroke-width="2"/>'
 +rivets([124,138,381,395],[242,279,315])+'<path d="M95 217h17v17H95Zm313 0h17v17h-17ZM95 332h17v17H95Zm313 0h17v17h-17Z" fill="#dcb478" stroke="#684319" stroke-width="1.6"/>'
 +'<g class="ga-chest-lock"><path d="M232 216h55l13 14v48l-13 9h-55l-13-9v-48Z" fill="url(#gaBrass)" stroke="#4e3217" stroke-width="3"/><path d="M244 233h31l8 8v26l-8 8h-31l-8-8v-26Z" fill="#815421" stroke="#ffe1a0" stroke-width="1.5"/><circle cx="259.5" cy="249" r="5.5" fill="#251812"/><path d="m257 252-2.5 10h10l-2.5-10Z" fill="#251812"/>'+rivets([227,292],[239,270])+'</g>'
 +'<g class="ga-lid"><path d="M101 218Q104 151 160 131h183q51 5 77 87Z" fill="url(#gaLid)" stroke="#392416" stroke-width="4"/><path d="m160 131 66-37h177q44 8 71 87l-54 37q-26-82-77-87Z" fill="url(#gaWoodD)" stroke="#352417" stroke-width="4"/><path d="M160 131h183q51 5 77 87" stroke="#ffd791" stroke-opacity=".55" stroke-width="3"/><path d="M121 175h279M104 201h310" stroke="#4e301c" stroke-width="2.8"/><path d="M124 177h273M105 203h311" stroke="#e6b478" stroke-opacity=".42" stroke-width="1.5"/><path d="m399 147 55-31m-37 54 50-32m-41 53 45-30" stroke="#39251c" stroke-width="3"/>'
 +'<g stroke="#ffd294" stroke-opacity=".33" stroke-linecap="round" stroke-width="1.4"><path d="M151 159q57-12 109 0t89 0m-204 28q30-5 55-1t70-1m33 1q37 2 75-1"/><path d="m365 138 49-27m-24 38 31-17"/></g>'
 +'<path d="M96 209h329v17H96Z" fill="url(#gaBrass)" stroke="#68431e" stroke-width="2"/><path d="m425 209 51-35v16l-51 36Z" fill="url(#gaBrass)" stroke="#68431e" stroke-width="2"/>'
 +'<path d="M120 211q3-49 32-77l28-4q-25 30-28 81Z" fill="url(#gaBrassV)" stroke="#70491c" stroke-width="2"/><path d="M365 211q-6-52-27-81l28 8q26 29 30 73Z" fill="url(#gaBrassV)" stroke="#70491c" stroke-width="2"/><path d="m419 134 19-13q29 25 36 53l-22 15q-5-29-33-55Z" fill="url(#gaBrassV)" stroke="#70491c" stroke-width="2"/>'
 +'<g fill="#f0ca78" stroke="#754b21" stroke-width="1"><circle cx="143" cy="173" r="3.2"/><circle cx="135" cy="196" r="3.2"/><circle cx="156" cy="153" r="3.2"/><circle cx="376" cy="177" r="3.2"/><circle cx="382" cy="198" r="3.2"/><circle cx="362" cy="155" r="3.2"/><circle cx="448" cy="151" r="3.2"/></g><path d="M244 208h31v21h-31Z" fill="url(#gaBrass)" stroke="#5e401c" stroke-width="2"/><path d="M251 212h17" stroke="#ffe3a0" stroke-width="2"/></g></svg>';
}

function template(){
 const featured=itemMap.get('gunko');
 return '<section class="ga" data-opbr-gacha data-no-l10n><header class="ga-top"><div><span class="ga-kicker">OPBRBASE / TREASURY</span><h1>'+tr('Гача','Gacha')+'</h1></div><div class="ga-demo"><b>TEST</b><span>'+tr('Тестовый баланс · без реальных платежей','Demo balance · no real payments')+'</span><button type="button" data-ga-refill>'+tr('+1500 тестовых','+1500 demo')+'</button></div></header>'
 +'<div class="ga-wallet"><div><small>'+tr('Тестовые гемы','Demo gems')+'</small><b data-ga-gems>'+gem()+' —</b></div><div><small>'+tr('Осколки','Shards')+'</small><b data-ga-shards>'+shard()+' —</b></div><div class="ga-wallet-pity"><small>'+tr('Гарантия Гунко','Gunko pity')+'</small><b data-ga-pity>— / 80</b><span class="ga-meter"><i data-ga-meter></i></span></div></div>'
 +'<nav class="ga-nav" aria-label="'+tr('Разделы гачи','Gacha sections')+'">'+[['draw','Призыв','Summon'],['rates','Шансы','Odds'],['exchange','Обмен','Exchange'],['inventory','Коллекция','Collection'],['history','История','History']].map(([k,ru,en])=>'<button type="button" data-ga-tab="'+k+'" aria-pressed="'+(k==='draw')+'">'+tr(ru,en)+'</button>').join('')+'</nav><p class="ga-message" data-ga-message role="status" hidden></p>'
 +'<div data-ga-tabpage="draw"><div class="ga-showcase"><div class="ga-showcase-art">'+art(featured,{},true)+'<span class="ga-art-caption">FEATURED · 01</span></div><div class="ga-showcase-copy"><div class="ga-featured">'+badge('arcane')+' <span>'+tr('Главная награда','Featured reward')+'</span></div><h2>'+tr('Гунко','Gunko')+' <span>2.5D</span></h2><p>'+tr('Живая карточка игрока. 1% шанс выпадения, гарантия после 79 неудачных попыток.','Living profile card. 1% drop rate, guaranteed after 79 unsuccessful pulls.')+'</p><div class="ga-pity-note" data-ga-pity-note></div><div class="ga-actions"><button class="ga-pull ga-pull-single" type="button" data-ga-pull="1"><span>'+tr('Открыть ×1','Pull ×1')+'</span><b>'+gem()+' 50</b></button><button class="ga-pull ga-pull-ten" type="button" data-ga-pull="10"><span>'+tr('Открыть ×10','Pull ×10')+'</span><b>'+gem()+' 450</b><small>'+tr('−50 гемов','−50 gems')+'</small></button></div><div class="ga-preview"><span>'+tr('Предпросмотр эффектов · бесплатно','Preview effects · free')+'</span><div>'+RARITIES.map(r=>'<button type="button" data-ga-preview="'+r.id+'" data-rarity="'+r.id+'">'+r.label+'</button>').join('')+'</div></div></div></div><div data-ga-results class="ga-results" hidden></div></div>'
 +'<div class="ga-panel" data-ga-tabpage="rates" data-ga-rates hidden></div><div class="ga-panel" data-ga-tabpage="exchange" data-ga-exchanges hidden></div><div class="ga-panel" data-ga-tabpage="inventory" data-ga-inventory hidden></div><div class="ga-panel" data-ga-tabpage="history" data-ga-history hidden></div>'
 +'<dialog class="ga-opening" data-ga-stage data-phase="idle" data-rarity="common" aria-label="'+tr('Открытие сокровищ','Treasure opening')+'"><div class="ga-opening-head"><div><span class="ga-kicker">OPBRBASE</span><b data-ga-opening-title>'+tr('Открытие сокровищ','Treasure opening')+'</b></div><button type="button" class="ga-skip" data-ga-skip hidden>'+tr('Пропустить','Skip')+' →</button><button type="button" class="ga-close" data-ga-close hidden aria-label="'+tr('Закрыть','Close')+'">×</button></div><div class="ga-cinematic"><div class="ga-stage-fx" aria-hidden="true"></div><div class="ga-chest-wrap">'+chest()+'</div><div class="ga-stage-content" data-ga-stage-content></div><div class="ga-opening-caption" data-ga-caption>'+tr('Сундук открывается…','Opening the chest…')+'</div></div><div class="ga-opening-results" data-ga-opening-results hidden></div><div class="ga-opening-foot" data-ga-opening-foot hidden><button type="button" data-ga-close>'+tr('Продолжить','Continue')+'</button></div></dialog></section>';
}

function rarityHeader(r){return '<div class="ga-odds-heading" data-rarity="'+r.id+'">'+badge(r.id)+'<b>'+r.odds.toFixed(0)+'%</b></div>';}
function rates(){
 return '<div class="ga-panel-title"><h2>'+tr('Точные шансы выпадения','Exact drop rates')+'</h2><p>'+tr('Шансы обычной попытки. На 80-й попытке без Гунко она гарантирована. После любой Гунко счётчик обнуляется.','Standard pull rates. Gunko is guaranteed on pull 80 without her. Any Gunko resets pity.')+'</p></div><div class="ga-odds-summary">'+RARITIES.map(r=>rarityHeader(r)).join('')+'</div><div class="ga-odds-grid">'+RARITIES.map(r=>'<section class="ga-odds-section" data-rarity="'+r.id+'">'+rarityHeader(r)+'<div>'+ITEMS.filter(i=>i.rarity===r.id).map(i=>'<div class="ga-odds-row"><span>'+name(i)+(i.kind==='cosmetic'?' <small>· '+tr('дубликат','duplicate')+' +'+i.dupe+' '+tr('осколков','shards')+'</small>':'')+'</span><b>'+(i.bp/100).toLocaleString(tr('ru-RU','en-US'),{maximumFractionDigits:2})+'%</b></div>').join('')+'</div></section>').join('')+'</div><details class="ga-token-odds"><summary>'+tr('Точные шансы каждого вида токена','Exact odds for each token type')+'</summary><div class="ga-token-odds-row ga-token-odds-head"><span>'+tr('Тип токена','Token type')+'</span><b>×1</b></div>'+TOKENS.map(t=>'<div class="ga-token-odds-row"><span><img src="assets/shop/tokens/'+t[0]+'.png" alt="">'+tr(t[1],t[2])+'</span><b>0.25%</b></div>').join('')+'<p class="ga-note">'+tr('Каждый из 12 видов токена имеет точный шанс 0,25% (в сумме 3%).','Each of the 12 token types has an exact 0.25% chance (3% total).')+'</p></details><p class="ga-note">'+tr('Сумма вероятностей: 100%. Токен выбирается равновероятно из 12 видов. Дубликаты оформлений автоматически превращаются в осколки.','Total probability: 100%. Token type is chosen uniformly from 12 types. Duplicate cosmetics automatically convert to shards.')+'</p><p class="ga-note">'+tr('Открытия ×10 считаются как 10 отдельных попыток. Гарантия срабатывает на нужной позиции внутри серии.','A ten-pull counts as 10 individual pulls. Pity triggers at the correct position within the batch.')+'</p>';
}
function exchanges(s){
 return '<div class="ga-panel-title"><h2>'+tr('Обмен осколков','Shard exchange')+'</h2><p>'+tr('Осколки из гачи и дубликатов можно обменять на нужные предметы. Гунко доступна только из призыва.','Exchange shards from pulls and duplicates for selected items. Gunko is summon-only.')+'</p></div><div class="ga-exchange-grid">'+EXCHANGES.map(e=>{const i=e.item?itemMap.get(e.item):e;const owned=e.item&&s.owned.includes(e.item);return '<article class="ga-result-card" data-rarity="'+i.rarity+'">'+badge(i.rarity)+art(i)+'<h3>'+name(i)+'</h3><button type="button" data-ga-exchange="'+e.id+'" '+(owned||s.shards<e.price?'disabled':'')+'>'+ (owned?tr('Уже получено','Owned'):shard()+' '+e.price+' · '+tr('Обменять','Exchange'))+'</button></article>';}).join('')+'</div>';
}
function inventory(s){
 return '<div class="ga-panel-title"><h2>'+tr('Моя коллекция','My collection')+'</h2><p>'+tr('Тестовые предметы хранятся только в этом браузере.','Demo items are stored in this browser only.')+'</p></div><h3>'+tr('Оформления профиля','Profile cosmetics')+' · '+s.owned.length+' / 5</h3><div class="ga-exchange-grid">'+ITEMS.filter(i=>i.kind==='cosmetic').map(i=>'<article class="ga-result-card '+(s.owned.includes(i.id)?'is-owned':'is-locked')+'" data-rarity="'+i.rarity+'">'+badge(i.rarity)+art(i)+'<h3>'+name(i)+'</h3><span class="'+(s.owned.includes(i.id)?'ga-unlock':'ga-locked')+'">'+(s.owned.includes(i.id)?tr('Получено','Owned'):tr('Не получено','Not owned'))+'</span></article>').join('')+'</div><h3>'+tr('Токены','Tokens')+'</h3><div class="ga-token-grid">'+TOKENS.map(t=>'<article><img src="assets/shop/tokens/'+t[0]+'.png" alt=""><span>'+tr(t[1],t[2])+'</span><b>'+fmt(s.tokens[t[0]])+'</b></article>').join('')+'</div>';
}
function history(s){
 const dt=n=>new Date(n).toLocaleString(tr('ru-RU','en-US'),{dateStyle:'short',timeStyle:'short'});
 return '<div class="ga-panel-title"><h2>'+tr('История призыва','Pull history')+'</h2><p>'+tr('Всего попыток: ','Total pulls: ')+fmt(s.draws)+' · '+tr('Гунко получена: ','Gunko obtained: ')+fmt(s.gunkoWins)+' · '+tr('Последние 160 наград','Last 160 rewards')+'</p></div>'+(s.history.length?'<div class="ga-history-list">'+s.history.map(r=>{const i=resultItem(r);return '<article data-rarity="'+i.rarity+'">'+art(i,r)+'<div>'+badge(i.rarity)+'<b>'+name(i,r)+'</b><small>'+dt(r.ts)+(r.duplicate?' · '+tr('дубликат','duplicate')+' +'+r.shardGain:'')+(r.guaranteed?' · '+tr('гарантия','guaranteed'):'')+'</small></div><strong>#'+r.no+'</strong></article>';}).join('')+'</div>':'<p class="ga-empty">'+tr('История пока пуста.','No pulls yet.')+'</p>');
}
function mount(root){
 const area=root?.matches?.('[data-opbr-gacha]')?root:root?.querySelector?.('[data-opbr-gacha]');
 if(!area||!enabled)return;
 root.opbrGachaDispose?.();
 const ac=new AbortController(),opts={signal:ac.signal},stage=area.querySelector('[data-ga-stage]'),content=area.querySelector('[data-ga-stage-content]'),fx=area.querySelector('.ga-stage-fx'),results=area.querySelector('[data-ga-results]'),skip=area.querySelector('[data-ga-skip]'),message=area.querySelector('[data-ga-message]'),openingResults=area.querySelector('[data-ga-opening-results]'),openingFoot=area.querySelector('[data-ga-opening-foot]'),caption=area.querySelector('[data-ga-caption]');
 let s,tab='draw',busy=false,charging=false,disposed=false,timer=0,revealPlan=null,lidMotion=null;
 const heroVideo=area.querySelector('.ga-showcase-art video');
 const cleanup=()=>{if(disposed)return;disposed=true;clearTimeout(timer);lidMotion?.cancel();ac.abort();area.querySelectorAll('video').forEach(v=>v.pause());stage.close?.();if(root.opbrGachaDispose===cleanup)delete root.opbrGachaDispose;};root.opbrGachaDispose=cleanup;
 const notice=(text,bad=false)=>{message.hidden=!text;message.textContent=text;message.classList.toggle('is-error',bad);};
 function showStats(){
  if(!s||disposed)return;
  area.querySelector('[data-ga-gems]').innerHTML=gem()+' '+fmt(s.gems);area.querySelector('[data-ga-shards]').innerHTML=shard()+' '+fmt(s.shards);
  area.querySelector('[data-ga-pity]').textContent=s.pity+' / '+PITY;area.querySelector('[data-ga-meter]').style.width=(s.pity/PITY*100)+'%';
  area.querySelector('[data-ga-pity-note]').textContent=s.pity===PITY-1?tr('Следующая попытка — Гунко гарантирована','Next pull guarantees Gunko'):tr('До гарантии: ','Until guarantee: ')+(PITY-s.pity)+' '+tr('попыток','pulls');
  area.querySelectorAll('[data-ga-pull]').forEach(b=>b.disabled=busy||charging||s.gems<(b.dataset.gaPull==='1'?50:450));
  area.querySelectorAll('[data-ga-refill],[data-ga-preview]').forEach(b=>b.disabled=busy||charging);
  if(tab==='exchange')area.querySelector('[data-ga-exchanges]').innerHTML=exchanges(s);
  if(tab==='inventory')area.querySelector('[data-ga-inventory]').innerHTML=inventory(s);
  if(tab==='history')area.querySelector('[data-ga-history]').innerHTML=history(s);
 }
 function showBatch(list){
  results.hidden=!list?.length;results.innerHTML=list?.length?'<details class="ga-last"><summary><b>'+tr('Последние награды','Latest rewards')+' · '+list.length+'</b><span>'+tr('Показать','Show')+'</span></summary><div class="ga-result-grid">'+list.map(resultCard).join('')+'</div></details>':'';
 }
 function effects(rarity){
  const count=rarity==='arcane'?28:rarity==='legendary'?26:rarity==='epic'?16:rarity==='rare'?8:4;
  return '<div class="ga-light-fan"></div><div class="ga-pillar"></div><div class="ga-ribbons"><i></i><i></i><i></i></div>'+Array.from({length:count},(_,i)=>'<i class="ga-spark" style="--angle:'+(i*180/count+180)+'deg;--dx:'+(Math.cos(i*2.399)*220)+'px;--dy:'+(-95-(i%7)*29)+'px;--delay:'+((i%7)*.075)+'s;--size:'+(3+i%5)+'px"></i>').join('');
 }
 function reveal(){
  if(!revealPlan||disposed)return;
  clearTimeout(timer);lidMotion?.cancel();lidMotion=null;const plan=revealPlan;revealPlan=null;charging=false;stage.dataset.phase='revealed';skip.hidden=true;caption.hidden=true;openingFoot.hidden=false;stage.querySelector('.ga-opening-head [data-ga-close]').hidden=false;
  const i=resultItem(plan.feature);
  const featureText=plan.preview?tr('Предпросмотр · без награды','Preview · no reward'):plan.feature.duplicate?tr('Дубликат: ','Duplicate: ')+plan.feature.shardGain+' '+tr('осколков','shards'):i.kind==='cosmetic'?tr('Новый предмет','New cosmetic'):tr('Получено','Obtained');
  content.innerHTML='<div class="ga-feature-card" data-rarity="'+i.rarity+'"><div class="ga-feature-top">'+badge(i.rarity)+(plan.preview?'<span class="ga-demo-tag">'+tr('ПРЕДПРОСМОТР','PREVIEW')+'</span>':plan.feature.guaranteed?'<span class="ga-guaranteed">'+tr('ГАРАНТИЯ','GUARANTEE')+'</span>':'')+'</div>'+art(i,plan.feature,true)+'<div class="ga-feature-name"><b>'+name(i,plan.feature)+'</b><span>'+featureText+'</span></div></div>';
  if(!plan.preview){showBatch(plan.list);if(plan.list.length===10){openingResults.hidden=false;openingResults.innerHTML='<h3>'+tr('Все полученные награды','All rewards')+' · 10</h3><div class="ga-result-grid">'+plan.list.map(resultCard).join('')+'</div>';}}
  showStats();
 }
 function close(){
  if(charging){reveal();return;}
  content.querySelectorAll('video').forEach(v=>v.pause());stage.close?.();stage.dataset.phase='idle';fx.innerHTML='';content.innerHTML='';openingResults.hidden=true;openingResults.innerHTML='';if(tab==='draw')heroVideo?.play().catch(()=>{});
 }
 function animate(list,preview=false){
  const feature=list.reduce((best,r)=>rarityMap.get(resultItem(r).rarity).rank>rarityMap.get(resultItem(best).rarity).rank?r:best,list[0]),i=resultItem(feature),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearTimeout(timer);lidMotion?.cancel();lidMotion=null;stage.dataset.rarity=i.rarity;stage.dataset.phase='idle';stage.dataset.count=String(list.length);stage.style.setProperty('--open-time',durations[i.rarity]+'ms');charging=true;revealPlan={list,feature,preview};content.innerHTML='';fx.innerHTML='';caption.hidden=false;caption.textContent=preview?tr('Предпросмотр эффекта','Effect preview'):tr('Сундук открывается…','Opening the chest…');openingResults.hidden=true;openingResults.innerHTML='';openingFoot.hidden=true;skip.hidden=false;stage.querySelector('.ga-opening-head [data-ga-close]').hidden=true;
  area.querySelector('[data-ga-opening-title]').textContent=preview?tr('Предпросмотр · ','Preview · ')+rarityMap.get(i.rarity).label:list.length===10?tr('Призыв ×10','Summon ×10'):tr('Призыв ×1','Summon ×1');
  heroVideo?.pause();if(!stage.open){stage.showModal?.();if(!stage.open)stage.setAttribute('open','');}
  // Reset the moving hinge and FX layers before each opening.
  void stage.offsetWidth;stage.dataset.phase='charge';fx.innerHTML=effects(i.rarity);const lid=stage.querySelector('.ga-lid');if(!reduce&&typeof lid?.animate==='function'){stage.dataset.waapi='true';lidMotion=lid.animate([{transform:'rotate(0deg)',offset:0},{transform:'rotate(0deg)',offset:.24},{transform:'rotate(4deg)',offset:.39},{transform:'rotate(24deg)',offset:.72},{transform:'rotate(24deg)',offset:1}],{duration:durations[i.rarity],fill:'both',easing:'linear'});}else delete stage.dataset.waapi;showStats();skip.focus({preventScroll:true});
  if(reduce){reveal();return;}timer=setTimeout(reveal,durations[i.rarity]);
 }
 function selectTab(k){
  if(!['draw','rates','exchange','inventory','history'].includes(k))return;
  tab=k;area.querySelectorAll('[data-ga-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gaTab===k)));area.querySelectorAll('[data-ga-tabpage]').forEach(p=>p.hidden=p.dataset.gaTabpage!==k);
  if(k==='rates')area.querySelector('[data-ga-rates]').innerHTML=rates();if(k==='draw')heroVideo?.play().catch(()=>{});else heroVideo?.pause();showStats();
 }
 async function act(action,arg){
  if(disposed||busy||charging||!s)return;
  busy=true;showStats();notice('');
  try{const out=await transact(action,arg);if(disposed)return;s=out.state;
   if(out.error){notice(out.error==='INSUFFICIENT_GEMS'?tr('Недостаточно тестовых гемов.','Not enough demo gems.'):out.error==='INSUFFICIENT_SHARDS'?tr('Недостаточно осколков.','Not enough shards.'):tr('Этот предмет уже получен или недоступен.','This item is already owned or unavailable.'),true);return;}
   if(action==='pull'){busy=false;animate(out.results);}
   else if(action==='exchange'){const i=itemMap.get(out.exchange.item);notice(tr('Получено: ','Obtained: ')+name(i));}
   else if(action==='refill')notice(tr('Тестовый баланс пополнен.','Demo balance topped up.'));
  }catch{notice(tr('Не удалось сохранить тестовое состояние. Разреши хранилище сайта и обнови страницу.','Could not save demo state. Allow site storage and reload.'),true);}
  finally{busy=false;showStats();}
 }
 area.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.gaTab){selectTab(b.dataset.gaTab);return;}
  if(b.hasAttribute('data-ga-skip')){reveal();return;}
  if(b.hasAttribute('data-ga-close')){close();return;}
  if(b.dataset.gaPreview&&PREVIEWS[b.dataset.gaPreview]&&!busy&&!charging){notice('');animate([{id:PREVIEWS[b.dataset.gaPreview],duplicate:false,guaranteed:false}],true);return;}
  if(b.dataset.gaPull)void act('pull',Number(b.dataset.gaPull));else if(b.dataset.gaExchange)void act('exchange',b.dataset.gaExchange);else if(b.hasAttribute('data-ga-refill'))void act('refill');
 },opts);
 stage.addEventListener('cancel',e=>{e.preventDefault();close();},opts);
 window.addEventListener('storage',e=>{if(e.key!==key||disposed)return;try{s=read();showStats();if(!charging)showBatch(s.lastBatch);}catch{notice(tr('Не удалось прочитать тестовое состояние.','Could not read demo state.'),true);}},opts);
 try{s=read();showStats();showBatch(s.lastBatch);}catch{notice(tr('Не удалось загрузить тестовую гачу. Проверь хранилище сайта.','Could not load demo gacha. Check site storage.'),true);area.querySelectorAll('[data-ga-pull],[data-ga-refill],[data-ga-preview]').forEach(b=>b.disabled=true);}
 return cleanup;
}
globalThis.OPBRGacha=Object.freeze({enabled,template,mount,mechanics:Object.freeze({fresh,pull,exchange,refill,sample,migrate,ITEMS,EXCHANGES,RARITIES,TOKENS})});
})();
