import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const characters=vm.runInNewContext(read('real-data.js')+';REAL_OPBR.characters');
const ctx={};
vm.runInNewContext(read('opbr-avatar-crops.js'),ctx);
const crops=ctx.OPBRAvatarCrops;
assert.equal(Object.keys(crops).length,characters.filter(c=>c.img).length);
for(const char of characters.filter(c=>c.img)){
 const [x,y,side,aspect]=crops[char.id]||[];
 assert.ok(x>0&&x<1&&y>0&&y<1&&side>.2&&side<=1.1&&aspect>.15&&aspect<6,'Bad crop '+char.id);
}
assert.equal(crops[11][2],.43,'Chore Boy framing');
assert.equal(crops[362][2],.58,'SWORD Defender framing');
assert.ok(read('index.html').indexOf('opbr-avatar-crops.js')<read('index.html').indexOf('opbr-player.js'));
console.log('Verified focused avatar crop metadata for '+Object.keys(crops).length+' roster images.');
