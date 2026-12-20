(()=>{
'use strict';
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
const button=(s,cls='btn alt')=>{const b=make('button',cls,s);b.type='button';return b;};
const msg=(host,text)=>{host.replaceChildren(make('p','opbr-ms-muted',text));};
const api=()=>globalThis.OPBRPlayerMedalSetsAPI;
const dictionary={
 ru:{intro:'Подборки медалей от игроков. Предложи свои три медали для этого персонажа.',submitSet:'Предложить сет',setTitle:'Название сета',desc:'Почему этот сет хорош? (необязательно)',search:'Поиск медали или персонажа',slot:'Медаль',remove:'Убрать',chosen:n=>'Выбрано '+n+' из 3',publish:'Опубликовать сет',empty:'Подборок пока нет. Добавь первую!',need:'Выбери ровно три разные медали.',login:'Войти, чтобы предложить сет, поставить оценку или прокомментировать.',loading:'Загрузка…',listError:'Не удалось загрузить подборки.',loadError:'Не удалось загрузить медали.',retry:'Повторить',none:'Медали не найдены.',more:'Показать ещё',like:'Нравится',dislike:'Не нравится',comment:'Комментарии',noComment:'Комментариев пока нет.',addComment:'Написать комментарий',send:'Отправить',saved:'Сет опубликован.',sent:'Комментарий отправлен.',wait:'Сохраняю…',writeError:'Не удалось сохранить. Попробуй ещё раз.',invalid:'Нужно не меньше трёх символов.',builder:'Открыть в конструкторе',guest:'Игрок OPBRBase',unknown:'Медаль',loadCommentError:'Не удалось загрузить комментарии.',commentSummary:'Показать или скрыть комментарии'},
 en:{intro:'Medal builds shared by players. Suggest your three medals for this character.',submitSet:'Suggest a set',setTitle:'Set name',desc:'Why does this set work? (optional)',search:'Search medal or character',slot:'Medal',remove:'Remove',chosen:n=>'Selected '+n+' of 3',publish:'Publish set',empty:'No sets yet. Share the first one!',need:'Choose exactly three different medals.',login:'Sign in to suggest a set, vote or leave a comment.',loading:'Loading…',listError:'Could not load medal sets.',loadError:'Could not load medals.',retry:'Try again',none:'No matching medals.',more:'Show more',like:'Like',dislike:'Dislike',comment:'Comments',noComment:'No comments yet.',addComment:'Write a comment',send:'Send',saved:'Set published.',sent:'Comment posted.',wait:'Saving…',writeError:'Could not save. Try again.',invalid:'Enter at least three characters.',builder:'Open in builder',guest:'OPBRBase player',unknown:'Medal',loadCommentError:'Could not load comments.',commentSummary:'Show or hide comments'}
};
const safeArt=s=>typeof s==='string'&&/^images\/[\w. /-]+$/.test(s)&&!s.split('/').includes('..')?encodeURI(s):'';
const isId=id=>typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id);
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Catalog');return r.json();};
const pickerWords=en=>en?{filter:'Filters',conditions:'Activation condition',effects:'Effect',tags:'Set tag',types:'Medal type',favorite:'Favorites only',owned:'Owned only',color:'Character medals',event:'Event medals',add:'Add a filter',reset:'Reset search and filters',results:'Found',cancel:'Close',desc:'Set description'}:{filter:'Фильтры',conditions:'Условие активации',effects:'Эффект',tags:'Тег набора',types:'Тип медали',favorite:'Только избранное',owned:'Только мои медали',color:'Медали персонажей',event:'Ивентовые медали',add:'Добавить фильтр',reset:'Сбросить поиск и фильтры',results:'Найдено',cancel:'Закрыть',desc:'Описание сета'};
const savedMedals=key=>{try{const x=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(x)?x.map(Number):[]);}catch{return new Set();}};
function catalogFilters(data,all,en,r,l){
 const lang=en?'en':'ru',labels=pickerWords(en),usedTags=new Set(all.flatMap(x=>x.tags));
 const raw=new Map(data.items.map(m=>[Number(m.id),{item:m,traits:r.medalTraits(m.trait)}]));
 const cond=new Set([...raw.values()].flatMap(x=>[...x.traits.conditions]));
 const effectUsed=new Set([...raw.values()].flatMap(x=>[...x.traits.kinds]));
 const sort=items=>items.sort((a,b)=>a[1].localeCompare(b[1],lang));
 const pairs={
  conditions:sort([...cond].map(x=>[x,l.filterConditionLabel(x,lang,data.tags)])),
  effects:[['cooldown-skill1',en?'Skill 1 cooldown':'Откат навыка 1'],['cooldown-skill2',en?'Skill 2 cooldown':'Откат навыка 2'],...r.effectGroups.map(([k,ru])=>[k,en?l.englishEffects[k]||ru:ru])].filter(([x])=>effectUsed.has(x)),
  tags:sort([...usedTags].map(x=>[x,l.filterTagLabel(x,data.tags[x]?.name||x,lang)])),
  types:[['color',labels.color],['event',labels.event]]
 };
 return {labels,pairs,blank:r.blankFilters,match:(medal,f,fav,owned)=>{
  const m=raw.get(medal.id);if(!m)return false;
  return r.matchMedalFilters(m.item,m.traits,{...f,tags:f.tags.map(Number)},{type:medal.type==='event'?'event':'color',favorite:fav.has(medal.id),owned:owned.has(medal.id)});
 }};
}

