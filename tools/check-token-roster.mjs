import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const roster=vm.runInNewContext(read('real-data.js')+'\nREAL_OPBR.characters');
const subjects=new Map(roster.map(row=>[row.id,row]));
assert.equal(subjects.size,roster.length,'Duplicate character ids');
const order=['halloween','pirates','roger','whitebeard','egghead','strawhat','film-red','redhair','marine','blackbeard','cooks','new-year'];
// Custom Halloween selection from Sergei, not every unit with a Halloween costume.
const halloweenIds=[9,54,88,89,90,95,140,142,299,400000851,405000851,406000851,407000851,408000851];
// Arc versions with a non-"Egghead" in-game title. Official references: Bandai's Profile Card,
// ONE PIECE.com vol.107 and episodes 1092, 1108, 1123 and 1125. Excludes cast from other arcs.
const eggheadOtherIds=[288,290,293,294,295,300,301,302,303,304,324,329,333,336,337,346,356,357,358,359,363,364];
// Actual cooks/bakers: Zeff, the Sanji alias Soba Mask, the Sanji duo and both Puddings.
// Hatchan's only game variant is the earlier Arlong Pirates officer, not the takoyaki chef.
const cooksExtraIds=[22,189,200,238,352];
// The game's Navy stat tag is broader than Marine membership: one infiltrator, weapon units,
// and Gov. scientists. Their arc versions may still qualify for the Egghead token.
const navyTagNotMembers=[185,286,288,290,300,301,302,303,304,337];
// Representative genuinely secondary pirate crews. Do not assign merely from "Captain" or
// to every officer of a major Yonko crew; Fake Straw Hats are a separate crew.
const minorIds=[12,15,16,17,21,23,24,25,26,27,29,39,42,45,53,57,58,59,67,74,75,82,83,91,93,106,107,122,123,124,125,131,139,141,170,171,212,213,224,243,244,247,253,254,256,257,258,284,297,298,319,320,322,338,339,354];
for(const [name,ids] of Object.entries({halloweenIds,eggheadOtherIds,cooksExtraIds,navyTagNotMembers,minorIds})){
 assert.equal(new Set(ids).size,ids.length,name);
 for(const id of ids)assert(subjects.has(id),name+' missing ID '+id);
}
const result={};
for(const c of [...roster].sort((a,b)=>a.id-b.id)){
 const tag=t=>c.tags?.includes(t), tests={
  halloween:halloweenIds.includes(c.id),
  roger:tag('Roger Pirates / Ex-Roger Pirates'),
  whitebeard:tag('Whitebeard Pirates'),
  egghead:c.version==='Egghead'||eggheadOtherIds.includes(c.id),
  strawhat:tag('Straw Hat Pirates'),
  'film-red':c.version==='FILM RED', // Bandai's OPBR Profile Card lists eight FILM RED versions.
  redhair:tag('Red-Haired Pirates'),
  marine:tag('Navy')&&!navyTagNotMembers.includes(c.id),
  blackbeard:tag('Blackbeard Pirates'),
  cooks:c.name==='Sanji'||cooksExtraIds.includes(c.id),
  'new-year':/^(?:Happy Holidays?|Happy New Year|Christmas)$/i.test(c.version)
 };
 tests.pirates=!Object.values(tests).some(Boolean)&&minorIds.includes(c.id);
 const matches=order.filter(x=>tests[x]);
 if(matches.length)result[c.id]=matches;
}
const keysFor=type=>Object.keys(result).filter(id=>result[id].includes(type)).map(Number);
assert.deepEqual(keysFor('halloween'),halloweenIds);
assert.deepEqual(keysFor('new-year'),[96,97,98]);
assert.deepEqual(keysFor('film-red'),[216,217,218,219,220,221,222,223]);
assert(!result[259]?.includes('film-red'),'Singer of the New Genesis has a different game designation');
assert.deepEqual(result[93],['pirates'],'Capone Bege has his own Fire Tank Pirates crew');
assert.deepEqual(result[219],['film-red','redhair'],'FILM RED Beckman also belongs to the Red-Haired Pirates');
assert.deepEqual(result[36],['redhair']);
assert.deepEqual(result[222],['film-red','redhair']);
assert.deepEqual(result[299],['halloween']);
assert.deepEqual(result[9],['halloween','strawhat']);
assert.deepEqual(result[90],['halloween','strawhat']);
assert.deepEqual(result[150],['roger','whitebeard']);
assert.deepEqual(result[305],['egghead','strawhat','cooks']);
assert.deepEqual(result[310],['blackbeard']);
assert.deepEqual(result[365],undefined,'Holy Knight Gunko is not a Marine or an Egghead version');
for(const id of [106,107,254,284])assert.deepEqual(result[id],['pirates']);
for(const id of keysFor('pirates'))assert.deepEqual(result[id],['pirates'],'Generic token never overlaps');
const dataFile=new URL('../opbr-token-roster.json',import.meta.url);
if(process.argv.includes('--write')){
 fs.writeFileSync(dataFile,'{\n'+Object.entries(result).map(([id,slugs])=>'  '+JSON.stringify(id)+': '+JSON.stringify(slugs)).join(',\n')+'\n}\n');
}
assert.deepEqual(JSON.parse(fs.readFileSync(dataFile,'utf8')),result);
console.log(JSON.stringify({characters:roster.length,eligible:Object.keys(result).length,counts:Object.fromEntries(order.map(x=>[x,keysFor(x).length])),halloween:keysFor('halloween'),allThemedOverlap:Object.values(result).filter(x=>x.length>1).length},null,2));
