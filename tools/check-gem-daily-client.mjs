import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../opbr-gem-daily.js',import.meta.url),'utf8');
const utcMs=86400000;
const day=(date,offset)=>Math.floor((Date.parse(date)+offset*60000)/utcMs);
function boot(date,{zone='UTC',offset=0,live=true,fixed=null}={}){
 let time=Date.parse(date),signed=true;
 const cache=new Map(),writes=[],requests=[];
 class Clock extends Date{
  constructor(...args){super(...(args.length?args:[time]))}
  static now(){return time}
  getTimezoneOffset(){return -offset}
 }
 let existing=fixed;
 const ctx={
  Date:Clock,Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:zone})})},AbortSignal,
  OPBRGemShop:{live},OPBRPlayerConfig:{projectId:'demo-opbr-daily'},OPBRAccountAPI:{local:true,
   session:()=>signed?{id:'profile-1'}:null,identity:async()=>signed?{id:'profile-1',token:'mock'}:null},
  localStorage:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)},
  async fetch(url,init){
   requests.push(url);
   assert.equal(init.headers.Authorization,'Bearer mock');
   if(init.method==='POST'){
    const w=JSON.parse(init.body).writes;writes.push(w);
    if(w.length===2)existing=w[0].update.fields;
    return new Response('{}',{status:200});
   }
   return new Response(existing?JSON.stringify({fields:existing}):'{}',{status:existing?200:404});
  }
 };
 vm.runInNewContext(src,ctx);
 return {ctx,writes,requests,claim:()=>ctx.OPBRGemDaily.claim(),setTime:t=>{time=Date.parse(t)},logout:()=>{signed=false}};
}
const disabled=boot('2026-12-19T23:00:00Z',{live:false});
assert.equal((await disabled.claim()).status,'disabled');assert.equal(disabled.requests.length,0);
const g=boot('2026-12-19T21:59:59Z',{zone:'Europe/Kiev',offset:120});
const both=await Promise.all([g.claim(),g.claim()]);
assert.equal(both[0].status,'claimed');assert.equal(both[1].status,'claimed');assert.equal(g.writes.length,1);
assert.equal(g.writes[0][0].update.fields.zone.stringValue,'Europe/Kyiv');
assert.equal(g.writes[0][1].update.fields.day.integerValue,String(day('2026-12-19T21:59:59Z',120)));
assert.equal(g.writes[0][1].updateTransforms[0].setToServerValue,'REQUEST_TIME');
assert.equal((await g.claim()).status,'already');assert.equal(g.requests.length,2);
g.setTime('2026-12-19T22:00:00Z');
assert.equal((await g.claim()).status,'claimed');assert.equal(g.writes.at(-1).length,1);
g.setTime('2027-07-01T21:00:01Z');
assert.equal((await g.claim()).day,day('2027-07-01T21:00:01Z',180));
g.setTime('2027-10-31T21:20:00Z');
assert.equal((await g.claim()).day,day('2027-10-31T21:20:00Z',120));
g.logout();assert.equal((await g.claim()).status,'not-signed-in');
const travel=boot('2026-12-19T08:01:00Z',{zone:'Australia/Perth',offset:480,fixed:{offsetMinutes:{integerValue:'-60'}}});
assert.equal((await travel.claim()).day,day('2026-12-19T08:01:00Z',-60));
assert.equal(travel.writes[0].length,1);
const utc=boot('2026-12-19T23:59:59Z',{zone:'Etc/UTC'});
assert.equal((await utc.claim()).day,day('2026-12-19T23:59:59Z',0));
assert.equal(utc.writes[0][0].update.fields.zone.stringValue,'UTC');
const fallback=boot('2026-12-19T23:59:59Z',{zone:'Asia/Kathmandu',offset:345});
assert.equal((await fallback.claim()).day,day('2026-12-19T23:59:59Z',345));
assert.equal(fallback.writes[0][0].update.fields.zone,undefined);
console.log('PASS daily reward client: mirror and auth gates, one commit under concurrent calls, warm-day cache, Kyiv midnight and DST, UTC, and locked offset during travel.');
