
(()=>{'use strict';
 const params=new URLSearchParams(location.search),variant=params.get('layoutPreview');
 if(!['3','4'].includes(variant))return;
 const route=()=>/^#profile\/200\/?$/.test(location.hash);
 const en=()=>globalThis.OPBRLang?.english===true;
 const tx=(ru,english)=>en()?english:ru;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const paths={medals:'M8 2h8l-2 7h-4L8 2zM8 8l-3-6M16 8l3-6M12 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',support:'M9 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0zM6 20v-2a6 6 0 0 1 12 0v2M4 10a2.5 2.5 0 0 0 0 5M20 10a2.5 2.5 0 0 1 0 5',matchups:'m4 3 14 14-3 3L1 6 4 3zm16 0L6 17l3 3L23 6l-3-3z',reviews:'M4 4h16v12H10l-6 5v-5H4V4zM8 8h8M8 12h5',arrow:'m10 6 6 6-6 6'};
 const glyph=(id)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('width',20);s.setAttribute('height',20);s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',paths[id]);s.append(p);return s};
 const specs=[{key:'medals',ids:['build','player-medal-sets'],ru:'Медали',en:'Medals',desc:['Рекомендуемые и от игроков','Recommended & community']},{key:'support',ids:['support'],ru:'Саппорт',en:'Support',desc:['Составы и теги','Lineups & tags']},{key:'matchups',ids:['matchups'],ru:'Матчапы',en:'Matchups',desc:['Оценка и противники','Ratings & opponents']},{key:'reviews',ids:['character-reviews'],ru:'Отзывы',en:'Reviews',desc:['Опыт других игроков','Player feedback']}];
 const href=v=>{const u=new URL(location.href);if(v)u.searchParams.set('layoutPreview',v);else u.searchParams.delete('layoutPreview');u.hash='#profile/200';return u.pathname+u.search+u.hash};
 let mounted=null,scheduled=false;
 const visit=()=>{scheduled=false;if(!route())return;const root=document.querySelector('[data-fighter-page="200"]'),first=root?.querySelector('section#build'),nav=root?.querySelector('.profile-tabs');if(!root||!first||!nav||root.querySelector('[data-character-layout-preview]'))return;
  const groups=specs.map(s=>({...s,nodes:s.ids.map(id=>root.querySelector('section#'+id)).filter(Boolean)})).filter(s=>s.nodes.length);if(!groups.length)return;
  const box=el('section','clp-root clp-v'+variant);box.dataset.characterLayoutPreview=variant;box.id='character-layout-preview';const toolbar=el('div','clp-toolbar');
  const left=el('div','clp-label');left.append(el('span','clp-kicker',tx('ЗЕРКАЛО · ПРЕДПРОСМОТР','MIRROR · PREVIEW')),el('h2','',variant==='3'?tx('Боковая навигация','Side navigation'):tx('Раскрывающиеся разделы','Accordion')));toolbar.append(left);
  const links=el('nav','clp-switch');links.setAttribute('aria-label',tx('Выбор макета','Layout choice'));
  for(const v of ['3','4','']){const a=el('a','clp-link'+(v===variant?' active':''),v?tx('Вариант ','Layout ')+v:tx('Обычный вид','Original'));a.href=href(v);if(v===variant)a.setAttribute('aria-current','page');links.append(a)}toolbar.append(links);box.append(toolbar);first.before(box);
  const layout=el('div',variant==='3'?'clp-grid':'clp-accordion');const side=el('nav','clp-localnav'),content=el('div','clp-work');if(variant==='3'){side.setAttribute('aria-label',tx('Разделы персонажа','Character sections'));layout.append(side,content)}box.append(layout);
  const rows=new Map();let selected=null;
  for(const g of groups){const panel=el('div','clp-panel clp-group-'+g.key);panel.id='clp-panel-'+g.key;
   const b=el('button',variant==='3'?'clp-tab':'clp-accordion-head');b.type='button';b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','false');b.dataset.clpSelect=g.key;
   const ic=el('span','clp-icon');ic.append(glyph(g.key));const label=el('span','clp-tabcopy');label.append(el('strong','',tx(g.ru,g.en)),el('small','',tx(...g.desc)));const trailing=el('span','clp-trailing');const summary=el('span','clp-summary');summary.dataset.clpSummary=g.key;trailing.append(summary,glyph('arrow'));b.append(ic,label,trailing);
   if(variant==='3'){side.append(b);const heading=el('div','clp-focushead');heading.append(el('h3','',tx(g.ru,g.en)),el('p','',tx(...g.desc)));panel.append(heading);content.append(panel)}else{const row=el('div','clp-row');row.dataset.clpRow=g.key;row.append(b,panel);layout.append(row)}
   const groupBody=el('div','clp-body');panel.append(groupBody);for(const n of g.nodes){groupBody.append(n);n.classList.add('clp-original-section')}
   rows.set(g.key,{g,panel,b,summary});b.addEventListener('click',()=>open(g.key,{toggle:variant==='4'}));
  }
  function summaryAll(){for(const {g,summary} of rows.values()){
   const copy=[];let qty='';
   if(g.key==='medals'){const n=g.nodes[0]?.querySelectorAll('.profile-medals img').length||0,m=g.nodes[1]?.querySelectorAll('.opbr-ms-card').length||0;qty=n?tx(n+' медали',n+' medals'):'';if(m)qty+=(qty?' · ':'')+tx(m+' сета',m+' sets')}
   if(g.key==='support'){const count=g.nodes[0]?.querySelector('.opbr-support-disclosure-count');if(count)qty=count.textContent.trim();const cards=g.nodes[0]?.querySelectorAll('.opbr-support-lineup a').length||0;if(cards)qty+=(qty?' · ':'')+tx(cards+' персонажей',cards+' units')}
   if(g.key==='matchups'){const vals=[...g.nodes[0]?.querySelectorAll('.opbr-matchup-count')||[]].map(x=>x.textContent.trim());if(vals.length>=2)qty=tx(vals[0]+' / '+vals[1],vals[0]+' / '+vals[1]);else qty=''}
   if(g.key==='reviews'){const n=g.nodes[0]?.querySelectorAll('.opbr-review-card,[data-review-id]').length||0;if(n)qty=tx(n+' отзывов',n+' reviews')}
   if(summary.textContent!==qty)summary.textContent=qty;
  }}
  function open(key,{toggle=false,scroll=false,sectionId=null}={}){if(!rows.has(key))return;selected=(toggle&&selected===key)?null:key;
   for(const [k,{panel,b}] of rows){const active=k===selected;panel.hidden=!active;b.setAttribute('aria-expanded',String(active));b.classList.toggle('selected',active);panel.parentElement.classList.toggle('clp-active',variant==='4'&&active)}
   if(selected==='medals'){const section=rows.get('medals')?.g.nodes.find(n=>n.id==='player-medal-sets');section?.querySelector('[data-player-medal-sets]')?.opbrMedalSetsStart?.()}
   if(selected==='support'){const details=rows.get('support')?.g.nodes[0]?.querySelector('.opbr-support-disclosure');if(details&&!details.dataset.clpOpened){details.open=true;details.dataset.clpOpened='1'}}
   summaryAll();if(scroll){const t=sectionId?rows.get(key)?.g.nodes.find(x=>x.id===sectionId):rows.get(key)?.panel;t?.scrollIntoView({block:'start',behavior:'instant'})}
  }
  // The original section controls remain connected. Reveal a lower panel before the native navigation action runs.
  nav.addEventListener('click',e=>{const b=e.target.closest('button[data-section]');if(!b||!nav.contains(b))return;const g=groups.find(x=>x.ids.includes(b.dataset.section));if(!g)return;open(g.key);},true);
  // Original module events may collapse / refresh content; only derive metadata from actual DOM.
  const mo=new MutationObserver(()=>summaryAll());for(const {g} of rows.values())for(const n of g.nodes)mo.observe(n,{childList:true,subtree:true,characterData:true});
  mounted?.disconnect();mounted=mo;open(variant==='3'&&rows.has('support')?'support':'medals');
  requestAnimationFrame(()=>{if(box.isConnected&&route())box.scrollIntoView({block:'start',behavior:'instant'})});
 };
 const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(visit)}};
 const observer=new MutationObserver(schedule);observer.observe(document.getElementById('page')||document.body,{childList:true,subtree:true});
 addEventListener('hashchange',()=>{mounted?.disconnect();mounted=null;schedule()});schedule();
})();

