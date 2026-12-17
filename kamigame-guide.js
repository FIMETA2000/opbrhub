(() => {
 'use strict';
 const safePage = s => /^https:\/\/kamigame\.jp\/onepiece-bountyrush\/page\/\d+\.html$/.test(s||'') ? s : '';
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const get=(f,fallback)=>fetch(f).then(r=>r.ok?r.json():fallback).catch(()=>fallback);
 let guide, medals;
 const source=(s,caption='Kamigame')=>safePage(s)?'<a class="kamigame-source" href="'+esc(s)+'" target="_blank" rel="noopener">'+caption+' ↗</a>':'';
 async function getMedals(){
  return medals??=Promise.all([get('data/medals.json',{items:[]}),get('data/medal-colors.json',{}),get('data/medal-images.json',{})]).then(([m,colors,images])=>new Map(m.items.map(x=>[Number(x.id),{name:x.name,img:colors[x.id]||images[x.id]||''}])));
 }
 async function load(id){
  const data=await (guide??=get('data/kamigame-guides.json?v=2',{}));
  const entry=data[id];
  if(!entry)return {};
  return entry.sets?.length ? {...entry,medals:await getMedals()} : entry;
 }
 function stats(skill,extra){
  if(!extra)return '';
  const base=skill.stats||[], hasCD=base.some(s=>/^\s*(Cooldown\b|Перезарядка)/i.test(s)), hasPower=base.some(s=>/skill power|сила навыка|сила атаки/i.test(s));
  const values=[];
  if(!hasCD&&Number.isFinite(extra.cooldown))values.push(['Перезарядка: '+extra.cooldown+' сек.','Cooldown: '+extra.cooldown+' s']);
  if(Number.isFinite(extra.initialCooldown))values.push(['Стартовая перезарядка: '+extra.initialCooldown+' сек.','Initial cooldown: '+extra.initialCooldown+' s']);
  if(!hasCD&&Number.isFinite(extra.changedCooldown))values.push(['После смены формы: '+extra.changedCooldown+' сек.','After transforming: '+extra.changedCooldown+' s']);
  if(!hasCD&&extra.noIndependentCooldown)values.push(['Продолжение без своей перезарядки','Follow-up skill without a separate cooldown']);
  if(!hasPower&&Array.isArray(extra.powerStages))for(const s of extra.powerStages){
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
  if(!values.length)return source(extra.source,'Сверка: Kamigame');
  return '<aside class="kamigame-skill"><h4>Дополнительные характеристики</h4><ul class="stats-grid">'+values.map(([a,b])=>'<li>'+esc(a)+'<small lang="en">'+esc(b)+'</small></li>').join('')+'</ul>'+source(extra.source)+'</aside>';
 }
 function builds(entry){
  const sets=(entry.sets||[]).filter(s=>s.ids.length>=2&&s.ids.length<=3&&s.ids.every(id=>entry.medals?.has(id)));
  if(!sets.length)return '';
  return '<div class="kamigame-builds"><h3>Рекомендации Kamigame</h3>'+(entry.medalVariant?'<p class="meta">'+esc(entry.medalVariant)+'</p>':'')+'<div class="kamigame-build-grid">'+sets.map(s=>'<article class="box"><h4>'+esc(s.title)+'</h4><div class="profile-medals">'+s.ids.map(id=>{const m=entry.medals.get(id);return '<div>'+(m.img?'<img alt="" width="65" height="65" loading="lazy" src="'+esc(m.img)+'">':'')+'<span>'+esc(m.name)+'</span></div>'}).join('')+'</div><a class="btn alt" href="?set='+s.ids.join(',')+'#medals">Собрать комплект</a></article>').join('')+'</div>'+source(entry.medalSource)+'</div>';
 }
 const edgeLabels=['Очень трудно','Трудно','Небольшой минус','Ровный матчап','Небольшое преимущество','Выгодный матчап','Большое преимущество'];
 function opponent(row,link){
  const c=REAL_OPBR.characters.find(x=>x.id===row.id);
  return c?'<a href="'+link(c.id)+'">'+esc(OPBRLocale.name(c))+'<small>'+esc(OPBRLocale.version(c.version))+'</small></a>':row.name?'<strong>'+esc(row.name)+'</strong>':'';
 }
 function meta(entry,link){
  const facts=[['Оценка редакции',entry.score!=null?entry.score+'/10':''],['Мета-ранг',entry.metaGrade==='圏外'?'Вне рейтинга':entry.metaGrade],['Дуэли',entry.duelGrade==='圏外'?'Вне рейтинга':entry.duelGrade]].filter(x=>x[1]);
  const matchups=(entry.matchups||[]).map(e=>({...e,opponent:opponent(e,link)})).filter(e=>e.opponent&&Number.isInteger(e.edge)&&e.edge>=-3&&e.edge<=3);
  const notes=(entry.mechanicNotes||[]).map(e=>({...e,opponent:opponent(e,link)})).filter(e=>e.opponent&&e.ru);
  if(!facts.length&&!matchups.length&&!notes.length)return '';
  const row=(e,badge,tone)=>'<li data-edge="'+tone+'"><div><span class="kamigame-edge">'+badge+'</span><div class="kamigame-opponent">'+e.opponent+'</div></div>'+(e.ru?'<p>'+esc(e.ru)+'</p>':'')+(e.en?'<details class="original"><summary>English</summary><p lang="en">'+esc(e.en)+'</p></details>':'')+(e.opponentArticle?source(e.opponentArticle,'По обзору соперника'):'')+'</li>';
  return '<div class="box kamigame-meta"><p class="meta">Оценка редакции Kamigame, не официальный рейтинг игры.'+(entry.rosterUpdated?' Мета-ранг по списку от '+esc(entry.rosterUpdated)+'.':'')+(entry.sourceUpdated?' Разбор от '+esc(entry.sourceUpdated)+'.':'')+'</p>'+(facts.length?'<dl>'+facts.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+(matchups.length?'<h3>Матчапы</h3><ul class="kamigame-matchups">'+matchups.sort((a,b)=>b.edge-a.edge).map(e=>row(e,edgeLabels[e.edge+3],Math.sign(e.edge))).join('')+'</ul>':'')+(notes.length?'<h3>Ситуативные советы</h3><ul class="kamigame-matchups">'+notes.map(e=>row(e,e.kind==='risk'?'На что обратить внимание':'Что может помочь',e.kind==='risk'?-1:1)).join('')+'</ul>':'')+source(entry.ratingSource||entry.source,'Статья Kamigame')+(entry.rosterSource?' · '+source(entry.rosterSource,'Список рейтингов'):'')+'</div>';
 }
 window.OPBRGuide={load,stats,builds,meta,source};
})();