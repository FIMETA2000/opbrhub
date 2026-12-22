(() => {
'use strict';
const enabled=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const key='opbr.memory.mirror.v1', limit=5;
const modes={easy:{ru:'Лёгкий',en:'Easy',pairs:6,cols:4,reward:30},medium:{ru:'Средний',en:'Medium',pairs:8,cols:4,reward:50},hard:{ru:'Сложный',en:'Hard',pairs:12,cols:6,reward:70},expert:{ru:'Очень сложный',en:'Very hard',pairs:18,cols:6,reward:100}};
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const name=m=>tr(m.ru,m.en);
const pool=["images/skills/bf-ace-skill-1.png","images/skills/bf-ace-skill-2.png","images/skills/ex-akaiunu-skill-1.png","images/skills/ex-akaiunu-skill-2.png","images/skills/ex-kaido-skill-1.png","images/skills/ex-kaido-skill-2.png","images/skills/ex-kuzan-skill-1.png","images/skills/ex-kuzan-skill-2.png","images/skills/ex-nusjuro-skill-1.png","images/skills/ex-nusjuro-skill-2.png","images/skills/ex-oden-skill-1.png","images/skills/ex-oden-skill-2.png","images/skills/ex-v1-bigmom-skill-1.png","images/skills/ex-v1-bigmom-skill-2.png","images/skills/ex-v1-luffy-skill-1.png","images/skills/ex-v1-luffy-skill-2.png","images/skills/ex-v1-luffybounceman-skill-1.png","images/skills/ex-v1-luffybounceman-skill-2.png","images/skills/ex-v1-luffysnakeman-skill-2.png","images/skills/ex-v1-roger-skill-1.png","images/skills/ex-v1-roger-skill-2.png","images/skills/ex-v1-shanks-skill-1.png","images/skills/ex-v1-shanks-skill-2.png","images/skills/ex-v1-teach-skill-1.png","images/skills/ex-v1-teach-skill-2.png","images/skills/ex-v2-teach-skill-1-changed.png","images/skills/ex-v2-teach-skill-1.png","images/skills/ex-v2-teach-skill-2-changed.png","images/skills/ex-v2-teach-skill-2.png","images/skills/ex-whitebeard-skill-1.png","images/skills/ex-whitebeard-skill-2.png","images/skills/ex-yamato-skill-1.png","images/skills/ex-yamato-skill-2.png","images/skills/rayleigh-skill-1.png","images/skills/rayleigh-skill-2.png","images/skills/red-shanks-skill-1.png","images/skills/red-shanks-skill-2.png","images/skills/roger-skill-1.png","images/skills/roger-skill-2.png","images/skills/shanks-skill-1.png","images/skills/shanks-skill-2.png","images/skills/shanks-skill-3.png"];
const gem='<img class="mm-gem" src="assets/shop/gem.png" alt="" width="23" height="19">';
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function read(){
 const raw=localStorage.getItem(key);
 let s=raw?JSON.parse(raw):{day:day(),played:0,earned:0,round:null};
 if(!s||!Number.isSafeInteger(s.played)||s.played<0||s.played>limit||!Number.isSafeInteger(s.earned)||s.earned<0)throw Error('Invalid demo state');
 if(s.day!==day())s={day:day(),played:0,earned:s.earned,round:null};
 return s;
}
const earned=()=>{if(!enabled)return 0;try{return read().earned;}catch{return 0;}};
async function change(fn){
 if(!enabled)throw Error('Mirror only');
 if(!navigator.locks)throw Error('Web Locks unavailable');
 return navigator.locks.request(key,()=>{const s=read();const before=s.earned;fn(s);localStorage.setItem(key,JSON.stringify(s));if(s.earned!==before)window.dispatchEvent(new Event('opbr:gems-changed'));return s;});
}
function template(id){
 if(!enabled)return globalThis.OPBRGemShop.minigames('minigames');
 if(id==='memory')return '<section class="mm" data-mm data-no-l10n><header class="mm-hero"><div><a class="mm-back" href="#minigames">← '+tr('Мини-игры','Mini-games')+'</a><p class="eyebrow">OPBRBASE / MEMORY</p><h1>'+tr('Найди пару','Find the pair')+'</h1><p>'+tr('Запоминай иконки навыков и открывай одинаковые пары.','Memorize skill icons and match identical pairs.')+'</p></div><div class="mm-tech"><span>TEST SERVER</span><b data-mm-earned></b><small>'+tr('Тестовые гемы получено','Test gems earned')+'</small></div></header><div class="mm-meter"><b data-mm-limit></b><span>'+tr('Обновление в 00:00 по Киеву. Начатая игра расходует попытку.','Resets at midnight Kyiv time. Starting a round uses one attempt.')+'</span></div><div data-mm-content></div><p class="mm-note">'+tr('Зеркало: награды тестовые, основной аккаунт и его гемы не изменяются.','Mirror: test rewards only. Your real account and gems are unchanged.')+'</p><p data-mm-error role="alert" hidden></p></section>';
 return '<section class="mm" data-no-l10n><header class="mm-hero"><div><p class="eyebrow">OPBRBASE / ARCADE</p><h1>'+tr('Мини-игры','Mini-games')+'</h1><p>'+tr('Играй и получай награды.','Play and earn rewards.')+'</p></div><div class="mm-tech"><span>TEST SERVER</span></div></header><a class="mm-entry" href="#minigames/memory"><div class="mm-preview">'+pool.slice(0,3).map(src=>'<img src="'+src+'" alt="">').join('')+'</div><div><p class="eyebrow">MEMORY</p><h2>'+tr('Найди пару','Find the pair')+'</h2><p>'+tr('Четыре сложности · иконки навыков OPBR · до 5 игр в день','Four difficulties · OPBR skill icons · 5 rounds per day')+'</p><strong>'+gem+' 30–100 '+tr('гемов за победу','gems per win')+'</strong></div><span class="mm-play">'+tr('Играть','Play')+' →</span></a></section>';
}
function mount(root){
 const section=root.querySelector('[data-mm]');if(!section||!enabled)return;
 const content=section.querySelector('[data-mm-content]'),error=section.querySelector('[data-mm-error]');
 let timer,clockTimer,shownId='',busy=false,disposed=false;
 const stop=()=>{clearTimeout(timer);clearInterval(clockTimer);window.removeEventListener('storage',onStorage);disposed=true;};
 root.opbrMemoryDispose=stop;
 const fail=()=>{error.hidden=false;error.textContent=tr('Не удалось сохранить игру. Включи локальное хранилище и обнови страницу в современном браузере.','Could not save progress. Enable site storage and reload in a modern browser.');};
 const fmt=ms=>{const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
 function show(s){
  if(disposed||!section.isConnected)return;
  clearTimeout(timer);clearInterval(clockTimer);
  section.querySelector('[data-mm-earned]').innerHTML=gem+' '+s.earned;
  section.querySelector('[data-mm-limit]').textContent=tr('Осталось игр сегодня: ','Games left today: ')+(limit-s.played)+' / '+limit;
  const r=s.round,m=r&&modes[r.mode],active=r&&m&&!r.won;
  section.classList.toggle('mm-active',Boolean(active));
  if(!active){
   shownId='';
   const result=r?.won&&m?'<div class="mm-win" role="status"><span>★ '+tr('Победа!','Victory!')+'</span><strong>'+gem+' +'+m.reward+'</strong><span>'+tr('Ходов: ','Moves: ')+r.moves+' · '+fmt(r.end-r.start)+'</span></div>':'';
   const cards=Object.entries(modes).map(([id,v])=>'<button type="button" class="mm-mode" data-mode="'+id+'" '+(s.played>=limit?'disabled':'')+'><span class="mm-mode-title">'+name(v)+'</span><span class="mm-mini-grid" style="--c:'+v.cols+'">'+Array.from({length:v.pairs*2},()=>'<i></i>').join('')+'</span><span>'+v.cols+' × '+v.pairs*2/v.cols+' · '+v.pairs+' '+tr('пар','pairs')+'</span><b>'+gem+' '+v.reward+'</b><span class="mm-start">'+tr('Начать игру','Start round')+' →</span></button>').join('');
   content.innerHTML=result+'<h2>'+tr('Выбери сложность','Choose difficulty')+'</h2><div class="mm-modes">'+cards+'</div>'+(s.played>=limit?'<p class="mm-cap">'+tr('Дневной лимит исчерпан. Возвращайся завтра!','Daily limit reached. Come back tomorrow!')+'</p>':'');
   return;
  }
  if(shownId!==r.id){
   shownId=r.id;
   content.innerHTML='<div class="mm-round-head"><div><span class="eyebrow">'+name(m)+'</span><h2>'+tr('Игровое поле','Game board')+'</h2></div><button type="button" class="mm-abandon" data-abandon>'+tr('Завершить попытку','End attempt')+'</button></div><div class="mm-stats"><div><small>'+tr('Пары','Pairs')+'</small><b data-pairs></b></div><div><small>'+tr('Ходы','Moves')+'</small><b data-moves></b></div><div><small>'+tr('Время','Time')+'</small><b data-clock></b></div><div><small>'+tr('Награда','Reward')+'</small><b>'+gem+' '+m.reward+'</b></div></div><div class="mm-progress"><i></i></div><p class="mm-status" data-status aria-live="polite"></p><div class="mm-board" style="--cols:'+m.cols+'" aria-label="'+tr('Карточки навыков','Skill cards')+'">'+r.deck.map((x,i)=>'<button class="mm-card" type="button" data-card="'+i+'" aria-label="'+tr('Карточка ','Card ')+(i+1)+'"><span class="mm-card-inner"><span class="mm-card-back"><img src="assets/opbr-flag.svg" alt=""><small>OPBR</small></span><span class="mm-card-front"><img src="'+x+'" alt=""><i>✓</i></span></span></button>').join('')+'</div>';
  }
  const selected=[r.first,r.second].filter(Number.isInteger);
  for(const b of content.querySelectorAll('[data-card]')){
   const i=Number(b.dataset.card),matched=r.matched.includes(i),open=matched||selected.includes(i);
   b.classList.toggle('is-open',open);b.classList.toggle('is-matched',matched);
   b.disabled=matched||selected.includes(i)||Number.isInteger(r.second);
   b.setAttribute('aria-label',tr('Карточка ','Card ')+(i+1)+(matched?tr(', пара найдена',', matched'):open?', '+r.deck[i].split('/').pop().replace('.png',''):''));
  }
  content.querySelector('[data-pairs]').textContent=r.matched.length/2+' / '+m.pairs;
  content.querySelector('[data-moves]').textContent=r.moves;
  content.querySelector('.mm-progress i').style.width=(r.matched.length/r.deck.length*100)+'%';
  const tick=()=>{const node=content.querySelector('[data-clock]');if(node)node.textContent=fmt(Date.now()-r.start);};
  tick();clockTimer=setInterval(tick,1000);
  content.querySelector('[data-status]').textContent=Number.isInteger(r.second)?tr('Не совпали. Запомни обе карточки!','No match. Remember both cards!'):Number.isInteger(r.first)?tr('Найди вторую карточку.','Find the second card.'):tr('Открой любую карточку.','Flip any card.');
  if(Number.isInteger(r.second)){
   timer=setTimeout(()=>act(s=>{const a=s.round;if(a?.id===r.id&&a.until<=Date.now()){a.first=null;a.second=null;a.until=0;}}),Math.max(0,r.until-Date.now())+15);
  }
 }
 async function act(fn){if(busy||disposed)return;busy=true;try{show(await change(fn));}catch{fail();}finally{busy=false;}}
 function onStorage(e){if(e.key===key&&!disposed){try{show(read());window.dispatchEvent(new Event('opbr:gems-changed'));}catch{fail();}}}
 window.addEventListener('storage',onStorage);
 content.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||busy)return;
  if(b.dataset.mode){const mode=b.dataset.mode,v=modes[mode];if(!v)return;act(s=>{if(s.played>=limit||(s.round&&!s.round.won))return;const chosen=shuffle(pool).slice(0,v.pairs);s.played++;s.round={id:crypto.randomUUID(),mode,deck:shuffle([...chosen,...chosen]),matched:[],first:null,second:null,until:0,moves:0,start:Date.now(),won:false};});}
  else if(b.hasAttribute('data-abandon')){if(confirm(tr('Закончить игру? Попытка не вернётся.','End this game? The attempt will not be returned.')))act(s=>{if(s.round?.id===shownId&&!s.round.won)s.round=null;});}
  else if(b.hasAttribute('data-card')){
   const i=Number(b.dataset.card),id=shownId;
   act(s=>{const r=s.round;if(!r||r.id!==id||r.won||!Number.isInteger(i)||i<0||i>=r.deck.length||r.matched.includes(i)||r.first===i||r.second!==null)return;
    if(r.first===null){r.first=i;return;}
    r.moves++;
    if(r.deck[r.first]===r.deck[i]){r.matched.push(r.first,i);r.first=null;if(r.matched.length===r.deck.length){r.won=true;r.end=Date.now();s.earned+=modes[r.mode].reward;}}
    else{r.second=i;r.until=Date.now()+850;}
   });
  }
 });
 try{show(read());}catch{fail();}
}
globalThis.OPBRMemory=Object.freeze({enabled,template,mount,earned});
})();
