
(() => {
 'use strict';
 const media=matchMedia('(max-width:760px)'), doc=document.documentElement;
 const header=document.querySelector('.shell>header'), review=document.querySelector('.review'), nav=header?.querySelector('nav');
 const brand=header?.querySelector('.brand'), profile=review?.querySelector('#player-entry');
 if(!header||!review||!nav||!brand||!('showModal' in HTMLDialogElement.prototype))return;
 const en=()=>doc.lang==='en';
 const tr=(ru,english)=>en()?english:ru;
 const make=(tag,className)=>Object.assign(document.createElement(tag),{className});
 const svg=path=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+path+'"/></svg>';
 const row=make('div','opbr-mobile-row');
 const trigger=make('button','opbr-mobile-drawer-toggle');trigger.type='button';trigger.innerHTML=svg('M4 6h16M4 12h16M4 18h16');
 trigger.setAttribute('aria-controls','opbr-mobile-drawer');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
 const find=make('a','opbr-mobile-find');find.href='#catalog';
 find.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg>';
 const drawer=make('dialog','opbr-mobile-drawer');drawer.id='opbr-mobile-drawer';
 drawer.setAttribute('aria-labelledby','opbr-mobile-drawer-title');
 const inner=make('div','opbr-drawer-inner'), top=make('div','opbr-drawer-top'), drawerTitle=make('strong','');
 drawerTitle.id='opbr-mobile-drawer-title';
 const close=make('button','opbr-mobile-drawer-close');close.type='button';close.innerHTML=svg('m6 6 12 12M18 6 6 18');
 const tools=make('section','opbr-drawer-tools'), toolsTitle=make('h2','');
 toolsTitle.id='opbr-mobile-tools-title';tools.setAttribute('aria-labelledby',toolsTitle.id);
 top.append(drawerTitle,close);tools.append(toolsTitle);inner.append(top,tools);drawer.append(inner);
 const sections=[
  [['home','catalog','medals','buffs','glossary'],'База игры','Game database'],
  [['tier','support'],'Инструменты','Tools'],
  [['news','updates','shop','minigames','gacha'],'Сайт','Site']
 ];
 const moved=new Map(), originalIndex=new WeakMap(), updateContent=new WeakMap();
 let mounted=false;
 const labels=()=>{
  trigger.setAttribute('aria-label',tr('Открыть меню','Open menu'));
  close.setAttribute('aria-label',tr('Закрыть меню','Close menu'));
  find.setAttribute('aria-label',tr('Поиск по персонажам','Find characters'));
  find.title=tr('Поиск по персонажам','Find characters');
  drawerTitle.textContent=tr('Разделы OPBRBase','OPBRBase sections');
  toolsTitle.textContent=tr('Профиль и настройки','Profile and settings');
  if(mounted)profile?.setAttribute('aria-label',tr('Мой профиль','My profile'));
  nav.querySelectorAll('.opbr-drawer-update-label').forEach(label=>{label.textContent=tr('Обновления','Updates');});
  nav.querySelectorAll('[data-drawer-label]').forEach((label,i)=>{
   const def=sections[i];if(def)label.textContent=tr(def[1],def[2]);
  });
 };
 function move(node,parent,before=null){
  if(!node||moved.has(node))return;
  const marker=document.createComment('opbr-drawer-source');
  node.before(marker);moved.set(node,marker);parent.insertBefore(node,before);
 }
 function groupLinks(){
  if(!mounted||!nav.querySelector(':scope > a'))return;
  const all=[...nav.querySelectorAll(':scope > a')], built=document.createDocumentFragment();
  all.forEach((link,i)=>{
    originalIndex.set(link,i);
    if(link.getAttribute('href')==='#updates'){
      if(!updateContent.has(link))updateContent.set(link,[...link.childNodes]);
      const caption=make('span','opbr-drawer-update-label');
      caption.textContent=tr('Обновления','Updates');
      link.innerHTML=svg('M4 11a8 8 0 1 1 2 6M4 5v6h6m2-3v4l3 2');
      link.append(caption);
    }else if(!link.querySelector('svg,img,.site-icon')){
      const icon=make('span','opbr-drawer-fallback-icon');
      icon.dataset.drawerFallback='';icon.setAttribute('aria-hidden','true');
      icon.innerHTML=svg('M5 7h14M5 12h14M5 17h9');
      link.prepend(icon);
    }
  });
  for(let i=0;i<sections.length;i++){
   const [routeNames,ru,english]=sections[i];
   const group=make('section','opbr-drawer-group'), label=make('h2',''), list=make('div','opbr-drawer-links');
   label.dataset.drawerLabel='';label.id='opbr-drawer-group-'+i;label.textContent=tr(ru,english);
   group.setAttribute('aria-labelledby',label.id);
   for(const key of routeNames){const a=all.find(link=>link.getAttribute('href')==='#'+key);if(a)list.append(a);}
   if(list.childElementCount){group.append(label,list);built.append(group);}
  }
  for(const a of all)if(!a.parentElement||a.parentElement===nav)built.append(a);
  nav.replaceChildren(built);
 }
 const observeNav=new MutationObserver(groupLinks);
 function shut(focus=false){
  if(drawer.open)drawer.close();
  delete doc.dataset.opbrDrawerOpen;trigger.setAttribute('aria-expanded','false');
  if(focus&&mounted)trigger.focus({preventScroll:true});
 }
 function open(){
  if(!mounted||drawer.open)return;
  groupLinks();drawer.showModal();doc.dataset.opbrDrawerOpen='true';
  trigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});
 }
 function activate(){
  if(media.matches&&!mounted){
   mounted=true;doc.dataset.opbrMobileShell='';
   nav.classList.add('opbr-mobile-drawer-nav');
   header.prepend(row);header.append(drawer);
   row.append(trigger);
   move(brand,row);row.append(find);move(profile,row);
   move(nav,inner,tools);move(review,tools);
   groupLinks();observeNav.observe(nav,{childList:true});
  }else if(!media.matches&&mounted){
   shut();mounted=false;observeNav.disconnect();
   const links=[...nav.querySelectorAll('a[href]')];
   nav.querySelectorAll('[data-drawer-fallback]').forEach(icon=>icon.remove());
   for(const link of links)if(updateContent.has(link)){link.replaceChildren(...updateContent.get(link));updateContent.delete(link);}
   nav.replaceChildren(...links.sort((a,b)=>(originalIndex.get(a)??999)-(originalIndex.get(b)??999)));
   nav.classList.remove('opbr-mobile-drawer-nav');
   for(const [node,marker] of [...moved].reverse())marker.replaceWith(node);
   moved.clear();drawer.remove();row.remove();delete doc.dataset.opbrMobileShell;
   profile?.removeAttribute('aria-label');
  }
  labels();
 }
 // Start just inside the left edge to leave the OS back gesture alone.
 let swipe=null;
 const passiveCapture={passive:true,capture:true};
 document.addEventListener('touchstart',e=>{
  swipe=null;
  if(!mounted||e.touches.length!==1||!(e.target instanceof Element))return;
  const target=e.target, touch=e.touches[0], closing=drawer.open;
  if(target.closest('input,textarea,select,[contenteditable=true],[role=slider]'))return;
  if(closing){if(!inner.contains(target))return;}
  else{
   if(!trigger.contains(target)&&(touch.clientX<16||touch.clientX>56||!target.closest('.shell')))return;
   if(target.closest('dialog,.opbr-community-dock,[draggable=true]')||document.querySelector('dialog[open],[aria-modal=true]:not([hidden])'))return;
  }
  swipe={id:touch.identifier,x:touch.clientX,y:touch.clientY,closing};
 },passiveCapture);
 function movedVertically(dx,dy){return Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx);}
 document.addEventListener('touchmove',e=>{
  if(!swipe)return;
  const t=e.touches[0];
  if(e.touches.length!==1||t.identifier!==swipe.id||movedVertically(t.clientX-swipe.x,t.clientY-swipe.y))swipe=null;
 },passiveCapture);
 document.addEventListener('touchcancel',()=>{swipe=null;},passiveCapture);
 document.addEventListener('touchend',e=>{
  const start=swipe;swipe=null;
  if(!start||!mounted||e.touches.length||drawer.open!==start.closing)return;
  const t=[...e.changedTouches].find(touch=>touch.identifier===start.id);
  if(!t)return;
  const dx=t.clientX-start.x,dy=t.clientY-start.y;
  if(Math.abs(dx)<Math.max(56,Math.abs(dy)*1.65))return;
  if(start.closing&&dx<0)shut(true);
  else if(!start.closing&&dx>0)open();
 },passiveCapture);
 trigger.addEventListener('click',open);
 close.addEventListener('click',()=>shut(true));
 drawer.addEventListener('cancel',e=>{e.preventDefault();shut(true);});
 drawer.addEventListener('close',()=>{if(!drawer.open)shut();});
 drawer.addEventListener('click',e=>{if(e.target===drawer){shut(true);return;}if(e.target instanceof Element&&e.target.closest('a[href^="#"]'))shut();});
 window.addEventListener('hashchange',()=>{if(drawer.open)shut();});
 find.addEventListener('click',()=>{
  window.setTimeout(()=>{
   const input=document.querySelector('#page .search-line input,#page [data-catalog-search]');
   if(input&&input.offsetWidth)input.focus({preventScroll:true});
  },130);
 });
 new MutationObserver(labels).observe(doc,{attributes:true,attributeFilter:['lang']});
 media.addEventListener('change',activate);activate();
})();
