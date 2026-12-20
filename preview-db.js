const cache=new Map();
export function read(name){
 if(!cache.has(name))cache.set(name,fetch('data/'+name+'.json'+(name==='medal-images'?'?v=2':'')).then(r=>{if(!r.ok)throw Error('Не удалось загрузить '+name);return r.json()}).catch(e=>{cache.delete(name);throw e}));
 return cache.get(name);
}
export {medalData} from './database.js';
export async function roster(){
 const all=REAL_OPBR.characters;
 const guides=Object.fromEntries(all.filter(c=>c.img).map(c=>[c.id,{img:c.img,aliases:c.aliases}]));
 return [{characters:all},guides];
}
