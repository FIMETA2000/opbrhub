(() => {
 'use strict';
 const tips = Object.freeze({
  home: ['Разные версии одного героя могут играть по-разному. В каталоге можно найти нужную по имени и версии.', 'Versions of the same character can play very differently. Search the catalogue by name and version.', '#catalog', 'Открыть персонажей', 'Browse characters'],
  catalog: ['Смотри не только на цвет и класс. Навыки и трейты подскажут, что герой умеет делать у флага.', 'Colour and class are only the start. Skills and traits show what a character can do around a flag.', '#glossary', 'Открыть словарь', 'Open glossary'],
  profile: ['Stagger — пошатывание, Knockback — отбрасывание. В трейтах сопротивление одному не означает сопротивления другому.', 'Stagger interrupts you; Knockback moves you. Resistance to one does not imply resistance to the other.', '#glossary', 'Открыть словарь', 'Open glossary'],
  medals: ['Добавь три медали в конструктор и сверяй общие теги. Названия могут выглядеть похоже, а бонусы отличаться.', 'Add three medals to the builder and compare their shared tags. Similar names can hide different bonuses.'],
  support: ['В конструкторе до десяти слотов. Уровни персонажей с одним тегом складываются и открывают пороги этого тега.', 'The builder has ten slots. Levels of characters with a shared tag add up to unlock its bonuses.'],
  glossary: ['Словарь ищет и по сокращениям. Например, набери «CD» или «CRIT».', 'The glossary also understands abbreviations. Try “CD” or “CRIT”.'],
  shop: ['Хочешь найти токен? На карточках подходящих персонажей есть черепок. Он означает, что здесь можно попытать удачу.', 'Looking for a token? A skull on a character page marks a chance to find one.', '#catalog', 'К персонажам', 'Browse characters'],
  tier: ['Перед скачиванием тир-листа проверь предпросмотр: так видно, все ли персонажи и ранги поместились.', 'Preview your tier list before downloading to check that every character and rank fits.']
 });
 const make = (name, cls) => Object.assign(document.createElement(name), {className: cls});
 const mount = () => {
  if (document.querySelector('.opbr-tanap-tip')) return;
  const dock = make('aside','opbr-tanap-tip');
  dock.setAttribute('aria-label','TanaP');
  dock.setAttribute('data-no-l10n','');
  const toggle = make('button','opbr-tanap-toggle');
  toggle.type = 'button'; toggle.setAttribute('aria-controls','opbr-tanap-panel');
  const panel = make('div','opbr-tanap-panel'); panel.id='opbr-tanap-panel';
  const title = make('strong','opbr-tanap-title');
  const note = make('p','opbr-tanap-note');
  const link = make('a','opbr-tanap-link');
  panel.append(title,note,link); dock.append(toggle,panel);
  const open = value => {
   panel.hidden=!value;
   toggle.setAttribute('aria-expanded',String(value));
  };
  const refresh = () => {
   const slug=(location.hash.slice(1)||'home').split(/[/?]/)[0];
   const row=tips[slug==='akainu'?'profile':slug];
   dock.hidden=!Array.isArray(row);
   open(false);
   if(dock.hidden)return;
   const en=globalThis.OPBRLang?.english===true;
   toggle.textContent=en?'?  Tip':'?  Подсказка';
   title.textContent=en?'TanaP’s tip':'Совет от TanaP';
   note.textContent=row[en?1:0];
   link.hidden=!row[2];
   if(row[2]){link.href=row[2];link.textContent=row[en?4:3];}
   else {link.removeAttribute('href');link.textContent='';}
  };
  toggle.addEventListener('click',()=>open(panel.hidden));
  link.addEventListener('click',()=>open(false));
  dock.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&!panel.hidden){event.stopPropagation();open(false);toggle.focus();}
  });
  document.addEventListener('pointerdown',event=>{if(!dock.contains(event.target))open(false);});
  window.addEventListener('hashchange',refresh);
  document.body.append(dock); refresh();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
})();
