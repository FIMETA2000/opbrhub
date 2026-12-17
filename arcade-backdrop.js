(() => {
 const doc=document.documentElement, toggle=document.getElementById('arcade-motion');
 if(!toggle)return;
 const resetKey='opbr.arcade.background-paused';
 const art=[351,289,327,296,194,135,183,299,310,178,341,359,277,234].map(id=>'images/db/'+id+'-art.webp');
 const medals=[1,2,3,4,5,6,8,10,11,12,15,18,21,25].map(id=>'images/medal-color/31011'+String(id).padStart(4,'0')+'.webp');
 const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 let paused=false,view='home',pending=0;
 try{paused=localStorage.getItem(resetKey)==='1';}catch{}
 function showState(){
  doc.dataset.arcadePaused=String(paused);
  toggle.setAttribute('aria-pressed',String(paused));
  toggle.setAttribute('aria-label','Пауза фоновой ленты');
  toggle.innerHTML=(paused?svg('m8 5 11 7-11 7V5Z'):svg('M9 5v14m6-14v14'))+'<span>'+(paused?'Запустить фон':'Пауза фона')+'</span>';
 }
 function build(where,kind){
  if(!where||where.dataset.wall===kind)return;
  where.dataset.wall=kind;where.replaceChildren();
  const source=kind==='medals'?medals:art, count=kind==='ambient'?1:4;
  for(let n=0;n<count;n++){
   const band=document.createElement('div'), track=document.createElement('div'), row=document.createElement('div');
   band.className='arcade-backdrop-row';track.className='arcade-portrait-track';row.className='arcade-portrait-set';
   const start=(n*4)%source.length;
   for(const src of [...source.slice(start),...source.slice(0,start)]){
    const tile=document.createElement('div'), img=document.createElement('img');
    tile.className='arcade-portrait';img.src=src;img.alt='';img.decoding='async';img.draggable=false;
    tile.append(img);row.append(tile);
   }
   track.append(row,row.cloneNode(true));band.append(track);where.append(band);
  }
 }
 function update(next=view){
  view=next;doc.dataset.arcadeView=view;
  cancelAnimationFrame(pending);
  if(doc.dataset.style!=='arcade')return;
  pending=requestAnimationFrame(()=>{
   const target=document.querySelector('[data-opbr-parade="ambient"]');
   build(target,view==='home'?'characters':view==='medals'?'medals':'ambient');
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
