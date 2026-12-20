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
 function matchupPortrait(c,label){
  const art=/^(?:images|assets)\/[a-z0-9_.\/-]+\.(?:webp|png|jpe?g|avif)$/i.test(c.img||'')&&!String(c.img).includes('..')?c.img:'';
  return art?'<img class="opbr-matchup-art" loading="lazy" decoding="async" width="56" height="56" alt="" src="'+esc(art)+'">':'<span class="opbr-matchup-art opbr-matchup-initial" aria-hidden="true">'+esc(String(label).slice(0,2).toUpperCase())+'</span>';
 }
 function matchupOpponent(row,link){
  const id=Number(row?.id);
  if(!Number.isSafeInteger(id)||id<=0)return '';
  const c=REAL_OPBR.characters.find(x=>x.id===id);
  if(!c)return '';
  const label=OPBRLocale.name(c);
  const fullVersion=OPBRLocale.version(c.version)||c.version;
  const icon=matchupPortrait(c,label);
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
 const maxNote=240;
 function packNote(s){
  return btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 }
 function unpackNotes(raw,rows){
  if(typeof raw!=='string'||raw.length>29500)return;
  const known=new Map(rows.map(e=>[e.id,e]));
  for(const part of raw.split(';').slice(0,maxRows)){
   const m=/^([1-9]\d{0,8}),([A-Za-z0-9_-]{1,960})$/.exec(part),row=m&&known.get(Number(m[1]));
   if(!row||row.note!==undefined)continue;
   try{
    const bytes=Uint8Array.from(atob(m[2].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    const note=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
    if(note&&note.length<=maxNote)row.note=note;
   }catch{}
  }
 }
 async function readOverride(id){
  const response=await request(docPath(id));
  if(response.status===404)return null;
  if(!response.ok)throw Error('Cannot read matchup override');
  const d=await response.json();
  if(typeof d.updateTime!=='string')throw Error('Missing override version');
  const rows=decode(d.fields?.rows?.stringValue,id);
  unpackNotes(d.fields?.notes?.stringValue,rows);
  return {version:d.updateTime,rows};
 }
 const encode=rows=>rows.map(e=>[e.id,e.edge,e.key].join(',')).join(';');
 async function writeOverride(id,rows,version){
  const s=await globalThis.OPBRAccountAPI?.identity?.();
  if(!await canEditMatchups(s))throw Object.assign(Error('No matchup access'),{status:403});
  const name=database()+docPath(id);
  const currentDocument=version?{updateTime:version}:{exists:false};
  const fields=rows===null?null:{rows:{stringValue:encode(rows)}};
  const notes=rows?.filter(e=>e.note).map(e=>e.id+','+packNote(e.note)).join(';');
  if(notes)fields.notes={stringValue:notes};
  const op=rows===null?{delete:name,currentDocument}:{update:{name,fields},currentDocument};
  const result=await request(':commit',{token:s.token,body:{writes:[op]}});
  if(!result.ok)throw Object.assign(Error('Cannot save matchup override'),{status:result.status});
  return (await result.json()).writeResults?.[0]?.updateTime;
 }
 function resolvedRows(rows,entry,link){
  const originals=new Map(matchupRows(entry,link).map(x=>[x.id,x]));
  return rows.map(({id,edge,key,note})=>note!==undefined?{id,edge,ru:note,en:note}:({id,edge,ru:key==='base'?originals.get(id)?.ru:key==='none'?'':templates[key][0],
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
  slot.prepend(editor);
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

  const characters=REAL_OPBR.characters.filter(x=>allowedId(x.id)&&x.id!==id).map(c=>{
   const name=OPBRLocale.name(c),version=OPBRLocale.version(c.version)||c.version||'';
   const search=[name,version,c.name,c.version,'#'+c.id].join(' ').toLocaleLowerCase().replaceAll('ё','е');
   const portrait=matchupPortrait(c,name);
   return {id:c.id,name,version,search,portrait};
  }).sort((a,b)=>a.name.localeCompare(b.name)||a.version.localeCompare(b.version));
  const byId=new Map(characters.map(c=>[c.id,c]));
  const originalsById=new Map(originals.map(e=>[e.id,e]));
  const originalNote=e=>{
   if(e.note!==undefined)return e.note;
   if(e.key==='base'){const o=originalsById.get(e.id);return lang(o?.ru,o?.en||o?.ru)||'';}
   return e.key==='none'?'':lang(...templates[e.key]);
  };
  const sideName=sign=>sign===1?label('Контра','Counters'):label('Кого брать против него','Counter picks against this unit');
  const quick=document.createElement('button');
  quick.type='button';
  quick.className='opbr-matchup-quick';
  quick.textContent=lang('✎ Редактировать матчапы','✎ Edit matchups');
  if(tab){
   if(tab.nextElementSibling?.classList.contains('opbr-matchup-quick'))tab.nextElementSibling.remove();
   tab.insertAdjacentElement('afterend',quick);
  }
  quick.addEventListener('click',()=>{tab?.click();editor.open=true;editor.scrollIntoView({block:'start'});editor.querySelector('summary').focus({preventScroll:true});});
  const picker=document.createElement('dialog');
  picker.className='opbr-matchup-picker';
  picker.setAttribute('aria-labelledby','opbr-matchup-pick-title-'+id);
  picker.innerHTML='<div class="opbr-matchup-pick-head"><h3 id="opbr-matchup-pick-title-'+id+'">'+label('Выбор персонажа','Choose a character')+'</h3><button type="button" class="chip" data-close-picker>'+label('Закрыть','Close')+'</button></div><p data-pick-side></p><label class="opbr-matchup-search">'+label('Поиск по имени или версии','Search by name or version')+'<input type="search" data-picker-search autocomplete="off" placeholder="'+label('Например, Луффи','For example, Luffy')+'"></label><div class="opbr-matchup-pick-grid" data-pick-grid></div>';
  editor.append(picker);
  const search=picker.querySelector('[data-picker-search]'),grid=picker.querySelector('[data-pick-grid]');
  let pickSign=1,selectedToFocus=0,visibleCount=48;
  function paintPicker(){
   const used=new Set(rows.map(e=>e.id)),words=search.value.trim().toLocaleLowerCase().replaceAll('ё','е').split(/\s+/).filter(Boolean);
   const hits=characters.filter(c=>!used.has(c.id)&&words.every(w=>c.search.includes(w)));
   grid.innerHTML=hits.slice(0,visibleCount).map(c=>'<button type="button" class="opbr-matchup-pick-card" data-opponent="'+c.id+'">'+c.portrait+'<strong>'+esc(c.name)+'</strong><small>'+esc(c.version)+'</small></button>').join('')+
    (hits.length>visibleCount?'<button type="button" class="chip" data-more-picker>'+label('Показать ещё','Show more')+'</button>':hits.length?'':'<p>'+label('Никого не нашли. Попробуй другое имя.','No matches. Try another name.')+'</p>');
  }
  function openPicker(sign){
   if(rows.length>=maxRows){status.textContent=lang('Не больше '+maxRows+' соперников.','Limit: '+maxRows+' opponents.');return;}
   pickSign=sign;selectedToFocus=0;visibleCount=48;search.value='';
   picker.querySelector('[data-pick-side]').innerHTML=sideName(sign);
   paintPicker();picker.showModal();if(!matchMedia('(pointer: coarse)').matches)search.focus();
  }
  search.addEventListener('input',()=>{visibleCount=48;paintPicker();grid.scrollTop=0;});
  picker.addEventListener('click',event=>{
   const b=event.target.closest('button');
   if(!b)return;
   if(b.hasAttribute('data-close-picker')){picker.close();return;}
   if(b.hasAttribute('data-more-picker')){
    const start=visibleCount;visibleCount+=48;paintPicker();grid.querySelectorAll('[data-opponent]')[start]?.focus();return;
   }
   const opp=Number(b.dataset.opponent);
   if(!byId.has(opp)||rows.length>=maxRows||rows.some(e=>e.id===opp))return;
   const orig=originalsById.get(opp);
   rows.push({id:opp,edge:pickSign,key:orig&&(orig.ru||orig.en)?'base':'none'});
   selectedToFocus=opp;picker.close();render();
   body.querySelector('[data-note-id="'+opp+'"]')?.focus();
  });
  picker.addEventListener('close',()=>{
   if(!selectedToFocus)body.querySelector('[data-open-picker="'+pickSign+'"]')?.focus();
   selectedToFocus=0;
  });
  function render(){
   const side=sign=>{
    const entries=rows.map((e,i)=>({e,i})).filter(({e})=>Math.sign(e.edge)===sign);
    return '<fieldset><legend>'+sideName(sign)+' <small>('+entries.length+')</small></legend>'+
     '<button type="button" class="btn opbr-matchup-choose" data-open-picker="'+sign+'">'+label('+ Выбор персонажа','+ Choose a character')+'</button>'+
     (entries.length?'':'<p class="meta">'+label('Список пока пуст.','No characters yet.')+'</p>')+
     entries.map(({e,i},pos)=>{
      const c=byId.get(e.id);
      return '<div class="opbr-matchup-edit-row"><div class="opbr-matchup-edit-identity">'+(c?.portrait||'')+'<div><strong>'+esc(c?.name||('#'+e.id))+'</strong><small>'+esc(c?.version||'')+'</small></div></div>'+
       '<label>'+label('Оценка','Advantage')+' <select data-edge="'+i+'">'+[1,2,3].map(n=>'<option value="'+n+'"'+(Math.abs(e.edge)===n?' selected':'')+'>'+label(edgeLabels[n*sign+3],edgeEn[n*sign+3])+'</option>').join('')+'</select></label>'+
       '<label class="opbr-matchup-edit-note">'+label('Приписка (необязательно)','Note (optional)')+'<textarea rows="2" maxlength="'+maxNote+'" data-note="'+i+'" data-note-id="'+e.id+'" placeholder="'+label('Почему этот матчап работает?','Why does this matchup work?')+'">'+esc(originalNote(e))+'</textarea></label>'+
       '<div class="opbr-matchup-row-actions"><button type="button" class="chip" data-up="'+i+'" aria-label="'+label('Выше','Move up')+'" '+(pos===0?'disabled':'')+'>↑</button> <button type="button" class="chip" data-down="'+i+'" aria-label="'+label('Ниже','Move down')+'" '+(pos===entries.length-1?'disabled':'')+'>↓</button> <button type="button" class="chip" data-remove="'+i+'">'+label('Убрать','Remove')+'</button></div></div>';
     }).join('')+'</fieldset>';
   };
   body.innerHTML='<div class="opbr-matchup-edit-sides">'+side(1)+side(-1)+'</div>'+
    (!rows.length?'<label><input type="checkbox" data-confirm-empty> '+label('Опубликовать пустые списки вместо списков по базе','Publish empty lists instead of defaults')+'</label>':'')+
    '<p class="opbr-matchup-edit-actions"><button type="button" class="btn" data-save-matchups>'+label('Сохранить изменения','Save changes')+'</button> <button type="button" class="chip" data-discard-matchups>'+label('Отменить правки','Discard edits')+'</button>'+
    (live?' <button type="button" class="chip" data-restore-matchups>'+label('Вернуть списки по базе','Restore defaults')+'</button>':'')+'</p>';
  }
  render();
  body.addEventListener('input',event=>{
   const elm=event.target;
   if(busy||!elm.matches('textarea[data-note]'))return;
   const e=rows[Number(elm.dataset.note)];
   if(!e)return;
   const note=elm.value.trim().slice(0,maxNote);
   e.key='none';
   if(note)e.note=note;else delete e.note;
  });
  body.addEventListener('change',event=>{
   const elm=event.target;
   if(busy||!elm.matches('select[data-edge]'))return;
   const e=rows[Number(elm.dataset.edge)];
   if(e)e.edge=Math.sign(e.edge)*Number(elm.value);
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
   if(d.openPicker!==undefined){openPicker(Number(d.openPicker));return;}
   if(d.discardMatchups!==undefined){rows=(live?.rows||defaultRows()).map(e=>({...e}));render();return;}
   const restore=d.restoreMatchups!==undefined;
   if(d.saveMatchups===undefined&&!restore)return;
   if(restore&&!confirm(lang('Убрать опубликованные правки и вернуть списки из базы?','Remove published edits and restore the defaults?')))return;
   if(!restore&&!rows.length&&!body.querySelector('[data-confirm-empty]')?.checked){
    status.textContent=lang('Подтвердите публикацию пустых списков.','Confirm that you want to publish empty lists.');return;
   }
   if(rows.length>maxRows){status.textContent=lang('Лимит: '+maxRows+' соперников.','Limit: '+maxRows+' opponents.');return;}
   busy=true;
   body.querySelectorAll('button,select,input,textarea').forEach(x=>x.disabled=true);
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