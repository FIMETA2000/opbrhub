import {medalTraits,effectGroups} from './medal-filters.js?v=2';
import {filterTagLabel,englishEffects} from './medal-filter-language.js?v=1';

const norm=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/\p{M}+/gu,'').replace(/[\p{P}\p{S}]+/gu,' ').replace(/\s+/g,' ').trim();
const matches=(text,words)=>words.every(w=>text.some(t=>w.length<3?t===w:t.startsWith(w)));
const words=s=>norm(s).split(' ').filter(Boolean);
const effectKeys=new Set(['cooldown','damage-up','damage-down','heal','capture','atk','def','crit','status-short','status-null','status-add','speed','dodge']);

export function build(data,owners,images,english,safeArt){
 const tagLabels=new Map(Object.entries(data.tags||{}).map(([id,t])=>[String(id),filterTagLabel(id,t.name,english?'en':'ru')]));
 const catalog=data.items.map(m=>{
  const people=(owners.medals?.[m.id]||[]).map(id=>owners.people?.[id]).filter(p=>p?.[0]&&p[0]!=='???');
  const name=m.name;
  const sub=[...new Set(people.map(p=>english?p[0]:p[1]||p[0]))].join(' · ');
  const source=images[m.id]||'';
  return {id:Number(m.id),name,sub,img:safeArt(source),nameWords:words(name),owners:people.map(p=>words(p.join(' '))),tags:(m.tags||[]).map(String),tagLabels,
   effects:medalTraits(m.trait).kinds,type:String(m.id).startsWith('3102')?'event':'character',variantIds:(m.variants||[]).map(String)};
 });
 return catalog;
}

export function options(catalog,english){
 const words=english?{type:'Type',tag:'Set tag',effect:'Effect',all:'All',char:'Character medals',event:'Event medals',reset:'Reset',label:'Medal filters',count:'Results'}:{type:'Тип',tag:'Тег набора',effect:'Эффект',all:'Все',char:'Медали персонажей',event:'Ивентовые медали',reset:'Сбросить',label:'Фильтры медалей',count:'Найдено'};
 const known=new Set(catalog.flatMap(m=>m.tags));
 const tags=[...(catalog[0]?.tagLabels||[])].filter(([id])=>known.has(id)).sort((a,b)=>a[1].localeCompare(b[1],english?'en':'ru'));
 const effects=effectGroups.filter(([id])=>effectKeys.has(id)&&catalog.some(m=>m.effects.has(id))).map(([id,ru])=>[id,english?(englishEffects[id]||ru):ru]);
 return {words,tags,effects};
}

export function search(catalog,query,{type='',effect='',tag=''}={}){
 const needle=words(query);
 const rows=[];
 for(const m of catalog){
  if(type&&m.type!==type||effect&&!m.effects.has(effect)||tag&&!m.tags.includes(tag))continue;
  if(!needle.length){rows.push([m,0]);continue;}
  const name=matches(m.nameWords,needle),owner=m.owners.some(p=>matches(p,needle)),id=needle.length===1&&[String(m.id),...m.variantIds].includes(needle[0]);
  if(name||owner||id)rows.push([m,id?0:name?1:2]);
 }
 if(needle.length)rows.sort((a,b)=>a[1]-b[1]);
 return rows.map(([medal])=>medal);
}
