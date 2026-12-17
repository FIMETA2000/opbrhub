import {roster,read} from './database.js';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const id=Number(new URLSearchParams(location.search).get('id'));
const names={Attacker:'Атакер',Runner:'Раннер',Defender:'Дефендер',Dark:'Тёмный',Light:'Светлый',Red:'Красный',Blue:'Синий',Green:'Зелёный'};
const label=s=>s.split('-').map(k=>names[k]||esc(k)).join(' / ');
const pic=(src,cls='')=>src?'<img class="'+cls+'" alt="" src="'+esc(src)+'">':'';
const icon=k=>'<i class="fa-solid fa-'+k+'"></i> ';
const p=s=>'<p>'+esc(s)+'</p>';
async function start(){
 const [[{characters:all},guides,{profiles,traits}],art,medals,ru]=await Promise.all([roster(),read('art'),read('medal-images'),read('translations')]);
 const c=all.find(x=>x.id===id),g=guides[id]||{},profile=profiles[id],a=art[id]||{},tr=ru[id]||{};
 if(g.guide){location.replace(g.guide);return}
 if(!c)throw Error('Версия не найдена');
 document.title=c.name+' — '+c.version+' · OPBRBase';$('#crumb').textContent=c.name;
 const role=label(c.role),color=label(c.color),cat=c.category==='Extreme'?'EX':c.category.includes('Bounty Festival')?'BF':esc(c.category);
 const faction=c.tags.find(t=>/Pirates|Navy|Marines|Army|Elders|World Government|Cipher Pol|Seraphim|Germa/.test(t))||c.tags.find(t=>!t.endsWith('(s)'))||'—';
 const date=c.date?c.date.split('-').reverse().join('.'):c.source==='sheet'?'Старт игры':'Уточняется';
 const fields=[['calendar-days','Дата релиза',date],['star','Редкость',cat+' · '+c.stars+'★'],['hand-fist','Тип',role],['circle','Цвет',color],['skull-crossbones','Тег',faction]];
 const details=fields.map(([ic,k,v])=>'<div><span>'+icon(ic)+k+'</span><b>'+esc(v)+'</b></div>').join('');
 const badges=[cat,color,role,esc(faction)].map((v,i)=>'<span>'+icon(['star','circle','hand-fist','skull-crossbones'][i])+v+'</span>').join('');
 const menu=[['#about','user','О персонаже'],['#medals','medal','Медали'],['#related','users','Связанные персонажи'],['support.html','heart','Поддержать проект']].map(([url,ic,title])=>'<a href="'+url+'">'+icon(ic)+title+'</a>').join('');
 const skills=c.skills.map((s,i)=>'<section tabindex="0" role="button" class="skill-card" onclick="openModal(\'s'+i+'\')">'+pic(a['skill'+(i+1)],'skill-icon')+'<div><h2>Skill '+(i+1)+'</h2><h3>'+esc(s.name)+'</h3></div></section>').join('');
 const modals=c.skills.map((s,i)=>'<div class="modal" id="s'+i+'" onclick="closeModalOutside(event,this.id)"><div class="modal-content"><button class="modal-close" aria-label="Закрыть" onclick="closeModal(\'s'+i+'\')">×</button><h2>'+esc(s.name)+'</h2><div class="modal-section"><h4>English</h4>'+p(profile.skills[i])+(tr.skills?'<h4>Русский</h4>'+p(tr.skills[i]):'')+'</div>'+(s.power?.some(n=>n!=null)?'<div class="modal-section"><h4>Сила попадания по уровням</h4>'+s.power.map((v,j)=>'<div class="stat-item">Lv.'+(j+1)+' · '+esc(v??'—')+'</div>').join('')+'</div>':'')+'</div></div>').join('');
 const groups=[...profile.groups.slice(0,3),profile.groups.slice(3).flat()];
 const blocks=groups.map((keys,i)=>{
 if(!keys.length)return '';
 const lines=keys.map((k,j)=>p((i===3?'Boost '+(j+1)+' · ':'')+traits[k])).join('');
 const russian=tr.groups?.[i]?.map(p).join('')||'<p>Перевод пока не добавлен.</p>';
 return '<section class="trait-card"><h3 tabindex="0" role="button" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',this.parentNode.classList.toggle(\'open\'))">'+icon('plus')+['Character Traits','Trait 1','Trait 2','Boost Trait'][i]+'</h3><div class="skill-content trait-columns"><div lang="en"><h4>English</h4>'+lines+'</div><div><h4>Русский</h4>'+russian+'</div></div></section>';
 }).join('');
 const attack=c.role.startsWith('Attacker');
 const set=attack?[310100061,310100082,310100148]:[310100100,310200132,310200210];
 const items=set.map(n=>'<div class="medal-item">'+pic(medals[n])+p(medals[n].split('/').pop().replace(' Medal.png',''))+'</div>').join('');
 const score=x=>100*(x.name===c.name)+x.tags.filter(t=>c.tags.includes(t)&&!t.endsWith('(s)')).length;
 const related=all.filter(x=>x.id!==id&&score(x)>0).sort((x,y)=>score(y)-score(x)).slice(0,3).map(x=>'<a class="related-card" href="'+(guides[x.id]?.guide||'profile.html?id='+x.id)+'">'+pic(guides[x.id]?.img||art[x.id]?.art,'related-image')+'<div>'+esc(x.name)+'<br> [ '+esc(x.version)+' ]</div></a>').join('');
 $('#page').innerHTML='<section class="hero"><div class="character-art-frame rarity-'+(cat==='EX'?'ex':'bf')+'">'+pic(g.img?.startsWith('data:')?g.img:a.art||g.img)+'</div><div><p class="title-name">'+esc(c.version)+'</p><h1>'+esc(c.name)+'</h1><h2>'+esc(g.ru||'')+'</h2><div class="badges">'+badges+'</div>'+p(tr.bio||c.tags.join(' · '))+'<div class="details-card">'+details+'</div><p><a href="catalog.html?id='+id+'&info=1">Теги, избранное и сравнение →</a></p></div></section>'+
 '<div class="character-layout"><aside class="side-menu">'+menu+'</aside><main class="character-content"><section id="about" class="info-card"><h2>О персонаже</h2>'+(c.stats?p(c.stats):'')+'<h3>Навыки</h3><div class="skills-grid">'+skills+'</div><h3>Трейты</h3>'+blocks+'</section>'+
 '<section id="medals" class="info-card"><h2>Медали</h2><div class="trait-card"><h3>🏅 Вариант набора по классу</h3><div class="medal-set">'+items+'</div><div class="medal-info">'+p(attack?'Три Луффи. Первый и третий трейты повышают урон в зоне вражеского сокровища. Второй даёт бонус, если рядом с зоной нет союзников.':'Два Кайдо и Wildfire. Первые две медали сокращают перезарядку первого навыка при получении атак, третья — после нокаута врага.')+'<a href="medals.html?set='+set.join(',')+'">Проверить бонусы в конструкторе →</a></div></div></section>'+
 '<section id="related" class="info-card"><h2>Связанные персонажи</h2><div class="related-grid">'+related+'</div></section></main></div><a class="back" href="catalog.html">← К персонажам</a>'+modals;
 document.addEventListener('keydown',e=>{
 if(e.key==='Escape')document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'));
 if(['Enter',' '].includes(e.key)&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}
 });
}
start().catch(e=>{console.error(e);$('#page').innerHTML='Не удалось открыть профиль. <a href="catalog.html">К каталогу</a>'});
