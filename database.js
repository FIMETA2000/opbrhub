export const read=async name=>{
 const r=await fetch('data/'+name+'.json');
 if(!r.ok)throw Error(r.status);
 return r.json();
};
export async function roster(){
 const [{characters,sources},guides,{details,extra},mechanics,edits]=await Promise.all(['characters','guides','details','mechanics','edits'].map(read));
 characters.push(...extra);
 for(const c of characters)Object.assign(c,details[c.id]);
 for(const row of edits.characters){
  const {id,ru,art,groups,descriptions,skills,...fields}=row;
  let c=characters.find(v=>v.id===id);
  if(!c){c={id,source:'editor'};characters.push(c)}
  Object.assign(c,fields,{skills:skills.map((name,i)=>({...c.skills?.[i],name}))});
  const g=guides[id]??={};
  g.ru=ru;
  if(art)g.img=art;
  mechanics.profiles[id]={skills:descriptions,groups:groups.map((lines,i)=>lines.map((line,j)=>{
   const key='local-'+id+'-'+i+'-'+j;
   mechanics.traits[key]=line;
   return key;
  }))};
 }
 for(const c of characters)if(/^\[.+\]$/.test(c.name)){
  const words=c.version.split(' ');
  c.name=words.pop()+' '+c.name;c.version=words.join(' ');
 }
 return [{characters,sources},guides,mechanics,edits];
}
export async function medalData(){
 const [db,edits]=await Promise.all([read('medals'),read('edits')]);
 for(const m of edits.medals){
  const item=db.items.find(v=>v.id===m.id);
  if(item)Object.assign(item,m);else db.items.push({...m,variants:[m.id]});
 }
 return db;
}
