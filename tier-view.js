import {roster} from './preview-db.js';
export const tierRanks=['SS','S+','S','A','B','C','D'];
export function tierGrade(c){
 if(c.stars<4)return 'Low';
 if(c.category==='Extreme')return 'EX';
 if(c.category.includes('Bounty Festival'))return 'BF';
 if(c.category.includes('Step Up'))return 'SP';
 return 'Other';
}
export function normalizeTierLayout(raw){
 const supplied=Array.isArray(raw?.order)?raw.order:[];
 const order=[...new Set(supplied.filter(x=>tierRanks.includes(x)))];
 for(const x of tierRanks)if(!order.includes(x))order.push(x);
 const labels=Object.fromEntries(tierRanks.map(x=>[x,typeof raw?.labels?.[x]==='string'?(Array.from(raw.labels[x].trim()).slice(0,18).join('')||x):x]));
 return {order,labels};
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
  <div class="tier-section-bar"><div><p class="eyebrow">ТАБЛИЦА РАНГОВ</p><h2 id="tier-board-title">Мой тир-лист</h2></div><div class="tier-board-toolbar"><label>Список <select id="tier-board-mode" aria-label="Сохранённый тир-лист"><option value="">Общий</option><option value="Attacker">Атакеры</option><option value="Defender">Защитники</option><option value="Runner">Раннеры</option></select></label><span id="tier-rank-count" class="tier-count"></span></div></div>
  <div id="board" aria-label="Строки рейтинга"></div>
  <div class="tier-board-actions"><button id="save" type="button">${glyph('download')}Предпросмотр PNG</button><button id="tier-show-library" type="button" class="chip">${glyph('catalog')}К портретам</button><span id="tier-status" role="status" aria-live="polite"></span></div>
 </section>
 <section class="tier-library" aria-labelledby="tier-library-title">
  <div class="tier-section-bar"><div><p class="eyebrow">КАТАЛОГ</p><h2 id="tier-library-title">Персонажи</h2></div><div class="tier-library-actions"><button type="button" id="tier-pin" aria-pressed="false">${glyph('pin')}<span>Закрепить портреты</span></button><span id="tier-result-count" class="tier-count" aria-live="polite"></span></div></div>
  <div class="tier-grade-nav" role="group" aria-label="Редкость персонажа"></div>
  <form class="tier-find" role="search">
   <label>Персонаж<input id="query" type="search" placeholder="Например, Луффи" autocomplete="off"></label>
   <fieldset class="roster-picker tier-role-picker"><legend>${glyph('traits')}Класс</legend><input type="hidden" id="role" value=""><div class="roster-picker-options">${[['','Все'],['Attacker','Атакеры'],['Defender','Защитники'],['Runner','Раннеры']].map(([key,label])=>'<button type="button" class="roster-filter-option" data-role-pick="'+key+'" aria-pressed="'+(!key)+'">'+(key?ui?.role(key)||'':glyph('all'))+label+'</button>').join('')}</div></fieldset>
  </form>
  <p class="tier-drag-hint">Перетащи за арт в нужную строку или нажми на карточку, чтобы выбрать ранг.</p>
  <div class="tier-return" data-tier-target="" aria-hidden="true" hidden>Сюда, чтобы убрать персонажа из рейтинга</div>
  <div id="pool"></div>
 </section>
 <dialog class="tier-dialog tier-preview-dialog" id="tier-preview" aria-labelledby="tier-preview-title" aria-describedby="tier-preview-dimensions">
  <header class="tier-preview-header"><h3 id="tier-preview-title">Предпросмотр тир-листа</h3><p id="tier-preview-dimensions"></p></header>
  <div class="tier-preview-image" tabindex="0" aria-label="Изображение тир-листа"><img alt="Готовый тир-лист OPBRBase"></div>
  <div class="tier-preview-actions"><button type="button" class="chip" data-tier-close="tier-preview">Назад к списку</button><button type="button" class="chip" data-tier-zoom aria-pressed="false">Увеличить</button><a class="btn tier-preview-save">${glyph('download')}Скачать PNG</a></div>
 </dialog>
 <dialog class="tier-dialog" id="tier-choose" aria-labelledby="tier-choose-title"><h3 id="tier-choose-title"></h3><div class="tier-rank-choices"></div><button type="button" data-tier-close="tier-choose">Закрыть</button></dialog>
 <dialog class="tier-dialog" id="tier-rename" aria-labelledby="tier-rename-title"><h3 id="tier-rename-title">Название строки</h3><form id="tier-rename-form"><label>Название <input type="text" maxlength="18" name="label" required></label><div class="tier-rank-choices"><button type="submit">Сохранить</button><button type="button" data-tier-close="tier-rename">Отмена</button></div></form></dialog>
`;
 const $=s=>root.querySelector(s),role=$('#role'),mode=$('#tier-board-mode'),board=$('#board'),pool=$('#pool');
 const status=t=>{$('#tier-status').textContent=t;};
 const key=()=>'opbr.ranks.'+mode.value, layoutKey=()=>'opbr.tier.layout.'+mode.value;
 const locale=globalThis.OPBRLocale, names={Red:'красный',Blue:'синий',Green:'зелёный',Light:'белый',Dark:'чёрный'}, display=c=>(locale?.name(c)||c.ru||c.name)+(c.name==='Kumacy'?' · '+(names[c.color]||c.color):''), version=c=>locale?.version(c.version)||c.version;
 const imageFor=c=>guides[c.id]?.img||c.img||'';
 const portrait=(c,lazy=true)=>imageFor(c)?'<img draggable="false" alt="" src="'+esc(imageFor(c))+'"'+(lazy?' loading="lazy"':'')+'>':'<span class="tier-no-icon" aria-hidden="true">'+esc(display(c).slice(0,2))+'</span>';
 let rows=[],byId=new Map(),ranks={},grade='all',visible=60,drag=null,over=null,skipClick=false,layout=normalizeTierLayout(null),renameRank='',choiceId=0,raf=0;
 const order=c=>ranks[c.id]||'';
 const label=r=>layout.labels[r]||r;
 const tone=r=>tones[tierRanks.indexOf(r)];
 function reset(){
  try{const saved=JSON.parse(localStorage.getItem(key()));ranks=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}}catch{ranks={}}
  try{layout=normalizeTierLayout(JSON.parse(localStorage.getItem(layoutKey())))}catch{layout=normalizeTierLayout(null)}
  rows=characters.filter(c=>!mode.value||c.role.split('-').includes(mode.value));
  byId=new Map(rows.map(c=>[c.id,c]));
  visible=60;render();
 }
 function assign(id,value){
  const c=byId.get(Number(id));if(!c||value&&!tierRanks.includes(value))return;
  if(order(c)===value)return;
  if(value)ranks[id]=value;else delete ranks[id];
  try{localStorage.setItem(key(),JSON.stringify(ranks));}catch{status('Не удалось сохранить рейтинг в браузере.');render();return;}
  status(value?display(c)+' → '+label(value):display(c)+' убран из рейтинга.');
  render();
 }
 function drawBoard(){
  const counts=layout.order.map(r=>rows.filter(c=>order(c)===r));
  $('#tier-rank-count').textContent='В рейтинге: '+counts.flat().length;
  const controls=(r,i)=>'<div class="tier-row-actions"><button type="button" data-tier-label="'+r+'" aria-label="Переименовать '+esc(label(r))+'" title="Переименовать">'+glyph('settings')+'</button><button type="button" data-tier-move="'+r+'" data-direction="-1" aria-label="Поднять '+esc(label(r))+'" '+(i===0?'disabled':'')+'>'+glyph('up')+'</button><button type="button" data-tier-move="'+r+'" data-direction="1" aria-label="Опустить '+esc(label(r))+'" '+(i===layout.order.length-1?'disabled':'')+'>'+glyph('down')+'</button></div>';
  board.innerHTML=layout.order.map((r,i)=>'<section class="rank tier-rank" data-rank="'+r+'" data-tier-target="'+r+'" aria-label="Ранг '+esc(label(r))+'" style="--rank-tone:'+tone(r)+'"><h3>'+esc(label(r))+'</h3><div class="rank-cards">'+(counts[i].map(c=>'<div class="tier-ranked"'+elementAttr(c)+' data-tier-drag="'+c.id+'" title="'+esc(display(c)+' · '+version(c))+'"><span class="tier-ranked-art">'+portrait(c,false)+'</span><button type="button" data-remove-rank="'+c.id+'" aria-label="'+esc('Убрать '+display(c)+' из ранга '+label(r))+'">×</button></div>').join('')||'<p class="tier-place-hint">Перетащи портрет сюда</p>')+'</div>'+controls(r,i)+'</section>').join('');
 }
 function search(){
  const q=norm($('#query').value).split(/\s+/).filter(Boolean);
  const matching=rows.filter(c=>{if(role.value&&!c.role.split('-').includes(role.value))return false;const t=norm([c.name,display(c),c.version,version(c),c.aliases,guides[c.id]?.aliases].join(' '));return q.every(w=>t.includes(w));});
  const result=matching.filter(c=>grade==='all'||tierFilterGrade(c)===grade);
  $('.tier-grade-nav').innerHTML=groups.map(([id,label])=>'<button type="button" data-tier-grade="'+id+'" aria-pressed="'+(grade===id)+'">'+label+' <span>'+(id==='all'?matching.length:matching.filter(c=>tierFilterGrade(c)===id).length)+'</span></button>').join('');
  $('#tier-result-count').textContent='Найдено: '+result.length;
  pool.innerHTML=(result.slice(0,visible).map(c=>{const assigned=order(c),gradeKey=tierGrade(c),rare=gradeKey==='Low'?c.stars+'★':gradeKey==='Other'?'4★':gradeKey;return '<article class="pick tier-unit"'+elementAttr(c)+' data-grade="'+gradeKey+'" data-tier-drag="'+c.id+'" data-pick-unit="'+c.id+'" role="button" tabindex="0" aria-pressed="'+!!assigned+'" aria-label="'+esc(display(c)+', '+version(c)+(assigned?', ранг '+label(assigned):', без ранга'))+'" title="'+esc(display(c)+' · '+version(c))+'"><div class="tier-unit-top"><span class="tier-unit-art">'+portrait(c)+'</span><span class="tier-unit-badge">'+rare+'</span>'+(assigned?'<span class="tier-assigned-badge">'+esc(label(assigned))+'</span>':'')+'</div><div class="tier-unit-copy"><h3>'+esc(display(c))+'</h3></div></article>';}).join('')||'<p class="tier-empty">Нет совпадений. Попробуй другую редкость или фильтр.</p>')+
  (result.length>visible?'<button class="more-results" type="button" data-tier-more>Показать ещё</button>':'');
 }
 function render(){drawBoard();search();}
 $('.tier-find').onsubmit=e=>e.preventDefault();
 for(const b of root.querySelectorAll('[data-role-pick]'))b.onclick=()=>{role.value=b.dataset.rolePick;for(const x of root.querySelectorAll('[data-role-pick]'))x.setAttribute('aria-pressed',String(x===b));visible=60;search();};
 mode.onchange=()=>{role.value='';for(const b of root.querySelectorAll('[data-role-pick]'))b.setAttribute('aria-pressed',String(!b.dataset.rolePick));reset();};
 $('#query').oninput=()=>{visible=60;search();};
 const focus=(selector)=>$(selector)?.focus({preventScroll:true});
 const saveLayout=()=>{try{localStorage.setItem(layoutKey(),JSON.stringify(layout));}catch{status('Не удалось сохранить оформление.');}render();};
 const chooser=$('#tier-choose'), rename=$('#tier-rename');
 function choose(id){
  const c=byId.get(Number(id));if(!c)return;choiceId=c.id;
  $('#tier-choose-title').textContent=display(c);
  chooser.querySelector('.tier-rank-choices').innerHTML=layout.order.map(r=>'<button type="button" data-choice-rank="'+r+'" aria-pressed="'+(order(c)===r)+'">'+esc(label(r))+'</button>').join('')+(order(c)?'<button type="button" data-choice-rank="">Снять ранг</button>':'');
  chooser.showModal();
 }
 $('#tier-rename-form').onsubmit=e=>{e.preventDefault();const value=e.currentTarget.elements.label.value.trim();if(!value)return;layout.labels[renameRank]=value;rename.close();saveLayout();focus('[data-tier-label="'+renameRank+'"]');};
 $('#tier-pin').onclick=e=>{const pinned=root.dataset.pinned!=='true';root.dataset.pinned=String(pinned);e.currentTarget.setAttribute('aria-pressed',String(pinned));e.currentTarget.querySelector('span').textContent=pinned?'Открепить портреты':'Закрепить портреты';};
 $('#tier-show-library').onclick=()=>{$('.tier-library').scrollIntoView({block:'start'});$('#query').focus({preventScroll:true});};
 root.addEventListener('click',e=>{
  if(skipClick){e.preventDefault();skipClick=false;return;}
  const b=e.target.closest('button');
  if(!b){const tile=e.target.closest('[data-pick-unit]');if(tile)choose(tile.dataset.pickUnit);return;}
  const d=b.dataset;
  if(d.tierGrade){grade=d.tierGrade;visible=60;search();focus('[data-tier-grade="'+grade+'"]');}
  else if(d.tierMore!=null){const i=visible;visible+=60;search();pool.querySelectorAll('[data-pick-unit]')[i]?.focus({preventScroll:true});}
  else if(d.removeRank){assign(d.removeRank,'');focus('[data-pick-unit="'+d.removeRank+'"]');}
  else if(d.tierClose){$('#'+d.tierClose).close();}
  else if(d.choiceRank!=null){chooser.close();assign(choiceId,d.choiceRank);focus('[data-pick-unit="'+choiceId+'"]');}
  else if(d.tierLabel){renameRank=d.tierLabel;$('#tier-rename-form').elements.label.value=label(renameRank);rename.showModal();}
  else if(d.tierMove){const i=layout.order.indexOf(d.tierMove), j=i+Number(d.direction);if(i<0||j<0||j>=layout.order.length)return;[layout.order[i],layout.order[j]]=[layout.order[j],layout.order[i]];saveLayout();focus('[data-tier-label="'+d.tierMove+'"]');}
 });
 root.addEventListener('keydown',e=>{const tile=e.target.closest('[data-pick-unit]');if(tile&&['Enter',' '].includes(e.key)){e.preventDefault();choose(tile.dataset.pickUnit);}});
 function highlight(node){
  if(over===node)return;
  over?.removeAttribute('data-over');over=node;
  if(node)node.dataset.over='true';
 }
 function cleanupDrag(){
  cancelAnimationFrame(raf);raf=0;drag?.ghost?.remove();drag=null;highlight(null);delete root.dataset.tierDragging;$('.tier-return').hidden=true;
 }
 function hit(e){const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tier-target]');return root.contains(el)?el:null;}
 function scrollDrag(){
  if(!drag?.ghost||!root.isConnected){raf=0;return;}
  const edge=68,y=drag.clientY??drag.y;
  const dy=y<edge?-Math.ceil((edge-y)/4):y>innerHeight-edge?Math.ceil((y-innerHeight+edge)/4):0;
  if(dy){window.scrollBy({top:dy,behavior:'instant'});highlight(hit(drag));}
  raf=requestAnimationFrame(scrollDrag);
 }
 function startDrag(e){
  const item=e.target.closest('[data-tier-drag]');
  if(drag||!item||e.button!==0||!e.isPrimary||e.target.closest('button,select,label'))return;
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,id:Number(item.dataset.tierDrag),ghost:null};
 }
 function moveDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  if(e.pointerType!=='touch'&&!e.buttons){cleanupDrag();return;}
  if(!drag.ghost){
   if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<7)return;
   const c=byId.get(drag.id);if(!c){cleanupDrag();return;}
   drag.ghost=document.createElement('div');drag.ghost.className='tier-drag-ghost';drag.ghost.setAttribute('aria-hidden','true');drag.ghost.innerHTML=portrait(c,false);document.body.append(drag.ghost);
   if(e.pointerType!=='touch')root.setPointerCapture(e.pointerId);root.dataset.tierDragging='true';
   if(order(c))$('.tier-return').hidden=false;
  }
  e.preventDefault();drag.clientX=e.clientX;drag.clientY=e.clientY;if(!raf)raf=requestAnimationFrame(scrollDrag);
  drag.ghost.style.transform='translate('+Math.round(e.clientX+11)+'px,'+Math.round(e.clientY+12)+'px)';
  highlight(hit(e));
 }
 function dropDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  const {id,ghost}=drag,dest=ghost?hit(e):null;cleanupDrag();
  if(!ghost)return;
  skipClick=true;setTimeout(()=>{skipClick=false;},0);
  if(dest)assign(id,dest.dataset.tierTarget);
 }
 root.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startDrag(e);});
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')moveDrag(e);});
 root.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')dropDrag(e);});
 // Explicit touch handling also covers browsers that cancel touch pointers while scrolling.
 const touchPoint=(e,t)=>({target:e.target,pointerType:'touch',pointerId:'touch:'+t.identifier,
  clientX:t.clientX,clientY:t.clientY,button:0,isPrimary:true,preventDefault:()=>{if(e.cancelable)e.preventDefault();}});
 root.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)return;
  const point=touchPoint(e,e.changedTouches[0]);
  // Touch hit slop can retarget the artwork to a nearby button.
  point.target=document.elementFromPoint(point.clientX,point.clientY);
  if(!point.target?.closest('.tier-unit-art,.tier-ranked-art'))return;
  startDrag(point);
  if(drag?.pointer===point.pointerId){drag.tapTarget=point.target;point.preventDefault();}
 },{passive:false});
 root.addEventListener('touchmove',e=>{
  const t=Array.from(e.changedTouches).find(t=>drag?.pointer==='touch:'+t.identifier);
  if(!t)return;
  if(e.touches.length!==1){cleanupDrag();return;}
  if(e.cancelable)e.preventDefault();
  moveDrag(touchPoint(e,t));
 },{passive:false});
 root.addEventListener('touchend',e=>{
  const t=Array.from(e.changedTouches).find(t=>drag?.pointer==='touch:'+t.identifier);
  if(!t)return;
  const tap=drag.ghost?null:drag.tapTarget?.closest('[data-pick-unit]');
  dropDrag(touchPoint(e,t));
  tap?.click();
 });
 root.addEventListener('touchcancel',e=>{if(Array.from(e.changedTouches).some(t=>drag?.pointer==='touch:'+t.identifier))cleanupDrag();});
 root.addEventListener('pointerleave',()=>{if(drag&&typeof drag.pointer==='number'&&!drag.ghost)cleanupDrag();});
 const cancelPointer=e=>{if(drag?.pointer===e.pointerId)cleanupDrag();};
 root.addEventListener('pointercancel',cancelPointer);
 root.addEventListener('lostpointercapture',e=>{if(e.target===root)cancelPointer(e);});
 root.addEventListener('contextmenu',e=>{if(drag&&e.target.closest('.tier-unit-art,.tier-ranked-art'))e.preventDefault();});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag)cleanupDrag();});
 const preview=$('#tier-preview'), previewImage=preview.querySelector('img'), previewSave=preview.querySelector('.tier-preview-save'), zoom=preview.querySelector('[data-tier-zoom]');
 let previewURL='';
 function clearPreview(){
  if(previewURL)URL.revokeObjectURL(previewURL);
  previewURL='';previewImage.removeAttribute('src');previewSave.removeAttribute('href');
  preview.dataset.zoom='false';zoom.textContent='Увеличить';zoom.setAttribute('aria-pressed','false');
 }
 function disposePreview(){
  if(root.isConnected)return;
  clearPreview();window.removeEventListener('hashchange',disposePreview);
 }
 window.addEventListener('hashchange',disposePreview);
 preview.addEventListener('close',()=>{
  clearPreview();
  if(root.isConnected)$('#save').focus({preventScroll:true});
 });
 zoom.onclick=()=>{
  const expanded=preview.dataset.zoom==='true';preview.dataset.zoom=String(!expanded);
  zoom.setAttribute('aria-pressed',String(!expanded));zoom.textContent=expanded?'Увеличить':'Вписать в окно';
 };
 $('#save').onclick=async()=>{
  const btn=$('#save');btn.disabled=true;status('Готовлю предпросмотр…');
  try{
   const plan=layout.order.map(r=>({r,label:label(r)})), activeMode=mode.value;
   const ranked=plan.map(({r})=>rows.filter(c=>order(c)===r));
   const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#62eadf';
   const icons=new Map(await Promise.all(ranked.flat().map(async c=>{
    for(const src of new Set([imageFor(c),c.img])){
     try{
      if(!src||new URL(src,location.href).origin!==location.origin)continue;
      const img=new Image();img.src=src;await img.decode();
      if(img.naturalWidth&&img.naturalHeight)return [c.id,img];
     }catch{}
    }
    return [c.id,null];
   })));
   if(!root.isConnected)return;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),cols=15,tile=92,heights=ranked.map(g=>Math.max(1,Math.ceil(g.length/cols))*tile);
   canvas.width=1490;canvas.height=96+heights.reduce((a,b)=>a+b,0);
   ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle=accent;ctx.font='bold 32px Arial';ctx.fillText('OPBRBase   /   Мой тир-лист   /   '+roleNames[activeMode],24,53);
   let y=80;
   ranked.forEach((g,i)=>{
    ctx.fillStyle=tone(plan[i].r);ctx.fillRect(10,y,78,heights[i]-5);
    ctx.fillStyle='#111a2a';ctx.font='bold 30px Arial';ctx.fillText(plan[i].label,17,y+53,64);
    g.forEach((c,j)=>{
     const x=96+j%cols*tile,t=y+Math.floor(j/cols)*tile,icon=icons.get(c.id);
     ctx.fillStyle='#1c293e';ctx.fillRect(x,t,88,88);
     if(icon){
      const ratio=83/Math.max(icon.naturalWidth,icon.naturalHeight);
      ctx.drawImage(icon,x+(88-icon.naturalWidth*ratio)/2,t+(88-icon.naturalHeight*ratio)/2,icon.naturalWidth*ratio,icon.naturalHeight*ratio);
     }else{
      ctx.fillStyle='#e4eefb';ctx.font='bold 19px Arial';
      ctx.fillText(display(c),x+6,t+51,76);
     }
    });y+=heights[i];
   });
   const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!png)throw Error('PNG unavailable.');
   if(!root.isConnected)return;
   clearPreview();
   previewURL=URL.createObjectURL(png);
   previewImage.src=previewURL;
   previewImage.width=canvas.width;
   previewImage.height=canvas.height;
   previewSave.download='OPBRBase-'+(activeMode||'all')+'.png';
   previewSave.href=previewURL;
   $('#tier-preview-dimensions').textContent=canvas.width+' × '+canvas.height+' · PNG';
   preview.querySelector('.tier-preview-image').scrollTo(0,0);
   preview.showModal();
   status('');
  }catch(e){status('Не удалось создать PNG. Попробуй ещё раз.');console.error(e);}
  finally{btn.disabled=false;}
 };
 reset();
}