let catalogPending;
function getCatalog(en){
 return catalogPending??=Promise.all([
  get('data/medals.json'),get('data/medal-owners.json?v=1').catch(()=>({})),
  get('data/medal-images.json?v=2').catch(()=>({})),get('data/medal-colors.json').catch(()=>({})),
  import('./profile-medal-search.js?v=1'),import('./medal-filters.js?v=2'),import('./medal-filter-language.js?v=1')
 ]).then(([d,p,i,c,s,r,l])=>{const all=s.build(d,p,{...i,...c},en,safeArt);return{all,byId:new Map(all.map(x=>[x.id,x])),search:s.search,filters:catalogFilters(d,all,en,r,l)};}).catch(e=>{catalogPending=null;throw e});
}
function medalArt(m){
 const i=make(m?.img?'img':'span','opbr-ms-art',m?.img?undefined:'✦');
 if(m?.img){i.src=m.img;i.alt='';i.width=44;i.height=44;i.loading='lazy';i.decoding='async';i.addEventListener('error',()=>{if(i.isConnected)i.replaceWith(make('span','opbr-ms-art','✦'));},{once:true});}
 else i.setAttribute('aria-hidden','true');
 return i;
}
function original(tag,cls,text){const n=make(tag,cls,text);n.setAttribute('data-opbr-original','');return n;}
function namedInput(tag,label,max,min=0){
 const labelNode=make('label','opbr-ms-field',label);
 const input=make(tag);input.maxLength=max;
 if(min){input.required=true;input.minLength=min;}
 if(tag==='textarea')input.rows=3;
 labelNode.append(input);
 return[labelNode,input];
}
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function mount(root,explicitId){
 if(!root)return;
 if(!root.matches?.('[data-player-medal-sets]')){root.querySelectorAll?.('[data-player-medal-sets]').forEach(n=>mount(n));return;}
 const id=String(explicitId??root.dataset.playerMedalSets??'');
 if(!/^[1-9][0-9]{0,8}$/.test(id)||root.opbrMedalSetsStart)return;
 const en=Boolean(globalThis.OPBRLang?.english)||document.documentElement.lang==='en';
 const t=en?dictionary.en:dictionary.ru;
 root.setAttribute('data-no-l10n','');
 root.classList.add('opbr-ms');
 const note=make('p','opbr-ms-intro',t.intro);
 const top=make('div','opbr-ms-top');
 const list=make('div','opbr-ms-list');
 const topStatus=make('p','opbr-ms-status');topStatus.setAttribute('role','status');
 root.replaceChildren(note,top,topStatus,list);
 let active=true,started=false,seq=0,io,cat,submitting=false;
 const route=location.hash.match(/^#profile\/([1-9][0-9]{0,8})\/medal-sets\/([0-9a-f-]{36})$/);
 const target=route?.[1]===id?route[2]:null;
 let jump=target;
 const alive=()=>active&&root.isConnected;
 function signed(){return Boolean(api()?.viewer?.());}
 const login=()=>{const a=make('a','opbr-ms-login',t.login);a.href=api()?.loginUrl?.()||'#player/login';return a;};
 function error(where,err){const detail=typeof err?.message==='string'?err.message.trim():'';where.textContent=detail&&detail.length<210&&!/[<>]/.test(detail)?detail:t.writeError;}
 function author(a,name){
  const n=original(isId(a)?'a':'span','opbr-ms-author',name||t.guest);
  if(isId(a))n.href='#player/card/'+a;
  return n;
 }
 function metadata(a,n,date){
  const h=make('div','opbr-ms-meta');h.append(author(a,n));
  if(date&&Number.isFinite(Date.parse(date))){
   const dateNode=make('time','',new Intl.DateTimeFormat(en?'en':'ru',{day:'numeric',month:'short',year:'numeric'}).format(new Date(date)));
   dateNode.dateTime=date;h.append(dateNode);
  }
  return h;
 }
 function composer(){
  top.replaceChildren();
  if(!signed()){top.append(login());return;}
  const c=cat.filters.labels, opener=button(t.submitSet,'btn opbr-ms-open');
  opener.setAttribute('aria-haspopup','dialog');top.append(opener);
  let panel;
  opener.onclick=()=>{
   if(panel?.open)return;
   panel=make('dialog','opbr-ms-editor');
   const h=make('div','opbr-ms-editor-head'), caption=make('h3','',t.submitSet);
   caption.id='opbr-ms-editor-title-'+id;panel.setAttribute('aria-labelledby',caption.id);
   const close=button('×','opbr-ms-remove');close.setAttribute('aria-label',c.cancel);
   h.append(caption,close);
   const form=make('form','opbr-ms-form');
   const body=make('div','opbr-ms-editor-body'),fields=make('div','opbr-ms-editor-fields');
   const [titleLabel,title]=namedInput('input',t.setTitle,60,3);
   const [descLabel,desc]=namedInput('textarea',t.desc,600);desc.rows=2;fields.append(titleLabel,descLabel);
   const field=make('fieldset','opbr-ms-fieldset');
   const legend=make('legend','',t.chosen(0));legend.setAttribute('aria-live','polite');
   const selected=make('div','opbr-ms-medals opbr-ms-selected');
   const searchLabel=make('label','opbr-ms-field',t.search);
   const search=make('input');search.type='search';search.autocomplete='off';search.spellcheck=false;search.maxLength=90;searchLabel.append(search);
   const bar=make('div','opbr-ms-picker-toolbar'), filter=make('details','opbr-ms-filter');
   const filterToggle=make('summary','chip',c.filter);
   const formFilters=make('div','opbr-ms-filter-fields'), choices=make('div','opbr-ms-filter-choices'), chips=make('div','opbr-ms-filter-chips');
   const count=make('p','opbr-ms-muted');count.setAttribute('aria-live','polite');
   const clear=button(c.reset,'chip');
   const results=make('div','opbr-ms-options');
   results.tabIndex=0;results.setAttribute('role','region');results.setAttribute('aria-label',t.search);
   const filters=cat.filters.blank(), groups=['types','effects','conditions','tags'], toggles=new Map(), menus=new Map();
   const fav=savedMedals('opbr.medals'),owned=savedMedals('opbr.medals.owned');
   for(const kind of groups){
    const label=make('label','opbr-ms-field',c[kind]),select=make('select');select.dataset.medalFilter=kind;
    select.append(new Option(c.add,''));
    for(const [value,text] of cat.filters.pairs[kind])select.append(new Option(text,value));
    select.onchange=()=>{
     if(select.value&&!filters[kind].includes(select.value)){filters[kind].push(select.value);drawResults();}
     select.value='';
    };
    label.append(select);formFilters.append(label);menus.set(kind,select);
   }
   for(const kind of ['favorite','owned']){
    const label=make('label','',c[kind]),input=make('input');input.type='checkbox';input.dataset.medalFilter=kind;
    label.prepend(input);choices.append(label);toggles.set(kind,input);
    input.onchange=()=>{filters[kind]=input.checked;drawResults();};
   }
   filter.append(filterToggle,formFilters,choices,clear);
   bar.append(searchLabel,filter);
   field.append(legend,selected,bar,chips,count,results);
   const status=make('p','opbr-ms-status');status.setAttribute('role','status');
   const publish=button(t.publish,'btn');publish.type='submit';publish.disabled=true;
   const footer=make('div','opbr-ms-editor-foot');footer.append(status,publish);
   body.append(fields,field);form.append(body,footer);panel.append(h,form);top.append(panel);
   const chosen=[];
   const sync=()=>{
    legend.textContent=t.chosen(chosen.length);publish.disabled=submitting||chosen.length!==3;
    selected.replaceChildren(...[0,1,2].map(i=>{
     const id=chosen[i],m=cat.byId.get(id),x=make('div','opbr-ms-medal');
     if(m){
      x.append(medalArt(m),make('span','',m.name));
      const remove=button('×','opbr-ms-remove');remove.setAttribute('aria-label',t.remove+' '+m.name);
      remove.onclick=()=>{chosen.splice(i,1);sync();search.focus();};x.append(remove);
     }else{x.classList.add('opbr-ms-placeholder');x.append(make('span','',t.slot+' '+(i+1)));}
     return x;
    }));
    for(const b of results.querySelectorAll('[data-medal-choice]')){
     const used=chosen.includes(Number(b.dataset.medalChoice));b.disabled=chosen.length>=3&&!used;b.setAttribute('aria-pressed',String(used));
    }
   };
   const drawResults=()=>{
    const active=groups.flatMap(kind=>filters[kind].map(value=>[kind,value,cat.filters.pairs[kind].find(([k])=>k===value)?.[1]||value]));
    const activeCount=active.length+Number(filters.favorite)+Number(filters.owned);
    filterToggle.textContent=c.filter+(activeCount?' · '+activeCount:'');
    chips.replaceChildren(...active.map(([kind,value,text])=>{
     const b=button(text+' ×','chip');b.setAttribute('aria-label',t.remove+' '+text);
     b.onclick=()=>{filters[kind]=filters[kind].filter(k=>k!==value);drawResults();filterToggle.focus();};return b;
    }));
    for(const [kind,select] of menus)for(const opt of select.options)opt.disabled=filters[kind].includes(opt.value);
    const hits=cat.search(cat.all,search.value).filter(m=>!activeCount||cat.filters.match(m,filters,fav,owned));
    count.textContent=c.results+': '+hits.length;
    clear.disabled=!search.value&&!activeCount;
    const frag=document.createDocumentFragment();
    if(!hits.length)frag.append(make('p','opbr-ms-muted',t.none));
    for(const m of hits){
     const b=button('','opbr-ms-option');b.dataset.medalChoice=String(m.id);
     b.append(medalArt(m),make('span','',m.name));
     b.onclick=()=>{const i=chosen.indexOf(m.id);if(i>=0)chosen.splice(i,1);else if(chosen.length<3)chosen.push(m.id);sync();};
     frag.append(b);
    }
    results.replaceChildren(frag);results.scrollTop=0;sync();
   };
   search.oninput=drawResults;
   clear.onclick=()=>{search.value='';Object.assign(filters,cat.filters.blank());for(const input of toggles.values())input.checked=false;drawResults();search.focus();};
   close.onclick=()=>{if(!submitting)panel.close();};
   panel.addEventListener('cancel',e=>{if(submitting)e.preventDefault();});
   panel.addEventListener('close',()=>{panel.remove();panel=null;if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
   form.onsubmit=async e=>{
    e.preventDefault();
    if(submitting)return;
    if(chosen.length!==3){status.textContent=t.need;return;}
    if([...title.value.trim()].length<3){status.textContent=t.invalid;title.focus();return;}
    submitting=true;publish.disabled=true;close.disabled=true;status.textContent=t.wait;
    try{
     await api().create(id,{title:title.value.trim(),description:desc.value.trim(),medals:[...chosen]});
     if(!alive())return;
     panel?.close();topStatus.textContent=t.saved;await refresh();
    }catch(err){if(alive())error(status,err);}
    finally{submitting=false;close.disabled=false;if(alive()&&panel?.open)sync();}
   };
   drawResults();panel.showModal();
  };
 }
 function buildComments(row){
  const pane=make('details','opbr-ms-comments'),summary=make('summary','',t.comment);
  summary.setAttribute('aria-label',t.commentSummary);
  const thread=make('div','opbr-ms-thread');
  pane.append(summary,thread);
  let requested=false,inFlight=false;
  async function fetchThread(){
   const items=make('div','opbr-ms-thread-items');
   msg(items,t.loading);thread.replaceChildren(items);
   try{
    const records=await api().comments(id,row.id);
    if(!alive()||!pane.isConnected)return;
    if(!records.length)msg(items,t.noComment);
    else items.replaceChildren(...records.map(c=>{
     const card=make('article','opbr-ms-comment');
     card.append(metadata(c.author,c.nick,c.created),original('p','opbr-ms-usertext',c.text));
     return card;
    }));
   }catch{
    if(!alive()||!pane.isConnected)return;
    msg(items,t.loadCommentError);const retry=button(t.retry);retry.onclick=fetchThread;items.append(retry);
   }
   if(!alive()||!pane.isConnected)return;
   if(!signed()){thread.append(login());return;}
   const form=make('form','opbr-ms-comment-form');
   const [label,value]=namedInput('textarea',t.addComment,600,3);value.rows=2;
   const send=button(t.send,'btn alt');send.type='submit';
   const status=make('p','opbr-ms-status');status.setAttribute('role','status');
   form.append(label,send,status);thread.append(form);
   form.onsubmit=async e=>{
    e.preventDefault();
    if(inFlight)return;
    const text=value.value.trim();
    if([...text].length<3){status.textContent=t.invalid;return;}
    inFlight=true;send.disabled=true;status.textContent=t.wait;
    try{
     await api().comment(id,row.id,text);
     if(!alive()||!pane.isConnected)return;
     await fetchThread();topStatus.textContent=t.sent;
    }catch(err){if(alive())error(status,err);}
    finally{inFlight=false;send.disabled=false;}
   };
  }
  pane.addEventListener('toggle',()=>{if(pane.open&&!requested){requested=true;fetchThread();}});
  return pane;
 }
 function buildCard(row){
  const card=make('article','opbr-ms-card');
  if(row.id===target)card.id='opbr-medal-set-'+row.id;
  const heading=make('div','opbr-ms-card-head');
  heading.append(original('h3','opbr-ms-title',row.title),metadata(row.author,row.nick,row.created));
  card.append(heading);
  const medals=make('ul','opbr-ms-medals');
  const ids=Array.isArray(row.medals)?row.medals.map(Number).filter(Number.isSafeInteger):[];
  for(const i of ids.slice(0,3)){
   const m=cat.byId.get(i),item=make('li','opbr-ms-medal');
   item.append(medalArt(m),make('span','',m?.name||t.unknown+' #'+i));medals.append(item);
  }
  card.append(medals);
  const details=make('div','opbr-ms-card-details');
  if(row.description){
   const description=make('details','opbr-ms-card-description');
   description.append(make('summary','',pickerWords(en).desc),original('p','opbr-ms-usertext',row.description));
   details.append(description);
  }
  const actions=make('div','opbr-ms-actions');
  const y=button('','opbr-ms-vote'),n=button('','opbr-ms-vote');
  const update=()=>{
   y.textContent='👍 '+count(row.up);n.textContent='👎 '+count(row.down);
   y.setAttribute('aria-label',t.like+': '+count(row.up));n.setAttribute('aria-label',t.dislike+': '+count(row.down));
   y.setAttribute('aria-pressed',String(row.ownVote==='like'));n.setAttribute('aria-pressed',String(row.ownVote==='dislike'));
  };
  const status=make('p','opbr-ms-status');status.setAttribute('role','status');
  let busy=false;
  const vote=async choice=>{
   if(busy)return;
   if(!signed()){location.assign(api()?.loginUrl?.()||'#player/login');return;}
   busy=true;y.disabled=n.disabled=true;status.textContent='';
   try{const updated=await api().vote(id,row.id,choice);if(alive()&&card.isConnected){Object.assign(row,updated); update();}}
   catch(err){if(alive())error(status,err);}
   finally{busy=false;y.disabled=n.disabled=false;}
  };
  y.onclick=()=>vote('like');n.onclick=()=>vote('dislike');update();actions.append(y,n);
  if(ids.length===3&&ids.every(x=>cat.byId.has(x))){
   const a=make('a','opbr-ms-builder',t.builder), url=new URL(location.href);
   url.searchParams.set('set',ids.join(','));url.hash='medals';
   a.href=url.pathname+url.search+url.hash;
   actions.append(a);
  }
  details.append(buildComments(row));card.append(actions,status,details);
  if(row.isOwner===true&&signed()){
   const delText=en?'Delete set':'Удалить сет', cancelText=en?'Cancel':'Отмена';
   const del=button(delText,'opbr-ms-delete'), confirm=make('div','opbr-ms-delete-confirm');
   const text=make('p','',en?'Remove this set and its comments from the page?':'Удалить этот сет вместе с его комментариями со страницы?');
   const yes=button(en?'Delete':'Удалить','opbr-ms-delete'),no=button(cancelText,'chip');
   let deleting=false;
   confirm.hidden=true;confirm.id='opbr-ms-confirm-'+row.id;
   del.setAttribute('aria-controls',confirm.id);del.setAttribute('aria-expanded','false');
   const toggle=shown=>{confirm.hidden=!shown;del.setAttribute('aria-expanded',String(shown));(shown?no:del).focus();};
   del.onclick=()=>{if(!deleting)toggle(confirm.hidden);};
   no.onclick=()=>{if(!deleting)toggle(false);};
   yes.onclick=async()=>{
    if(deleting)return;
    deleting=true;yes.disabled=no.disabled=del.disabled=true;status.textContent=t.wait;
    try{
     await api().deleteSet(id,row.id);
     if(!alive()||!card.isConnected)return;
     card.remove();
     if(!list.querySelector('.opbr-ms-card'))msg(list,t.empty);
     topStatus.textContent=en?'Set deleted.':'Сет удалён.';
     top.querySelector('button,a')?.focus({preventScroll:true});
    }catch(err){if(alive()&&card.isConnected)error(status,err);}
    finally{deleting=false;yes.disabled=no.disabled=del.disabled=false;}
   };
   actions.append(del);confirm.append(text,no,yes);card.insertBefore(confirm,details);
  }
  return card;
 }
 async function refresh(){
  const turn=++seq;
  msg(list,t.loading);
  try{
   const items=await api().list(id,target);
   if(!alive()||turn!==seq)return;
   if(items.length)list.replaceChildren(...items.map(buildCard));
   else msg(list,t.empty);
   if(jump){
    const card=document.getElementById('opbr-medal-set-'+jump);
    if(!card)topStatus.textContent=en?'This medal set is no longer available.':'Этот сет больше недоступен.';
    const focus=card||root;
    focus.tabIndex=-1;focus.focus({preventScroll:true});focus.scrollIntoView({block:'center'});
    jump=null;
   }
  }catch{
   if(!alive()||turn!==seq)return;
   msg(list,t.listError);const retry=button(t.retry);retry.onclick=refresh;list.append(retry);
  }
 }
 async function start(){
  if(started||!alive())return;
  started=true;io?.disconnect();msg(list,t.loading);
  try{
   cat=await getCatalog(en);
   if(!alive())return;
   if(!api())throw Error('API');
   composer();await refresh();
  }catch{
   if(!alive())return;
   started=false;msg(list,t.loadError);const retry=button(t.retry);retry.onclick=start;list.append(retry);
  }
 }
 root.opbrMedalSetsStart=start;
 root.opbrMedalSetsDispose=()=>{active=false;io?.disconnect();for(const d of root.querySelectorAll('dialog[open]'))d.close();delete root.opbrMedalSetsStart;delete root.opbrMedalSetsDispose;};
 if(target)start();
 else if(typeof IntersectionObserver==='function'){
  io=new IntersectionObserver(entries=>{if(!alive()){io.disconnect();return;}if(entries.some(e=>e.isIntersecting))start();},{rootMargin:'160px'});
  io.observe(root);
 }else start();
}
globalThis.OPBRPlayerMedalSets={mount,getCatalog};
})();
