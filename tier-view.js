import {roster} from './preview-db.js';
export async function mountTier(root){
const $=s=>root.querySelector(s),role=$('#role'),board=$('#board'),pool=$('#pool');
const ranks=['SS','S+','S','A','B','C','D'],tones=['#fb7979','#ffa05b','#ffd054','#f3ee7b','#8dd88d','#75ccff','#b69df3'];
const key=()=>'opbr.ranks.'+role.value;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function start(){
 const [{characters:all},guides]=await roster();
 if(!root.isConnected)return;
 let list={},rows=[],visible=48;
 function reset(){
  try{list=JSON.parse(localStorage.getItem(key()))||{}}catch{list={}}
  rows=all.filter(c=>c.role.includes(role.value));
  render();
 }
 function assign(id,value){
  if(!rows.some(c=>c.id===Number(id)))return;
  if(ranks.includes(value))list[id]=value;else delete list[id];
  try{localStorage.setItem(key(),JSON.stringify(list))}catch{alert('Не удалось сохранить список в браузере')}
  render();
 }
 function render(){
  board.innerHTML=ranks.map((r,i)=>'<section class="rank" data-rank="'+r+'"><h2 style="background:'+tones[i]+'">'+r+'</h2><div>'+rows.filter(c=>list[c.id]===r).map(c=>'<button draggable="true" data-id="'+c.id+'" title="Убрать">'+esc(c.ru||c.name)+' ×<small>'+esc(c.version)+'</small></button>').join('')+'</div></section>').join('');
  search();
 }
 function search(){
  const q=$('#query').value.toLowerCase().trim();
  const results=rows.filter(c=>c.category.includes($('#category').value)&&[c.name,c.ru,c.version,guides[c.id]?.aliases].join(' ').toLowerCase().includes(q));
  pool.innerHTML=(results.slice(0,visible).map(c=>{
   const g=guides[c.id];
   return '<div class="pick" draggable="true" data-id="'+c.id+'">'+(g?'<img draggable="false" alt="" loading="lazy" src="'+esc(g.img)+'">':'')+'<span>'+esc(c.ru||c.name)+'<br><small>'+esc(c.version)+'</small></span><select aria-label="Ранг '+c.id+'"><option value="">—</option>'+ranks.map(r=>'<option '+(list[c.id]===r?'selected':'')+'>'+r+'</option>').join('')+'</select></div>';
  }).join('')||'<p>Нет совпадений</p>')+(results.length>visible?'<button class="more-results" type="button" data-more>Показать ещё</button>':'');
 }
 for(const f of root.querySelectorAll('form'))f.onsubmit=e=>e.preventDefault();
 root.ondragstart=e=>{
  const item=e.target.closest('[data-id]');
  if(item)e.dataTransfer.setData('text/plain',item.dataset.id);
 };
 board.ondragover=e=>{e.preventDefault();e.target.closest('.rank')?.classList.add('over')};
 board.ondragleave=e=>e.target.closest('.rank')?.classList.remove('over');
 board.ondrop=e=>{
  e.preventDefault();
  const r=e.target.closest('.rank');
  if(r)assign(e.dataTransfer.getData('text/plain'),r.dataset.rank);
 };
 board.onclick=e=>{const item=e.target.closest('button');if(item)assign(item.dataset.id,'')};
 pool.onclick=e=>{if(e.target.closest('[data-more]')){visible+=48;search()}};
 pool.onchange=e=>assign(e.target.closest('[data-id]').dataset.id,e.target.value);
 role.onchange=reset;
 $('#query').oninput=$('#category').onchange=()=>{visible=48;search()};
 $('#save').onclick=()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const groups=ranks.map(r=>rows.filter(c=>list[c.id]===r));
  const heights=groups.map(g=>Math.max(1,Math.ceil(g.length/4))*92);
  canvas.width=1490;canvas.height=96+heights.reduce((a,b)=>a+b,0);
  ctx.fillStyle='#0f172a';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#62eadf';ctx.font='bold 32px Arial';ctx.fillText('OPBRBase   /   Мой тир-лист   /   '+(role.value||'Общий'),24,53);
  let y=80;
  groups.forEach((g,i)=>{
   ctx.fillStyle=tones[i];ctx.fillRect(10,y,78,heights[i]-5);
   ctx.fillStyle='#111a2a';ctx.font='bold 30px Arial';ctx.fillText(ranks[i],26,y+53);
   g.forEach((c,j)=>{
    const x=96+j%4*347,t=y+Math.floor(j/4)*92;
    ctx.fillStyle='#1c293e';ctx.fillRect(x,t,341,87);
    ctx.fillStyle='white';ctx.font='bold 21px Arial';ctx.fillText(c.ru||c.name,x+12,t+33,315);
    ctx.fillStyle='#b9c8df';ctx.font='17px Arial';ctx.fillText(c.version,x+12,t+62,315);
   });
   y+=heights[i];
  });
  let link=$('.tier-export');
  if(!link){link=document.createElement('a');link.className='tier-export';link.textContent='Сохранить готовый PNG';$('#save').after(link);}
  link.download='OPBRBase-'+(role.value||'all')+'.png';
  link.href=canvas.toDataURL('image/png');
  link.click();
 };
 reset();
}
await start();
}
