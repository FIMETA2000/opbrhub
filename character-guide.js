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
    seen.set(id,{id,card,edge:previous&&Math.abs(previous.edge)<Math.abs(e.edge)?previous.edge:e.edge,ru:e.ru});
   else if(Math.abs(previous.edge)>Math.abs(e.edge))previous.edge=e.edge;
  }
  return [...seen.values()].filter(Boolean);
 }
 function markupMatchupRow(e){
  return '<li class="opbr-matchup-item">'+e.card+'<span class="opbr-matchup-edge">'+edgeLabels[e.edge+3]+'</span>'+(typeof e.ru==='string'&&e.ru.trim()?'<p>'+esc(e.ru)+'</p>':'')+'</li>';
 }
 function markupMatchupSide(title,rows,sign,group){
  return '<details class="opbr-matchup-side '+sign+'" name="'+group+'"><summary><span class="opbr-matchup-title">'+title+'</span><span class="opbr-matchup-count" aria-label="Записей: '+rows.length+'">'+rows.length+'</span><span class="opbr-matchup-chevron" aria-hidden="true"></span></summary>'+
   (rows.length?'<ul class="opbr-matchup-list">'+rows.map(markupMatchupRow).join('')+'</ul>':'<p class="opbr-matchup-empty">Подтверждённых соперников в этом списке пока нет.</p>')+'</details>';
 }
 function meta(entry,link){
  const facts=[['Справочная оценка',entry.score!=null?entry.score+'/10':''],['Мета-ранг',entry.metaGrade==='圏外'?'Вне рейтинга':entry.metaGrade],['Дуэли',entry.duelGrade==='圏外'?'Вне рейтинга':entry.duelGrade]].filter(x=>x[1]);
  const matches=matchupRows(entry,link);
  const wins=matches.filter(e=>e.edge>0).sort((a,b)=>b.edge-a.edge);
  const losses=matches.filter(e=>e.edge<0).sort((a,b)=>a.edge-b.edge);
  const notes=matches.length?[]:(Array.isArray(entry.mechanicNotes)?entry.mechanicNotes:[]).filter(e=>e&&typeof e.ru==='string'&&e.ru.trim()).map(e=>({card:matchupOpponent(e,link),ru:e.ru})).filter(e=>e.card);
  if(!facts.length&&!matches.length&&!notes.length)return '';
  const key='opbr-matchup-group-'+(++matchupGroup);
  const summary=facts.length?'<p class="meta">Оценки даны для справки и не являются официальным рейтингом игры.'+(entry.rosterUpdated?' Мета-ранг на '+esc(entry.rosterUpdated)+'.':'')+'</p><dl>'+facts.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'';
  const panels='<h3>Матчапы</h3><p class="meta opbr-matchup-intro">Откройте список, чтобы посмотреть конкретные версии противников.</p><div class="opbr-matchup-board">'+markupMatchupSide('Контрит',wins,'is-positive',key)+markupMatchupSide('Его контрпики',losses,'is-negative',key)+'</div>';
  const situations=notes.length?'<details class="opbr-matchup-notes"><summary>Ситуативные советы</summary><p class="meta">Эти ситуации не определяют исход матчапа.</p><ul class="opbr-matchup-list">'+notes.map(e=>'<li class="opbr-matchup-item">'+e.card+'<p>'+esc(e.ru)+'</p></li>').join('')+'</ul></details>':'';
  return '<div class="box guide-meta opbr-matchup-meta">'+summary+panels+situations+'</div>';
 }

 window.OPBRGuide={load,statsRows,builds,meta};
})();