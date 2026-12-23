(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const key='opbr.2048.mirror.v2';
const chars=[
 [11,'Коби','Koby','2★','#6ca7c5'],
 [20,'Багги','Buggy','3★','#65c8bc'],
 [34,'Зоро','Zoro','3★','#8bcf71'],
 [40,'Луффи','Luffy','Step Up','#6ea8ef'],
 [65,'Санджи','Sanji','Step Up','#b799ed'],
 [149,'Эйс','Ace','Step Up','#f0a857'],
 [99,'Кайдо','Kaido','BF','#dd925c'],
 [171,'Ло','Law','BF','#efbc70'],
 [218,'Шанкс','Shanks','EX','#ff895e'],
 [154,'Роджер','Roger','EX','#f8cf69'],
 [260,'Луффи G5','Luffy G5','EX','#f1ead4']
].map((x,i)=>({id:x[0],ru:x[1],en:x[2],rarity:x[3],color:x[4],value:2**(i+1),image:({218:'images/characters/ex-red-shanks-related.png',154:'images/characters/ex-v1-roger-related.png',260:'images/characters/ex-v2-luffy-related.png'})[x[0]]||'images/db/'+x[0]+'-art.webp'}));
const levels=new Map(chars.map(c=>[c.value,c]));
const directions=['left','up','down','right'];
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const charName=c=>tr(c.ru,c.en);
const fmt=n=>n.toLocaleString(tr('ru-RU','en-US'));
function lineIndexes(direction,n){
 const horizontal=direction==='left'||direction==='right', reverse=direction==='right'||direction==='down';
 return Array.from({length:4},(_,k)=>{
  const j=reverse?3-k:k; return horizontal?n*4+j:j*4+n;
 });
}
// One merge per tile in any swipe. Track source positions so the UI can animate actual movement.
function move(board,direction){
 if(!directions.includes(direction))throw Error('invalid direction');
 if(!Array.isArray(board)||board.length!==16)throw Error('invalid board');
 const next=Array(16).fill(0),motions={};let points=0,merges=0;
 for(let k=0;k<4;k++){
  const list=lineIndexes(direction,k), occupied=list.filter(i=>board[i]>0);let cursor=0;
  for(let p=0;p<occupied.length;){
   const from=occupied[p++], value=board[from], target=list[cursor++];
   if(p<occupied.length&&board[occupied[p]]===value){
    const other=occupied[p++];next[target]=value*2;points+=value*2;merges++;
    motions[target]={from,other,merged:true};
   }else{next[target]=value;motions[target]={from,merged:false};}
  }
 }
 return {board:next,points,merges,motions,changed:next.some((n,i)=>n!==board[i])};
}
function spawn(board,rng=Math.random){
 const empty=board.flatMap((n,i)=>n===0?[i]:[]);
 if(!empty.length)return {board:[...board],index:-1};
 const index=empty[Math.min(empty.length-1,Math.max(0,Math.floor(rng()*empty.length)))],next=[...board];
 next[index]=rng()<0.9?2:4;return {board:next,index};
}
function hasMoves(board){return board.includes(0)||directions.some(d=>move(board,d).changed);}
function phase(board,target=2048){return board.some(n=>n>=target)?'won':hasMoves(board)?'active':'lost';}
const legacyKey='opbr.2048.mirror.v1',limit=3;
const modes=Object.freeze({
 easy:{ru:'Лёгкий',en:'Easy',target:256,reward:20},
 medium:{ru:'Средний',en:'Medium',target:512,reward:40},
 hard:{ru:'Сложный',en:'Hard',target:1024,reward:60},
 expert:{ru:'Очень сложный',en:'Very hard',target:2048,reward:100}
});
const day=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
const gem='<img class="g2048-gem" src="assets/shop/gem.png" alt="">';
const modeName=m=>tr(m.ru,m.en);
const validInt=n=>Number.isSafeInteger(n)&&n>=0;
const validBoard=b=>Array.isArray(b)&&b.length===16&&b.every(n=>n===0||levels.has(n))&&b.some(Boolean);
function newState(now=Date.now()){return {day:day(now),played:0,earned:0,records:{easy:0,medium:0,hard:0,expert:0},round:null};}
function fresh(best=0,rng=Math.random){return {board:spawn(spawn(Array(16).fill(0),rng).board,rng).board,score:0,best,moves:0};}
function migrate(old,now=Date.now()){
 const s=newState(now);
 if(old&&validInt(old.best)&&validInt(old.score)&&validInt(old.moves)&&old.best>=old.score&&validBoard(old.board)){
  s.records.expert=old.best;
  // The previous unlimited version never granted gems. Its unfinished round is preserved as practice.
  if(phase(old.board)==='active')s.round={id:'legacy-practice',mode:'expert',board:[...old.board],score:old.score,moves:old.moves,start:now,end:null,status:'active',legacy:true,rewarded:false};
 }
 return s;
}
function normalize(s,now=Date.now()){
 if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s.day)||!validInt(s.played)||s.played>limit||!validInt(s.earned)||!s.records||!Object.keys(modes).every(k=>validInt(s.records[k])))throw Error('Invalid demo state');
 const r=s.round;
 if(r&&(!modes[r.mode]||typeof r.id!=='string'||!validBoard(r.board)||!validInt(r.score)||!validInt(r.moves)||!validInt(r.start)||!['active','won','lost','abandoned'].includes(r.status)||typeof r.legacy!=='boolean'||typeof r.rewarded!=='boolean'||(r.status==='active'?r.end!==null:!validInt(r.end))))throw Error('Invalid game round');
 // A slower device clock cannot retroactively reset the counter. Existing rounds have no expiry.
 const current=day(now);if(current>s.day){s.day=current;s.played=0;}
 return s;
}
function read(now=Date.now()){
 const raw=localStorage.getItem(key);
 if(raw)return normalize(JSON.parse(raw),now);
 let old=null;try{old=JSON.parse(localStorage.getItem(legacyKey)||'null');}catch{}
 return migrate(old,now);
}
const earned=()=>{if(!enabled)return 0;try{const s=read();if(s.round?.status==='won'&&s.round.seasonEligible)void globalThis.OPBRArcadeLeaderboard?.recordWin('2048',s.round);return s.earned;}catch{return 0;}};
function transition(s,action,now=Date.now(),rng=Math.random,idFactory=()=>crypto.randomUUID()){
 normalize(s,now);const r=s.round;
 let motions={},created=[],changed=false;
 if(action.kind==='start'){
  if(!modes[action.mode]||s.played>=limit||r?.status==='active'||(r?.id||null)!==action.previous)return {state:s,motions,created,changed};
  s.played++;const f=fresh(s.records[action.mode],rng);
  s.round={id:idFactory(),mode:action.mode,board:f.board,score:0,moves:0,start:now,end:null,status:'active',legacy:false,rewarded:false};
  created=f.board.flatMap((n,i)=>n?[i]:[]);changed=true;
 }else if((action.kind==='move'||action.kind==='abandon')&&r?.status==='active'&&r.id===action.id&&r.moves===action.moves){
  if(action.kind==='abandon'){r.status='abandoned';r.end=Math.max(now,r.start);changed=true;}
  else if(directions.includes(action.direction)){
   const m=modes[r.mode],next=move(r.board,action.direction);
   if(next.changed){
    r.board=next.board;r.moves++;r.score+=next.points;motions=next.motions;changed=true;
    // A target reached by this move wins immediately; no extra random card is needed.
    if(phase(r.board,m.target)!=='won'){const p=spawn(r.board,rng);r.board=p.board;created=p.index<0?[]:[p.index];}
    r.status=phase(r.board,m.target);
    s.records[r.mode]=Math.max(s.records[r.mode],r.score);
    if(r.status!=='active'){
     r.end=Math.max(now,r.start);
     if(r.status==='won'&&!r.legacy&&!r.rewarded){s.earned+=m.reward;r.rewarded=true;}
    }
   }
  }
 }
 return {state:s,motions,created,changed};
}
async function change(action){
 if(!enabled)throw Error('Mirror only');
 if(!navigator.locks)throw Error('Web Locks unavailable');
 return navigator.locks.request(key,async()=>{const s=read(),before=s.earned;const out=transition(s,action);const round=out.state.round;if(round?.status==="won"&&!round.legacy&&out.state.earned>before)round.seasonEligible=true;localStorage.setItem(key,JSON.stringify(out.state));if(round?.status==="won"&&round.seasonEligible)await globalThis.OPBRArcadeLeaderboard?.recordWin("2048",round);if(round&&!round.legacy&&['won','lost'].includes(round.status))try{globalThis.OPBRAchievements?.recordGame('2048',round.status,round.id,round.mode)}catch{}if(out.state.earned!==before)window.dispatchEvent(new Event('opbr:gems-changed'));return out;});
}
function tile(c,index,motion,created=false){
 const dx=motion?motion.from%4-index%4:0,dy=motion?Math.floor(motion.from/4)-Math.floor(index/4):0;
 return '<div class="g2048-tile'+(motion&&(dx||dy)?' is-moving':'')+(motion?.merged?' is-combined':'')+(created?' is-born':'')+'" data-tile="'+c.value+'" style="--tier:'+c.color+';--dx:'+dx+';--dy:'+dy+';grid-column:'+(index%4+1)+';grid-row:'+(Math.floor(index/4)+1)+'" aria-label="'+c.value+' '+charName(c)+'"><div class="g2048-tile-face"><img src="'+c.image+'" alt="" draggable="false"><b>'+c.value+'</b><span>'+c.rarity+'</span></div></div>';
}
function template(){
 return '<section class="g2048" data-opbr-2048 data-no-l10n><header class="g2048-hero"><div><a class="g2048-back" href="#minigames">← '+tr('Мини-игры','Mini-games')+'</a><p class="g2048-eyebrow">OPBRBASE / ARCADE</p><h1>OPBR 2048</h1><p>'+tr('Объединяй одинаковых персонажей, открывай бойцов более высокой редкости и достигни цели выбранного режима.','Merge matching characters, unlock rarer fighters and reach your difficulty target.')+'</p></div><div class="g2048-goal" data-g2048-goal></div></header>'
 +'<div class="g2048-meter"><div><b data-g2048-limit>—</b><small>'+tr('Обновление в 00:00 по Киеву · одна попытка за старт','Resets at midnight Kyiv time · one attempt per start')+'</small></div><div class="g2048-earned"><span>'+tr('Тестовые гемы','Test gems')+'</span><b data-g2048-earned></b></div></div><p data-g2048-error role="alert" hidden></p><div class="g2048-picker" data-g2048-picker></div>'
 +'<div class="g2048-layout" data-g2048-layout hidden><div class="g2048-arena"><div class="g2048-round-head"><div><p class="g2048-eyebrow" data-g2048-mode-name></p><h2>'+tr('Игровое поле','Game board')+'</h2></div><button type="button" class="g2048-new" data-g2048-new>'+tr('Закончить попытку','End attempt')+'</button></div><div class="g2048-toolbar"><div class="g2048-stat"><small>'+tr('Очки','Score')+'</small><b data-g2048-score>0</b></div><div class="g2048-stat"><small>'+tr('Рекорд','Best')+'</small><b data-g2048-best>0</b></div><div class="g2048-stat"><small>'+tr('Ходы','Moves')+'</small><b data-g2048-moves>0</b></div><div class="g2048-stat"><small>'+tr('Время','Time')+'</small><b data-g2048-clock>0:00</b></div></div><div class="g2048-board-wrap"><div class="g2048-board" data-g2048-board data-opbr-game-gesture tabindex="0" role="group" aria-label="'+tr('Игровое поле 4 на 4','4 by 4 game board')+'"><div class="g2048-cells">'+Array.from({length:16},()=>'<i></i>').join('')+'</div><div class="g2048-tiles" data-g2048-tiles></div></div></div><div class="g2048-dpad" aria-label="'+tr('Управление','Controls')+'">'+[['left','←','Влево','Left'],['up','↑','Вверх','Up'],['down','↓','Вниз','Down'],['right','→','Вправо','Right']].map(([d,a,r,e])=>'<button data-g2048-dir="'+d+'" type="button" aria-label="'+tr(r,e)+'">'+a+'</button>').join('')+'</div><p class="g2048-tip">'+tr('Стрелки / WASD на ПК или свайпы по полю на телефоне. Таймер — только статистика.','Use arrow keys / WASD on PC or swipe the board on mobile. The timer only tracks your stats.')+'</p></div>'
 +'<aside class="g2048-guide"><div class="g2048-guide-head"><p class="g2048-eyebrow">'+tr('КОЛЛЕКЦИЯ','COLLECTION')+'</p><h2>'+tr('Путь к цели','Road to the target')+'</h2><p>'+tr('Каждое объединение открывает следующий ранг.','Each merge unlocks the next rank.')+'</p></div><div class="g2048-levels">'+chars.map(c=>'<div class="g2048-level" data-g2048-level="'+c.value+'" style="--tier:'+c.color+'"><img src="'+c.image+'" alt="" draggable="false"><div><b>'+c.value+'</b><span>'+charName(c)+'</span><small>'+c.rarity+'</small></div></div>').join('')+'</div><div class="g2048-guide-foot">'+tr('Зеркало: награды тестовые. Реальный баланс не меняется.','Mirror: demo rewards only. Your real balance stays unchanged.')+'</div></aside></div><p class="g2048-note">'+tr('Зеркало: награды тестовые. Реальный баланс не меняется.','Mirror: demo rewards only. Your real balance stays unchanged.')+'</p></section>';
}
const duration=ms=>{const t=Math.max(0,Math.floor(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
function mount(root){
 const area=root?.matches?.('[data-opbr-2048]')?root:root?.querySelector?.('[data-opbr-2048]');
 if(!area||!enabled)return;
 root.opbr2048Dispose?.();
 const ac=new AbortController(),opts={signal:ac.signal},boardEl=area.querySelector('[data-g2048-board]'),tiles=area.querySelector('[data-g2048-tiles]'),picker=area.querySelector('[data-g2048-picker]'),layout=area.querySelector('[data-g2048-layout]'),error=area.querySelector('[data-g2048-error]');
 let s=null,disposed=false,busy=false,gesture=null,timer=0;
 const cleanup=()=>{if(disposed)return;disposed=true;ac.abort();clearInterval(timer);gesture=null;if(root.opbr2048Dispose===cleanup)delete root.opbr2048Dispose;};
 root.opbr2048Dispose=cleanup;
 function goal(v){const c=levels.get(v);area.querySelector('[data-g2048-goal]').innerHTML='<img src="'+c.image+'" alt=""><div><span>'+tr('ЦЕЛЬ','TARGET')+' · '+c.rarity+'</span><b>'+v+'</b><strong>'+charName(c)+'</strong></div>';}
 function showError(){error.hidden=false;error.textContent=tr('Не удалось сохранить прогресс. Включи хранилище сайта и обнови страницу в современном браузере.','Could not save progress. Enable site storage and reload in a modern browser.');}
 function render(motions={},created=[]){
  if(disposed||!area.isConnected||!s)return;
  error.hidden=true;const r=s.round,m=r&&modes[r.mode],active=r?.status==='active';
  area.dataset.g2048Phase=r?.status||'menu';area.classList.toggle('g2048-active',active);
  area.querySelector('[data-g2048-limit]').textContent=tr('Осталось игр: ','Games left: ')+(limit-s.played)+' / '+limit;
  area.querySelector('[data-g2048-earned]').innerHTML=gem+' '+fmt(s.earned);
  goal(active?m.target:2048);layout.hidden=!active;picker.hidden=active;
  if(active){
   area.querySelector('[data-g2048-mode-name]').textContent=modeName(m)+' · '+tr('цель ','target ')+m.target+(r.legacy?' · '+tr('тренировка без награды','practice without reward'):' · '+tr('награда ','reward ')+m.reward);
   area.querySelector('[data-g2048-score]').textContent=fmt(r.score);
   area.querySelector('[data-g2048-best]').textContent=fmt(s.records[r.mode]);
   area.querySelector('[data-g2048-moves]').textContent=fmt(r.moves);
   area.querySelector('[data-g2048-clock]').textContent=duration(Date.now()-r.start);
   tiles.innerHTML=r.board.map((value,i)=>value?tile(levels.get(value),i,motions[i],created.includes(i)):'').join('');
   const unlocked=Math.max(...r.board);
   area.querySelectorAll('[data-g2048-level]').forEach(n=>{const v=Number(n.dataset.g2048Level);n.classList.toggle('is-unlocked',v<=unlocked);n.classList.toggle('is-current',v===unlocked);n.hidden=v>m.target;});
  } else {
   const result=r&&m&&r.status!=='active'?'<div class="g2048-result is-'+r.status+'" role="status"><div><h2>'+ (r.status==='won'?tr('Победа!','Victory!'):r.status==='lost'?tr('Нет доступных ходов','No moves left'):tr('Попытка завершена','Attempt ended'))+'</h2><p>'+modeName(m)+' · '+tr('Очки: ','Score: ')+fmt(r.score)+' · '+tr('Ходы: ','Moves: ')+r.moves+' · '+duration(r.end-r.start)+'</p></div><strong>'+ (r.status==='won'&&r.rewarded?gem+' +'+m.reward:tr('Без награды','No reward'))+'</strong></div>':'';
   picker.innerHTML=result+'<h2>'+tr('Выбери сложность','Choose difficulty')+'</h2><div class="g2048-modes">'+Object.entries(modes).map(([k,v])=>{const c=levels.get(v.target);return '<button type="button" class="g2048-mode" data-g2048-mode="'+k+'" style="--tier:'+c.color+'" '+(s.played>=limit?'disabled':'')+'><div class="g2048-mode-art"><img src="'+c.image+'" alt=""><b>'+v.target+'</b></div><span class="g2048-mode-name">'+modeName(v)+'</span><span>'+tr('Цель: ','Goal: ')+v.target+' · '+charName(c)+'</span><b>'+gem+' '+v.reward+'</b><small>'+tr('Рекорд: ','Best: ')+fmt(s.records[k])+'</small><span class="g2048-mode-start">'+tr('Начать игру','Start game')+' →</span></button>';}).join('')+'</div>'+(s.played>=limit?'<p class="g2048-cap">'+tr('Лимит на сегодня исчерпан. Возвращайся завтра!','Daily limit reached. Come back tomorrow!')+'</p>':'');
  }
 }
 async function act(action){
  if(disposed||busy)return;
  busy=true;try{const out=await change(action);if(disposed)return;s=out.state;render(out.motions,out.created);if(action.kind==='start'&&out.changed)boardEl.focus({preventScroll:true});}catch{if(!disposed)showError();}finally{busy=false;}
 }
 function refresh(){if(!disposed&&!busy){try{s=read();render();}catch{showError();}}}
 function play(direction){
  if(disposed||busy||s?.round?.status!=='active')return;
  void act({kind:'move',id:s.round.id,moves:s.round.moves,direction});
 }
 const keymap={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',a:'left',w:'up',s:'down',d:'right',ф:'left',ц:'up',ы:'down',в:'right'};
 window.addEventListener('keydown',e=>{
  if(!area.isConnected){cleanup();return;}
  if(s?.round?.status!=='active'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
  const dir=keymap[e.key]||keymap[e.key.toLowerCase()];if(!dir)return;e.preventDefault();play(dir);
 },opts);
 area.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||busy||!s)return;
  if(b.dataset.g2048Mode)void act({kind:'start',mode:b.dataset.g2048Mode,previous:s.round?.id||null});
  else if(b.hasAttribute('data-g2048-new')&&s.round?.status==='active'){
   if(confirm(tr('Закончить игру? Потраченная попытка не возвращается.','End this game? The used attempt will not be returned.')))void act({kind:'abandon',id:s.round.id,moves:s.round.moves});
  }else if(b.dataset.g2048Dir){play(b.dataset.g2048Dir);boardEl.focus({preventScroll:true});}
 },opts);
 boardEl.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};try{boardEl.setPointerCapture(e.pointerId);}catch{}},opts);
 boardEl.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;play(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');},opts);
 boardEl.addEventListener('pointercancel',()=>{gesture=null;},opts);
 window.addEventListener('storage',e=>{if(e.key===key)refresh();},opts);
 timer=setInterval(()=>{if(!area.isConnected){cleanup();return;}if(s?.round?.status==='active')area.querySelector('[data-g2048-clock]').textContent=duration(Date.now()-s.round.start);if(s&&day(Date.now())>s.day&&!busy)void act({kind:'refresh'});},1000);
 void act({kind:'refresh'});return cleanup;
}
globalThis.OPBR2048=Object.freeze({enabled,template,mount,earned,mechanics:Object.freeze({move,spawn,hasMoves,phase,fresh,newState,migrate,normalize,transition,modes,day})});
})();
