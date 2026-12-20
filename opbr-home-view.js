(() => {
 'use strict';
 function markup(glyph=()=>'',english=false){
  const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  const homeFlag='<svg class="home-hero-flag" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false"><path class="home-flag-mast" d="M12 85 28 12" fill="none" stroke="#70e4ff" stroke-width="9" stroke-linecap="round"/><path class="home-flag-cloth" d="M30 13c21-13 38 8 61 1l-9 38c-22 8-39-11-61 2Z" fill="#62eadf"/><path class="home-flag-trim" d="M24 58c21-10 39 9 60 1l-2 8c-21 8-39-11-60-1z" fill="#70e4ff"/><path class="home-flag-mark" d="M43 20h15c8 0 12 4 11 10 0 3-2 5-5 7 3 1 4 4 3 7-1 5-5 7-12 6l-18-3zm5 6-1 6 9 2c4 1 6-3 5-4-1-2-5-3-13-4zm-2 12-1 5 10 2c4 1 5-3 3-4-2-1-8-2-12-3z" fill="#091924"/></svg>';
 const button=(to,label)=>'<a class="btn" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
  const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
  const out=html=>{
   if(!english)return html;
   for(const [ru,en] of [
    ['Фан-база One Piece Bounty Rush','One Piece Bounty Rush fan database'],['Всё для твоей команды','Everything for your team'],['Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.','Find a character variant, build your medal set, or create your tier list.'],['Найти персонажа','Find a character'],['Поддержать проект','Support the project'],
    ['Инструменты и новости','Tools and news'],['Конструктор медалей','Medal builder'],['Собери набор из трёх медалей и посмотри его бонусы.','Build a three-medal set and see its bonuses.'],['Собрать саппорт','Build support'],['Выбери до 10 персонажей и проверь эффекты саппорта.','Pick up to ten characters and check their support effects.'],['Тир-лист','Tier list'],['Расставь персонажей по рангам и сохрани результат в PNG.','Rank characters and export your list as PNG.'],['Новости игры','Game news'],['Анонсы разработчиков на русском.','Announcements from the developers.'],['Последнее обновление сайта','Latest site update'],['Последнее обновление','Latest update'],['Обновления OPBRBase','OPBRBase updates'],['Что изменилось','What changed']
   ])html=html.replaceAll(ru,esc(en));
   return html;
  };
  return out('<section class="hero home-hero"><div>'+intro('Фан-база One Piece Bounty Rush','Всё для твоей команды','Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.')+'<div class="row">'+button('catalog','Найти персонажа')+'<a class="btn alt support-cta" href="support.html">'+glyph('heart')+'Поддержать проект</a>'+'</div></div>' +homeFlag+'</section>'+

 '<div class="home-overview"><section class="home-dock" aria-labelledby="home-dock-title"><div class="home-dock-head"><h2 id="home-dock-title">Инструменты и новости</h2></div>'+
 '<div class="home-dock-grid">'+[['medals','Конструктор медалей','Собери набор из трёх медалей и посмотри его бонусы.'],['support','Собрать саппорт','Выбери до 10 персонажей и проверь эффекты саппорта.'],['tier','Тир-лист','Расставь персонажей по рангам и сохрани результат в PNG.'],['news','Новости игры','Анонсы разработчиков на русском.']].map(([id,title,desc])=>'<a class="home-tool" data-home-tool="'+id+'" href="#'+id+'"><span class="home-tool-mark">'+glyph(id)+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="home-tool-arrow">'+glyph('chevron')+'</span></a>').join('')+'</div></section><aside class="home-release" data-home-release aria-label="Последнее обновление сайта">'+
 '<div class="home-release-meta"><span class="eyebrow">Последнее обновление</span><time hidden></time></div><h2 data-home-release-title>Обновления OPBRBase</h2><p data-home-release-text></p><a class="home-release-link" href="#updates">Что изменилось '+glyph('chevron')+'</a></aside></div>');
 }

 const allowedTags=new Set('A ARTICLE ASIDE B BUTTON CIRCLE CLIPPATH DEFS DIV ELLIPSE FOOTER G H1 H2 H3 H4 HEADER I IMG LINE MAIN NAV P PATH POLYGON POLYLINE RECT SECTION SMALL SPAN STRONG SUMMARY SVG TIME TITLE'.split(' '));
 const allowedAttrs=new Set('alt aria-current aria-hidden aria-label aria-labelledby aria-pressed class clip-rule cx cy d datetime fill fill-rule focusable height hidden id points preserveaspectratio r rx ry role src stroke stroke-linecap stroke-linejoin stroke-width title transform viewbox width x x1 x2 xmlns y y1 y2'.split(' '));
 const publicMedia=src=>{try{const u=new URL(src,document.baseURI);return u.origin===location.origin&&/\/(?:assets|images)\//.test(u.pathname)?u.href:'';}catch{return '';}};
 function scrub(root){
  for(const node of [root,...root.querySelectorAll('*')]){
   const name=node.tagName.toUpperCase();
   if(!allowedTags.has(name)){node.remove();continue;}
   for(const attr of [...node.attributes]){
    const key=attr.name.toLowerCase();
    if(key==='src'){
     const safe=publicMedia(attr.value);
     if(safe)node.setAttribute(attr.name,safe);else node.removeAttribute(attr.name);
    }else if(!allowedAttrs.has(key)&&!['data-home-release','data-home-release-title','data-home-release-text','data-home-tool','data-network'].includes(key)){
     node.removeAttribute(attr.name);
    }
   }
   if(name==='BUTTON')node.setAttribute('type','button');
   if(name==='A'||name==='BUTTON'||name==='SUMMARY')node.setAttribute('tabindex','-1');
  }
  return root;
 }
 const copy=selector=>document.querySelector(selector)?.cloneNode(true);
 const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
 const renderable=new Set(['copper','silver','gold','diamond','lavender-snow','winter-alpine','winter-aurora','winter-harbor','winter-garden']);
 function themeSnapshot(theme){
  if(!renderable.has(theme))return '';
  const en=globalThis.OPBRLang?.english===true,lang=en?'en':'ru';
  const glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
  const shell=document.createElement('div');shell.className='shell';
  const header=copy('.shell>header');
  if(header){
   if(header.querySelector(".opbr-mobile-row")){
    const brand=header.querySelector(".brand"), mobile=header.querySelector(".opbr-mobile-drawer-nav");
    if(brand&&mobile){const nav=document.createElement("nav");nav.append(...mobile.querySelectorAll("a[href]"));header.replaceChildren(brand,nav);}
   }
   const home=[...header.querySelectorAll('nav a')].find(a=>a.getAttribute('href')==='#home');
   header.querySelectorAll('[aria-current]').forEach(node=>node.removeAttribute('aria-current'));
   home?.setAttribute('aria-current','page');shell.append(scrub(header));
  }
  const main=document.createElement('main');main.id='page';main.innerHTML=markup(glyph,en);
  const release=main.querySelector('[data-home-release-title]');
  if(release)release.textContent=en?'Loading latest update…':'Загружается последнее обновление…';
  shell.append(scrub(main));main.dataset.view='home';
  const winter=theme.startsWith('winter-')?theme.slice(7):'';
  const winterArt=winter?(globalThis.OPBRWinterPreview?.markup(winter,main.querySelector('.home-hero'),document.documentElement.dataset.arcadePaused==='true')||''):'';
  const footer=copy('.shell>footer');if(footer)shell.append(scrub(footer));
  const review=document.createElement('div');review.className='review';
  const lead=copy('.review>.review-lead');if(lead)review.append(scrub(lead));
  const actions=document.createElement('div');actions.className='preview-controls review-actions';
  for(const selector of ['.review .opbr-language','.review #opbr-feedback-entry','.review .theme-menu>summary']){
   const node=copy(selector);if(!node)continue;
   node.removeAttribute('hidden');
   if(node.tagName==='SUMMARY'){
    const themeMenu=document.createElement('div');themeMenu.className='theme-menu';themeMenu.append(scrub(node));actions.append(themeMenu);
   }else actions.append(scrub(node));
  }
  review.append(actions);
  const background=copy('.arcade-backdrop');
  const socials=copy('.opbr-social-dock');
  const css=[...document.querySelectorAll('link[rel~="stylesheet"][href]')].map(node=>{
   const u=new URL(node.href,document.baseURI);return u.origin===location.origin?'<link rel="stylesheet" href="'+esc(u.href)+'"'+(node.media?' media="'+esc(node.media)+'"':'')+'>':'';
  }).join('');
  const origin=esc(location.origin);
  const csp="default-src 'none';style-src "+origin+" 'unsafe-inline'; img-src "+origin+" data:; font-src "+origin+" data:; script-src 'unsafe-inline'; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
  const frameLogic='addEventListener("keydown",e=>{if(e.key==="Escape"&&parent!==window)parent.postMessage({type:"opbr:theme-preview-close"},"*");});'+
   'addEventListener("message",e=>{if(e.source!==parent||e.origin!=='+JSON.stringify(location.origin)+'||e.data?.type!=="opbr:theme-public-release")return;'+
   'const card=document.querySelector("[data-home-release]");if(!card)return;const title=card.querySelector("[data-home-release-title]"),when=card.querySelector("time"),text=card.querySelector("[data-home-release-text]");const item=e.data.item;'+
   'title.textContent=item?.title||'+JSON.stringify(en?'Site changelog':'Что нового на сайте')+';text.textContent=item?.summary||"";when.hidden=!item?.date;if(item?.date){when.dateTime=item.date;when.textContent=item.date.split("-").reverse().join(".");}});';
  return '<!doctype html><html lang="'+lang+'" data-style="arcade" data-arcade-view="home" data-arcade-paused="'+String(document.documentElement.dataset.arcadePaused==='true')+'" data-theme="'+theme+'"'+(winter?' data-winter-theme="'+winter+'"':'')+'><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+esc(csp)+'"><title>OPBRBase</title>'+css+
   '<style>html,body{max-width:100%;min-width:0;overflow-x:hidden;overflow-y:visible}body{min-height:100dvh}html{overflow-y:auto;scrollbar-gutter:stable}#page,.shell,.review,.hero,.home-overview,.home-dock,.home-release{min-width:0}img,svg{max-width:100%}.review .preview-controls{flex-wrap:wrap}.shell>header nav{min-width:0;max-width:100%;overflow-wrap:anywhere}.theme-menu>summary{white-space:normal}.shell a,.review button,.review summary,.opbr-social-dock a{pointer-events:none;cursor:default}.arcade-ambient-parade{max-width:100%;overflow:hidden}@media(max-width:420px){.shell>header nav{grid-template-columns:repeat(3,minmax(0,1fr))}.home-release{overflow-wrap:anywhere}}</style></head><body>'+
   winterArt+(theme==='lavender-snow'?(globalThis.OPBRLavender?.art()||''):'')+(background?scrub(background).outerHTML:'')+review.outerHTML+shell.outerHTML+(socials?scrub(socials).outerHTML:'')+'<script>'+frameLogic+(winter?(globalThis.OPBRWinterPreview?.clickScript||''):'')+'</script></body></html>';
 }
 let releaseJob;
 function latestSnapshot(){
  if(releaseJob)return releaseJob;
  const job=Promise.resolve().then(()=>globalThis.OPBRUpdatesAPI?.latest?.()).then(item=>{
   if(!item||typeof item.title!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date))return null;
   const lines=String(item.body||'').split('\n').map(s=>s.trim()).filter(Boolean);
   const bullets=lines.filter(s=>/^[•-]\s/.test(s)).map(s=>s.replace(/^[•-]\s+/, ''));
   const summary=bullets.length?bullets.slice(0,2).join(' · '):lines.filter(s=>!/^(Что нового|Исправлено|Удалено)$/i.test(s)).slice(0,1).join('');
   return {title:item.title.slice(0,200),date:item.date,summary:Array.from(summary).length>145?Array.from(summary).slice(0,142).join('').trimEnd()+'…':summary};
  }).catch(()=>null);
  releaseJob=job;void job.finally(()=>{if(releaseJob===job)releaseJob=null;});
  return job;
 }
 globalThis.OPBRHomeView=Object.freeze({markup,themeSnapshot,latestSnapshot});
})();
