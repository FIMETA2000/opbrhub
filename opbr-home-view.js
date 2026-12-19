(() => {
 'use strict';
 function markup(glyph=()=>'',english=false){
  const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  const button=(to,label)=>'<a class="btn" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
  const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
  const img=(id,cls)=>'<img class="'+cls+'" src="assets/'+id+'.webp" alt="">';
  const out=html=>{
   if(!english)return html;
   for(const [ru,en] of [
    ['Фан-база One Piece Bounty Rush','One Piece Bounty Rush fan database'],['Всё для твоей команды','Everything for your team'],['Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.','Find a character variant, build your medal set, or create your tier list.'],['Найти персонажа','Find a character'],['Поддержать проект','Support the project'],
    ['Инструменты и новости','Tools and news'],['Конструктор медалей','Medal builder'],['Собери набор из трёх медалей и посмотри его бонусы.','Build a three-medal set and see its bonuses.'],['Собрать саппорт','Build support'],['Выбери до 10 персонажей и проверь эффекты саппорта.','Pick up to ten characters and check their support effects.'],['Тир-лист','Tier list'],['Расставь персонажей по рангам и сохрани результат в PNG.','Rank characters and export your list as PNG.'],['Новости игры','Game news'],['Анонсы разработчиков на русском.','Announcements from the developers.'],['Последнее обновление сайта','Latest site update'],['Последнее обновление','Latest update'],['Обновления OPBRBase','OPBRBase updates'],['Что изменилось','What changed']
   ])html=html.replaceAll(ru,esc(en));
   return html;
  };
  return out('<section class="hero home-hero"><div>'+intro('Фан-база One Piece Bounty Rush','Всё для твоей команды','Найди нужную версию персонажа, собери набор медалей или составь свой тир-лист.')+'<div class="row">'+button('catalog','Найти персонажа')+'<a class="btn alt support-cta" href="support.html">'+glyph('heart')+'Поддержать проект</a>'+'</div></div>'+img(351,'art')+'</section>'+

 '<div class="home-overview"><section class="home-dock" aria-labelledby="home-dock-title"><div class="home-dock-head"><h2 id="home-dock-title">Инструменты и новости</h2></div>'+
 '<div class="home-dock-grid">'+[['medals','Конструктор медалей','Собери набор из трёх медалей и посмотри его бонусы.'],['support','Собрать саппорт','Выбери до 10 персонажей и проверь эффекты саппорта.'],['tier','Тир-лист','Расставь персонажей по рангам и сохрани результат в PNG.'],['news','Новости игры','Анонсы разработчиков на русском.']].map(([id,title,desc])=>'<a class="home-tool" data-home-tool="'+id+'" href="#'+id+'"><span class="home-tool-mark">'+glyph(id)+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="home-tool-arrow">'+glyph('chevron')+'</span></a>').join('')+'</div></section><aside class="home-release" data-home-release aria-label="Последнее обновление сайта">'+
 '<div class="home-release-meta"><span class="eyebrow">Последнее обновление</span><time hidden></time></div><h2 data-home-release-title>Обновления OPBRBase</h2><p data-home-release-text></p><a class="home-release-link" href="#updates">Что изменилось '+glyph('chevron')+'</a></aside></div>');
 }
 globalThis.OPBRHomeView=Object.freeze({markup});
})();
