(() => {
 const key='opbr.theme.layout';
 const panel=document.querySelector('.review'); if(!panel)return;
 const tools=document.createElement('div');tools.className='preview-controls';
 const palettes=panel.querySelector('.themes');palettes.before(tools);
 tools.innerHTML='<div class="style-picker" role="group" aria-label="Оформление сайта"><button type="button" data-style-choice="arcade">Аркада</button><button type="button" data-style-choice="clean">Спокойный</button></div>';
 tools.append(palettes);const motion=panel.querySelector('#arcade-motion');if(motion)tools.append(motion);
 function select(value,save){
  const mode=value==='clean'?'clean':'arcade';
  document.documentElement.dataset.style=mode;
  tools.querySelectorAll('[data-style-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.styleChoice===mode)));
  if(save){
   try{localStorage.setItem(key,mode)}catch{}
   const current=new URL(location.href);current.searchParams.set('style',mode);history.replaceState(history.state,'',current);
  }
 }
 let saved;
 try{saved=localStorage.getItem(key)}catch{}
 const shared=new URLSearchParams(location.search).get('style');
 select(shared||saved,false);
 tools.querySelectorAll('[data-style-choice]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.styleChoice,true)));
})();
