
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const fields={};
const card='d5703ec4-0471-4f9d-a44f-02e927dd65aa';
let saved=null;
const c={OPBRPlayerConfig:{projectId:'demo-public-covers'},OPBRAccountAPI:{session:()=>({id:'test-user'}),identity:async()=>({id:'test-user',token:'fixture'})},location:{hostname:'127.0.0.1'},AbortSignal,Date,fetch:async (u,opt)=>{
  if(opt.method==='POST'){saved=JSON.parse(opt.body).writes.at(-1).update.fields.style.mapValue.fields;return {ok:true,json:async()=>({})};}
  if(u.endsWith('/community_card_settings/test-user'))return {ok:true,json:async()=>({fields:{cardId:{stringValue:card}}})};
  if(u.endsWith('/player_profiles/test-user'))return {ok:true,json:async()=>({fields})};
  if(u.endsWith('/community_cards/'+card))return {ok:false,status:404};
  throw Error(u);
}};
vm.createContext(c);vm.runInContext(fs.readFileSync(new URL('../opbr-public-card.js',import.meta.url),'utf8'),c);
const ids='gift-square frozen-rink lantern-woods polar-express mansion-courtyard pumpkin-harvest ghost-galleon witchwood-trail beach'.split(' ').map(s=>'pixel-'+s);
for(const id of [...ids,'not-a-valid-cover']){
 fields.nickname={stringValue:'Fixture'};fields.avatarId={integerValue:'0'};
 fields.payload={stringValue:JSON.stringify({cover:id,characters:[357],effect:'off'})};
 const result=await c.OPBRPublicCard.ensure(true);
 assert.equal(result.displayAvatarId,357);
 assert.equal(saved.cover.stringValue,ids.includes(id)?id:'flag');
}
console.log('PASS all nine purchased cover SKUs survive public-profile serialization');
