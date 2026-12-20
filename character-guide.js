(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const get=(f,fallback)=>fetch(f).then(r=>r.ok?r.json():fallback).catch(()=>fallback);
 let guide, medals;
 async function getMedals(){
  return medals??=Promise.all([get('data/medals.json',{items:[]}),get('data/medal-colors.json',{}),get('data/medal-images.json?v=2',{})]).then(([m,colors,images])=>new Map(m.items.map(x=>[Number(x.id),{name:x.name,img:colors[x.id]||images[x.id]||''}])));
 }
 async function load(id){
  const data=await (guide??=get('data/character-guides.json?v=4',{}));
  const entry=data[id];
  if(!entry)return {};
  return entry.sets?.length ? {...entry,medals:await getMedals()} : entry;
 }
 function statsRows(skill,extra){
  if(!extra)return [];
  const base=skill.stats||[], hasCD=base.some(s=>/^\s*(Cooldown\b|Перезарядка)/i.test(s)), hasPower=base.some(s=>/skill power|сила навыка|сила атаки/i.test(s));
  const values=[];
  if(!hasCD&&Number.isFinite(extra.cooldown))values.push(['Перезарядка: '+extra.cooldown+' сек.','Cooldown: '+extra.cooldown+' s']);
  if(Number.isFinite(extra.initialCooldown))values.push(['Стартовая перезарядка: '+extra.initialCooldown+' сек.','Initial cooldown: '+extra.initialCooldown+' s']);
  if(!hasCD&&Number.isFinite(extra.changedCooldown))values.push(['После смены формы: '+extra.changedCooldown+' сек.','After transforming: '+extra.changedCooldown+' s']);
  if(!hasCD&&extra.noIndependentCooldown)values.push(['Продолжение без своей перезарядки','Follow-up skill without a separate cooldown']);
  if((!hasPower||extra.showPowerStages)&&Array.isArray(extra.powerStages))for(const s of extra.powerStages){
   if(!Number.isFinite(s.power))continue;
   const prefix=/^\d+(?:[–-]\d+)?$/.test(String(s.stage));
   values.push([(prefix?'Этап '+s.stage+' · ':'')+'сила навыка: '+s.power+(s.ru?' '+s.ru:''),(prefix?'Stage '+s.stage+' · ':'')+'skill power: '+s.power+(s.en?' '+s.en:'')]);
  }
  if(Array.isArray(extra.recoveryStages))for(const s of extra.recoveryStages){
   if(!Number.isFinite(s.power))continue;
   values.push(['Восстановление HP · сила: '+s.power,'HP recovery · power: '+s.power]);
  }
  if(Array.isArray(extra.fixedDamageStages))for(const s of extra.fixedDamageStages){
   if(!Number.isFinite(s.percent))continue;
   const stage=/^\d+(?:[–-]\d+)?$/.test(String(s.stage));
   values.push([(stage?'Этап '+s.stage+' · ':'')+'фиксированный урон: '+s.percent+(s.basis==='enemyCurrentHp'?'% от текущего HP цели':'% от макс. HP цели')+(s.ru?' '+s.ru:'')+(s.maxHits?' (до '+s.maxHits+' попаданий)':''),(stage?'Stage '+s.stage+' · ':'')+'fixed damage: '+s.percent+(s.basis==='enemyCurrentHp'?'% of target current HP':'% of target max HP')+(s.en?' '+s.en:'')+(s.maxHits?' (up to '+s.maxHits+' hits)':'')]);
  }
  if(Array.isArray(extra.absoluteDamageStages))for(const s of extra.absoluteDamageStages){
   if(!Number.isFinite(s.amount))continue;
   const stage=/^\d+(?:[–-]\d+)?$/.test(String(s.stage));
   values.push([(stage?'Этап '+s.stage+' · ':'')+'Фиксированный урон: '+s.amount+(s.ru?' '+s.ru:'')+(s.maxHits?' (до '+s.maxHits+' попаданий)':''),(stage?'Stage '+s.stage+' · ':'')+'Fixed damage: '+s.amount+(s.en?' '+s.en:'')+(s.maxHits?' (up to '+s.maxHits+' hits)':'')]);
  }
  if(extra.nonDamage)values.push(['Прямой урон: навык не наносит','Direct damage: none']);
  else if(extra.damageUnspecified&&!hasPower&&!extra.powerStages?.length&&!extra.fixedDamageStages?.length&&!extra.absoluteDamageStages?.length)
   values.push(['Урон: точное число не подтверждено','Damage: exact value not confirmed']);
  return values;
 }
 function builds(entry){
  const sets=(entry.sets||[]).filter(s=>s.ids.length>=2&&s.ids.length<=3&&s.ids.every(id=>entry.medals?.has(id)));
  const set=sets.find(s=>s.ids.length===3)||sets[0];
  if(!set)return '';
  const cards=set.ids.map(id=>{const m=entry.medals.get(id);return '<div>'+(m.img?'<img alt="" width="65" height="65" loading="lazy" src="'+esc(m.img)+'">':'')+'<span>'+esc(m.name)+'</span></div>'}).join('');
  return '<div class="guide-builds"><article class="box guide-single-build"><h3>'+esc(set.title)+'</h3>'+(entry.medalVariant?'<p class="meta">Этот комплект можно примерить и на другие цвета Кумаси.</p>':'')+'<div class="profile-medals">'+cards+'</div><a class="btn alt" href="?set='+set.ids.join(',')+'#medals">Собрать комплект</a></article></div>';
 }
 const edgeLabels=['Очень сложно','Сложно','Небольшой минус','','Небольшое преимущество','Выгодный матчап','Большое преимущество'];
 const edgeEn=['Very difficult','Difficult','Slight disadvantage','','Slight advantage','Favorable matchup','Strong advantage'];
 const lang=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
 const templates={
  none:['Без приписки','No annotation'],
  base:['Приписка из базы','Original annotation'],
  status:['Важна устойчивость к статусам.','Status resistance matters.'],
  treasure:['Ключевое преимущество в зоне сокровища.','Key advantage inside the treasure area.'],
  range:['Держите безопасную дистанцию.','Keep a safe distance.'],
  timing:['Дождитесь, пока соперник потратит ключевой навык.','Wait until the opponent uses their key skill.'],
  gauge:['Учитывайте состояние шкалы.','Watch the gauge.'],
  form:['Зависит от формы персонажа.','Depends on the character’s form.']
 };
 let matchupGroup=0;
 function matchupOpponent(row,link){
  const id=Number(row?.id);
  if(!Number.isSafeInteger(id)||id<=0)return '';
  const c=REAL_OPBR.characters.find(x=>x.id===id);
  if(!c)return '';
  const label=OPBRLocale.name(c);
  const fullVersion=OPBRLocale.version(c.version)||c.version;
  const art=/^(?:images|assets)\/[a-z0-9_.\/-]+\.(?:webp|png|jpe?g|avif)$/i.test(c.img||'')&&!String(c.img).includes('..')?c.img:'';
  const icon=art?'<img class="opbr-matchup-art" loading="lazy" decoding="async" width="56" height="56" alt="" src="'+esc(art)+'">':'<span class="opbr-matchup-art opbr-matchup-initial" aria-hidden="true">'+esc(String(label).slice(0,2).toUpperCase())+'</span>';
  return '<a class="opbr-matchup-card" href="'+esc(link(id))+'">'+icon+'<span class="opbr-matchup-identity"><strong>'+esc(label)+'</strong><small>'+esc(fullVersion)+'</small></span><span class="opbr-matchup-arrow" aria-hidden="true">↗</span></a>';
 }
 function matchupRows(entry,link){
  const seen=new Map();
  for(const e of (Array.isArray(entry.matchups)?entry.matchups:[])){
   if(!e||!Number.isInteger(e.edge)||Math.abs(e.edge)<1||Math.abs(e.edge)>3)continue;
   const id=Number(e.id), card=matchupOpponent(e,link);
   if(!card)continue;
   const previous=seen.get(id);
   if(previous===null)continue;
   if(previous&&Math.sign(previous.edge)!==Math.sign(e.edge)){
    seen.set(id,null); continue;
   }
   if(!previous||(typeof e.ru==='string'&&e.ru.trim()&&!previous.ru))
    seen.set(id,{id,card,edge:previous&&Math.abs(previous.edge)<Math.abs(e.edge)?previous.edge:e.edge,ru:e.ru,en:e.en});
   else if(Math.abs(previous.edge)>Math.abs(e.edge))previous.edge=e.edge;
  }
  return [...seen.values()].filter(Boolean);
 }
 function markupMatchupRow(e){
  return '<li class="opbr-matchup-item">'+e.card+'<span class="opbr-matchup-edge">'+lang(edgeLabels[e.edge+3],edgeEn[e.edge+3])+'</span>'+(String(lang(e.ru,e.en||e.ru)||'').trim()?'<p>'+esc(lang(e.ru,e.en||e.ru))+'</p>':'')+'</li>';
 }
 function markupMatchupSide(title,rows,sign,group){
  return '<details class="opbr-matchup-side '+sign+'" name="'+group+'"><summary><span class="opbr-matchup-title">'+title+'</span><span class="opbr-matchup-count" aria-label="Записей: '+rows.length+'">'+rows.length+'</span><span class="opbr-matchup-chevron" aria-hidden="true"></span></summary>'+
   (rows.length?'<ul class="opbr-matchup-list">'+rows.map(markupMatchupRow).join('')+'</ul>':'<p class="opbr-matchup-empty">Подтверждённых соперников в этом списке пока нет.</p>')+'</details>';
 }
 function meta(entry,link,always=false){
  const facts=[['Справочная оценка',entry.score!=null?entry.score+'/10':''],['Мета-ранг',entry.metaGrade==='圏外'?'Вне рейтинга':entry.metaGrade],['Дуэли',entry.duelGrade==='圏外'?'Вне рейтинга':entry.duelGrade]].filter(x=>x[1]);
  const matches=matchupRows(entry,link);
  const wins=matches.filter(e=>e.edge>0).sort((a,b)=>entry.override?0:b.edge-a.edge);
  const losses=matches.filter(e=>e.edge<0).sort((a,b)=>entry.override?0:a.edge-b.edge);
  const notes=matches.length||entry.override?[]:(Array.isArray(entry.mechanicNotes)?entry.mechanicNotes:[]).filter(e=>e&&typeof e.ru==='string'&&e.ru.trim()).map(e=>({card:matchupOpponent(e,link),ru:e.ru})).filter(e=>e.card);
  if(!always&&!facts.length&&!matches.length&&!notes.length)return '';
  const key='opbr-matchup-group-'+(++matchupGroup);
  const summary=facts.length?'<p class="meta">Оценки даны для справки и не являются официальным рейтингом игры.'+(entry.rosterUpdated?' Мета-ранг на '+esc(entry.rosterUpdated)+'.':'')+'</p><dl>'+facts.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'';
  const panels='<h3>Матчапы</h3><p class="meta opbr-matchup-intro">Откройте список, чтобы посмотреть конкретные версии противников.</p><div class="opbr-matchup-board">'+markupMatchupSide(lang('Контрит','Counters'),wins,'is-positive',key)+markupMatchupSide(lang('Его контрпики','Counter picks against this unit'),losses,'is-negative',key)+'</div>';
  const situations=notes.length?'<details class="opbr-matchup-notes"><summary>Ситуативные советы</summary><p class="meta">Эти ситуации не определяют исход матчапа.</p><ul class="opbr-matchup-list">'+notes.map(e=>'<li class="opbr-matchup-item">'+e.card+'<p>'+esc(e.ru)+'</p></li>').join('')+'</ul></details>':'';
  return '<div class="box guide-meta opbr-matchup-meta">'+summary+panels+situations+'</div>';
 }

 const label=(ru,en)=>esc(lang(ru,en));
 const maxRows=30;
 const allowedId=id=>Number.isSafeInteger(id)&&id>0&&id<=999999999;
 function matchupSlot(entry={},link){
  return '<div data-matchup-editor-root><div data-matchup-public>'+meta(entry,link)+'</div></div>';
 }
 function database(){
  const p=globalThis.OPBRPlayerConfig?.projectId;
  if(!/^[a-z][a-z0-9-]{5,29}$/.test(p||''))throw Error('No project');
  return 'projects/'+p+'/databases/(default)/documents';
 }
 async function request(path,{token,body}={}){
  const db=database(),headers={};
  if(token)headers.Authorization='Bearer '+token;
  if(body)headers['Content-Type']='application/json';
  return fetch('https://firestore.googleapis.com/v1/'+db+path,{
   method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,
   credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)
  });
 }
 const docPath=id=>'/character_matchup_overrides/'+id;
 const roleDoc=id=>'/character_matchup_editors/'+id;
 const cardIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
 async function matchupEditorStatus(id){
  if(!cardIdPattern.test(id||''))return false;
  const result=await request(roleDoc(id));
  if(result.status===404)return false;
  if(!result.ok)throw Error('Cannot check editor access');
  return true;
 }
 async function canEditMatchups(s){
  if(!s?.token||globalThis.OPBRVisitorView?.enabled())return false;
  if(await globalThis.OPBRMailAPI?.owner?.().catch(()=>false))return true;
  const result=await request('/community_card_settings/'+encodeURIComponent(s.id),{token:s.token});
  if(!result.ok)return false;
  const id=(await result.json()).fields?.cardId?.stringValue;
  return matchupEditorStatus(id);
 }
 async function setMatchupEditor(id,enable){
  const s=await globalThis.OPBRAccountAPI?.identity?.();
  if(!cardIdPattern.test(id||'')||!s?.token||!await globalThis.OPBRMailAPI?.owner?.())throw Error('Not site owner');
  const name=database()+roleDoc(id);
  const op=enable?{transform:{document:name,fieldTransforms:[{fieldPath:'grantedAt',setToServerValue:'REQUEST_TIME'}]},currentDocument:{exists:false}}:{delete:name};
  const result=await request(':commit',{token:s.token,body:{writes:[op]}});
  if(!result.ok)throw Error('Cannot change editor access');
 }
 function decode(value,id){
  if(typeof value!=='string')throw Error('Invalid override');
  const items=value===''?[]:value.split(';').map(row=>{
   if(!/^\d{1,9},-?[1-3],(?:base|none|status|treasure|range|timing|gauge|form)$/.test(row))throw Error('Invalid override');
   const [r,e,key]=row.split(',');
   return {id:Number(r),edge:Number(e),key};
  });
  if(items.length>maxRows||new Set(items.map(x=>x.id)).size!==items.length||items.some(x=>!allowedId(x.id)||x.id===id))throw Error('Invalid override');
  return items;
 }
 async function readOverride(id){
  const response=await request(docPath(id));
  if(response.status===404)return null;
  if(!response.ok)throw Error('Cannot read matchup override');
  const d=await response.json();
  if(typeof d.updateTime!=='string')throw Error('Missing override version');
  return {version:d.updateTime,rows:decode(d.fields?.rows?.stringValue,id)};
 }
 const encode=rows=>rows.map(e=>[e.id,e.edge,e.key].join(',')).join(';');
 async function writeOverride(id,rows,version){
  const s=await globalThis.OPBRAccountAPI?.identity?.();
  if(!await canEditMatchups(s))throw Object.assign(Error('No matchup access'),{status:403});
  const name=database()+docPath(id);
  const currentDocument=version?{updateTime:version}:{exists:false};
  const op=rows===null?{delete:name,currentDocument}:{update:{name,fields:{rows:{stringValue:encode(rows)}}},currentDocument};
  const result=await request(':commit',{token:s.token,body:{writes:[op]}});
  if(!result.ok)throw Object.assign(Error('Cannot save matchup override'),{status:result.status});
  return (await result.json()).writeResults?.[0]?.updateTime;
 }
 function resolvedRows(rows,entry,link){
  const originals=new Map(matchupRows(entry,link).map(x=>[x.id,x]));
  return rows.map(({id,edge,key})=>({id,edge,ru:key==='base'?originals.get(id)?.ru:key==='none'?'':templates[key][0],
    en:key==='base'?originals.get(id)?.en:key==='none'?'':templates[key][1]}));
 }
 async function mountMatchups(root,id,entry,link){
  const slot=root?.querySelector('[data-matchup-editor-root]');
  if(!slot||!allowedId(id))return;
  const panel=slot.querySelector('[data-matchup-public]'),section=slot.closest('#matchups'),tab=root.querySelector('[data-section="matchups"]');
  function visibility(){
   const visible=Boolean(panel.innerHTML||slot.querySelector('details[data-owner-matchups]'));
   if(section)section.hidden=!visible;
   if(tab)tab.hidden=!visible;
  }
  visibility();
  const [outcome,canEdit]=await Promise.all([
   readOverride(id).then(value=>({value})).catch(()=>({failed:true})),
   Promise.resolve().then(()=>globalThis.OPBRAccountAPI?.identity?.()).then(canEditMatchups).catch(()=>false)
  ]);
  if(!slot.isConnected)return;
  let live=outcome.value||null;
  function paint(){
   panel.innerHTML=live?meta({...entry,matchups:resolvedRows(live.rows,entry,link),override:true},link,true):meta(entry,link);
   visibility();
  }
  paint();
  if(!canEdit)return;
  const editor=document.createElement('details');
  editor.dataset.ownerMatchups='';
  editor.className='box opbr-matchup-editor';
  editor.innerHTML='<summary>'+label('Редактировать контру и контрпики','Edit counters and counter picks')+'</summary><p class="meta">'+label('Правки применяются только к этой версии персонажа.','Changes apply only to this character version.')+'</p><div role="status" data-matchup-status></div>';
  slot.append(editor);
  visibility();
  const status=editor.querySelector('[data-matchup-status]');
  if(outcome.failed){
   status.textContent=lang('Не удалось проверить опубликованный список. Обновите страницу перед редактированием.','Could not check the published list. Reload before editing.');
   return;
  }
  const originals=matchupRows(entry,link);
  const defaultRows=()=>[...originals.filter(e=>e.edge>0).sort((a,b)=>b.edge-a.edge),...originals.filter(e=>e.edge<0).sort((a,b)=>a.edge-b.edge)].map(e=>({id:e.id,edge:e.edge,key:e.ru||e.en?'base':'none'}));
  let rows=(live?.rows||defaultRows()).map(e=>({...e})), busy=false;
  const body=document.createElement('div');
  editor.append(body);
  const characters=REAL_OPBR.characters.filter(x=>x.id!==id).map(c=>[c.id,OPBRLocale.name(c)+' · '+(OPBRLocale.version(c.version)||c.version)]).sort((a,b)=>a[1].localeCompare(b[1]));
  const charNames=new Map(characters);
  const listId='opbr-matchup-opponents-'+id;
  const shownKey=k=>label(...templates[k]);
  function render(){
   const side=(sign,title)=>'<fieldset><legend>'+title+'</legend>'+
    rows.map((e,i)=>({e,i})).filter(({e})=>Math.sign(e.edge)===sign).map(({e,i})=>'<div class="opbr-matchup-edit-row"><strong>'+esc(charNames.get(e.id)||('#'+e.id))+'</strong><label>'+label('Оценка','Advantage')+' <select data-edge="'+i+'">'+[1,2,3].map(n=>'<option value="'+n+'"'+(Math.abs(e.edge)===n?' selected':'')+'>'+label(edgeLabels[n*sign+3],edgeEn[n*sign+3])+'</option>').join('')+'</select></label><label>'+label('Приписка','Annotation')+' <select data-note="'+i+'">'+Object.keys(templates).filter(k=>k!=='base'||originals.some(x=>x.id===e.id&&(x.ru||x.en))).map(k=>'<option value="'+k+'"'+(e.key===k?' selected':'')+'>'+shownKey(k)+'</option>').join('')+'</select></label><div><button type="button" class="chip" data-up="'+i+'" aria-label="'+label('Выше','Move up')+'">↑</button> <button type="button" class="chip" data-down="'+i+'" aria-label="'+label('Ниже','Move down')+'">↓</button> <button type="button" class="chip" data-remove="'+i+'">'+label('Убрать','Remove')+'</button></div></div>').join('')+
    '<div class="opbr-matchup-add"><label>'+label('Версия соперника','Opponent version')+' <input type="search" list="'+listId+'" data-pick="'+sign+'" placeholder="'+label('Имя или ID','Name or ID')+'"></label> <button type="button" class="chip" data-add="'+sign+'">'+label('Добавить','Add')+'</button></div></fieldset>';
   body.innerHTML='<datalist id="'+listId+'">'+characters.map(([n,name])=>'<option value="'+esc(name+' (#'+n+')')+'"></option>').join('')+'</datalist>'+
    side(1,label('Контрит','Counters'))+side(-1,label('Его контрпики','Counter picks against this unit'))+
    (!rows.length?'<label><input type="checkbox" data-confirm-empty> '+label('Опубликовать пустые списки вместо списков из базы','Publish empty lists instead of defaults')+'</label>':'')+
    '<p class="opbr-matchup-edit-actions"><button type="button" class="btn" data-save-matchups>'+label('Опубликовать','Publish')+'</button> <button type="button" class="chip" data-discard-matchups>'+label('Отменить правки','Discard edits')+'</button>'+
    (live?' <button type="button" class="chip" data-restore-matchups>'+label('Вернуть списки из базы','Restore defaults')+'</button>':'')+'</p>';
  }
  render();
  body.addEventListener('change',event=>{
   const elm=event.target;
   if(busy||!elm.matches('select'))return;
   if(elm.dataset.edge!==undefined){const e=rows[Number(elm.dataset.edge)];e.edge=Math.sign(e.edge)*Number(elm.value);}
   if(elm.dataset.note!==undefined)rows[Number(elm.dataset.note)].key=elm.value;
  });
  body.addEventListener('click',async event=>{
   const b=event.target.closest('button');
   if(!b||busy)return;
   const d=b.dataset;
   status.textContent='';
   if(d.remove!==undefined){rows.splice(Number(d.remove),1);render();return;}
   if(d.up!==undefined||d.down!==undefined){
    const i=Number(d.up??d.down),direction=d.up!==undefined?-1:1;
    for(let j=i+direction;j>=0&&j<rows.length;j+=direction)if(Math.sign(rows[j].edge)===Math.sign(rows[i].edge)){[rows[i],rows[j]]=[rows[j],rows[i]];render();break;}
    return;
   }
   if(d.add!==undefined){
    const sign=Number(d.add),input=body.querySelector('[data-pick="'+sign+'"]'),value=input.value.trim();
    const opp=Number(value.match(/\(#(\d+)\)$/)?.[1]||(/^\d+$/.test(value)?value:NaN));
    if(!charNames.has(opp)||rows.some(e=>e.id===opp)||rows.length>=maxRows){
     status.textContent=rows.length>=maxRows?lang('Лимит: '+maxRows+' соперников.', 'Limit: '+maxRows+' opponents.'):lang('Выберите версию из списка; один соперник не может быть в двух списках.','Choose a version from the list; an opponent cannot be in both lists.');
     return;
    }
    const orig=originals.find(e=>e.id===opp);
    rows.push({id:opp,edge:sign,key:orig&&(orig.ru||orig.en)?'base':'none'});render();
    body.querySelector('[data-pick="'+sign+'"]').focus();return;
   }
   if(d.discardMatchups!==undefined){rows=(live?.rows||defaultRows()).map(e=>({...e}));render();return;}
   const restore=d.restoreMatchups!==undefined;
   if(d.saveMatchups===undefined&&!restore)return;
   if(restore&&!confirm(lang('Убрать опубликованные правки и вернуть списки из базы?','Remove published edits and restore the defaults?')))return;
   if(!restore&&!rows.length&&!body.querySelector('[data-confirm-empty]')?.checked){
    status.textContent=lang('Подтвердите публикацию пустых списков.','Confirm that you want to publish empty lists.');return;
   }
   if(rows.length>maxRows){status.textContent=lang('Лимит: '+maxRows+' соперников.','Limit: '+maxRows+' opponents.');return;}
   busy=true;
   body.querySelectorAll('button,select,input').forEach(x=>x.disabled=true);
   try{
    const version=await writeOverride(id,restore?null:rows,live?.version);
    live=restore?null:{rows:rows.map(e=>({...e})),version};
    if(restore)rows=defaultRows();
    paint();
    status.textContent=lang('Изменения опубликованы.','Changes published.');
   }catch(e){
    status.textContent=e.status===403?lang('Нет права редактировать матчапы. Обнови страницу.','You no longer have access to edit matchups. Reload the page.'):[409,412].includes(e.status)?lang('Список изменился в другой вкладке. Обновите страницу перед сохранением.','The list changed elsewhere. Reload before saving.'):lang('Не удалось сохранить. Правки остались в редакторе.','Could not publish. Your edits are still in the editor.');
   }finally{busy=false;render();}
  });
 }

 window.OPBRGuide={load,statsRows,builds,meta,matchupSlot,mountMatchups,matchupEditorStatus,setMatchupEditor};
})();