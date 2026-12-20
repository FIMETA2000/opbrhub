(()=>{
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
 const slots=['default','one','two','three'];
 const api=()=>globalThis.OPBRRecommendedMedalSetsAPI;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const btn=(text,cls='chip')=>{const e=make('button',cls,text);e.type='button';return e;};
 const catalog=()=>globalThis.OPBRPlayerMedalSets?.getCatalog?.(Boolean(globalThis.OPBRLang?.english));
 function mount(root){
  if(!root||root.opbrRecommendedRefresh||!api())return;
  const id=root.dataset.editorialMedals,base=root.querySelector('[data-medal-default]');
  if(!base||!/^[1-9]\d{0,8}$/.test(id))return;
  const tools=make('div','opbr-editorial-medal-tools'),body=make('div','opbr-editorial-medal-cards'),status=make('p','opbr-editorial-medal-status');
  status.setAttribute('role','status');root.append(tools,body,status);
  let data={rows:{},version:null}, owner=false, epoch=0, dialog=null;
  function starter(){
   const link=base.querySelector('a[href^="?set="]');
   const ids=link?.getAttribute('href').match(/^\?set=(\d+(?:,\d+){1,2})#medals$/)?.[1].split(',').map(Number);
   return ids?{title:base.querySelector('h3')?.textContent?.trim()||tr('Рекомендуемый сет','Recommended set'),ids,description:''}:null;
  }
  function editor(slot,existing){return async()=>{
   if(dialog?.open||!owner||!root.isConnected)return;
   let cat;try{cat=await catalog();if(!cat)throw Error();}catch{status.textContent=tr('Не удалось открыть каталог медалей.','Could not open the medal catalogue.');return;}
   if(!root.isConnected||!owner||dialog?.open)return;
   const d=dialog=make('dialog','opbr-editorial-medal-dialog'),h=make('h3','',existing?tr('Редактировать рекомендуемый сет','Edit recommended set'):tr('Добавить рекомендуемый сет','Add recommended set'));
   d.setAttribute('aria-label',h.textContent);
   const form=make('form'),title=make('input'),desc=make('textarea'),search=make('input');
   const label=(text,e)=>{const l=make('label','',text);l.append(e);return l;};
   title.required=true;title.minLength=3;title.maxLength=60;title.value=existing?.title||'';
   desc.maxLength=450;desc.rows=3;desc.value=existing?.description||'';
   search.type='search';search.maxLength=100;search.autocomplete='off';
   const selected=make('div','opbr-editorial-medal-tools'),results=make('div','opbr-editorial-medal-grid'),actions=make('div','opbr-editorial-medal-tools'),note=make('p','opbr-editorial-medal-status');
   note.setAttribute('role','status');
   const save=make('button','btn',tr('Сохранить рекомендацию','Save recommendation'));save.type='submit';
   const cancel=btn(tr('Закрыть','Close'));cancel.onclick=()=>d.close();
   actions.append(save,cancel);form.append(label(tr('Название','Name'),title),label(tr('Почему стоит выбрать этот сет','Why use this set'),desc),selected,label(tr('Поиск медалей','Search medals'),search),results,actions,note);d.append(h,form);root.append(d);
   let ids=[...(existing?.ids||[])];
   const art=m=>{const im=make('img');im.src=m.img;im.alt='';im.width=38;im.height=38;im.loading='lazy';return im;};
   function paint(){
    const remove=ids.map(i=>{const m=cat.byId.get(i),b=btn((m?.name||i)+' ×');b.onclick=()=>{ids=ids.filter(x=>x!==i);paint();};return b;});
    selected.replaceChildren(make('b','',tr('Выбрано: ','Selected: ')+ids.length+'/3'),...remove);
    results.replaceChildren(...cat.search(cat.all,search.value).slice(0,24).map(m=>{
     const b=btn(m.name);if(m.img)b.prepend(art(m));b.disabled=ids.length>=3||ids.includes(m.id);
     b.onclick=()=>{ids.push(m.id);paint();};return b;
    }));
    if(!results.childElementCount)results.append(make('p','',tr('Ничего не найдено.','No medals found.')));
    save.disabled=ids.length<2;
   }
   search.oninput=paint;paint();d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null;},{once:true});
   form.onsubmit=async e=>{
    e.preventDefault();if(save.disabled||!owner)return;
    save.disabled=true;note.textContent=tr('Сохраняю…','Saving…');
    try{
     await api().put(id,slot,{title:title.value,description:desc.value,ids},data.version);
     if(d.open)d.close();await refresh();if(root.isConnected)status.textContent=tr('Рекомендация сохранена.','Recommendation saved.');
    }catch{note.textContent=tr('Не удалось сохранить. Если набор уже обновился, закрой окно и перезагрузи страницу.','Could not save. If the set changed, close and reload the page.');save.disabled=false;}
   };
   d.showModal();title.focus();
  };}
  async function paint(stamp){
   const fallback=starter(), live=slots.filter(k=>data.rows[k]);
   base.hidden=live.includes('default');
   let cat;if(live.length)try{cat=await catalog();}catch{}
   if(stamp!==epoch||!root.isConnected)return;
   const cards=[];
   for(const key of live){
    const x=data.rows[key],card=make('article','box guide-single-build');
    card.append(make('h3','',x.title));
    if(x.description)card.append(make('p','',x.description));
    const med=make('div','profile-medals');
    for(const i of x.ids){const m=cat?.byId.get(i),p=make('div');
     if(m?.img){const im=make('img');im.src=m.img;im.alt='';im.width=65;im.height=65;im.loading='lazy';p.append(im);}
     p.append(make('span','',m?.name||String(i)));med.append(p);
    }
    const open=make('a','btn alt',tr('Открыть конструктор','Open builder'));open.href='?set='+x.ids.join(',')+'#medals';
    card.append(med,open);
    if(owner){const b=btn(tr('Редактировать','Edit'));b.onclick=editor(key,x);card.append(b);}
    cards.push(card);
   }
   body.replaceChildren(...cards);tools.replaceChildren();
   if(!owner)return;
   if(fallback&&!data.rows.default){const b=btn(tr('Редактировать текущий сет','Edit current set'));b.onclick=editor('default',fallback);tools.append(b);}
   const free=slots.find(k=>!data.rows[k]&&(k!=='default'||!fallback));
   if(free){const b=btn(tr('Добавить рекомендуемый сет','Add recommended set'),'btn');b.onclick=editor(free);tools.append(b);}
  }
  async function refresh(){
   const stamp=++epoch;owner=false;tools.replaceChildren();
   if(dialog?.open)dialog.close();
   try{const [next,allowed]=await Promise.all([api().read(id),api().canEdit().catch(()=>false)]);
    if(stamp!==epoch||!root.isConnected)return;
    data=next;owner=allowed;await paint(stamp);
   }catch{if(stamp===epoch&&root.isConnected)status.textContent=tr('Не удалось загрузить новые рекомендации.','Could not load new recommendations.');}
  }
  root.opbrRecommendedRefresh=refresh;void refresh();
 }
 window.addEventListener('opbr:community-auth',()=>{for(const r of document.querySelectorAll('[data-editorial-medals]'))r.opbrRecommendedRefresh?.();});
 globalThis.OPBRRecommendedMedalSets=Object.freeze({mount});
})();
