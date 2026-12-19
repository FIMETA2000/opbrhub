(() => {
 const menu=document.querySelector('.theme-menu');
 if(!menu)return;
 const summary=menu.querySelector('summary');
 // Old layout settings and shared links must no longer switch out of arcade.
 document.documentElement.dataset.style='arcade';
 try{localStorage.removeItem('opbr.theme.layout')}catch{}
 const url=new URL(location.href);
 if(url.searchParams.has('style')){
  url.searchParams.delete('style');
  history.replaceState(history.state,'',url);
 }
 function close(restoreFocus=false){
  if(!menu.open)return;
  menu.open=false;
  if(restoreFocus)summary.focus();
 }
 document.addEventListener('click',e=>{if(!menu.contains(e.target))close()});
 menu.addEventListener('click',e=>{if(e.target.closest('[data-theme-option]:not(:disabled)'))close(true)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){e.preventDefault();close(menu.contains(document.activeElement))}});
})();
