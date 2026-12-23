(() => {
 'use strict';
 const names=Object.freeze({common:'Common',rare:'Rare',epic:'Epic',legendary:'Legendary',arcane:'Arcane'});
 const overrides={
  avatar:Object.freeze({900000001:'arcane'}),
  frame:Object.freeze({'gunko-fire':'arcane','copper-glow':'rare','silver-glow':'epic','gold-glow':'legendary','obsidian-glow':'arcane'}),

  cover:Object.freeze({'gem-dressrosa-tyrant':'rare','gem-soul-king':'rare','new-year-festive-castle':'epic','blackbeard-hachinosu':'rare'}),
  effect:Object.freeze({'fx-halloween-pumpkins':'rare','fx-halloween-bats':'rare','fx-new-year-garlands':'rare','fx-new-year-ornaments':'rare'}),
  motion:Object.freeze({gunko:'arcane'}),
  backdrop:Object.freeze({'night-deck':'common','demonic-eyes':'arcane','copper-forge':'rare','silver-mist':'epic','gold-vault':'legendary','amethyst-prism':'arcane'})
 };
 const english=()=>globalThis.OPBRLang?.english===true;
 const msg=(ru,en)=>english()?en:ru;
 const knownKinds=new Set(['avatar','frame','cover','effect','motion','backdrop']);
 const rarity=(kind,id)=>{
  if(!knownKinds.has(kind)||kind==='backdrop'&&id==='off'||kind==='avatar'&&Number(id)===0)return '';
  const item=findItem(kind,id);
  return item?.rarity||(Object.hasOwn(overrides,kind)&&Object.hasOwn(overrides[kind],id)?overrides[kind][id]:'common');
 };
 const rank=(kind,id)=>{
  const value=rarity(kind,id);
  return globalThis.OPBRTokenCosmetics?.rank?.(value)??Object.keys(names).indexOf(value);
 };
 function attr(kind,id){return knownKinds.has(kind)?' data-rarity-item="'+(rarity(kind,id)||'neutral')+'"':''}
 const sourceAssets={halloween:'assets/shop/tokens/halloween.png','new-year':'assets/shop/tokens/new-year.png',pirates:'assets/shop/tokens/pirates.png',strawhat:'assets/shop/tokens/strawhat.png',blackbeard:'assets/shop/tokens/blackbeard.png',egghead:'assets/shop/tokens/egghead.png',gems:'assets/shop/gem.png',achievement:'assets/shop/achievement-cup.webp'};
 const esc=v=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const findItem=(kind,id)=>globalThis.OPBRTokenCosmetics?.items?.find(item=>kind==='frame'?item.kind==='avatar-frame'&&item.style===id&&item.id==='avatar-'+id:item.id===id&&item.kind===({cover:'photo',backdrop:'animated',effect:'effect'})[kind]);
 function sourceInfo(kind,id){
  if(kind==='avatar'&&Number(id)===900000001||kind==='frame'&&id==='gunko-fire')return {name:kind==='avatar'?msg('Гунко','Gunko'):msg('Бирюзовое пламя','Turquoise flame'),text:msg('Эксклюзивная награда временной гачи Гунко. Пока недоступна для получения.','Exclusive reward from the limited Gunko gacha. Not currently obtainable.')};
  const item=findItem(kind,id),source=item?.source||item?.currency,meta=globalThis.OPBRTokenCosmetics?.sources?.[source];
  if(!knownKinds.has(kind)||!meta||!Object.hasOwn(sourceAssets,source))return null;
  const name=msg(item.ru,item.en);
  if(source==='achievement')return {name,text:msg('Только за достижения','Only from achievements')};
  const route=source==='gems'?'#shop/gems':/^[a-z0-9-]+$/.test(source)?'#shop/tokens/'+source:'';
  return route?{name,text:msg(meta.ru,meta.en),href:route+'?item='+encodeURIComponent(item.id)}:null;
 }
 function badge(kind,id){
  const key=rarity(kind,id);if(!key)return '';
  const catalog=globalThis.OPBRTokenCosmetics;
  const item=findItem(kind,id);
  const source=item?.source||item?.currency,meta=catalog?.sources?.[source];
  const buyIcon=Object.hasOwn(sourceAssets,source)&&meta?.asset===sourceAssets[source]?
   '<img class="profile-rarity-source" src="'+meta.asset+'" alt="'+esc(msg(meta.ru,meta.en))+'" title="'+esc(msg(meta.ru,meta.en))+'" width="13" height="13">':'';
  return '<span class="profile-rarity-badge" data-rarity-color="'+key+'">'+names[key]+buyIcon+'</span>';
 }
 function toolbar(kind){
  if(!knownKinds.has(kind))return '';
  const choices=[['all',msg('Все','All')],...Object.entries(names)];
  return '<div class="profile-rarity-filter" data-rarity-filter="'+kind+'" data-rarity-current="all" data-no-l10n role="group" aria-label="'+msg('Фильтр по редкости','Filter by rarity')+'">'+choices.map(([key,label])=>'<button type="button" class="profile-rarity-button" data-rarity-choice="'+key+'" data-rarity-color="'+key+'" aria-pressed="'+(key==='all')+'">'+label+'</button>').join('')+'</div>'+(kind==='avatar'?'':'<p class="profile-rarity-empty" data-rarity-empty data-no-l10n role="status" hidden>'+msg('В этой категории пока ничего нет.','No items of this rarity yet.')+'</p>');
 }
 function bind(form,onAvatar,onHidden){
  form.addEventListener('click',e=>{
   const button=e.target.closest('[data-rarity-choice]');
   const bar=button?.closest('[data-rarity-filter]'),panel=bar?.closest('[data-editor-panel]');
   if(!panel||!form.contains(bar))return;
   const key=button.dataset.rarityChoice;
   bar.dataset.rarityCurrent=key;
   for(const other of bar.querySelectorAll('[data-rarity-choice]'))other.setAttribute('aria-pressed',String(button===other));
   if(bar.dataset.rarityFilter==='avatar'){onAvatar();return;}
   let visible=0;
   for(const item of panel.querySelectorAll('[data-rarity-item]')){
    item.hidden=key!=='all'&&item.dataset.rarityItem!==key;
    if(!item.hidden)visible++;
   }
   const empty=panel.querySelector('[data-rarity-empty]');
   if(empty)empty.hidden=visible!==0;
   onHidden();
  });
 }
 globalThis.OPBRProfileRarity=Object.freeze({rarity,rank,attr,badge,toolbar,bind,sourceInfo});
})();