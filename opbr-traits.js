(()=>{
 'use strict';
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const names={'character traits':'Общие трейты','character trait':'Общие трейты','трейты персонажа':'Общие трейты','character trait 2':'Общие трейты · часть 2','трейты персонажа 2':'Общие трейты · часть 2','trait 1':'Трейт 1','trait 2':'Трейт 2','boost trait':'Трейты усиления','boost traits':'Трейты усиления','трейт усиления':'Трейты усиления','defender traits':'Защитник','attacker traits':'Атакер','runner traits':'Раннер','snakeman traits':'Снейкмен','bounceman traits':'Баунсмен'};
 const classicScope={'defender traits':'defender','attacker traits':'attacker','runner traits':'runner','snakeman traits':'alternate','bounceman traits':'alternate'};
 const scopes=new Set(['normal','alternate','giant','defender','attacker','runner']);
 const items=x=>Array.isArray(x)?x.map(v=>String(v??'').trim()).filter(Boolean):[];
 function groups(rows){
  const list=Array.isArray(rows)?rows:[];
  return list.map((r,index)=>{
   const title=String(r?.title||''),k=title.toLowerCase().trim();
   const scope=scopes.has(r.scope)?r.scope:classicScope[k]||'shared';
   return {index,title:names[k]||title,scope,ru:items(r.ru),en:items(r.en)};
  }).filter(g=>g.ru.length||g.en.length);
 }
 const stripped=s=>s.replace(/<br\s*\/?>/gi,'\n').replace(/<\/?(?:b|strong|i|em)>/gi,'').replace(/\.\s+and\s+/gi,'. ').replace(/\.\s+и\s+(?=[А-ЯЁ])/g,'. ');
 const list=lines=>'<ul class="opbr-trait-list">'+lines.map(s=>'<li>'+esc(stripped(s)).replace(/(\b\d+(?:[.,]\d+)?\s?%)/g,'<strong>$1</strong>')+'</li>').join('')+'</ul>';
 function render(traits){
  const measured=groups(traits);
  if(!measured.length)return '';
  const styles=measured.filter(g=>g.scope!=='shared'),shared=measured.filter(g=>g.scope==='shared');
  const main=shared.filter(g=>g.title.startsWith('Общие трейты')),other=shared.filter(g=>!main.includes(g));
  const sorted=[...main,...styles,...other];
  const hasEnglish=sorted.some(g=>g.ru.length&&g.en.length);
  const controls='<div class="opbr-trait-tools">'+(styles.length?'<nav aria-label="Трейты по формам" class="opbr-trait-jumps">'+[...main.slice(0,1),...styles].map(g=>'<button type="button" data-trait-jump="'+g.index+'">'+esc(g.scope==='shared'?'Общие':g.title)+'</button>').join('')+'</nav>':'')+(hasEnglish?'<button class="opbr-trait-language" type="button" aria-pressed="false">English</button>':'')+'</div>';
  return '<div class="opbr-traits">'+controls+sorted.map(g=>{
   return '<section class="opbr-trait-group" data-trait-group="'+g.index+'" data-scope="'+g.scope+'" tabindex="-1"><h3>'+esc(g.title)+'</h3>'+(g.ru.length?'<div'+(g.en.length?' data-trait-lang="ru"':'')+'>'+list(g.ru)+'</div>':'')+(g.en.length?'<div lang="en"'+(g.ru.length?' data-trait-lang="en" hidden':'')+'>'+list(g.en)+'</div>':'')+'</section>';
  }).join('')+'</div>';
 }
 function mount(root=document){
  for(const panel of root.querySelectorAll('.opbr-traits')){
   if(panel.dataset.traitsReady)return;
   panel.dataset.traitsReady='true';
   panel.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.matches('.opbr-trait-language')){
     const useEnglish=button.getAttribute('aria-pressed')!=='true';
     button.setAttribute('aria-pressed',String(useEnglish));
     button.textContent=useEnglish?'Русский':'English';
     panel.querySelectorAll('[data-trait-lang]').forEach(x=>{x.hidden=x.dataset.traitLang!==(useEnglish?'en':'ru')});
    }else if(button.dataset.traitJump!==undefined){
     const target=panel.querySelector('[data-trait-group="'+button.dataset.traitJump+'"]');
     if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
    }
   });
  }
 }
 globalThis.OPBRTraits=Object.freeze({render,mount,groups});
})();
