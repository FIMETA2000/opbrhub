(() => {
 const doc=document.documentElement, toggle=document.getElementById('arcade-motion');
 if(!toggle)return;
 const resetKey='opbr.arcade.background-paused';
 const art=[351,289,327,296,194,135,183,299,310,178,341,359,277,234].map(id=>'images/db/'+id+'-art.webp');
 const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 let paused=false,view='home',pending=0;
 try{paused=localStorage.getItem(resetKey)==='1';}catch{}
 function showState(){
  doc.dataset.arcadePaused=String(paused);
  toggle.setAttribute('aria-pressed',String(paused));
  toggle.setAttribute('aria-label','Пауза фоновой ленты');
  toggle.innerHTML=(paused?svg('m8 5 11 7-11 7V5Z'):svg('M9 5v14m6-14v14'))+'<span>'+(paused?'Запустить фон':'Пауза фона')+'</span>';
 }
 function build(where){
  if(!where||where.firstChild)return;
  const track=document.createElement('div'), row=document.createElement('div');
  track.className='arcade-portrait-track';row.className='arcade-portrait-set';
  for(const src of art){
   const tile=document.createElement('div'), img=document.createElement('img');
   tile.className='arcade-portrait';img.src=src;img.alt='';img.decoding='async';img.draggable=false;
   tile.append(img);row.append(tile);
  }
  track.append(row,row.cloneNode(true));where.append(track);
 }
 function update(next=view){
  view=next;doc.dataset.arcadeView=view;
  cancelAnimationFrame(pending);
  if(doc.dataset.style!=='arcade')return;
  pending=requestAnimationFrame(()=>{
   const target=document.querySelector(view==='home'?'[data-opbr-parade="home"]':'[data-opbr-parade="ambient"]');
   build(target);
  });
 }
 toggle.onclick=()=>{
  paused=!paused;
  try{localStorage.setItem(resetKey,paused?'1':'0');}catch{}
  showState();
 };
 document.addEventListener('visibilitychange',()=>{doc.dataset.arcadeInactive=String(document.hidden);});
 new MutationObserver(()=>update()).observe(doc,{attributes:true,attributeFilter:['data-style']});
 showState();
 globalThis.OPBRBackdrop={update};
})();
