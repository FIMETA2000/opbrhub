(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const key='opbr.2048.mirror.v1';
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
function phase(board){return board.includes(2048)?'won':hasMoves(board)?'active':'lost';}
function fresh(best=0,rng=Math.random){
 return {board:spawn(spawn(Array(16).fill(0),rng).board,rng).board,score:0,best,moves:0};
}
function read(){
 try{
  const s=JSON.parse(localStorage.getItem(key)||'null');
  if(s&&Array.isArray(s.board)&&s.board.length===16&&s.board.every(n=>n===0||levels.has(n))&&s.board.some(Boolean)&&['score','best','moves'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.best>=s.score)return s;
 }catch{}
 return fresh();
}
function save(s){try{localStorage.setItem(key,JSON.stringify(s));}catch{}}
function tile(c,index,motion,created=false){
 const dx=motion?motion.from%4-index%4:0,dy=motion?Math.floor(motion.from/4)-Math.floor(index/4):0;
 return '<div class="g2048-tile'+(motion&&(dx||dy)?' is-moving':'')+(motion?.merged?' is-combined':'')+(created?' is-born':'')+'" data-tile="'+c.value+'" style="--tier:'+c.color+';--dx:'+dx+';--dy:'+dy+';grid-column:'+(index%4+1)+';grid-row:'+(Math.floor(index/4)+1)+'" aria-label="'+c.value+' '+charName(c)+'"><div class="g2048-tile-face"><img src="'+c.image+'" alt="" draggable="false"><b>'+c.value+'</b><span>'+c.rarity+'</span></div></div>';
}
function template(){
 return '<section class="g2048" data-opbr-2048 data-no-l10n><header class="g2048-hero"><div><a class="g2048-back" href="#minigames">← '+tr('Мини-игры','Mini-games')+'</a><p class="g2048-eyebrow">OPBRBASE / ARCADE</p><h1>OPBR 2048</h1><p>'+tr('Объединяй одинаковых персонажей, открывай бойцов более высокой редкости и доберись до Луффи Gear 5.','Merge matching characters, unlock rarer fighters and reach Luffy Gear 5.')+'</p></div><div class="g2048-goal"><img src="'+chars.at(-1).image+'" alt=""><div><span>'+tr('ЦЕЛЬ','TARGET')+' · EX</span><b>2048</b><strong>'+charName(chars.at(-1))+'</strong></div></div></header>'
 +'<div class="g2048-layout"><div class="g2048-arena"><div class="g2048-toolbar"><div class="g2048-stat"><small>'+tr('Очки','Score')+'</small><b data-g2048-score>0</b></div><div class="g2048-stat"><small>'+tr('Рекорд','Best')+'</small><b data-g2048-best>0</b></div><div class="g2048-stat"><small>'+tr('Ходы','Moves')+'</small><b data-g2048-moves>0</b></div><button type="button" class="g2048-new" data-g2048-new>'+tr('Новая игра','New game')+'</button></div><div class="g2048-board-wrap"><div class="g2048-board" data-g2048-board data-opbr-game-gesture tabindex="0" role="group" aria-label="'+tr('Игровое поле 4 на 4','4 by 4 game board')+'"><div class="g2048-cells">'+Array.from({length:16},()=>'<i></i>').join('')+'</div><div class="g2048-tiles" data-g2048-tiles></div></div><div class="g2048-end" data-g2048-end hidden role="status"></div></div><div class="g2048-dpad" aria-label="'+tr('Управление','Controls')+'">'+[['left','←','Влево','Left'],['up','↑','Вверх','Up'],['down','↓','Вниз','Down'],['right','→','Вправо','Right']].map(([d,a,r,e])=>'<button data-g2048-dir="'+d+'" type="button" aria-label="'+tr(r,e)+'">'+a+'</button>').join('')+'</div><p class="g2048-tip">'+tr('Стрелки / WASD на ПК или свайпы по полю на телефоне. Одинаковые карточки объединяются только один раз за ход.','Use arrow keys / WASD on PC or swipe the board on mobile. Matching cards merge only once each move.')+'</p></div>'
 +'<aside class="g2048-guide"><div class="g2048-guide-head"><p class="g2048-eyebrow">'+tr('КОЛЛЕКЦИЯ','COLLECTION')+'</p><h2>'+tr('Путь к EX','Road to EX')+'</h2><p>'+tr('Каждое объединение открывает следующий ранг.','Each merge unlocks the next rank.')+'</p></div><div class="g2048-levels">'+chars.map(c=>'<div class="g2048-level" data-g2048-level="'+c.value+'" style="--tier:'+c.color+'"><img src="'+c.image+'" alt="" draggable="false"><div><b>'+c.value+'</b><span>'+charName(c)+'</span><small>'+c.rarity+'</small></div></div>').join('')+'</div><div class="g2048-guide-foot">'+tr('Пробная версия: рекорд хранится на этом устройстве. Гемы не начисляются.','Demo: the high score is saved on this device. No gems are awarded.')+'</div></aside></div></section>';
}
function mount(root){
 const area=root?.matches?.('[data-opbr-2048]')?root:root?.querySelector?.('[data-opbr-2048]');
 if(!area||!enabled)return;
 root.opbr2048Dispose?.();
 const ac=new AbortController(),opts={signal:ac.signal}, boardEl=area.querySelector('[data-g2048-board]'),tiles=area.querySelector('[data-g2048-tiles]'),end=area.querySelector('[data-g2048-end]');
 let s=read(),disposed=false,gesture=null;
 const cleanup=()=>{if(disposed)return;disposed=true;ac.abort();gesture=null;if(root.opbr2048Dispose===cleanup)delete root.opbr2048Dispose;};
 root.opbr2048Dispose=cleanup;
 function render(motions={},created=[]){
  if(disposed)return;
  area.querySelector('[data-g2048-score]').textContent=fmt(s.score);
  area.querySelector('[data-g2048-best]').textContent=fmt(s.best);
  area.querySelector('[data-g2048-moves]').textContent=fmt(s.moves);
  tiles.innerHTML=s.board.map((value,i)=>value?tile(levels.get(value),i,motions[i],created.includes(i)):'').join('');
  const unlocked=Math.max(...s.board);
  area.querySelectorAll('[data-g2048-level]').forEach(n=>{const v=Number(n.dataset.g2048Level);n.classList.toggle('is-unlocked',v<=unlocked);n.classList.toggle('is-current',v===unlocked);});
  const status=phase(s.board);area.dataset.g2048Phase=status;
  end.hidden=status==='active';
  if(status!=='active'){
   end.innerHTML='<div class="g2048-end-card">'+(status==='won'?'<img src="'+chars.at(-1).image+'" alt="">':'')+'<h2>'+ (status==='won'?tr('ТЫ ДОСТИГ EX!','YOU REACHED EX!'):tr('Игра окончена','Game over'))+'</h2><p>'+ (status==='won'?tr('Луффи Gear 5 · 2048','Luffy Gear 5 · 2048'):tr('Больше нет доступных ходов.','There are no moves left.'))+'</p><strong>'+tr('Очки: ','Score: ')+fmt(s.score)+'</strong><button data-g2048-new type="button">'+tr('Играть снова','Play again')+'</button></div>';
  }else end.innerHTML='';
  area.querySelectorAll('[data-g2048-dir]').forEach(b=>b.disabled=status!=='active');
  save(s);
 }
 function play(direction){
  if(disposed||phase(s.board)!=='active')return;
  const r=move(s.board,direction);if(!r.changed)return;
  const created=spawn(r.board);
  s.board=created.board;s.moves++;s.score+=r.points;s.best=Math.max(s.best,s.score);
  render(r.motions,[created.index]);
 }
 function reset(){
  if(phase(s.board)==='active'&&s.moves>0&&!confirm(tr('Начать заново? Текущая партия будет потеряна.','Start a new game? Your current round will be lost.')))return;
  s=fresh(s.best);render({},s.board.flatMap((n,i)=>n?[i]:[]));boardEl.focus({preventScroll:true});
 }
 const keymap={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',a:'left',w:'up',s:'down',d:'right',ф:'left',ц:'up',ы:'down',в:'right'};
 window.addEventListener('keydown',e=>{
  if(!area.isConnected){cleanup();return;}
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
  const dir=keymap[e.key]||keymap[e.key.toLowerCase()];if(!dir)return;e.preventDefault();play(dir);
 },opts);
 area.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-g2048-new'))reset();
  else if(b.dataset.g2048Dir){play(b.dataset.g2048Dir);boardEl.focus({preventScroll:true});}
 },opts);
 boardEl.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{boardEl.setPointerCapture(e.pointerId);}catch{}
 },opts);
 boardEl.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;
  play(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
 },opts);
 boardEl.addEventListener('pointercancel',()=>{gesture=null;},opts);
 render();return cleanup;
}
globalThis.OPBR2048=Object.freeze({enabled,template,mount,mechanics:Object.freeze({move,spawn,hasMoves,phase,fresh})});
})();
