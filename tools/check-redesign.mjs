import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p, import.meta.url),'utf8');
const data=vm.runInNewContext(read('real-data.js')+'\nREAL_OPBR');
for(const c of data.characters){
 const p=JSON.parse(read('data/profiles/'+c.id+'.json'));
 assert(p.skills.length>=2 && p.traits.length && p.name,'Profile '+c.id);
 for(const path of [c.img,p.art,...p.skills.map(x=>x.img),...p.medalSet.items.map(x=>x.img)]){
  if(path&&!path.startsWith('https://'))assert(fs.existsSync(new URL('../'+path,import.meta.url)),path);
 }
}
function redirect(path,route,base=''){
 const location=new URL(path,'https://fimeta2000.github.io/opbrhub/');
 let dest=null;
 location.replace=u=>{dest=u.href;};
 vm.runInNewContext(read('opbr-route.js'),{URL,URLSearchParams,document:{currentScript:{dataset:{route,base}}},location});
 return dest;
}
const base='https://fimeta2000.github.io/opbrhub/index.html';
assert.equal(redirect('news.html?classic=1','updates'),base+'#updates');
assert.equal(redirect('catalog.html?fav=1','catalog-legacy'),base+'#catalog');
assert.equal(redirect('catalog.html?mode=compare','catalog-legacy'),base+'#catalog');
assert.equal(redirect('catalog.html?group=Step','catalog-legacy'),base+'#catalog/SP');
assert.equal(redirect('catalog.html?group=Extra','catalog-legacy'),base+'#catalog/SP');
assert.equal(redirect('catalog.html?id=365&info=1','catalog-legacy'),base+'#profile/365');
assert.equal(redirect('profile.html?id=408000851','profile-query'),base+'#profile/408000851');
assert.equal(redirect('profile.html?id=365','profile-query'),base+'#profile/365');
assert.equal(redirect('profile.html?id=329','profile-query'),base+'#profile/329');
assert.equal(redirect('profile.html?id=999999','profile-query'),null);
assert.equal(redirect('medals.html?set=1,2,3','medals'),base+'?set=1%2C2%2C3#medals');
assert.equal(redirect('characters/ex/shanks-divine-departure.html','profile/296','../../'),base+'#profile/296');
assert.equal(redirect('characters/ex/shanks-divine-departure.html#medals','profile/296','../../'),null);
assert.equal(redirect('characters/ex/shanks-divine-departure.html?classic=1','profile/296','../../'),null);
assert(JSON.parse(read('data/profiles/198.json')).skills.length===6,'Luffy forms');
assert(JSON.parse(read('data/profiles/296.json')).skills[0].stats.some(s=>s.includes('28 сек.')),'Shanks editorial cooldown');
console.log(data.characters.length+' profiles and legacy routing verified');
