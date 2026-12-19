(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const validArt=s=>/^(?:images|assets)\/[a-z0-9_.\/ -]+\.(?:webp|png|jpe?g|avif)$/i.test(s||'')&&!String(s).includes('..');
 function render(entry,profileLink) {
  const cards=Array.isArray(globalThis.REAL_OPBR?.characters)?globalThis.REAL_OPBR.characters:typeof REAL_OPBR==='object'?REAL_OPBR.characters:[];
  const units=new Map(cards.map(c=>[Number(c.id),c]));
  const clean=(entry?.support||[]).map(b=>{
   const ids=Array.isArray(b.ids)?b.ids:[];
   const roster=ids.length===10&&ids.every(id=>units.has(Number(id)))?ids.map(id=>units.get(Number(id))):[];
   const tags=(b.tags||[]).map(t=>typeof t==='string'?{name:t}:t).filter(t=>t?.name);
   return {...b,roster,tags};
  }).filter(b=>b.roster.length||b.tags.length);
  if(!clean.length)return '';
  const en=globalThis.OPBRLang?.english===true;
  const show=en?'Expand':'Развернуть',hide=en?'Collapse':'Свернуть';
  const count=en?clean.length+' '+(clean.length===1?'lineup':'lineups'):'Подборок: '+clean.length;
  return '<details class="opbr-support-disclosure"><summary><span class="opbr-support-disclosure-count">'+count+'</span><span class="opbr-support-disclosure-action"><span class="opbr-support-show">'+show+'</span><span class="opbr-support-hide">'+hide+'</span><i aria-hidden="true"></i></span></summary><div class="opbr-support-sets">'+clean.map((b,i)=>{
   const cardsMarkup=b.roster.length?'<ol class="opbr-support-lineup">'+b.roster.map((c,j)=>{
    const name=OPBRLocale.name(c),version=OPBRLocale.version(c.version)||c.version;
    const portrait=validArt(c.img)?'<img class="opbr-support-art" loading="lazy" decoding="async" alt="" src="'+esc(c.img)+'">':'<span class="opbr-support-empty" aria-hidden="true">'+esc(String(name).slice(0,2).toUpperCase())+'</span>';
    return '<li><a href="'+esc(profileLink(c.id))+'"><span class="opbr-support-number" aria-hidden="true">'+(j+1)+'</span>'+portrait+'<span class="opbr-support-copy"><strong>'+esc(name)+'</strong><small>'+esc(version)+'</small></span></a></li>';
   }).join('')+'</ol>':'';
   const tagsMarkup=b.tags.length?'<div class="opbr-support-meta"><h4>'+(b.roster.length?'Теги саппорта':'На какие теги собрать саппорт')+'</h4><ul>'+b.tags.map(t=>'<li><span>'+esc(t.name)+(t.level?' · ур. '+esc(t.level):'')+'</span>'+(t.effectRu?'<small>'+esc(t.effectRu)+'</small>':'')+'</li>').join('')+'</ul></div>':'';
   const title=String(b.title??'').trim()||(i===0?'Подборка саппорта':'Альтернативная подборка');
   return '<article class="box opbr-support-set"><h3>'+esc(title)+'</h3>'+cardsMarkup+tagsMarkup+'</article>';
  }).join('')+'</div></details>';
 }
 globalThis.OPBRSupportSection={render};
})();
