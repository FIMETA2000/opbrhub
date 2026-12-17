import {roster} from './preview-db.js';
export const tierRanks=['SS','S+','S','A','B','C','D'];
export function tierGrade(c){
 if(c.stars<4)return 'Low';
 if(c.category==='Extreme')return 'EX';
 if(c.category.includes('Bounty Festival'))return 'BF';
 if(c.category.includes('Step Up'))return 'SP';
 return 'Other';
}
const tones=['#fb7979','#ffa05b','#ffd054','#f3ee7b','#8dd88d','#75ccff','#b69df3'];
export const tierFilterGrade=c=>{const grade=tierGrade(c);return grade==='Other'?'SP':grade;};
const groups=[['all','Все'],['EX','EX'],['BF','BF'],['SP','SP'],['Low','2–3★']];
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
const roleNames={'':'Все классы',Attacker:'Атакеры',Defender:'Защитники',Runner:'Раннеры'};
export async function mountTier(root){
 const ui=globalThis.OPBRIcons, glyph=k=>ui?.icon(k)||'', elementAttr=c=>ui?.attributes(c.color)||'';
 const [{characters},guides]=await roster();
 if(!root.isConnected)return;
 root.classList.add('tier-workshop');
 root.innerHTML=`
 <section class="tier-board-area" aria-labelledby="tier-board-title">
  <div class="tier-section-bar"><div><p class="eyebrow">РАНГИ SS–D</p><h2 id="tier-board-title">Мой тир-лист</h2></div><span id="tier-rank-count" class="tier-count"></span></div>
  <div id="board" aria-label="Строки рейтинга"></div>
  <div class="tier-board-actions"><button id="save" type="button">${glyph('download')}Скачать PNG</button><span id="tier-status" role="status" aria-live="polite"></span></div>
 </section>
 <section class="tier-library" aria-labelledby="tier-library-title">
  <div class="tier-section-bar"><div><p class="eyebrow">КАТАЛОГ</p><h2 id="tier-library-title">Персонажи</h2></div><span id="tier-result-count" class="tier-count" aria-live="polite"></span></div>
  <div class="tier-grade-nav" role="group" aria-label="Редкость персонажа"></div>
  <form class="tier-find" role="search">
   <label>Персонаж<input id="query" type="search" placeholder="Например, Луффи" autocomplete="off"></label>
   <fieldset class="roster-picker tier-role-picker"><legend>${glyph('traits')}Класс</legend><input type="hidden" id="role" value=""><div class="roster-picker-options">${[['','Все'],['Attacker','Атакеры'],['Defender','Защитники'],['Runner','Раннеры']].map(([key,label])=>'<button type="button" class="roster-filter-option" data-role-pick="'+key+'" aria-pressed="'+(!key)+'">'+(key?ui?.role(key)||'':glyph('all'))+label+'</button>').join('')}</div></fieldset>
  </form>
  <p class="tier-drag-hint">Перетащи портрет в строку или назначь ранг из списка.</p>
  <div class="tier-return" data-tier-target="" aria-hidden="true" hidden>Сюда, чтобы убрать персонажа из рейтинга</div>
  <div id="pool"></div>
 </section>`;
 const $=s=>root.querySelector(s),role=$('#role'),board=$('#board'),pool=$('#pool');
 const status=t=>{$('#tier-status').textContent=t;};
 const key=()=>'opbr.ranks.'+role.value;
 const locale=globalThis.OPBRLocale, names={Red:'красный',Blue:'синий',Green:'зелёный',Light:'белый',Dark:'чёрный'}, display=c=>(locale?.name(c)||c.ru||c.name)+(c.name==='Kumacy'?' · '+(names[c.color]||c.color):''), version=c=>locale?.version(c.version)||c.version;
 const imageFor=c=>guides[c.id]?.img||c.img||'';
 const portrait=(c,lazy=true)=>imageFor(c)?'<img draggable="false" alt="" src="'+esc(imageFor(c))+'"'+(lazy?' loading="lazy"':'')+'>':'<span class="tier-no-icon" aria-hidden="true">'+esc(display(c).slice(0,2))+'</span>';
 let rows=[],byId=new Map(),ranks={},grade='all',visible=36,drag=null,over=null,skipClick=false;
 const order=c=>ranks[c.id]||'';
 const opts=c=>'<option value="">Без ранга</option>'+tierRanks.map(r=>'<option value="'+r+'"'+(order(c)===r?' selected':'')+'>'+r+'</option>').join('');
 function reset(){
  try{const saved=JSON.parse(localStorage.getItem(key()));ranks=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}}catch{ranks={}}
  rows=characters.filter(c=>!role.value||c.role.split('-').includes(role.value));
  byId=new Map(rows.map(c=>[c.id,c]));
  visible=36;render();
 }
 function assign(id,value){
  const c=byId.get(Number(id));if(!c||value&&!tierRanks.includes(value))return;
  if(order(c)===value)return;
  if(value)ranks[id]=value;else delete ranks[id];
  try{localStorage.setItem(key(),JSON.stringify(ranks));}catch{status('Не удалось сохранить рейтинг в браузере.');render();return;}
  status(value?display(c)+' → '+value:display(c)+' убран из рейтинга.');
  render();
 }
 function drawBoard(){
  const groupsByRank=tierRanks.map(r=>rows.filter(c=>order(c)===r));
  $('#tier-rank-count').textContent='В рейтинге: '+groupsByRank.flat().length;
  board.innerHTML=tierRanks.map((r,i)=>'<section class="rank tier-rank" data-rank="'+r+'" data-tier-target="'+r+'" aria-label="Ранг '+r+'" style="--rank-tone:'+tones[i]+'"><h3>'+r+'</h3><div class="rank-cards">'+(groupsByRank[i].map(c=>'<div class="tier-ranked"'+elementAttr(c)+' data-tier-drag="'+c.id+'" title="'+esc(display(c)+' · '+version(c))+'"><span class="tier-ranked-art">'+portrait(c,false)+'</span><span class="tier-ranked-name">'+esc(display(c))+'</span><button type="button" data-remove-rank="'+c.id+'" aria-label="'+esc('Убрать '+display(c)+' из ранга '+r)+'">×</button></div>').join('')||'<p class="tier-place-hint">Перетащи портрет сюда</p>')+'</div></section>').join('');
 }
 function search(){
  const q=norm($('#query').value).split(/\s+/).filter(Boolean);
  const matching=rows.filter(c=>{const t=norm([c.name,display(c),c.version,version(c),c.aliases,guides[c.id]?.aliases].join(' '));return q.every(w=>t.includes(w));});
  const result=matching.filter(c=>grade==='all'||tierFilterGrade(c)===grade);
  $('.tier-grade-nav').innerHTML=groups.map(([id,label])=>'<button type="button" data-tier-grade="'+id+'" aria-pressed="'+(grade===id)+'">'+label+' <span>'+(id==='all'?matching.length:matching.filter(c=>tierFilterGrade(c)===id).length)+'</span></button>').join('');
  $('#tier-result-count').textContent='Найдено: '+result.length;
  pool.innerHTML=(result.slice(0,visible).map(c=>'<article class="pick tier-unit"'+elementAttr(c)+' data-grade="'+tierGrade(c)+'" data-tier-drag="'+c.id+'"><div class="tier-unit-top"><span class="tier-unit-art">'+portrait(c)+'</span><div class="tier-unit-copy"><h3>'+esc(display(c))+'</h3><p>'+esc(version(c))+'</p></div><span class="tier-unit-badge">'+(tierGrade(c)==='Low'?c.stars+'★':tierGrade(c)==='Other'?'4★':tierGrade(c))+'</span></div><label class="tier-assign"><span>Ранг</span><select data-rank-pick="'+c.id+'" aria-label="'+esc('Ранг: '+display(c)+', '+version(c))+'">'+opts(c)+'</select></label></article>').join('')||'<p class="tier-empty">Нет совпадений. Попробуй другую редкость или убери фильтр.</p>')+
  (result.length>visible?'<button class="more-results" type="button" data-tier-more>Показать ещё</button>':'');
 }
 function render(){$('.tier-export')?.remove();drawBoard();search();}
 root.querySelector('form').onsubmit=e=>e.preventDefault();
 for(const b of root.querySelectorAll('[data-role-pick]'))b.onclick=()=>{role.value=b.dataset.rolePick;for(const x of root.querySelectorAll('[data-role-pick]'))x.setAttribute('aria-pressed',String(x===b));reset();};
 $('#query').oninput=()=>{visible=36;search();};
 const focus=(selector)=>$(selector)?.focus({preventScroll:true});
 root.addEventListener('click',e=>{
  if(skipClick){e.preventDefault();skipClick=false;return;}
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.tierGrade){grade=d.tierGrade;visible=36;search();focus('[data-tier-grade="'+grade+'"]');}
  else if(d.tierMore!=null){const i=visible;visible+=36;search();pool.querySelectorAll('select')[i]?.focus({preventScroll:true});}
  else if(d.removeRank){assign(d.removeRank,'');focus('[data-rank-pick="'+d.removeRank+'"]');}
 });
 pool.addEventListener('change',e=>{
  if(!e.target.matches('[data-rank-pick]'))return;
  const id=e.target.dataset.rankPick;assign(id,e.target.value);focus('[data-rank-pick="'+id+'"]');
 });
 function highlight(node){
  if(over===node)return;
  over?.removeAttribute('data-over');over=node;
  if(node)node.dataset.over='true';
 }
 function cleanupDrag(){
  drag?.ghost?.remove();drag=null;highlight(null);delete root.dataset.tierDragging;$('.tier-return').hidden=true;
 }
 function hit(e){const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tier-target]');return root.contains(el)?el:null;}
 root.addEventListener('pointerdown',e=>{
  const item=e.target.closest('[data-tier-drag]');
  if(!item||e.button!==0||!e.isPrimary||e.pointerType==='touch'||e.target.closest('button,select,label'))return;
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,id:Number(item.dataset.tierDrag),ghost:null};
 });
 root.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  if(!e.buttons){cleanupDrag();return;}
  if(!drag.ghost){
   if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<7)return;
   const c=byId.get(drag.id);if(!c){cleanupDrag();return;}
   drag.ghost=document.createElement('div');drag.ghost.className='tier-drag-ghost';drag.ghost.setAttribute('aria-hidden','true');drag.ghost.innerHTML=portrait(c,false)+'<span>'+esc(display(c))+'</span>';document.body.append(drag.ghost);
   root.setPointerCapture(e.pointerId);root.dataset.tierDragging='true';
   if(order(c))$('.tier-return').hidden=false;
  }
  e.preventDefault();
  drag.ghost.style.transform='translate('+Math.round(e.clientX+11)+'px,'+Math.round(e.clientY+12)+'px)';
  highlight(hit(e));
 });
 root.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  const {id,ghost}=drag,dest=ghost?hit(e):null;cleanupDrag();
  if(!ghost)return;
  skipClick=true;setTimeout(()=>{skipClick=false;},0);
  if(dest)assign(id,dest.dataset.tierTarget);
 });
 root.addEventListener('pointerleave',()=>{if(drag&&!drag.ghost)cleanupDrag();});
 root.addEventListener('pointercancel',cleanupDrag);
 root.addEventListener('lostpointercapture',cleanupDrag);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag)cleanupDrag();});
 $('#save').onclick=async()=>{
  const btn=$('#save');btn.disabled=true;
  try{
   const ranked=tierRanks.map(r=>rows.filter(c=>order(c)===r));
   const icons=new Map(await Promise.all(ranked.flat().map(async c=>{
    const src=imageFor(c);if(!src||new URL(src,location.href).origin!==location.origin)return [c.id,null];
    const img=new Image();img.src=src;
    try{await img.decode();return [c.id,img]}catch{return [c.id,null]}
   })));
   if(!root.isConnected)return;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),heights=ranked.map(g=>Math.max(1,Math.ceil(g.length/4))*92);
   canvas.width=1490;canvas.height=96+heights.reduce((a,b)=>a+b,0);
   ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#62eadf';ctx.font='bold 32px Arial';ctx.fillText('OPBRBase   /   Мой тир-лист   /   '+roleNames[role.value],24,53);
   let y=80;
   ranked.forEach((g,i)=>{
    ctx.fillStyle=tones[i];ctx.fillRect(10,y,78,heights[i]-5);
    ctx.fillStyle='#111a2a';ctx.font='bold 30px Arial';ctx.fillText(tierRanks[i],26,y+53);
    g.forEach((c,j)=>{
     const x=96+j%4*347,t=y+Math.floor(j/4)*92,icon=icons.get(c.id);
     ctx.fillStyle='#1c293e';ctx.fillRect(x,t,341,87);
     if(icon){
      const ratio=72/Math.max(icon.naturalWidth,icon.naturalHeight);
      ctx.drawImage(icon,x+7+(72-icon.naturalWidth*ratio)/2,t+7+(72-icon.naturalHeight*ratio)/2,icon.naturalWidth*ratio,icon.naturalHeight*ratio);
     }
     ctx.fillStyle='white';ctx.font='bold 20px Arial';ctx.fillText(display(c),x+85,t+34,244);
     ctx.fillStyle='#b9c8df';ctx.font='16px Arial';ctx.fillText(version(c),x+85,t+61,244);
    });y+=heights[i];
   });
   let link=$('.tier-export');
   if(!link){link=document.createElement('a');link.className='tier-export';link.textContent='Сохранить готовый PNG';btn.after(link);}
   link.download='OPBRBase-'+(role.value||'all')+'.png';
   link.href=canvas.toDataURL('image/png');link.click();
  }catch(e){status('Не удалось создать PNG. Попробуй ещё раз.');console.error(e);}
  finally{btn.disabled=false;}
 };
 reset();
}
