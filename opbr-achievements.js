(()=>{
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const KEY='opbr.achievements.mirror.v1',GOAL=100;
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const chars=()=>typeof REAL_OPBR!=='undefined'&&Array.isArray(REAL_OPBR.characters)?REAL_OPBR.characters:[];
const catalogue=()=>new Set(chars().map(c=>String(c.id)).filter(id=>/^[1-9]\d{0,8}$/.test(id)));
const words=text=>(String(text??'').match(/\p{L}[\p{L}\p{M}\p{N}]*(?:[-'’][\p{L}\p{M}\p{N}]+)*/gu)||[]).length;
const COMMON=Object.freeze([
 {id:'player',ru:'Игрок',en:'Player',condition:['Завершить одну партию в любой мини-игре.','Finish one round of any mini-game.'],goal:1},
 {id:'winner',ru:'Победитель',en:'Winner',condition:['Победить в любой мини-игре один раз.','Win any mini-game once.'],goal:1},
 {id:'regular',ru:'Завсегдатай',en:'Regular',condition:['Заходить на сайт 5 дней подряд.','Visit the site 5 days in a row.'],goal:5},
 {id:'commentator',ru:'Комментатор',en:'Commentator',condition:['Прокомментировать 5 разных персонажей (от 6 слов).','Comment on 5 different characters (6 or more words).'],goal:5},
 {id:'comrade',ru:'Товарищ',en:'Comrade',condition:['Добавить первого друга (заявка принята).','Add your first mutual friend.'],goal:1},
 {id:'fan',ru:'Фанат',en:'Fan',condition:['Выбрать 3 любимых персонажа в профиле.','Select 3 favorite characters in your profile.'],goal:3},
 {id:'medalist',ru:'Медальер',en:'Medalist',condition:['Опубликовать первый сет медалей.','Publish your first medal set.'],goal:1},
 {id:'tactician',ru:'Тактик',en:'Tactician',condition:['Опубликовать свой первый тир-лист.','Publish your first tier list.'],goal:1},
 {id:'buyer',ru:'Покупатель',en:'Buyer',condition:['Купить первый предмет в магазине сайта.','Buy your first item from the site shop.'],goal:1},
 {id:'stylist',ru:'Стилист',en:'Stylist',condition:['Установить первое нестандартное оформление профиля.','Equip your first non-default profile appearance.'],goal:1},
 {id:'versatile',ru:'Универсал',en:'Versatile',condition:['Завершить по одной партии во всех 3 мини-играх.','Finish one round in each of the 3 mini-games.'],goal:3}
].map(i=>Object.freeze({...i,rarity:'common'})));
const THINKER=Object.freeze({id:'thinker',ru:'Мыслитель',en:'Thinker',rarity:'elite',condition:['Оставь комментарии под 100 разными персонажами.','Leave comments on 100 different characters.'],goal:GOAL});
const UNCOMMON=Object.freeze([
 {id:'arcade-ace',ru:'Аркадный ас',en:'Arcade ace',condition:['Победить в мини-играх 10 раз в сумме.','Win 10 mini-games in total.'],goal:10},
 {id:'mnemonic',ru:'Мнемоник',en:'Mnemonic',condition:['Выиграть 3 партии «Найди пару» на сложном или выше.','Win 3 Memory rounds on Hard or above.'],goal:3},
 {id:'strategist',ru:'Стратег',en:'Strategist',condition:['Победить в OPBR 2048 на сложном или очень сложном.','Win OPBR 2048 on Hard or Very hard.'],goal:1},
 {id:'treasure-hunter',ru:'Кладоискатель',en:'Treasure hunter',condition:['Победить в охоте за сокровищами на сложном или выше.','Win Treasure Hunt on Hard or above.'],goal:1},
 {id:'veteran',ru:'Старожил',en:'Veteran',condition:['Посетить сайт в 14 разных дней, не обязательно подряд.','Visit the site on 14 different days, not necessarily consecutive.'],goal:14},
 {id:'reviewer',ru:'Обозреватель',en:'Reviewer',condition:['Прокомментировать 20 разных персонажей (от 6 слов).','Comment on 20 different characters (6 or more words).'],goal:20},
 {id:'social',ru:'Душа компании',en:'Life of the party',condition:['Добавить 5 друзей, которые приняли заявку.','Add 5 mutual friends.'],goal:5},
 {id:'collector',ru:'Коллекционер',en:'Collector',condition:['Купить 5 разных предметов в магазине.','Buy 5 different items from the shop.'],goal:5},
 {id:'medal-expert',ru:'Мастер медалей',en:'Medal master',condition:['Опубликовать 3 разных сета медалей.','Publish 3 distinct medal sets.'],goal:3},
 {id:'authority',ru:'Авторитет',en:'Authority',condition:['Получить лайки к комментариям от 5 разных игроков.','Receive likes on comments from 5 different players.'],goal:5},
 {id:'contender',ru:'Претендент',en:'Contender',condition:['Набрать 1 000 очков в течение одного сезона.','Earn 1,000 points during one season.'],goal:1000}
].map(i=>Object.freeze({...i,rarity:'uncommon'})));
const EPIC=Object.freeze([{"id":"arcade-king","ru":"Король аркад","en":"Arcade king","condition":["Одержать 50 побед в мини-играх в сумме.","Win 50 mini-games in total."],"goal":50,"rarity":"epic"},{"id":"memory-keeper","ru":"Хранитель памяти","en":"Memory keeper","condition":["Выиграть 10 партий «Найди пару» на очень сложном.","Win 10 Memory rounds on Very hard."],"goal":10,"rarity":"epic"},{"id":"strategy-genius","ru":"Гений стратегии","en":"Strategy genius","condition":["Выиграть 5 партий OPBR 2048 на очень сложном.","Win 5 OPBR 2048 rounds on Very hard."],"goal":5,"rarity":"epic"},{"id":"map-lord","ru":"Повелитель карт","en":"Lord of maps","condition":["Выиграть 5 партий охоты на очень сложном.","Win 5 Treasure Hunt rounds on Very hard."],"goal":5,"rarity":"epic"},{"id":"old-salt","ru":"Бывалый","en":"Old salt","condition":["Посетить сайт в 30 разных дней.","Visit the site on 30 different days."],"goal":30,"rarity":"epic"},{"id":"chronicler","ru":"Хроникёр","en":"Chronicler","condition":["Прокомментировать 50 разных персонажей (от 6 слов).","Comment on 50 different characters (at least 6 words)."],"goal":50,"rarity":"epic"},{"id":"ally","ru":"Союзник","en":"Ally","condition":["Добавить 15 друзей с принятыми заявками.","Add 15 mutual friends."],"goal":15,"rarity":"epic"},{"id":"treasurer","ru":"Казначей","en":"Treasurer","condition":["Купить 15 разных предметов в магазине.","Buy 15 different items in the shop."],"goal":15,"rarity":"epic"},{"id":"forge-master","ru":"Кузнец","en":"Blacksmith","condition":["Опубликовать 5 разных сетов медалей.","Publish 5 distinct medal sets."],"goal":5,"rarity":"epic"},{"id":"recognized","ru":"Признанный","en":"Recognized","condition":["Получить лайки к комментариям от 15 разных игроков.","Receive likes from 15 different players on comments."],"goal":15,"rarity":"epic"},{"id":"season-fighter","ru":"Боец сезона","en":"Season fighter","condition":["Набрать 3 500 очков в течение одного сезона.","Earn 3,500 points in a single season."],"goal":3500,"rarity":"epic"}]);
const ELITE=Object.freeze([{"id":"arcade-legend","ru":"Легенда аркад","en":"Arcade legend","condition":["Одержать 150 побед в мини-играх в сумме.","Win 150 mini-games in total."],"goal":150,"rarity":"elite"},{"id":"memory-phenomenon","ru":"Феномен памяти","en":"Memory phenomenon","condition":["Выиграть 30 партий «Найди пару» на очень сложном.","Win 30 Memory rounds on Very hard."],"goal":30,"rarity":"elite"},{"id":"2048-master","ru":"Мастер 2048","en":"2048 master","condition":["Выиграть 15 партий OPBR 2048 на очень сложном.","Win 15 OPBR 2048 rounds on Very hard."],"goal":15,"rarity":"elite"},{"id":"treasure-lord","ru":"Владыка кладов","en":"Treasure lord","condition":["Выиграть 15 партий охоты на очень сложном.","Win 15 Treasure Hunt rounds on Very hard."],"goal":15,"rarity":"elite"},{"id":"unbroken","ru":"Бессменный","en":"Unbroken","condition":["Заходить на сайт 30 дней подряд.","Visit the site 30 days in a row."],"goal":30,"rarity":"elite"},{"id":"admiral","ru":"Адмирал","en":"Admiral","condition":["Добавить 25 друзей, которые приняли заявку.","Add 25 mutual friends."],"goal":25,"rarity":"elite"},{"id":"vault","ru":"Сокровищница","en":"Treasure vault","condition":["Купить 25 разных предметов в магазине.","Buy 25 different items in the shop."],"goal":25,"rarity":"elite"},{"id":"medal-guru","ru":"Медальный гуру","en":"Medal guru","condition":["Опубликовать 10 разных сетов медалей.","Publish 10 distinct medal sets."],"goal":10,"rarity":"elite"},{"id":"honored-author","ru":"Почётный автор","en":"Honored author","condition":["Получить лайки к комментариям от 25 разных игроков.","Receive likes from 25 different players on comments."],"goal":25,"rarity":"elite"},{"id":"season-legend","ru":"Легенда сезона","en":"Season legend","condition":["Набрать 7 500 очков в течение одного сезона.","Earn 7,500 points in a single season."],"goal":7500,"rarity":"elite"}]);
const SPECIAL=Object.freeze({id:"pixel-champion",ru:"Чемпион мини-игр",en:"Mini-game champion",rarity:"special",condition:["Занять ТОП-1 по сумме очков всех трёх мини-игр по итогам 1-го сезона.","Finish #1 in total points across all three mini-games at the end of Season 1."],goal:1});
const GUNKO=Object.freeze({id:'holy-knight',ru:'Святой рыцарь',en:'Holy Knight',rarity:'special',upcoming:true,condition:['Будущая награда гачи Гунко. Получение пока недоступно.','Future Gunko gacha reward. Not yet obtainable.'],goal:1});
const ITEMS=Object.freeze([...COMMON,...UNCOMMON,...EPIC,THINKER,...ELITE,SPECIAL,GUNKO]),byId=new Map(ITEMS.map(i=>[i.id,i]));
const GAME_IDS=['memory','2048','treasure'],flags=['comrade','fan','medalist','tactician','buyer','stylist'];
const FILTERS=[['all','Все','All'],['common','Обычные','Common'],['uncommon','Необычные','Uncommon'],['epic','Эпические','Epic'],['elite','Элитные','Elite'],['special','Особые','Special']];
const nowDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fresh=()=>({qualifying:[],equipped:false,slots:[null,null,null],completed:[],won:false,flags:[],lastDay:'',streak:0,bestStreak:0,visitDays:[],gameWins:[],purchases:[],demoMetrics:{}});
function progressFor(s,id){
 const data=byId.get(id); if(!data||data.upcoming)return 0;
 let n=0;
 if(['thinker','commentator','reviewer','chronicler'].includes(id))n=s.qualifying.length;
 else if(id==='player')n=Number(s.completed.length>0);
 else if(id==='winner')n=Number(s.won);
 else if(id==='versatile')n=s.completed.length;
 else if(['regular','unbroken'].includes(id))n=s.bestStreak;
 else if(['arcade-ace','arcade-king','arcade-legend'].includes(id))n=Math.max(Number(s.won),s.gameWins.length);
 else if(id==='mnemonic')n=s.gameWins.filter(g=>g.game==='memory'&&['hard','expert'].includes(g.mode)).length;
 else if(id==='strategist')n=s.gameWins.filter(g=>g.game==='2048'&&['hard','expert'].includes(g.mode)).length;
 else if(id==='treasure-hunter')n=s.gameWins.filter(g=>g.game==='treasure'&&['hard','expert'].includes(g.mode)).length;
 else if(['memory-keeper','memory-phenomenon'].includes(id))n=s.gameWins.filter(g=>g.game==='memory'&&g.mode==='expert').length;
 else if(['strategy-genius','2048-master'].includes(id))n=s.gameWins.filter(g=>g.game==='2048'&&g.mode==='expert').length;
 else if(['map-lord','treasure-lord'].includes(id))n=s.gameWins.filter(g=>g.game==='treasure'&&g.mode==='expert').length;
 else if(['veteran','old-salt'].includes(id))n=s.visitDays.length;
 else if(['collector','treasurer','vault'].includes(id))n=s.purchases.length;
 else n=s.flags.includes(id)?data.goal:0;
 return Math.min(data.goal,Math.max(n,s.demoMetrics[id]||0));
}
const gachaOwned=id=>{try{return enabled&&globalThis.OPBRGachaV3Core?.read()?.owned?.includes(id)===true}catch{return false}};
 const unlocked=(s,id)=>byId.has(id)&&(id==='holy-knight'?gachaOwned(id):progressFor(s,id)>=byId.get(id).goal);
 const slotNumber=n=>Number.isInteger(n)&&n>=0&&n<3?n:0;let activeSlot=1;const slotLabel=n=>tr(['Левый слот','Центральный слот','Правый слот'][n],['Left slot','Middle slot','Right slot'][n]);
function read(){
 if(!enabled)return fresh();
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)||'null'),ids=catalogue();
  const qualifying=Array.isArray(raw?.qualifying)?[...new Set(raw.qualifying.map(String).filter(id=>ids.has(id)))]:[];
  const s={qualifying,equipped:false,completed:Array.isArray(raw?.completed)?GAME_IDS.filter(x=>raw.completed.includes(x)):[],won:raw?.won===true,flags:Array.isArray(raw?.flags)?flags.filter(x=>raw.flags.includes(x)):[],lastDay:/^\d{4}-\d{2}-\d{2}$/.test(raw?.lastDay||'')?raw.lastDay:'',streak:Math.min(100000,Math.max(0,Number.isSafeInteger(raw?.streak)?raw.streak:0)),bestStreak:Math.min(100000,Math.max(0,Number.isSafeInteger(raw?.bestStreak)?raw.bestStreak:0))};
  s.visitDays=Array.isArray(raw?.visitDays)?[...new Set(raw.visitDays.filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)))].slice(-1000):s.lastDay?[s.lastDay]:[];
  // V2 had only a consecutive streak. Reconstruct only the known consecutive dates.
  if(!Array.isArray(raw?.visitDays)&&s.lastDay&&s.streak>1)for(let k=1;k<Math.min(s.streak,14);k++){const d=new Date(Date.parse(s.lastDay+'T00:00Z')-86400000*k);if(Number.isFinite(d.getTime()))s.visitDays.push(d.toISOString().slice(0,10));}
  const seen=new Set();s.gameWins=Array.isArray(raw?.gameWins)?raw.gameWins.filter(g=>g&&GAME_IDS.includes(g.game)&&['easy','medium','hard','expert'].includes(g.mode)&&typeof g.id==='string'&&g.id.length<=100&&!seen.has(g.game+':'+g.id)&&seen.add(g.game+':'+g.id)).slice(0,1000):[];
  s.purchases=Array.isArray(raw?.purchases)?[...new Set(raw.purchases.filter(id=>typeof id==='string'&&/^[a-z0-9-]{1,100}$/.test(id)))].slice(0,500):[];
  s.demoMetrics=Object.fromEntries([...UNCOMMON,...EPIC,...ELITE,SPECIAL].filter(i=>Number.isSafeInteger(raw?.demoMetrics?.[i.id])&&raw.demoMetrics[i.id]>=0).map(i=>[i.id,Math.min(i.goal,raw.demoMetrics[i.id])]));
  const selected=raw?.equipped===true?'thinker':raw?.equipped;
  const used=new Set();const rawSlots=Array.isArray(raw?.slots)?raw.slots:[null,selected,null];s.slots=Array.from({length:3},(_,n)=>{const id=rawSlots[n];if(!unlocked(s,id)||used.has(id))return null;used.add(id);return id});s.equipped=s.slots[1]||false;
  return s;
 }catch{return fresh();}
}
function write(s){if(!enabled)throw Error('MIRROR_ONLY');localStorage.setItem(KEY,JSON.stringify(s));return s;}
function visit(day=nowDay()){
 if(!enabled)return;const s=read();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<=s.lastDay)return;
 const delta=(Date.parse(day+'T00:00Z')-Date.parse(s.lastDay+'T00:00Z'))/86400000;
 s.streak=delta===1?s.streak+1:1;s.lastDay=day;s.bestStreak=Math.max(s.bestStreak,s.streak);if(!s.visitDays.includes(day))s.visitDays.push(day);write(s);
}
function record(character,text){
 if(!enabled)throw Error('MIRROR_ONLY');
 const id=String(character),s=read(),count=words(text);
 if(!catalogue().has(id))throw Error('UNKNOWN_CHARACTER');
 if(count<6)return {status:'too-short',count,progress:s.qualifying.length};
 if(s.qualifying.includes(id))return {status:'duplicate',count,progress:s.qualifying.length};
 s.qualifying.push(id);write(s);
 return {status:'credited',count,progress:s.qualifying.length,unlocked:s.qualifying.length===GOAL};
}
function recordGame(game,outcome,roundId,mode){
 if(!enabled||!GAME_IDS.includes(game)||!['won','lost'].includes(outcome))return false;
 const s=read();let changed=false;
 if(!s.completed.includes(game)){s.completed.push(game);changed=true;}
 if(outcome==='won'&&!s.won){s.won=true;changed=true;}
 if(outcome==='won'&&typeof roundId==='string'&&roundId.length>0&&roundId.length<=100&&['easy','medium','hard','expert'].includes(mode)&&!s.gameWins.some(g=>g.game===game&&g.id===roundId)&&s.gameWins.length<1000){s.gameWins.push({game,id:roundId,mode});changed=true;}
 if(changed)write(s);return changed;
}
function recordPurchases(items){if(!enabled||!Array.isArray(items))return;const s=read();let changed=false;for(const id of items){if(typeof id==='string'&&/^[a-z0-9-]{1,100}$/.test(id)&&!s.purchases.includes(id)&&s.purchases.length<500){s.purchases.push(id);changed=true;}}if(s.purchases.length&&!s.flags.includes('buyer')){s.flags.push('buyer');changed=true;}if(changed)write(s);return changed;}
function recordFlag(id){if(!enabled||!flags.includes(id))return false;const s=read();if(!s.flags.includes(id)){s.flags.push(id);write(s);}return true;}
function equip(id,on=true,slot=activeSlot){
 const s=read();if(!enabled)return false;slot=slotNumber(slot);if(id===true||id===false){on=id;id='thinker';}
 if(on&&!unlocked(s,id))return false;
 if(on){s.slots=s.slots.map(x=>x===id?null:x);s.slots[slot]=id;}else if(!id||s.slots[slot]===id)s.slots[slot]=null;s.equipped=s.slots[1]||false;write(s);return true;
}
function syncLocal(){
 if(!enabled)return;
 visit();
 // Read existing demo results, including earlier wins; no main-account access.
 for(const g of GAME_IDS){try{
  let d=JSON.parse(localStorage.getItem(g==='memory'?'opbr.memory.mirror.v1':g==='2048'?'opbr.2048.mirror.v2':'opbr.treasure.mirror.v1')||'null');
  if(g==='memory'&&d?.round?.won)recordGame(g,'won',d.round.id,d.round.mode);else if(g==='memory'&&d?.earned>0)recordGame(g,'won');
  if(g==='2048'&&d?.round&&!d.round.legacy&&['won','lost'].includes(d.round.status))recordGame(g,d.round.status,d.round.id,d.round.mode);
  if(g==='2048'&&d?.earned>0)recordGame(g,'won');
  if(g==='treasure'&&Object.values(d?.records||{}).some(x=>x?.wins>0))recordGame(g,'won');
  if(g==='treasure'&&['won','lost'].includes(d?.game?.phase))recordGame(g,d.game.phase,String(d.game.start),d.game.mode);
 }catch{}}
}
const titleArtPath=i=>i.id==='thinker'?tr('assets/titles/thinker-gold-v2','assets/titles/en/thinker-gold-v2'):tr('assets/titles/','assets/titles/en/')+i.rarity+'/'+i.id;
const art=(i=THINKER,cls='')=>{
 const path=titleArtPath(i),alt=tr(i.ru,i.en),animated=['epic','elite','special'].includes(i.rarity),lazy=cls==='ach-profile-title'?'':' loading="lazy"';
 if(animated)return '<picture class="ach-title '+(i.id==='pixel-champion'?'ach-pixel-title ':'')+cls+'"><source media="(prefers-reduced-motion: reduce)" srcset="'+path+'.png"><img src="'+path+'.webp" alt="'+alt+'" width="'+(i.id==='holy-knight'?800:i.id==='pixel-champion'?960:576)+'" height="'+(i.id==='holy-knight'?272:i.id==='pixel-champion'?300:i.id==='thinker'?170:148)+'" draggable="false"'+lazy+'></picture>';
 return '<span class="ach-title '+(i.rarity==='uncommon'?'ach-uncommon-title ':'')+cls+'"><img src="'+path+'.png" alt="'+alt+'" width="768" height="'+(i.rarity==='uncommon'?188:170)+'" draggable="false"'+lazy+'></span>';
};
function seasonReward(now=Date.now()){
 if(!enabled)return '';
 const start=1797962029539,end=Date.parse('2027-01-11T22:00:00Z');
 const status=now<start?tr('Скоро начнётся','Coming soon'):now<end?tr('Сезон активен','Season active'):tr('Сезон завершён','Season ended');
 return '<section class="arc-season-prize" data-opbr-season="1" aria-label="'+tr('Сезон 1: награды','Season 1 rewards')+'"><div class="arc-season-copy"><div class="arc-season-kicker"><span class="arc-season-num">'+tr('СЕЗОН 01','SEASON 01')+'</span><span class="arc-season-state">'+status+'</span></div><h2>'+tr('Гонка за чемпионство','Race for the crown')+'</h2><p class="arc-season-dates">'+tr('22 декабря 2026 — 11 января 2027 · 21 день','22 Dec 2026 — 11 Jan 2027 · 21 days')+'</p><p>'+tr('Играй в любые из трёх мини-игр: все очки складываются в едином рейтинге.','Play any of the three mini-games: all points count toward one leaderboard.')+'</p><div class="arc-season-games"><span>'+tr('Найди пару','Find the pair')+'</span><span>OPBR 2048</span><span>'+tr('Охота за сокровищами','Treasure hunt')+'</span></div></div><div class="arc-season-award"><div class="arc-season-award-head"><span>'+tr('НАГРАДА 1-ГО СЕЗОНА','SEASON 1 REWARD')+'</span><strong>TOP 1</strong></div>'+art(SPECIAL,'arc-season-title')+'<strong class="arc-season-name">'+tr(SPECIAL.ru,SPECIAL.en)+'</strong><p>'+tr('Только игрок с наибольшей суммой очков на момент окончания сезона.','Awarded to the player with the highest total points at the end of the season.')+'</p><small>'+tr('Предпросмотр на тестовом сайте.','Preview on the test site.')+'</small><a class="chip" href="#achievements/special">'+tr('Особый титул','Special title')+' →</a></div></section>';
}
const profileBadge=()=>{const s=read();return enabled&&s.equipped&&unlocked(s,s.equipped)?art(byId.get(s.equipped),'ach-profile-title'):'';};
const chatBadge=id=>{const i=byId.get(id);if(!i)return '';const path=titleArtPath(i);const label=tr(i.ru,i.en);const animated=['epic','elite','special'].includes(i.rarity),tag=animated?'picture':'span',cls=i.rarity==='uncommon'?' ach-uncommon-title':'';return '<'+tag+' class="opbr-chat-title-mini'+cls+'" title="'+label+'">'+(animated?'<source media="(prefers-reduced-motion: reduce)" srcset="'+path+'.png">':'')+'<img src="'+path+(animated?'.webp':'.png')+'" alt="'+label+'" loading="lazy" decoding="async" draggable="false"></'+tag+'>';};
const selectedSlot=(s,id)=>s.slots[activeSlot]===id;const anySlot=(s,id)=>s.slots.indexOf(id);
function slotPicker(s){return '<div class="ach-slot-picker" data-ach-slot-picker><p>'+tr('Выберите слот, затем нажмите на титул. В чате виден только левый слот.','Choose a slot, then a title. Only the left slot is shown in chat.')+'</p><div class="ach-slot-controls">'+s.slots.map((id,n)=>'<div class="ach-slot-control"><button type="button" class="ach-slot-select" data-ach-slot="'+n+'" aria-pressed="'+(n===activeSlot)+'">'+(id?art(byId.get(id)):'<span class="ach-slot-empty">＋ '+tr('Выбрать','Choose')+'</span>')+'</button>'+(id?'<button type="button" class="chip ach-slot-clear" data-ach-clear="'+n+'">'+tr('Снять','Clear')+'</button>':'')+'</div>').join('')+'</div></div>'; }
function profileSlots(ids,editable=false){const slots=Array.isArray(ids)&&ids.length===3?ids:read().slots;return '<div class="player-title-strip player-title-slots">'+slots.map((id,n)=>{const badge=id&&byId.has(id)?art(byId.get(id),'ach-profile-title'):'<span class="player-title-empty">'+(editable?'＋ '+tr('Выбрать титул','Choose title'):tr('Нет титула','No title'))+'</span>';const body=badge;return editable?'<a class="player-title-slot" href="#player/titles?slot='+n+'" aria-label="'+slotLabel(n)+'">'+body+'</a>':'<div class="player-title-slot">'+body+'</div>'}).join('')+'</div>'; }
const nextCharacter=s=>chars().find(c=>!s.qualifying.includes(String(c.id)));
function tile(i,s){
 if(i.upcoming&&!unlocked(s,i.id))return '<article class="ach-tile ach-tile-special ach-tile-gunko" data-ach-id="'+i.id+'"><div class="ach-reward"><span class="ach-rarity">'+tr('ОСОБЫЙ · ГАЧА','SPECIAL · GACHA')+'</span>'+art(i)+'</div><div class="ach-copy"><span class="ach-status">'+tr('Скоро','Coming soon')+'</span><h2>'+tr(i.ru,i.en)+'</h2><p>'+tr(...i.condition)+'</p><div class="ach-actions"><button type="button" class="chip" disabled>'+tr('Пока закрыто','Not yet available')+'</button></div></div></article>';
 const n=progressFor(s,i.id),done=unlocked(s,i.id),selected=selectedSlot(s,i.id),elite=i.rarity==='elite';
 const next=nextCharacter(s),comment=['thinker','commentator','reviewer','chronicler'].includes(i.id);
 return '<article class="ach-tile ach-tile-'+i.rarity+'" data-ach-id="'+i.id+'"><div class="ach-reward"><span class="ach-rarity">'+(elite?tr('ЭЛИТНЫЙ · ЗОЛОТОЙ','ELITE · GOLD'):i.rarity==='uncommon'?tr('НЕОБЫЧНЫЙ · СИНИЙ','UNCOMMON · BLUE'):i.rarity==='epic'?tr('ЭПИЧНЫЙ · ФИОЛЕТОВЫЙ','EPIC · PURPLE'):i.rarity==='special'?tr('ОСОБЫЙ · СЕЗОН 1 · ТОП-1','SPECIAL · SEASON 1 · TOP 1'):tr('ОБЫЧНЫЙ','COMMON'))+'</span>'+art(i)+'</div><div class="ach-copy"><span class="ach-status'+(done?' done':'')+'">'+(selected?tr('Установлен','Equipped'):done?tr('Получено','Unlocked'):tr('Не получено','Locked'))+'</span><h2>'+tr(i.ru,i.en)+'</h2><p>'+tr(...i.condition)+'</p>'+(i.id==='thinker'?'<small>'+tr('От 6 слов; каждый персонаж засчитывается только один раз.','6 or more words; each character counts only once.')+'</small>':i.rarity==='special'?'<small>'+tr('Раздел только для предпросмотра; настоящий победитель определяется сервером после сезона.','Preview only; the actual winner is determined by the server after the season.')+'</small>':'')+'<div class="ach-counter"><span>'+tr('Прогресс','Progress')+'</span><b>'+n+' / '+i.goal+'</b></div><div class="ach-meter" role="progressbar" aria-label="'+tr('Прогресс достижения','Achievement progress')+'" aria-valuemin="0" aria-valuemax="'+i.goal+'" aria-valuenow="'+n+'"><i style="width:'+n/i.goal*100+'%"></i></div><div class="ach-actions">'+(done?'<button class="btn" type="button" data-ach-equip="'+i.id+'" data-ach-on="'+(selected?'0':'1')+'">'+(selected?tr('Снять','Unequip'):(anySlot(s,i.id)>=0?tr('Переместить','Move'):tr('В слот','Equip in slot')))+'</button>':comment&&next?'<a class="chip" href="#profile/'+Number(next.id)+'/reviews">'+tr('Комментировать','Comment')+' →</a>':['player','winner','versatile','arcade-ace','mnemonic','strategist','treasure-hunter','arcade-king','memory-keeper','strategy-genius','map-lord','arcade-legend','memory-phenomenon','2048-master','treasure-lord','pixel-champion'].includes(i.id)?'<a class="chip" href="#minigames">'+tr('Играть','Play')+' →</a>':'<button class="chip" disabled>'+tr('Титул закрыт','Title locked')+'</button>')+'</div></div></article>';
}
// Profile customization: all titles can be inspected, but only earned ones can be equipped.
function editorTemplate(filter='all'){
 if(!enabled)return '';
 if(!FILTERS.some(([id])=>id===filter))filter='all';
 const s=read(),visible=ITEMS.filter(i=>filter==='all'||i.rarity===filter),n=ITEMS.filter(i=>unlocked(s,i.id)).length;
 const lock='<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>';
 return '<div class="ach-editor-top" data-no-l10n><p>'+tr('Выбери один из заработанных титулов. Закрытые титулы можно посмотреть, но нельзя установить.','Choose any title you have earned. Locked titles can be viewed but not equipped.')+'</p>'+slotPicker(s)+'<div class="ach-editor-count"><strong>'+n+' / '+ITEMS.length+' '+tr('открыто','unlocked')+'</strong><a class="chip" href="#achievements">'+tr('Все достижения','All achievements')+' →</a></div><div class="ach-filters" role="group" aria-label="'+tr('Редкость титула','Title rarity')+'">'+FILTERS.map(([id,ru,en])=>'<button type="button" class="chip" data-title-editor-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+tr(ru,en)+'</button>').join('')+'</div><div class="ach-editor-grid">'+visible.map(i=>{
  const done=unlocked(s,i.id),selected=selectedSlot(s,i.id),n=progressFor(s,i.id),rarity=FILTERS.find(x=>x[0]===i.rarity);
  return '<article class="ach-tile ach-tile-'+i.rarity+' ach-editor-item'+(!done?' is-locked':'')+'" data-editor-title="'+i.id+'"><div class="ach-reward"><span class="ach-rarity">'+tr(rarity[1],rarity[2])+'</span>'+art(i)+'</div><div class="ach-editor-copy"><strong>'+tr(i.ru,i.en)+'</strong><p>'+tr(...i.condition)+'</p><span class="ach-editor-progress">'+(i.upcoming?tr('Скоро в гаче','Coming to gacha'):n+' / '+i.goal)+'</span><button type="button" class="'+(done?'btn':'chip')+'" data-title-editor-equip="'+i.id+'" data-on="'+(selected?'0':'1')+'"'+(!done?' disabled aria-disabled="true"':'')+'>'+(selected?tr('Снять титул','Unequip'):done?(anySlot(s,i.id)>=0?tr('Переместить','Move'):tr('В слот','Equip in slot')):lock+tr('Закрыто','Locked'))+'</button></div></article>';
 }).join('')+'</div></div>';
}
function mountEditor(root,onChange){
 if(!enabled||!root)return;
 syncLocal();
 let filter=root.dataset.achEditorFilter||'all';const requested=new URLSearchParams(location.hash.split('?')[1]||'').get('slot');if(requested!==null)activeSlot=slotNumber(Number(requested));
 const paint=()=>{root.dataset.achEditorFilter=filter;root.innerHTML=editorTemplate(filter)};
 root.onclick=e=>{
  const f=e.target.closest('[data-title-editor-filter]'),b=e.target.closest('[data-title-editor-equip]'),pick=e.target.closest('[data-ach-slot]'),clear=e.target.closest('[data-ach-clear]');if(pick){activeSlot=slotNumber(Number(pick.dataset.achSlot));paint();return;}if(clear){equip(null,false,slotNumber(Number(clear.dataset.achClear)));paint();onChange?.();return;}
  if(f&&root.contains(f)){filter=f.dataset.titleEditorFilter;paint();return}
  if(!b||!root.contains(b)||b.disabled)return;
  const id=b.dataset.titleEditorEquip;
  if(!unlocked(read(),id))return; // A crafted click cannot equip a locked title.
  if(equip(id,b.dataset.on==='1')){paint();onChange?.()}
 };
 paint();
}
function template(filter='all'){
 if(!FILTERS.some(([id])=>id===filter))filter='all';
 const s=read(),visible=ITEMS.filter(i=>filter==='all'||i.rarity===filter),n=ITEMS.filter(i=>unlocked(s,i.id)).length;
 return '<section class="ach-page" data-no-l10n><header class="ach-hero"><div><p class="eyebrow">OPBRBASE / ACHIEVEMENTS</p><h1>'+tr('Достижения','Achievements')+'</h1><p>'+tr('Открывай уникальные титулы и украшай свой профиль.','Unlock unique titles and decorate your profile.')+'</p></div><span class="ach-demo-label">'+tr('ТЕСТОВОЕ ЗЕРКАЛО','TEST MIRROR')+'</span></header><div class="ach-section-head"><h2>'+tr('Титулы','Titles')+'</h2><div><span>'+n+' / '+ITEMS.length+' '+tr('получено','unlocked')+'</span><a class="chip" href="#player">'+tr('Мой профиль','My profile')+'</a></div></div>'+slotPicker(s)+'<div class="ach-filters" role="group" aria-label="'+tr('Редкость титула','Title rarity')+'">'+FILTERS.map(([id,ru,en])=>'<button type="button" class="chip" data-ach-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+tr(ru,en)+'</button>').join('')+'</div><div class="ach-collection">'+(visible.length?visible.map(i=>tile(i,s)).join(''):'<div class="ach-empty">'+tr('В этой редкости пока нет титулов.','No titles in this rarity yet.')+'</div>')+'</div><details class="ach-test"><summary>'+tr('Тестовые инструменты','Demo tools')+'</summary><p>'+tr('На зеркале прогресс хранится локально. Тестовые действия и комментарии не отправляются на основной сайт.','On the mirror, progress is stored locally. Demo actions and comments are never posted to production.')+'</p><div class="ach-actions"><button type="button" class="chip" data-ach-demo99>'+tr('Тест: установить 99/100','Test: set 99/100')+'</button><button type="button" class="chip" data-ach-simall>'+tr('Тест: открыть обычные титулы','Test: unlock common titles')+'</button><button type="button" class="chip" data-ach-simblue>'+tr('Тест: открыть необычные титулы','Test: unlock uncommon titles')+'</button><button type="button" class="chip" data-ach-simepic>'+tr('Тест: открыть эпичные','Test: unlock epic titles')+'</button><button type="button" class="chip" data-ach-simelite>'+tr('Тест: открыть элитные','Test: unlock elite titles')+'</button><button type="button" class="chip" data-ach-simspecial>'+tr('Тест: пример чемпиона','Test: champion preview')+'</button><button type="button" class="chip" data-ach-reset>'+tr('Сбросить тестовый прогресс','Reset demo progress')+'</button></div><p>'+tr('В реальном релизе социальные действия и дни посещения будут проверяться сервером.','In production, social actions and visit days will be verified server-side.')+'</p></details></section>';
}
function simulateCommon(){
 if(!enabled)return;const s=read();s.completed=[...GAME_IDS];s.won=true;s.bestStreak=Math.max(s.bestStreak,5);s.flags=[...flags];
 for(const id of catalogue()){if(s.qualifying.length>=5)break;if(!s.qualifying.includes(id))s.qualifying.push(id);}write(s);
}
function simulateUncommon(){if(!enabled)return;const s=read();s.demoMetrics={...s.demoMetrics,...Object.fromEntries(UNCOMMON.map(i=>[i.id,i.goal]))};write(s);}
function simulateTier(rarity){if(!enabled||!['epic','elite','special'].includes(rarity))return;const s=read();const list=rarity==='epic'?EPIC:rarity==='elite'?ELITE:[SPECIAL];s.demoMetrics={...s.demoMetrics,...Object.fromEntries(list.map(i=>[i.id,i.goal]))};write(s);}
function mount(root,initialFilter){
 if(!enabled||!root)return;syncLocal();
 let filter=FILTERS.some(([id])=>id===initialFilter)?initialFilter:'all';
 const paint=()=>{root.innerHTML=template(filter);root.querySelectorAll('[data-ach-filter]').forEach(b=>b.addEventListener('click',e=>{filter=e.currentTarget.dataset.achFilter;paint()}));root.querySelectorAll('[data-ach-slot]').forEach(b=>b.addEventListener('click',()=>{activeSlot=slotNumber(Number(b.dataset.achSlot));paint()}));root.querySelectorAll('[data-ach-clear]').forEach(b=>b.addEventListener('click',()=>{equip(null,false,slotNumber(Number(b.dataset.achClear)));paint()}));root.querySelectorAll('[data-ach-equip]').forEach(b=>b.addEventListener('click',e=>{equip(e.currentTarget.dataset.achEquip,e.currentTarget.dataset.achOn==='1');paint()}));root.querySelector('[data-ach-demo99]')?.addEventListener('click',()=>{const s=read();s.qualifying=[...new Set([...s.qualifying,...catalogue()])].slice(0,Math.max(99,s.qualifying.length));write(s);paint()});root.querySelector('[data-ach-simall]')?.addEventListener('click',()=>{simulateCommon();paint()});root.querySelector('[data-ach-simblue]')?.addEventListener('click',()=>{simulateUncommon();paint()});for(const [button,rarity] of [['simepic','epic'],['simelite','elite'],['simspecial','special']])root.querySelector('[data-ach-'+button+']')?.addEventListener('click',()=>{simulateTier(rarity);paint()});root.querySelector('[data-ach-reset]')?.addEventListener('click',()=>{write(fresh());paint()});};
 paint();if(globalThis.OPBRTokens?.demo===true)globalThis.OPBRTokens.owned().then(items=>{if(Array.isArray(items)&&items.length&&recordPurchases(items)&&root.isConnected&&root.querySelector('.ach-page'))paint()}).catch(()=>{});
}
function mountComment(root,character){
 if(!enabled||!root||!catalogue().has(String(character))||root.querySelector('[data-ach-demo-comment]'))return;
 const box=document.createElement('section');box.className='ach-comment';box.dataset.achDemoComment='';box.setAttribute('data-no-l10n','');
 box.innerHTML='<div class="ach-comment-head"><b>'+tr('Мыслитель · тестовый комментарий','Thinker · demo comment')+'</b><a href="#achievements">'+tr('Достижения','Achievements')+' →</a></div><p>'+tr('Проверь прогресс за 100 разных персонажей. Этот комментарий не будет опубликован.','Test progress towards 100 different characters. This comment will not be published.')+'</p><form><label>'+tr('Комментарий (от 6 слов)','Comment (at least 6 words)')+'<textarea required maxlength="1200" rows="3"></textarea></label><div class="ach-actions"><button type="submit" class="btn alt">'+tr('Засчитать тестовый комментарий','Count demo comment')+'</button><span data-ach-comment-count></span></div></form><p data-ach-comment-message role="status"></p>';
 const input=box.querySelector('textarea'),status=box.querySelector('[data-ach-comment-message]'),count=box.querySelector('[data-ach-comment-count]');
 const sync=()=>{count.textContent=tr('Слов: ','Words: ')+words(input.value)+' · '+Math.min(GOAL,read().qualifying.length)+'/100';};
 input.addEventListener('input',sync);box.querySelector('form').onsubmit=e=>{e.preventDefault();try{const r=record(character,input.value);status.textContent=r.status==='too-short'?tr('Нужно минимум 6 слов.','At least 6 words required.'):r.status==='duplicate'?tr('Этот персонаж уже засчитан.','This character has already been counted.'):r.unlocked?tr('Титул «Мыслитель» получен!','Thinker title unlocked!'):tr('Персонаж засчитан.','Character counted.');sync();}catch{status.textContent=tr('Не удалось сохранить тестовый прогресс.','Unable to store demo progress.')}};
 if(read().qualifying.includes(String(character)))status.textContent=tr('Этот персонаж уже засчитан.','This character has already been counted.');
 root.prepend(box);sync();
}
if(enabled){try{visit()}catch{}}
globalThis.OPBRAchievements=Object.freeze({enabled,template,mount,mountComment,seasonReward,profileBadge,profileSlots,chatBadge,currentSlots:()=>read().slots.slice(),selectedSlots:async()=>read().slots.slice(),editorTemplate,mountEditor,recordGame,recordFlag,visit,mechanics:Object.freeze({words,read,record,equip,recordGame,recordFlag,visit,progressFor,simulateCommon,simulateUncommon,simulateTier,recordPurchases,unlocked})});
})();
