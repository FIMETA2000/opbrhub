(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const KEY='opbr.treasure.mirror.v1',limit=3;
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const gems='<img class="th-gem" src="assets/shop/gem.png" alt="">';
const modes={
 easy:{ru:'Лёгкий',en:'Easy',r:6,c:6,m:5,tag:'EAST BLUE',reward:20},
 medium:{ru:'Средний',en:'Medium',r:8,c:8,m:10,tag:'GRAND LINE',reward:40},
 hard:{ru:'Сложный',en:'Hard',r:10,c:10,m:18,tag:'NEW WORLD',reward:60},
 expert:{ru:'Очень сложный',en:'Very hard',r:12,c:10,m:28,tag:'LAUGH TALE',reward:100}
};
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const coin='<img class="th-coin" src="assets/profile/treasure-coin.svg" alt="">';
const flag='<img class="th-flag" src="assets/opbr-flag.svg" alt="">';
const trap='<svg class="th-trap" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M28 10q4-1 6-4" stroke="#edd2aa" stroke-width="3" stroke-linecap="round"/><path d="M25 10l5 5" stroke="#171e25" stroke-width="5" stroke-linecap="round"/><circle cx="17" cy="24" r="12.5" fill="#303a43" stroke="#0b1722" stroke-width="2"/><path d="M10 22q1-5 6-6" stroke="#92b4cc" stroke-width="4" stroke-linecap="round"/><path d="M32 3l2-2m1 5 4 1m-7 0-2 3" stroke="#ffe29a" stroke-width="2" stroke-linecap="round"/></svg>';
const neighbors=(i,r,c)=>{const out=[];const y=Math.floor(i/c),x=i%c;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const ny=y+dy,nx=x+dx;if((dy||dx)&&ny>=0&&ny<r&&nx>=0&&nx<c)out.push(ny*c+nx);}return out;};
function newGame(mode){const cfg=modes[mode];if(!cfg)throw Error('Unknown mode');return {mode,phase:'ready',bombs:[],open:[],flags:[],start:0,end:0,hit:null,moves:0};}
function layout(g,first,rng=Math.random){const cfg=modes[g.mode],excluded=new Set([first,...neighbors(first,cfg.r,cfg.c)]),pool=[];for(let i=0;i<cfg.r*cfg.c;i++)if(!excluded.has(i))pool.push(i);for(let i=pool.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}return pool.slice(0,cfg.m);}
const clue=(g,i)=>{const o=modes[g.mode],b=new Set(g.bombs);return neighbors(i,o.r,o.c).reduce((n,x)=>n+(b.has(x)?1:0),0);};
function reveal(g,i,now=Date.now(),rng=Math.random){
 const o=modes[g.mode];if(!Number.isInteger(i)||i<0||i>=o.r*o.c||g.open.includes(i)||g.flags.includes(i)||['won','lost'].includes(g.phase))return false;
 if(g.phase==='ready'){g.bombs=layout(g,i,rng);g.phase='active';g.start=now;}
 g.moves++;
 if(g.bombs.includes(i)){g.phase='lost';g.hit=i;g.end=now;return true;}
 const opened=new Set(g.open),bombs=new Set(g.bombs),marks=new Set(g.flags),queue=[i];while(queue.length){const x=queue.pop();if(opened.has(x)||bombs.has(x)||marks.has(x))continue;opened.add(x);if(clue(g,x)===0)for(const n of neighbors(x,o.r,o.c))if(!opened.has(n))queue.push(n);}
 g.open=[...opened];
 if(g.open.length===o.r*o.c-o.m){g.phase='won';g.end=now;}
 return true;
}
function mark(g,i){const o=modes[g.mode];if(!Number.isInteger(i)||i<0||i>=o.r*o.c||g.open.includes(i)||['won','lost'].includes(g.phase))return false;const p=g.flags.indexOf(i);if(p>=0){g.flags.splice(p,1);return true;}if(g.flags.length>=o.m)return false;g.flags.push(i);return true;}
function fresh(){return {game:newGame('easy'),records:{},day:day(),played:0,earned:0};}
function read(){
 try{const s=JSON.parse(localStorage.getItem(KEY));if(!s)return fresh();const g=s.game,o=g&&modes[g.mode];if(!o||!['ready','active','won','lost'].includes(g.phase))return fresh();
 const good=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>Number.isInteger(x)&&x>=0&&x<o.r*o.c);
 if(!good(g.bombs)||!good(g.open)||!good(g.flags)||g.flags.length>o.m||g.bombs.length!==(g.phase==='ready'?0:o.m)||g.open.some(x=>g.bombs.includes(x)||g.flags.includes(x)))return fresh();
 if(!Number.isFinite(g.start)||!Number.isFinite(g.end)||!Number.isSafeInteger(g.moves)||g.moves<0)return fresh();
 if(g.phase==='won'&&g.open.length!==o.r*o.c-o.m)return fresh();
 const records={};for(const k of Object.keys(modes)){const x=s.records?.[k];if(x&&Number.isFinite(x.best)&&x.best>=0&&Number.isSafeInteger(x.wins)&&x.wins>0)records[k]={best:x.best,wins:x.wins};}
 const next={game:g,records,day:typeof s.day==='string'?s.day:day(),played:Number.isSafeInteger(s.played)&&s.played>=0&&s.played<=limit?s.played:0,earned:Number.isSafeInteger(s.earned)&&s.earned>=0?s.earned:0};
 if(next.day<day()){next.day=day();next.played=0;}
 // Legacy active rounds continue in practice, no retroactive invented gem award.
 if(g.phase!=='ready'&&typeof g.id!=='string'){g.id='legacy-'+String(g.start);g.practice=true;}
 return next;
 }catch{return fresh();}
}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true;}catch{return false;}}
const earned=()=>{if(!enabled)return 0;try{return read().earned}catch{return 0;}};
const time=ms=>{const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
const chest='<svg viewBox="0 0 160 134" class="th-chest" aria-hidden="true"><defs><linearGradient id="th-gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0ae"/><stop offset=".46" stop-color="#da9b3e"/><stop offset="1" stop-color="#775124"/></linearGradient><linearGradient id="th-wood" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b87f45"/><stop offset="1" stop-color="#5c3329"/></linearGradient></defs><ellipse cx="80" cy="119" rx="69" ry="10" fill="#0005"/><g stroke="#50352c" stroke-width="3" stroke-linejoin="round"><path d="M20 50h120v67H20z" fill="url(#th-wood)"/><path d="M20 52c0-26 15-39 35-39h50c20 0 35 13 35 39z" fill="url(#th-wood)"/><path d="M20 50h120v9H20zM20 107h120v9H20zM31 27l12-9v99H31zM117 18l12 9v90h-12z" fill="url(#th-gold)"/><path d="M67 50h26v28H67z" fill="url(#th-gold)"/><circle cx="80" cy="61" r="4" fill="#56382b"/><path d="M80 62v9" stroke="#56382b" stroke-width="4"/></g><path d="M10 24l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM145 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe6a0"/></svg>';
function template(){
 return '<section class="th" data-th data-no-l10n><header class="th-hero"><div><a class="th-back" href="#minigames">← '+tr('Мини-игры','Mini-games')+'</a><p class="th-eyebrow">OPBRBASE / TREASURE HUNT</p><h1>'+tr('Охота за сокровищами','Treasure hunt')+'</h1><p>'+tr('Расшифруй карту, обходи ловушки и открой сундук пирата.','Read the map, avoid the traps and unlock the pirate’s chest.')+'</p></div><div class="th-hero-art">'+chest+'<span>TEST SERVER</span></div></header><div class="th-demo-limits"><b data-th-limit></b><span data-th-earned></span></div><div class="th-modes" data-th-modes></div><div class="th-main"><div class="th-map"><div class="th-stats"><div><small>'+tr('Ловушки','Traps')+'</small><b data-th-traps></b></div><div><small>'+tr('Открыто','Explored')+'</small><b data-th-open></b></div><div><small>'+tr('Время','Time')+'</small><b data-th-time>0:00</b></div><button type="button" class="th-reset" data-th-reset>'+tr('Новая игра','New game')+'</button></div><div class="th-toolbar"><div class="th-actions" role="group" aria-label="'+tr('Действие','Action')+'"><button type="button" data-th-action="dig" aria-pressed="true">◆ '+tr('Копать','Dig')+'</button><button type="button" data-th-action="flag" aria-pressed="false">'+flag+' '+tr('Флажок','Flag')+'</button></div><span>'+tr('ПК: правая кнопка — флаг','PC: right click to flag')+'</span></div><p class="th-status" data-th-status aria-live="polite"></p><div class="th-board" data-th-board></div></div><aside class="th-sidebar"><div class="th-progress-card"><p class="th-eyebrow">'+tr('КАРТА СОКРОВИЩ','TREASURE MAP')+'</p><div class="th-prize">'+chest+coin+'</div><h2 data-th-percent>0%</h2><div class="th-progress"><i data-th-progress></i></div><p data-th-record></p></div><div class="th-rules"><h3>'+tr('Как играть','How to play')+'</h3><p><b>1.</b> '+tr('Открывай клетки. Первый ход всегда безопасен.','Reveal tiles. Your first move is always safe.')+'</p><p><b>2.</b> '+tr('Число показывает количество соседних ловушек, включая диагонали.','A number tells you how many adjacent traps there are, including diagonals.')+'</p><p><b>3.</b> '+tr('Помечай подозрительные клетки флагом. Открой все безопасные клетки, чтобы победить.','Mark suspected traps with a flag. Reveal every safe tile to win.')+'</p></div></aside></div><p class="th-demo">'+tr('Зеркало: пробный игровой режим. Результаты хранятся только в этом браузере; настоящие гемы не начисляются.','Mirror: demo mode. Records are stored in this browser only; no real gems are awarded.')+'</p></section>';
}
function mount(root){
 const section=root.querySelector('[data-th]');if(!section||!enabled)return;
 let s=read(),action='dig',disposed=false,stored=true,clock,busy=false;
 const $=selector=>section.querySelector(selector),board=$('[data-th-board]'),modesWrap=$('[data-th-modes]'),elStatus=$('[data-th-status]');
 function currentTime(){const g=s.game;return g.phase==='ready'?0:Math.max(0,(g.end||Date.now())-g.start);}
 function record(){const g=s.game;if(g.phase==='won'){const old=s.records[g.mode];s.records[g.mode]={best:old?Math.min(old.best,currentTime()):currentTime(),wins:(old?.wins||0)+1};}}
 async function change(fn){
 if(busy||disposed||!enabled||!navigator.locks)return;busy=true;
 try{await navigator.locks.request(KEY,async()=>{s=read();const before=s.earned;const old=s.game.phase;const changed=fn(s);if(!changed)return;
 if(old!=='won'&&s.game.phase==='won'){record();if(!s.game.practice){s.earned+=modes[s.game.mode].reward;s.game.seasonEligible=true;}}
 stored=save(s);if(stored&&s.game.seasonEligible&&s.game.phase==='won')await globalThis.OPBRArcadeLeaderboard?.recordWin('treasure',s.game);
 if(stored&&['won','lost'].includes(s.game.phase))try{globalThis.OPBRAchievements?.recordGame('treasure',s.game.phase,s.game.id||String(s.game.start),s.game.mode)}catch{}
 if(stored&&s.earned!==before)window.dispatchEvent(new Event('opbr:gems-changed'));
 });}catch{stored=false;}finally{busy=false;paint();}
 }
 function paint(focus){
  if(disposed)return;const g=s.game,o=modes[g.mode],total=o.r*o.c-o.m,open=new Set(g.open),flags=new Set(g.flags),bombs=new Set(g.bombs),terminal=g.phase==='won'||g.phase==='lost';
  $('[data-th-limit]').textContent=tr('Попыток сегодня: ','Attempts today: ')+(limit-s.played)+' / '+limit;
 $('[data-th-earned]').innerHTML=gems+' '+s.earned+' '+tr('тестовых гемов','test gems earned');
 $('[data-th-reset]').disabled=s.played>=limit;
 modesWrap.innerHTML=Object.entries(modes).map(([key,v])=>'<button type="button" data-th-mode="'+key+'" aria-pressed="'+(g.mode===key)+'" class="th-mode'+(g.mode===key?' is-active':'')+'"><small>'+v.tag+'</small><b>'+tr(v.ru,v.en)+'</b><span>'+v.c+' × '+v.r+' · '+v.m+' '+tr('ловушек','traps')+'</span><strong>'+gems+' '+v.reward+'</strong></button>').join('');
  board.style.setProperty('--cols',o.c);board.style.setProperty('--rows',o.r);
  board.setAttribute('aria-label',tr('Карта сокровищ','Treasure map')+' '+o.c+' × '+o.r);
  board.innerHTML=Array.from({length:o.r*o.c},(_,i)=>{
   const revealed=open.has(i),marked=flags.has(i),mine=terminal&&bombs.has(i),incorrect=g.phase==='lost'&&marked&&!bombs.has(i),n=revealed?clue(g,i):0;
   const cls=['th-cell',revealed?'is-open':'',mine?'is-mine':'',marked?'is-flag':'',incorrect?'is-wrong':'',g.hit===i?'is-hit':'',revealed&&n?'clue-'+n:'',terminal?'is-terminal':''].filter(Boolean).join(' ');
   const label=tr('Клетка','Tile')+' '+(Math.floor(i/o.c)+1)+', '+(i%o.c+1)+' · '+(mine?tr('Ловушка','Trap'):incorrect?tr('Ошибочный флаг','Wrong flag'):revealed?n+' '+tr('соседних ловушек','nearby traps'):marked?tr('Флаг','Flag'):tr('Закрыта','Hidden'));
   return '<button type="button" data-th-cell="'+i+'" class="'+cls+'" aria-label="'+label+'" aria-disabled="'+(terminal||revealed)+'">'+(mine?(g.phase==='won'||marked?flag:trap):incorrect?flag+'<i>×</i>':revealed?(n?'<span>'+n+'</span>':'<i class="th-clear"></i>'):marked?flag:'<i class="th-dirt"></i>')+'</button>';
  }).join('');
  $('[data-th-traps]').innerHTML=flag+' '+(g.phase==='won'?0:Math.max(0,o.m-g.flags.length))+'/'+o.m;
  $('[data-th-open]').textContent=g.open.length+'/'+total;$('[data-th-time]').textContent=time(currentTime());
  const percent=Math.round(g.open.length/total*100);$('[data-th-percent]').textContent=percent+'%';$('[data-th-progress]').style.width=percent+'%';
  section.classList.toggle('th-playing',g.phase!=='ready');section.classList.toggle('th-victory',g.phase==='won');section.classList.toggle('th-defeat',g.phase==='lost');board.classList.toggle('is-terminal',terminal);
  const rec=s.records[g.mode];$('[data-th-record]').textContent=rec?tr('Рекорд: ','Best: ')+time(rec.best)+' · '+tr('Побед: ','Wins: ')+rec.wins:tr('Рекордов пока нет','No records yet');
  for(const b of section.querySelectorAll('[data-th-action]'))b.setAttribute('aria-pressed',String(b.dataset.thAction===action));
  elStatus.textContent=g.phase==='won'?tr('Сокровище найдено! Все безопасные клетки открыты.','Treasure found! All safe tiles have been revealed.'):g.phase==='lost'?tr('Попал в ловушку! Попробуй ещё раз.','You hit a trap! Try again.'):action==='flag'?tr('Режим флага: помечай подозрительные клетки.','Flag mode: mark suspected traps.'):g.phase==='ready'?tr('Выбери любую клетку, чтобы начать раскопки.','Choose any tile to start exploring.'):tr('Учитывай числа вокруг закрытых клеток.','Use the clues next to hidden tiles.');
  if(!stored)elStatus.textContent+=' '+tr('Не удалось сохранить прогресс в браузере.','Could not save progress in this browser.');
  if(Number.isInteger(focus))board.querySelector('[data-th-cell="'+focus+'"]')?.focus({preventScroll:true});
 }
 function play(i,how,focus=false){void change(st=>{const g=st.game;if(g.phase==='ready'&&how==='dig'){if(st.played>=limit)return false;const changed=reveal(g,i);if(changed){st.played++;g.id=crypto.randomUUID();g.practice=false;}return changed;}return how==='flag'?mark(g,i):reveal(g,i);});}
 function start(mode){if(!modes[mode])return;if(s.game.phase==='active'&&!confirm(tr('Начать новую раскопку? Текущая карта будет сброшена.','Start a new expedition? Your current map will reset.')))return;void change(st=>{if(st.played>=limit)return false;st.game=newGame(mode);action='dig';return true;});}
 function clicked(e){const b=e.target.closest('button');if(!b||!section.contains(b))return;if(b.hasAttribute('data-th-reset'))start(s.game.mode);else if(b.dataset.thMode)start(b.dataset.thMode);else if(b.dataset.thAction){action=b.dataset.thAction;paint();}else if(b.hasAttribute('data-th-cell'))play(Number(b.dataset.thCell),action,e.detail===0);}
 function right(e){const b=e.target.closest('[data-th-cell]');if(!b)return;e.preventDefault();play(Number(b.dataset.thCell),'flag');}
 function keys(e){const b=e.target.closest('[data-th-cell]');if(!b)return;const i=Number(b.dataset.thCell),o=modes[s.game.mode];if(e.key.toLowerCase()==='f'){e.preventDefault();play(i,'flag',true);return;}let n=i;if(e.key==='ArrowLeft'&&i%o.c)n--;else if(e.key==='ArrowRight'&&i%o.c<o.c-1)n++;else if(e.key==='ArrowUp'&&i>=o.c)n-=o.c;else if(e.key==='ArrowDown'&&i<o.c*(o.r-1))n+=o.c;else return;e.preventDefault();board.querySelector('[data-th-cell="'+n+'"]')?.focus({preventScroll:true});}
 section.addEventListener('click',clicked);board.addEventListener('contextmenu',right);board.addEventListener('keydown',keys);
 if(s.game.phase==='won'&&s.game.seasonEligible)void globalThis.OPBRArcadeLeaderboard?.recordWin('treasure',s.game);paint();clock=setInterval(()=>{if(s.game.phase==='active')$('[data-th-time]').textContent=time(currentTime());},1000);
 let done=false;const cleanup=()=>{if(done)return;done=true;disposed=true;clearInterval(clock);section.removeEventListener('click',clicked);board.removeEventListener('contextmenu',right);board.removeEventListener('keydown',keys);};root.opbrTreasureDispose=cleanup;return cleanup;
}
globalThis.OPBRTreasure=Object.freeze({enabled,template,mount,earned});
if(typeof module==='object'&&module.exports)module.exports={modes,newGame,layout,neighbors,clue,reveal,mark};
})();
