import {createHash} from 'node:crypto';
import fs from 'node:fs';
const get=async(name,file)=>file?JSON.parse(fs.readFileSync(file)):await fetch('https://www.pickmeup.pro/opbr/data/'+name+'.json').then(r=>r.json());
const hero=await get('characters',process.argv[2]), medals=await get('medals',process.argv[3]);
const sheet=JSON.parse(fs.readFileSync('data/characters.json')).characters;
const aliases={314:791,265:741,242:711,201:666,171:604,157:596,151:589,142:579,141:500,138:508,131:504,118:501,116:485,112:138,105:476,102:157,89:168,64:388,59:177,53:195,37:29,34:48};
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const updated=new Date().toISOString().slice(0,10),details={},extra=[];
for(const x of hero){
 if(x.chara_id>=405000000)continue;
 const a=x._resolved;
 const matches=sheet.filter(c=>norm(c.name)===norm(x.name)&&norm(c.version)===norm(x.nickname)||aliases[c.id]+400000000===x.chara_id);
 if(matches.length>1)throw Error(x.name);
 const id=matches[0]?.id||x.chara_id;
 if(details[id])throw Error('Duplicate '+id);
 if(!matches.length)extra.push({id,name:x.name,version:x.nickname,stars:x.base_rarity,category:'Не уточнено',role:a.role.name.replace('(s)',''),color:a.class.name.split(' ')[0],date:null,tags:[],source:'pick',updated});
 details[id]={gameId:x.chara_id,name:x.name,version:x.nickname,tags:a.tags.map(t=>t.name),boost:a.teamSkill?.name,skills:[a.skill1,a.skill2].map(s=>({id:s.skill_id,name:s.name,power:s._resolved?.levels?.map(l=>l.upperAttackHit?._derived?.skillPower??null)}))};
}
if(sheet.some(c=>!details[c.id]))throw Error('Missing match');
const traits={},profiles={};
for(const [id,c] of Object.entries(details)){
 const a=hero.find(x=>x.chara_id===c.gameId)._resolved;
 const groups=[0,1,2].map(n=>a.abilities['abillity'+n+'_id']);
 groups.push(a.potentialAbilities?.potential_ability_id1,a.potentialAbilities?.potential_ability_id2);
 const blocks=groups.map(group=>(group?.affects||[]).map(v=>v.detail?.trim()).filter(Boolean).map(text=>{
  const key=createHash('sha256').update(text).digest('hex').slice(0,16);
  if(traits[key]&&traits[key]!==text)throw Error('Trait collision');
  traits[key]=text;
  return key;
 }));
 profiles[id]={groups:blocks,skills:[a.skill1.detail,a.skill2.detail]};
}
const tags={},unique=new Map();
for(const m of medals){
 const a=m._resolved;
 const ids=a.tags.map(t=>{
 const id=t.medal_tag_id;
 const entry={name:t.name,pair:t.set2Ability.affects[0].detail,trio:t.set3Ability.affects[0].detail};
 if(tags[id]&&JSON.stringify(tags[id])!==JSON.stringify(entry))throw Error('Tag '+id);
 tags[id]=entry;
 return id;
 }).sort((a,b)=>a-b);
 const trait=a.ability.affects[0].detail;
 const key=JSON.stringify([m.name,ids,trait]);
 if(!unique.has(key))unique.set(key,{id:m.medal_id,name:m.name,tags:ids,trait,variants:[]});
 unique.get(key).variants.push(m.medal_id);
}
console.log(extra,unique.size,Object.keys(tags).length);
for(const [name,obj] of Object.entries({mechanics:{updated,traits,profiles},details:{updated,details,extra},medals:{updated,tags,items:[...unique.values()]}}))fs.writeFileSync('data/'+name+'.json',JSON.stringify(obj)+'\n');
