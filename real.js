const OPBRPreview=(()=>{
 const db=REAL_OPBR.characters, a=REAL_OPBR.akainu, locale=globalThis.OPBRLocale, ui=globalThis.OPBRIcons;
 const english=globalThis.OPBRLang?.english===true;
 const mark=(kind,key)=>ui?.[kind]?.(key)||'';
 const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const roles={Attacker:'Атакер',Runner:'Раннер',Defender:'Защитник'};
 const colors={Red:'Красный',Blue:'Синий',Green:'Зелёный',Dark:'Тёмный',Light:'Светлый'};
 const ink={Red:'#fb7c92',Blue:'#80bdff',Green:'#74dfaa',Dark:'#c3a2fb',Light:'#f6f8ff'};
 const group=c=>c.category==='Extreme'?'EX':c.category.includes('Bounty Festival')?'BF':c.category.includes('Step Up')?'Step':c.category==='Cola'?'Cola':c.category.includes('Free')?'Free':'Other';
 const categories={EX:'EX',BF:'BF',Step:'SP',Free:'Бесплатные',Cola:'Cola',Other:'4 ★'};
 const grades={
  EX:{name:'EX',sub:'Extreme',note:'Самые редкие версии',image:329,art:'assets/grades/luffy-gear5-light.png'},
  BF:{name:'BF',sub:'Bounty Festival',note:'Персонажи фестивалей',image:351},
  SP:{name:'SP',sub:'Step-Up',note:'Персонажи Step-Up баннеров и особых наборов',image:60,art:'assets/grades/luffy-timeskip.webp'},
  Low:{name:'2–3★',sub:'Базовые версии',note:'Двух- и трёхзвёздочные персонажи',image:1}
 };
 const valid=k=>Object.hasOwn(grades,k);
 const inGrade=(c,k)=>k==='Low'?c.stars<4:k==='SP'?c.stars>=4&&!['EX','BF'].includes(group(c)):group(c)===k;
 const displayGroup=c=>c.stars<4?c.stars+' ★':categories[group(c)];
 const bits=(v,map)=>v.split('-').map(k=>map[k]||k).join(' / ');
 const date=s=>s?s.split('-').reverse().join('.'):'Дата не указана';
 const simplify=s=>s.toLowerCase().replaceAll('ё','е');
 const searchable=db.map(c=>[c,simplify([c.name,locale.name(c),c.version,locale.version(c.version),c.aliases,...c.tags,...c.tags.map(locale.label)].join(' '))]);
 const initial=()=>({q:'',role:'',color:'',year:'',order:'new',page:1});
 const states=Object.fromEntries(Object.keys(grades).map(k=>[k,initial()]));
 const years=[...new Set(db.map(c=>c.date.slice(0,4)).filter(Boolean))].sort().reverse();
 const plural=n=>n+' '+({one:'версия',few:'версии',many:'версий'}[new Intl.PluralRules('ru').select(n)]||'версий');
 function gradeEffect(k){
  return k==='EX'||k==='BF'?'<span class="grade-fx" aria-hidden="true"></span>':'';
 }
 function exLightning(){
  return '<svg class="grade-strike" aria-hidden="true" focusable="false"><path class="grade-bolt"/><path class="grade-surge" pathLength="100"/></svg>';
 }
 let watchGrade;
 function traceGrade(){
  const wrap=document.querySelector('.grade-ex-wrap');
  if(!wrap)return;
  const card=wrap.querySelector('.grade-EX'), {width:w,height:h}=card.getBoundingClientRect();
  const style=getComputedStyle(card), cut=parseFloat(style.getPropertyValue('--grade-cut'));
  const arcade=document.documentElement.dataset.style==='arcade', r=parseFloat(style.borderTopLeftRadius)||0;
  const gap=1.85, chamfer=cut-gap*(Math.SQRT2-1), q=gap/Math.SQRT2;
  const start=arcade?0:r;
  const point=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
  let d='M'+point(start,-gap);
  function edge(x,y,a,b,nx,ny){
   const len=Math.hypot(a-x,b-y), count=Math.floor(len/11);
   const kicks=[.1,1.35,.22,.72,.12,1.62,.38,.92];
   for(let i=1;i<count;i++){
    const t=i/count, k=kicks[i%kicks.length];
    d+=' L'+point(x+(a-x)*t+nx*k,y+(b-y)*t+ny*k);
   }
   d+=' L'+point(a,b);
  }
  if(arcade){
   const corners=[[0,-gap],[w-chamfer,-gap],[w+gap,chamfer],[w+gap,h+gap],[chamfer,h+gap],[-gap,h-chamfer],[-gap,-gap],[0,-gap]];
   const normals=[[0,-1],[q/gap,-q/gap],[1,0],[0,1],[-q/gap,q/gap],[-1,0],[0,-1]];
   for(let i=0;i<normals.length;i++)edge(...corners[i],...corners[i+1],...normals[i]);
  }else{
   const arc=(x,y)=>{d+=' A'+(r+gap)+' '+(r+gap)+' 0 0 1 '+point(x,y);};
   edge(r,-gap,w-r,-gap,0,-1);arc(w+gap,r);
   edge(w+gap,r,w+gap,h-r,1,0);arc(w-r,h+gap);
   edge(w-r,h+gap,r,h+gap,0,1);arc(-gap,h-r);
   edge(-gap,h-r,-gap,r,-1,0);arc(r,-gap);
  }
  wrap.querySelectorAll('.grade-strike path').forEach(path=>path.setAttribute('d',d+' Z'));
  if(!watchGrade){
   const ro=new ResizeObserver(traceGrade);
   ro.observe(document.querySelector('#page'));
   const mo=new MutationObserver(traceGrade);
   mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-style']});
   watchGrade={ro,mo};
  }
 }
 function gate(){
  return '<section class="cat-head roster-heading"><p class="eyebrow">КАТАЛОГ OPBRBASE</p><h1>Персонажи</h1><p class="sub">Выбери редкость. Внутри каждой категории есть поиск и фильтры.</p></section><div class="grade-grid">'+Object.entries(grades).map(([k,g])=>{
   const img=g.art||db.find(c=>c.id===g.image)?.img;
   const card='<a class="grade-card grade-'+k+'" href="#catalog/'+k+'"><div class="grade-art">'+(img?'<img src="'+esc(img)+'" alt="" decoding="async">':'')+'</div><div class="grade-copy"><span class="eyebrow">'+esc(g.sub)+'</span><h2>'+esc(g.name)+'</h2><p>'+esc(g.note)+'</p><span class="grade-count">'+plural(db.filter(c=>inGrade(c,k)).length)+'</span></div>'+gradeEffect(k)+'</a>';
   return k==='EX'?'<div class="grade-ex-wrap">'+card+exLightning()+'</div>':card;
  }).join('')+'</div>';
 }
 const rowsPerPage=24;
 const opts=(values,current)=>Object.entries(values).map(([key,label])=>'<option value="'+esc(key)+'"'+(current===key?' selected':'')+'>'+esc(label)+'</option>').join('');
 function tile(c){
  const role=bits(c.role,roles),color=bits(c.color,colors);
  return '<article class="real-unit"'+(ui?.attributes(c.color)||'')+'><a href="'+profileLink(c.id)+'"'+' class="real-unit-link"><div class="unit-art">'+(c.img?'<img alt="" src="'+esc(c.img)+'" loading="lazy" width="180" height="156" decoding="async">':'<span class="unit-no-art">'+esc(c.name.slice(0,2).toUpperCase())+'</span>')+'<span class="badge rarity-'+group(c)+'">'+esc(displayGroup(c))+'</span></div><div class="unit-copy"><h3>'+esc(locale.name(c))+'</h3><div class="meta">'+esc(locale.version(c.version))+'</div><div class="unit-meta"><span>'+c.role.split('-').map(k=>mark('role',k)).join('')+esc(role)+'</span><span>'+c.color.split('-').map(k=>mark('element',k)).join('')+esc(color)+'</span></div><div class="unit-date meta">'+esc(date(c.date))+'</div></div></a></article>';
 }
 function filterPicker(kind,title,values,current){
  return '<fieldset class="roster-picker"><legend>'+mark('icon',kind==='role'?'traits':'element')+title+'</legend><input type="hidden" name="'+kind+'" value="'+esc(current)+'"><div class="roster-picker-options">'+Object.entries({'':'Все',...values}).map(([key,label])=>'<button type="button" class="roster-filter-option" data-roster-filter="'+kind+'" data-value="'+esc(key)+'"'+(kind==='color'&&key?(ui?.attributes(key)||''):'')+' aria-pressed="'+(current===key)+'">'+(key?mark(kind==='role'?'role':'element',key):mark('icon','all'))+esc(label)+'</button>').join('')+'</div></fieldset>';
 }
 function catalog(key){
  if(key==='Extra')key='SP';
  if(!valid(key))return gate();
  const g=grades[key],state=states[key];
  return '<div class="crumbs"><a class="crumb" href="#catalog">Все категории</a><span> / '+esc(g.name)+'</span></div><section class="cat-head roster-heading"><p class="eyebrow">'+esc(g.sub)+'</p><h1>Персонажи '+esc(g.name)+'</h1><p class="sub">Поиск и фильтры внутри категории.</p></section>'
   +'<form id="real-filters" role="search" class="real-filters"><label class="search-line"><span>'+mark('icon','search')+'Поиск персонажа</span><input name="q" type="search" placeholder="Например, Акаину, Shanks или Gear 5" value="'+esc(state.q)+'" autocomplete="off"></label><div class="roster-chip-groups">'+filterPicker('role',english?'Starting class':'Стартовый класс',roles,state.role)+filterPicker('color',english?'Starting element':'Стартовый элемент',colors,state.color)+'</div><div class="filter-grid"><label>Год релиза<select name="year"><option value="">Все</option>'+opts(Object.fromEntries(years.map(y=>[y,y])),state.year)+'</select></label><label>Сортировка<select name="order">'+opts({new:'Сначала новые',old:'Сначала старые',name:'По имени'},state.order)+'</select></label></div></form>'
   +'<div id="opbr-results-top" class="section-head"><h2 id="real-count" aria-live="polite"></h2><button type="button" class="chip" id="real-reset" hidden>Сбросить фильтры</button></div><p class="meta catalog-note">Открой карточку, чтобы посмотреть навыки, трейты и набор медалей.</p><div id="real-results" class="real-grid"></div><nav aria-label="Страницы каталога" id="real-pages" class="real-pages"></nav>';
 }
 function bootCatalog(key){
  if(key==='Extra')key='SP';
  if(!valid(key)){traceGrade();return;}
  const state=states[key];
  const form=document.getElementById('real-filters'), output=document.getElementById('real-results'), nav=document.getElementById('real-pages'), count=document.getElementById('real-count'), reset=document.getElementById('real-reset');
  function draw(){
   const q=simplify(state.q.trim()).split(/\s+/).filter(Boolean);
   const list=searchable.filter(([c,s])=>q.every(w=>s.includes(w))&&inGrade(c,key)&&(!state.role||String(c.role||'').split('-',1)[0]===state.role)&&(!state.color||String(c.color||'').split('-',1)[0]===state.color)&&(!state.year||c.date.startsWith(state.year))).map(x=>x[0]);
   list.sort((x,y)=>state.order==='name'?locale.name(x).localeCompare(locale.name(y),english?'en':'ru')||x.id-y.id:!x.date&&y.date?1:x.date&&!y.date?-1:((x.date.localeCompare(y.date)||x.id-y.id)*(state.order==='old'?1:-1)));
   const n=Math.max(1,Math.ceil(list.length/rowsPerPage));
   state.page=Math.max(1,Math.min(n,state.page));
   count.textContent='Найдено: '+list.length;
   reset.hidden=!(state.q||state.role||state.color||state.year||state.order!=='new');
   output.innerHTML=list.length?list.slice((state.page-1)*rowsPerPage,state.page*rowsPerPage).map(c=>tile(c)).join(''):'<p class="no-results">Нет совпадений. Попробуй убрать фильтр или сократить запрос.</p>';
   globalThis.OPBRTokens?.catalogBadges(output);
   nav.innerHTML=n>1?'<button type="button" class="chip" data-page="'+(state.page-1)+'" '+(state.page===1?'disabled':'')+'>Назад</button><span aria-live="polite">Страница '+state.page+' из '+n+'</span><button type="button" class="chip" data-page="'+(state.page+1)+'" '+(state.page===n?'disabled':'')+'>Дальше</button>':'';
  }
  function onInput(){Object.assign(state,Object.fromEntries(new FormData(form)),{page:1});for(const b of form.querySelectorAll('[data-roster-filter]'))b.setAttribute('aria-pressed',String(state[b.dataset.rosterFilter]===b.dataset.value));draw();}
  form.addEventListener('input',onInput);
  form.addEventListener('click',e=>{const b=e.target.closest('[data-roster-filter]');if(!b)return;const key=b.dataset.rosterFilter;form.elements[key].value=b.dataset.value;onInput();});
  form.addEventListener('submit',e=>{e.preventDefault();onInput()});
  reset.onclick=()=>{for(const name of ['q','role','color','year','order'])form.elements[name].value=name==='order'?'new':'';onInput();form.elements.q.focus();};
  nav.onclick=e=>{const b=e.target.closest('[data-page]');if(!b)return;state.page=Number(b.dataset.page);draw();count.scrollIntoView({block:'start'});};
  draw();
 }
 const profileLink=id=>id===178?'#akainu':'#profile/'+id;
 const backGrade=c=>c.stars<4?'Low':['EX','BF'].includes(group(c))?group(c):'SP';
 function profileHeader(c,p={}){
  const old=c.id===178;
  const rarity=displayGroup(c);
  const colorKeys=c.color.split('-').filter(k=>Object.hasOwn(colors,k));
  const classKeys=c.role.split('-').filter(k=>Object.hasOwn(roles,k));
  const types=classKeys.map(k=>'<span class="unit-token role-token"><img src="assets/roles/'+k.toLowerCase()+'.webp" width="31" height="37" alt=""><span>'+esc(roles[k])+'</span></span>').join('');
  const elements=colorKeys.map(k=>'<span class="unit-token element-token element-'+k.toLowerCase()+'"><i aria-hidden="true"></i><span>'+esc(colors[k])+' элемент</span></span>').join('');
  const ex=rarity==='EX';
  const tier='<span class="unit-token rarity-token'+(ex?' rarity-extreme':'')+'" aria-label="Редкость '+esc(rarity)+'"><b>'+esc(rarity)+'</b></span>';
  const release=c.date?date(c.date):'';
  const faction=old?'Navy':p.faction;
  const bio=old?a.bio:p.bio;
  const title=locale.name(c,p.name);
  const portrait=p.art||c.img;
  return '<section class="fighter-banner'+(!portrait?' fighter-no-art':'')+'" '+(ui?.attributes(c.color)||' data-element="'+esc((colorKeys[0]||'').toLowerCase())+'"')+' aria-labelledby="fighter-name"><div class="fighter-copy"><p class="eyebrow fighter-version">'+esc(locale.version(c.version||p.version))+'</p><h1 id="fighter-name">'+esc(title)+'</h1><div class="fighter-tokens">'+tier+types+elements+'</div>'+(bio?'<p class="fighter-bio">'+esc(bio)+'</p>':'')+'<dl class="fighter-facts">'+(release?'<div><dt>Релиз</dt><dd>'+esc(release)+'</dd></div>':'')+(faction?'<div><dt>Фракция</dt><dd>'+esc(locale.label(faction))+'</dd></div>':'')+'</dl></div>'+(portrait?'<figure class="fighter-stage"><img class="fighter-art" src="'+esc(portrait)+'" alt="'+esc(title)+'" width="800" height="800" fetchpriority="high"></figure>':'')+'</section>';
 }
 function profile(){
  const skills=a.skills.map((s,i)=>'<details class="profile-detail skill-detail" id="skill-'+(i+1)+'"><summary><img src="assets/akainu/skill'+(i+1)+'.png" width="55" height="55" alt=""><div><span class="eyebrow">Навык '+(i+1)+'</span><h3>'+esc(english?s.name:s.ru)+'</h3><div class="meta">'+esc(english?s.ru:s.name)+'</div></div></summary><div class="detail-body">'+OPBRSkillSheet.render({ru:s.description,en:s.english,stats:s.stats},null,true)+'</div></details>').join('');
  const traits=globalThis.OPBRTraits?.render(a.traits)||'';
  return '<div class="crumbs"><a class="crumb" href="#catalog/EX">Каталог EX</a><span aria-hidden="true"> / </span><span>Акаину</span></div>'+profileHeader(db.find(c=>c.id===178))
   +'<nav class="profile-tabs" aria-label="В этом профиле"><button type="button" data-section="skills">Навыки</button><button type="button" data-section="traits">Трейты</button><button type="button" data-section="build">'+recommendedMedalTitle+'</button><button type="button" data-section="player-medal-sets">'+playerMedalTitle+'</button><button type="button" data-section="character-reviews">Отзывы игроков</button></nav>'
   +'<section class="profile-section" id="skills"><div class="section-head"><h2>Навыки</h2><span class="meta">Нажми на навык, чтобы развернуть</span></div><div class="profile-stack">'+skills+'</div></section>'
   +'<section class="profile-section" id="traits"><div class="section-head"><h2>Трейты</h2></div><div class="profile-stack">'+traits+'</div></section>'
    +section('build',recommendedMedalTitle,recommendedMedalBody(178,'<div class="box" data-legacy-build><p class="meta" role="status">Загружаю сборки…</p></div>'))+section('player-medal-sets',playerMedalTitle,playerMedalBody(178))+section('character-reviews','Отзывы игроков',reviewBody(178));
 }
 const findProfile=id=>/^\d+$/.test(id||'')&&db.find(c=>String(c.id)===id);
 const listParas=lines=>lines.map(line=>'<p>'+esc(line)+'</p>').join('');
 const detailLabel=label=>label.replace(/\bChanged Skill\b/i,'Изменённый навык').replace(/\bSkill\s*(\d+)\b/i,'Навык $1').replace(/^Normal\s+(?=Навык)/i,'Базовая форма · ').replace(/^(Snakeman|Bounceman)\s+(?=Навык)/i,'$1 · ');
 const originals=lines=>lines.length?'<details class="original"><summary>English · Оригинал</summary><div lang="en">'+listParas(lines)+'</div></details>':'';
 const supportAction='<button class="profile-support-action" type="button" data-propose-support>'+ (english?'Suggest support':'Предложить саппорт') +'</button>';
 const playerMedalTitle=english?'Player medal sets':'Медали игроков';
 const recommendedMedalTitle=english?'Recommended medals':'Рекомендуемые медали';
 const recommendedMedalBody=(id,html)=>'<div data-editorial-medals="'+id+'"><div data-medal-default>'+html+'</div></div>';
 const playerMedalBody=id=>'<div data-player-medal-sets="'+id+'"></div>';
 const reviewBody=id=>'<div class="opbr-character-reviews" data-character-reviews="'+id+'"></div>';
 const section=(id,title,body)=>'<section class="profile-section" id="'+id+'"><div class="section-head"><h2>'+title+'</h2></div>'+body+'</section>';
 function profileView(id){
  const c=findProfile(id);
  if(!c)return '<section class="cat-head"><h1>Персонаж не найден</h1><a class="crumb" href="#catalog">К персонажам</a></section>';
  const grade=backGrade(c), category=valid(grade)?grades[grade].name:'';
  return '<div class="crumbs"><a class="crumb" href="#catalog'+(category?'/'+grade:'')+'">'+(category?'Каталог '+category:'Персонажи')+'</a><span aria-hidden="true"> / </span><span>'+esc(locale.name(c))+'</span></div><div data-fighter-page="'+c.id+'">'+profileHeader(c)+'<p class="profile-state meta" role="status">Загрузка навыков и трейтов…</p></div>';
 }
 function fullProfile(c,p,guide={}){
  const kg=globalThis.OPBRGuide, lang=english?'en':'ru';
  const refsApi=globalThis.OPBRSkillReferences, refs=refsApi?.forProfile(p,c.id);
  const describe=text=>refsApi?.format(text,refs,lang,globalThis.OPBRCombatTerms?.format||esc)??esc(text);
  const skillCard=(raw,i,group)=>{
   const sk=typeof raw==='number'?p.skills[raw]:raw;
   if(!sk)return '';
   const title=english?(sk.name||sk.title):(sk.title||sk.name);
   const extra=typeof raw==='number'?guide.skills?.[raw]:undefined;
   const reference=refs?.records.get(sk);
   const slot=reference?.slot||sk.slot||Number(String(sk.label||'').match(/\d+/)?.[0])||(i+1);
   const label=group?(english?'Skill ':'Навык ')+slot+(sk.kind?' · '+sk.kind:''):detailLabel(sk.label||('Навык '+slot));
   const content=OPBRSkillSheet.render(sk,extra,false,refs);
   const refLabel=reference?' <span class="opbr-skill-ref-label">('+esc(refsApi.label(reference,lang))+')</span>':'';
   const detailId=group?'skill-'+group+'-'+slot+'-'+i:'skill-'+(i+1);
   return '<details class="profile-detail skill-detail" id="'+esc(detailId)+'" data-skill-slot="'+esc(slot)+'"><summary>'+(sk.img?'<img src="'+esc(sk.img)+'" width="55" height="55" alt="" loading="lazy">':'<span class="skill-number" aria-hidden="true">'+esc(slot)+'</span>')+'<div><span class="eyebrow">'+esc(label)+'</span><h3>'+esc(title)+refLabel+'</h3>'+(!english&&sk.title&&sk.title!==sk.name?'<p class="meta">'+esc(sk.name)+'</p>':'')+'</div></summary><div class="detail-body">'+content+'</div></details>';
  };
  const skillForms=Array.isArray(p.skillForms)?p.skillForms:[];
  const skills=skillForms.length?'<div class="opbr-skill-forms">'+skillForms.map((group,i)=>{
   const heading='skill-form-title-'+i, label=english?group.en:group.ru, note=english?group.noteEn:group.noteRu;
   const badge=group.temporary?'<span class="opbr-skill-temporary">'+(english?(group.skills.length>1?'Temporary skills':'Temporary skill'):(group.skills.length>1?'Временные навыки':'Временный навык'))+'</span>':'';
   return '<section class="opbr-skill-form"'+(group.temporary?' data-temporary="true"':'')+' aria-labelledby="'+heading+'"><div class="opbr-skill-form-head"><h3 class="opbr-skill-form-title" id="'+heading+'">'+esc(label)+'</h3>'+badge+'</div>'+(note?'<p class="opbr-skill-form-note">'+describe(note)+'</p>':'')+'<div class="profile-stack">'+group.skills.map((sk,j)=>skillCard(sk,j,'form-'+i)).join('')+'</div></section>';
  }).join('')+'</div>':'<div class="profile-stack">'+p.skills.map((_,i)=>skillCard(i,i)).join('')+'</div>';
  const traits=globalThis.OPBRTraits?.render(p.traits,refs)||'';
  const set=p.medalSet, ids=set.items.map(x=>x.id).filter(Number.isInteger), medalLink=ids.length&&ids.length===set.items.length?'?set='+ids.join(',')+'#medals':'#medals';
  const medals='<div class="box"><h3>'+esc(set.title)+'</h3><div class="profile-medals">'+set.items.map(m=>'<div>'+(m.img?'<img src="'+esc(m.img)+'" width="75" height="75" alt="" loading="lazy">':'')+'<span>'+esc(m.name)+'</span></div>').join('')+'</div><div class="medal-notes">'+set.notes.map(line=>'<p>'+describe(line)+'</p>').join('')+'<a class="btn alt" href="'+medalLink+'">'+(ids.length&&ids.length===set.items.length?'Открыть этот набор':'Открыть конструктор')+'</a></div></div>';
  const guideBuild=kg?.builds(guide)||'',meta=kg?.matchupSlot(guide,profileLink)||'',support=(globalThis.OPBRSupportSection?.render(guide,profileLink)||'')+(globalThis.OPBRCommunitySupport?.markup(c.id)||'');
  const sections=[['skills','Навыки',skills],['traits','Трейты',traits?'<div class="profile-stack">'+traits+'</div>':''],['build',recommendedMedalTitle,recommendedMedalBody(c.id,([364,365].includes(c.id)&&set.items.length?medals:guideBuild||(set.items.length?medals:'<p class="meta">'+(english?'No recommended set yet.':'Рекомендуемого сета пока нет.')+'</p>')))],['player-medal-sets',playerMedalTitle,playerMedalBody(c.id)],['support','Рекомендуемый саппорт',support],['matchups','Оценка и матчапы',meta],['unit-media','Видео',p.media.filter(x=>{try{const u=new URL(x.url);return u.protocol==='https:'&&u.hostname!=='fimeta2000.github.io';}catch{return false;}}).map(x=>'<a class="btn alt" href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.label)+'</a>').join('')] ,['character-reviews','Отзывы игроков',reviewBody(c.id)]].filter(x=>x[2]);
  return profileHeader(c,p)+'<nav class="profile-tabs" aria-label="В этом профиле">'+sections.map(([id,title])=>'<button type="button" data-section="'+id+'">'+title+'</button>'+(id==='support'?supportAction:'')).join('')+'</nav>'+sections.map(([id,title,body])=>section(id,title,body)).join('');
 }
 async function mountProfile(id){
  const c=findProfile(id), root=document.querySelector('[data-fighter-page]');
  if(!c||!root)return;
  try{
   const [response,guide]=await Promise.all([fetch('data/profiles/'+c.id+'.json?v=9'),globalThis.OPBRGuide?.load(c.id)]);
   if(!response.ok)throw Error('Профиль не загрузился');
   const payload=await response.json();
   if(payload.medalSet?.items?.length){
    const palette=await (window.opbrMedalPalette??=fetch('data/medal-colors.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
    for(const medal of payload.medalSet.items)if(palette[medal.id])medal.img=palette[medal.id];
   }
   if(!root.isConnected)return;
   root.innerHTML=fullProfile(c,payload,guide);
   document.title=root.querySelector('h1').textContent+' · '+locale.version(c.version||payload.version)+' · OPBRBase';
   bootProfile();
   globalThis.OPBRGuide?.mountMatchups(root,c.id,guide,profileLink);
   globalThis.OPBRTokens?.mountProfile(root,c.id);
  }catch(e){
   const status=root.querySelector('[role=status]');
   if(root.isConnected&&status){
    status.innerHTML='Не удалось загрузить детали. <button type="button" class="chip">Повторить загрузку</button>';
    status.querySelector('button').onclick=e=>{e.currentTarget.disabled=true;mountProfile(id);};
   }
   console.error(e);
  }
 }
 let nameFitObserver;
 function fitProfileHeading(){
  nameFitObserver?.disconnect();
  const heading=document.querySelector('.fighter-copy h1');
  if(!heading)return;
  const canvas=document.createElement('canvas');
  const measure=canvas.getContext('2d');
  if(!measure)return;
  let lastWidth=-1;
  const apply=(force=false)=>{
   const width=heading.clientWidth;
   if(!heading.isConnected||!width||(!force&&width===lastWidth))return;
   lastWidth=width;
   heading.style.removeProperty('--fighter-name-fit');
   const css=getComputedStyle(heading), base=parseFloat(css.fontSize);
   if(!Number.isFinite(base)||base<=0)return;
   measure.font=css.fontStyle+' '+css.fontWeight+' '+base+'px '+css.fontFamily;
   const letter=parseFloat(css.letterSpacing)||0;
   const advance=text=>Math.max(1,measure.measureText(text).width+Array.from(text).length*letter);
   const text=heading.textContent.trim().replace(/\s+/g,' ');
   if(!text)return;
   const longest=Math.max(...text.split(' ').map(advance));
   const padding=Math.ceil(base*.075)+3, budget=Math.max(1,width-padding);
   const full=advance(text), floor=Math.max(23,base*(width<470?.63:.54));
   const oneLine=base*budget/full;
   const keepWords=base*budget/longest;
   // Prefer one compact line where it stays legible, otherwise wrap whole words.
   const target=Math.min(base,keepWords,Math.max(floor,oneLine));
   if(target<base-.2)heading.style.setProperty('--fighter-name-fit',(Math.floor(target*10)/10)+'px');
  };
  apply(true);
  if(typeof ResizeObserver==='function'){
   nameFitObserver=new ResizeObserver(()=>apply());
   nameFitObserver.observe(heading);
  }
  document.fonts?.ready.then(()=>apply(true));
 }

 async function mountLegacyGuide(){
  const kg=globalThis.OPBRGuide, nav=document.querySelector('.profile-tabs'), medals=document.getElementById('build');
  if(!kg||!nav||!medals)return;
  const guide=await kg.load(178);
  if(!nav.isConnected||!medals.isConnected)return;
  const builds=kg.builds(guide);
  const place=medals.querySelector('[data-legacy-build]');
  if(place){if(builds)place.outerHTML=builds;else place.innerHTML='<p>Комплект не загрузился.</p><a class="btn alt" href="#medals">Открыть конструктор</a>';}
  const support=(globalThis.OPBRSupportSection?.render(guide,profileLink)||'')+(globalThis.OPBRCommunitySupport?.markup(178)||'');
  if(support){
   nav.insertAdjacentHTML('beforeend','<button type="button" data-section="support">Саппорт</button>'+supportAction);
   (document.getElementById('player-medal-sets')||medals).insertAdjacentHTML('afterend',section('support','Рекомендуемый саппорт',support));
  }
  const meta=kg.matchupSlot(guide,profileLink);
  if(meta){
   nav.insertAdjacentHTML('beforeend','<button type="button" data-section="matchups">Оценка и матчапы</button>');
   (document.getElementById('support')||document.getElementById('player-medal-sets')||medals).insertAdjacentHTML('afterend',section('matchups','Оценка и матчапы',meta));
  }

  const reviewButton=nav.querySelector('[data-section="character-reviews"]');
  if(reviewButton)nav.append(reviewButton);
  medals.querySelector('[data-legacy-build]')?.removeAttribute('data-legacy-build');
  bootProfile();
  if(meta)kg.mountMatchups(document,178,guide,profileLink);
 }
 function bootProfile(){
  fitProfileHeading();
  globalThis.OPBRTraits?.mount();
  const communitySupport=document.querySelector('[data-community-support]');
  globalThis.OPBRCommunitySupport?.mount(communitySupport);
  const propose=document.querySelector('[data-propose-support]');
  if(propose)propose.onclick=()=>communitySupport?.opbrSupportPropose?.();
  const recommended=document.querySelector('[data-editorial-medals]');
  if(recommended&&!recommended.querySelector('[data-legacy-build]'))globalThis.OPBRRecommendedMedalSets?.mount(recommended);
  const playerMedals=document.querySelector('[data-player-medal-sets]');
  if(playerMedals)globalThis.OPBRPlayerMedalSets?.mount(playerMedals);
  const reviews=document.querySelector('[data-character-reviews]');
  if(reviews)globalThis.OPBRUnitReviews?.mount(reviews,reviews.dataset.characterReviews);
  if(window.OPBRExperience){window.OPBRExperience.profile();return;}
  document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.section).scrollIntoView({block:'start'}));
 }
 const featured=()=>[178,296,310].map(id=>db.find(c=>c.id===id)).filter(Boolean).map(c=>tile(c)).join("");
 return {catalog,bootCatalog,profile,bootProfile,profileView,mountProfile,mountLegacyGuide,featured};
})();
