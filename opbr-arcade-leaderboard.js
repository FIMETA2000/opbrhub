(()=>{'use strict';
const enabled=globalThis.location?.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const KEY='opbr.arcade.season.mirror.v1',EPOCH='2026-12-22',DAY=86400000;
const tiers=[[300,50],[800,100],[2000,200],[3500,300],[5500,400],[7500,600]];
const scores={memory:[12,24,36,48],2048:[20,40,60,80],treasure:[20,40,60,80]},modes=['easy','medium','hard','expert'];
const dateKey=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
const dayNum=d=>Date.parse(d+'T00:00:00Z')/DAY;
const season=t=>Math.max(0,Math.floor((dayNum(dateKey(t))-dayNum(EPOCH))/21));
const lastReward=n=>tiers.filter(([p])=>p<=n).at(-1)?.[1]||0;
const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
const int=x=>Number.isSafeInteger(x)&&x>=0;
function read(){
 const raw=localStorage.getItem(KEY);const s=raw?JSON.parse(raw):{version:1,season:season(Date.now()),receipts:{},awards:{}};
 if(s.version!==1||!int(s.season)||!s.receipts||!s.awards)throw Error('INVALID_LOCAL_SEASON');
 return s;
}
function stats(s,n=s.season){const result={points:0,wins:0,games:{memory:{points:0,wins:0},2048:{points:0,wins:0},treasure:{points:0,wins:0}}};
 for(const r of Object.values(s.receipts)){if(r.season!==n||!scores[r.game]||!int(r.points)||r.points!==scores[r.game][modes.indexOf(r.mode)])continue;result.points+=r.points;result.wins++;result.games[r.game].points+=r.points;result.games[r.game].wins++;}
 return result;
}
function advance(s,now){const n=season(now);if(n<=s.season)return false;for(let q=s.season;q<n;q++){const reward=lastReward(stats(s,q).points);if(reward&&!Object.hasOwn(s.awards,q))s.awards[q]=reward;}s.season=n;return true;}
function persist(s){localStorage.setItem(KEY,JSON.stringify(s));window.dispatchEvent(new Event('opbr:arcade-points-changed'));window.dispatchEvent(new Event('opbr:gems-changed'));}
async function refresh(){if(!enabled||!navigator.locks)return;return navigator.locks.request(KEY,()=>{const s=read();if(advance(s,Date.now()))persist(s);return s;});}
function storedWin(game,r){
 try{
 const keys={memory:'opbr.memory.mirror.v1',2048:'opbr.2048.mirror.v2',treasure:'opbr.treasure.mirror.v1'};
 const raw=JSON.parse(localStorage.getItem(keys[game])||'null'),g=game==='treasure'?raw?.game:raw?.round;
 if(!g||g.id!==r.id||g.mode!==r.mode||g.end!==r.end||g.seasonEligible!==true)return false;
 const idx=modes.indexOf(g.mode);
 if(game==='memory'){
  const length=[12,16,24,36][idx];
  return g.won===true&&Array.isArray(g.deck)&&g.deck.length===length&&Array.isArray(g.matched)&&new Set(g.matched).size===length&&g.matched.every(i=>Number.isInteger(i)&&i>=0&&i<length)&&new Set(g.deck).size===length/2&&g.deck.every(x=>g.deck.filter(y=>y===x).length===2);
 }
 if(game==='2048')return g.status==='won'&&g.rewarded===true&&!g.legacy&&Array.isArray(g.board)&&g.board.length===16&&Math.max(...g.board)>=[256,512,1024,2048][idx];
 const size=[36,64,100,120][idx],bombs=[5,10,18,28][idx];
 return g.phase==='won'&&!g.practice&&Array.isArray(g.open)&&Array.isArray(g.bombs)&&new Set(g.open).size===size-bombs&&new Set(g.bombs).size===bombs&&g.open.every(x=>Number.isInteger(x)&&x>=0&&x<size&&!g.bombs.includes(x));
 }catch{return false;}
}
async function recordWin(game,r){
 if(!enabled||!navigator.locks||!scores[game]||!r?.seasonEligible||typeof r.id!=='string'||!r.id||!modes.includes(r.mode)||!int(r.end)||!storedWin(game,r))return false;
 // A completed round is written by that game's actual transition before this call.
 // No cross-account or server writes, one receipt per game/round ID.
 return navigator.locks.request(KEY,()=>{const s=read();const changed=advance(s,Date.now());const id=game+':'+r.id;
 if(Object.hasOwn(s.receipts,id)){if(changed)persist(s);return false;}
 const n=season(r.end);if(n!==s.season){if(changed)persist(s);return false;}
 const points=scores[game][modes.indexOf(r.mode)];s.receipts[id]={game,mode:r.mode,points,season:n,endedAt:r.end};persist(s);return true;});
}
function earned(){if(!enabled)return 0;try{const s=read();return Object.values(s.awards).filter(int).reduce((n,a)=>n+a,0)}catch{return 0;}}
function label(game){return game==='memory'?tr('Найди пару','Find the pair'):game==='2048'?'OPBR 2048':tr('Охота за сокровищами','Treasure hunt');}
function panel(side=false){return '<section class="mirror-rank'+(side?' mirror-rank-side':'')+'" data-mirror-rank><header><div><small>OPBRBASE / '+tr('СЕЗОН','SEASON')+' <span data-rank-season></span></small><h2>'+tr('Общий рейтинг мини-игр','Combined mini-game leaderboard')+'</h2></div><span class="mirror-rank-test">TEST</span></header><p>'+tr('Очки всех трёх игр суммируются. Данные только этого браузера.','Points from all three games are combined. This browser only.')+'</p><div class="mirror-rank-total"><div><small>'+tr('Мои очки','My points')+'</small><strong data-rank-points>0</strong></div><div><small>'+tr('Победы','Wins')+'</small><strong data-rank-wins>0</strong></div></div><div data-rank-breakdown></div><h3>'+tr('Рейтинг','Leaderboard')+'</h3><div data-rank-list></div><h3>'+tr('Награды каждые 21 день','Rewards every 21 days')+'</h3><div class="mirror-rank-tiers">'+tiers.map(([p,g])=>'<div data-threshold="'+p+'"><span>'+p.toLocaleString()+' '+tr('очков','points')+'</span><b><img src="assets/shop/gem.png" alt=""> '+g+'</b></div>').join('')+'</div><p>'+tr('Выдаётся одна награда за максимальный достигнутый порог. Тестовые гемы, настоящие не затрагиваются.','One reward for the highest reached threshold. Test gems only.')+'</p>'+(side?'<a href="#minigames/leaderboard">'+tr('Открыть общий рейтинг','Open combined leaderboard')+' →</a>':'<a href="#minigames">'+tr('К мини-играм','Back to mini-games')+' →</a>')+'</section>'}
function render(p){if(!p)return;try{const s=read(),v=stats(s),q=k=>p.querySelector(k);q('[data-rank-season]').textContent=s.season+1;q('[data-rank-points]').textContent=v.points;q('[data-rank-wins]').textContent=v.wins;q('[data-rank-breakdown]').innerHTML=Object.entries(v.games).map(([id,x])=>'<div class="mirror-rank-game"><span>'+label(id)+'</span><b>'+x.points+'</b></div>').join('');q('[data-rank-list]').innerHTML=v.wins?'<div class="mirror-rank-row"><b>#1</b><span>'+tr('Вы (локальный тест)','You (local test)')+'</span><strong>'+v.points+'</strong></div>':'<div class="mirror-rank-empty">'+tr('Пока нет результатов','No results yet')+'</div>';for(const t of p.querySelectorAll('[data-threshold]'))t.classList.toggle('is-reached',v.points>=Number(t.dataset.threshold));}catch{}}
function mount(root){const panels=[...root.querySelectorAll('[data-mirror-rank]')];if(!panels.length)return;const paint=()=>panels.forEach(render);const storage=e=>{if(e.key===KEY)paint()};paint();void refresh().then(paint).catch(()=>{});window.addEventListener('opbr:arcade-points-changed',paint);window.addEventListener('storage',storage);root.opbrLeaderboardDispose=()=>{window.removeEventListener('opbr:arcade-points-changed',paint);window.removeEventListener('storage',storage);};}
function sidebar(root){if(!enabled)return;const wrap=document.createElement('div');wrap.className='mirror-rank-game-layout';const game=root.firstElementChild;if(!game)return;game.before(wrap);wrap.append(game);const box=document.createElement('aside');box.innerHTML=panel(true);wrap.append(box);mount(root);}
globalThis.OPBRArcadeLeaderboard=Object.freeze({enabled,recordWin,earned,refresh,template:()=>panel(false),mount,sidebar,scores,tiers,stats,advance,season,lastReward,KEY});
if(enabled)void refresh().catch(()=>{});
})();
