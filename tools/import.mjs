import fs from 'node:fs';
import {parse} from 'csv-parse/sync';
const source='https://docs.google.com/spreadsheets/d/1kVZgROomdPGJnmApJBTCzBKDuwW1hlyruldRkuZXe5o/';
const file='data/characters.json';
const prior=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).characters:[];
const csv=process.argv[2]?fs.readFileSync(process.argv[2]):await fetch(source+'export?format=csv&gid=655531409').then(r=>{if(!r.ok)throw Error(r.status);return r.text()});
const ids=new Set(), updated=new Date().toISOString().slice(0,10);
const characters=parse(csv,{bom:true}).filter(r=>/^\d+$/.test(r[0])).map(r=>{
 const id=Number(r[0]), [version,name,...rest]=r[4].trim().split(/\r?\n/),[color,role]=r[10].split(/\r?\n/);
 const date=r[12]==='Beginning of the Game'?null:r[12].replaceAll('/','-');
 const category=r[5].replace(/\s+/g,' '),stars=parseInt(r[11]);
 if(ids.has(id)||!version||!name||rest.length||!category||!role||!color||![2,3,4].includes(stars)||date!==null&&new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid row '+id);
 ids.add(id);
 return {id,name,version,category,stars,color,role,date,tags:r[6].split(/\r?\n/).map(t=>t.trim()).filter(Boolean),source:'sheet',updated};
});
if(characters.length<364||prior.some(p=>!characters.some(c=>c.id===p.id&&p.name===c.name&&p.version===c.version)))throw Error('Review missing or renamed versions before import');
fs.writeFileSync(file,JSON.stringify({sources:{sheet:source+'edit#gid=655531409'},characters},null,2)+'\n');
console.log(characters.length);
