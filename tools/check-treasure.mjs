import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const sandbox={location:{origin:'https://fimeta2000.github.io',pathname:'/opbrhub/'},module:{exports:{}},console};
vm.runInNewContext(readFileSync('opbr-treasure.js','utf8'),sandbox);
const {modes,newGame,layout,neighbors,clue,reveal,mark}=sandbox.module.exports;
assert.equal(sandbox.OPBRTreasure.enabled,true);
for(const [mode,o] of Object.entries(modes)){
 for(let j=0;j<200;j++){
  const i=Math.floor(Math.random()*o.r*o.c),g=newGame(mode),mines=layout(g,i);
  assert.equal(mines.length,o.m);assert.equal(new Set(mines).size,o.m);assert(!mines.includes(i));
  for(const x of neighbors(i,o.r,o.c))assert(!mines.includes(x));
  assert(reveal(g,i,1000));assert.equal(g.start,1000);assert.equal(clue(g,i),0);assert(g.open.includes(i));assert.equal(new Set(g.open).size,g.open.length);
  assert.equal(reveal(g,i,1001),false);assert.equal(mark(g,i),false);
  const safe=Array.from({length:o.r*o.c},(_,n)=>n).filter(n=>!g.bombs.includes(n));
  for(const n of safe)reveal(g,n,2000);
  assert.equal(g.phase,'won');assert.equal(g.open.length,o.r*o.c-o.m);assert([1000,2000].includes(g.end));assert.equal(reveal(g,g.bombs[0]),false);assert.equal(mark(g,g.bombs[0]),false);
 }
 const g=newGame(mode);assert(mark(g,0));assert(!reveal(g,0));assert(mark(g,0));while(g.phase!=='active'){Object.assign(g,newGame(mode));assert(reveal(g,0,1000));}assert(reveal(g,g.bombs[0],2000));assert.equal(g.phase,'lost');assert.equal(g.hit,g.bombs[0]);assert.equal(reveal(g,0),false);
 const h=newGame(mode);for(let i=0;i<o.m;i++)assert(mark(h,i));assert(!mark(h,o.m));assert(mark(h,0));assert(mark(h,o.m));assert.equal(newGame(mode).phase,'ready');
}
assert.equal(neighbors(0,6,6).length,3);assert.equal(neighbors(7,6,6).length,8);assert.equal(neighbors(1,6,6).length,5);
sandbox.location.origin='https://opbrbase.web.app';vm.runInNewContext(readFileSync('opbr-treasure.js','utf8'),sandbox);assert.equal(sandbox.OPBRTreasure.enabled,false);
console.log('Treasure engine: 800 random games, first-click plus 8-neighbor safety, unique mines, exact clue and flood opening, duplicate prevention, win/loss, flag cap, restart, terminal guard and production guard passed.');
