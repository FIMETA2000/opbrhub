(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const icon=key=>globalThis.OPBRIcons?.icon(key)||globalThis.OPBRIcons?.icon('info')||'';
 let cleanup=()=>{};
 const statBits=/(?:\b(?:HP|ATK|DEF|SPD|CRIT)\b|[+−-]?\d+(?:[.,]\d+)?\s*%|\d+(?:[.,]\d+)?\s*(?:сек\.?|с\.?(?=[\s.,;)]|$)|секунд(?:ы|у)?|seconds?\b))/giu;
 function emphasize(node) {
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
  const texts=[];while(walker.nextNode())texts.push(walker.currentNode);
  for(const n of texts){
   if(n.parentElement.closest('mark,.term,button,summary'))continue;
   const txt=n.textContent, matches=[...txt.matchAll(statBits)];
   if(!matches.length)continue;
   let end=0;const fragment=document.createDocumentFragment();
   for(const m of matches){
    fragment.append(txt.slice(end,m.index));
    const mark=document.createElement('mark');mark.className='read-stat';mark.textContent=m[0];fragment.append(mark);
    end=m.index+m[0].length;
   }
   fragment.append(txt.slice(end));n.replaceWith(fragment);
  }
 }
 function reader(detail,i){
  const body=detail.querySelector('.detail-body');
  if(!body||body.querySelector('.read-copy,.skill-sheet'))return;
  const original=body.querySelector(':scope > details.original');
  const englishOnly=body.querySelector(':scope > [lang=en]');
  const first=document.createElement('div');
  first.className='read-copy';
  first.id='read-ru-'+i;
  first.lang=englishOnly?'en':'ru';
  const ruNodes=[...body.children].filter(node=>node.tagName==='P');
  body.prepend(first);
  if(englishOnly){first.append(...englishOnly.childNodes);englishOnly.remove();}
  else if(ruNodes.length)first.append(...ruNodes);
  else if(original){
   first.textContent='Перевод для этого блока пока не добавлен.';
   first.classList.add('read-note');
  }
  if(first.childNodes.length)emphasize(first);else first.hidden=true;
  const stats=body.querySelector('.stats-grid');
  if(stats)emphasize(stats);
  if(original){
   const eng=document.createElement('div');eng.className='read-copy';eng.lang='en';eng.id='read-en-'+i;
   const wrapper=original.querySelector(':scope > [lang=en]');
   const children=wrapper?[...wrapper.childNodes]:[...original.childNodes].filter(n=>n.nodeName!=='SUMMARY');
   eng.append(...children);eng.hidden=true;eng.querySelectorAll('[lang="en"]').forEach(n=>n.removeAttribute('lang'));
   first.after(eng);original.remove();
   const langs=document.createElement('div');langs.className='read-languages';langs.setAttribute('role','group');langs.setAttribute('aria-label','Язык описания');
   langs.innerHTML='<button type="button" data-language="ru" aria-pressed="true" aria-controls="'+first.id+'">Перевод</button><button type="button" data-language="en" aria-pressed="false" aria-controls="'+eng.id+'">Оригинал · EN</button>';
   first.before(langs);emphasize(eng);
   langs.addEventListener('click',e=>{
    const b=e.target.closest('[data-language]');if(!b)return;
    const inEnglish=b.dataset.language==='en';
    eng.hidden=!inEnglish;first.hidden=inEnglish;
    langs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   });
  }else if(englishOnly||ruNodes.length){
   const meta=document.createElement('p');meta.className='read-source';meta.textContent=englishOnly?'Оригинал · EN':'Перевод · RU';first.before(meta);
  }
  detail.classList.add('read-detail');
 }
 function profile(){
  cleanup();
  const nav=document.querySelector('.profile-tabs');
  if(!nav)return;
  const buttons=[...nav.querySelectorAll('[data-section]')];
  const sections=buttons.map(b=>document.getElementById(b.dataset.section));
  const banner=document.querySelector('.fighter-banner');
  if(banner)document.querySelector('#page').style.setProperty('--view-tone',getComputedStyle(banner).getPropertyValue('--fighter-tone').trim()||'var(--accent)');
  document.querySelectorAll('.profile-detail').forEach(reader);
  let intended=-1, until=0;
  buttons.forEach((button,i)=>{
   const section=sections[i], head=section?.querySelector('.section-head');
   if(!section||!head)return;
   const k=button.dataset.section, glyph=k==='player-medal-sets'?'medals':k;
   if(!button.dataset.decorated){button.insertAdjacentHTML('afterbegin',icon(glyph));button.dataset.decorated='1'}
   button.setAttribute('aria-controls',section.id);
   if(!head.querySelector('.section-emblem')){const label=document.createElement('span');label.className='section-emblem';label.innerHTML=icon(glyph);head.prepend(label)}
   const number=section.querySelectorAll('.profile-detail,.profile-medals>div').length;
   if(number){const badge=head.querySelector('.section-count')||document.createElement('span');badge.className='section-count';badge.textContent=String(number).padStart(2,'0');badge.setAttribute('aria-hidden','true');if(!badge.isConnected)head.append(badge);}
   button.onclick=()=>{
    if(k==='player-medal-sets')section.querySelector('[data-player-medal-sets]')?.opbrMedalSetsStart?.();
    intended=i;until=performance.now()+650;select(i);
    clearTimeout(settled);settled=setTimeout(queue,675);
    window.scrollTo({top:Math.max(0,section.getBoundingClientRect().top+scrollY-nav.offsetHeight-12),behavior:reduced.matches?'instant':'smooth'});
   };
  });
  const select=i=>buttons.forEach((b,j)=>j===i?b.setAttribute('aria-current','location'):b.removeAttribute('aria-current'));
  let frame=0, settled=0;
  const update=()=>{
   frame=0;let selected=0;
   if(intended>=0&&performance.now()<until){select(intended);return;}
   intended=-1;
   const line=nav.getBoundingClientRect().bottom+48;
   sections.forEach((s,i)=>{if(s?.getBoundingClientRect().top<=line)selected=i;});
   if(Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2&&sections.length)selected=sections.length-1;
   select(selected);
  };
  const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue,{passive:true});
  select(0);queue();
  cleanup=()=>{removeEventListener('scroll',queue);removeEventListener('resize',queue);cancelAnimationFrame(frame);clearTimeout(settled);};
 }
 function route(view){
  const main=document.getElementById('page');
  cleanup();cleanup=()=>{};
  main.dataset.view=view;
  main.style.removeProperty('--view-tone');
 }
 function tool(root){
  const k=root.dataset.tool==='updates'?'news':root.dataset.tool,head=root.previousElementSibling;
  if(!head?.classList.contains('tool-heading')||head.querySelector('.tool-emblem'))return;
  const emblem=document.createElement('span');emblem.className='tool-emblem';emblem.innerHTML=icon(k==='medals'?'build':k);head.append(emblem);
 }
 window.OPBRExperience={profile,route,tool};
})();
