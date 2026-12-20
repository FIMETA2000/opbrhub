import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const id='10101010-0000-4000-8000-000000000002';
const startup=String.raw`
const id='10101010-0000-4000-8000-000000000002', mode=new URLSearchParams(location.search).get('as');
const person={id:'test-editor-uid',token:'test-token'};
window.OPBRPlayerConfig={projectId:'demo-opbr-match-role'};
window.OPBRLang={english:true}; window.OPBRLocale={name:c=>c.name,version:v=>v};
window.OPBRMailAPI={owner:async()=>mode==='owner'};
window.OPBRAccountAPI={identity:async()=>mode==='guest'?null:person};
window.OPBRSocialAPI={card:async()=>({id,nick:'Captain Editor',own:false}),relationship:async()=>({})};
window.confirm=()=>true;
window.granted=mode==='editor'||mode==='guest';
window.fetch=async(url,opts={})=>{
 const resp=(fields)=>Response.json({fields});
 if(url.includes(':commit')){
  const w=JSON.parse(opts.body).writes[0];
  if(w.transform){window.granted=true;return Response.json({writeResults:[]});}
  if(w.delete?.includes('character_matchup_editors')){window.granted=false;return Response.json({writeResults:[]});}
  window.savedFields=w.update?.fields;
  window.published=window.savedFields?.rows?.stringValue;
  if(window.savedFields)localStorage.setItem("test-fields",JSON.stringify(window.savedFields));
  return Response.json({writeResults:[{updateTime:'2026-12-20T09:00:00Z'}]});
 }
 if(url.includes('character_matchup_overrides/')&&localStorage.getItem('test-fields'))return Response.json({updateTime:'2026-12-20T09:00:00Z',fields:JSON.parse(localStorage.getItem('test-fields'))});
 if(url.includes('community_card_settings'))return resp({cardId:{stringValue:id}});
 if(url.includes('character_matchup_editors')&&window.granted)return resp({grantedAt:{timestampValue:'2026-12-20T09:00:00Z'}});
 return new Response('',{status:404});
};
`;
const ui=String.raw`
if(location.hash.startsWith('#player/card/')) {
 OPBRSocialView.mount(document.querySelector('main'),{id,authenticated:mode!=='guest'});
}else{
 const root=document.querySelector('main');
 root.innerHTML='<button data-section="matchups">Matchups</button><div id="matchups">'+OPBRGuide.matchupSlot({},n=>'#profile/'+n)+'</div>';
 window.REAL_OPBR={characters:[{id:310,name:'Lucci',version:'A'},{id:178,name:'Akainu',version:'B',img:'assets/fixture.webp'},{id:400000851,name:'Kumacy',version:'C',img:'assets/fixture.webp'}]};
 OPBRGuide.mountMatchups(root,310,{},n=>'#profile/'+n);
}
`;
const files=Object.fromEntries(await Promise.all(['opbr-social-profile.js','character-guide.js','character-guide.css','opbr-social-profile.css'].map(async n=>[n,await readFile(new URL('../'+n,import.meta.url),'utf8')])));
const server=createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(1);
 if(files[name]){res.setHeader('content-type',name.endsWith('.css')?'text/css':'application/javascript');res.end(files[name]);return;}
 res.setHeader('content-type','text/html; charset=utf-8');
 res.end('<meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/character-guide.css"><link rel="stylesheet" href="/opbr-social-profile.css"><script>'+startup+'</script><main></main><script src="/character-guide.js"></script><script src="/opbr-social-profile.js"></script><script>'+ui+'</script>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const dir=await mkdtemp(join(tmpdir(),'opbr-role-browser-'));
const chrome=spawn(process.env.OPBR_TEST_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--disable-background-networking','--no-first-run','about:blank'],
 {windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let port;
 for(let i=0;i<100&&!port;i++){
  try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();}catch{await wait(100);}
 }
 assert(port,'Cannot start Chromium');
 const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 let seq=0;const pending=new Map();
 socket.onmessage=({data})=>{const d=JSON.parse(data);if(pending.has(d.id)){pending.get(d.id)(d);pending.delete(d.id);}};
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++seq;
  pending.set(id,x=>x.error?reject(x.error):resolve(x.result));
  socket.send(JSON.stringify({id,method,params}));
 });
 async function ev(expression){const r=await cdp('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 async function until(q){for(let i=0;i<40;i++){if(await ev(q))return;await wait(100);}throw Error(q);}
 const go=(as,route)=>cdp('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?as='+as+route});
 for(const width of [375,820,1280]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height:812,deviceScaleFactor:1,mobile:width<600});
  await go('owner','#player/card/'+id);
  await until("document.querySelector('.opbr-social-editor-role button')?.textContent==='Grant Editor role'");
  await ev("document.querySelector('.opbr-social-editor-role button').click()");
  await until("document.querySelector('.opbr-social-editor-role button')?.textContent==='Remove Editor role'");
  await ev("document.querySelector('.opbr-social-editor-role button').click()");
  await until("document.querySelector('.opbr-social-editor-role button')?.textContent==='Grant Editor role'&&!window.granted");
  await go('guest','#player/card/'+id);
  await until("document.querySelector('.opbr-social-editor-role .chip')?.textContent==='Editor'");
  assert.equal(await ev("!!document.querySelector('.opbr-social-editor-role button')"),false);
  await ev("localStorage.removeItem('test-fields')");
  for(const role of ['owner','editor']){
   await go(role,'#profile/310');
   await until("!!document.querySelector('.opbr-matchup-quick')");
   if(role==='owner')continue;
   await ev("document.querySelector('.opbr-matchup-quick').click(); document.querySelector('[data-open-picker=\"1\"]').click()");
   await until("!!document.querySelector('dialog[open] [data-opponent=\"178\"] img')");
   assert(await ev("document.querySelector('dialog').getBoundingClientRect().width <= innerWidth"));
   await ev("{const s=document.querySelector('[data-picker-search]');s.value='Akainu';s.dispatchEvent(new Event('input',{bubbles:true}));}");
   assert.equal(await ev("document.querySelectorAll('[data-opponent]').length"),1);
   await ev("document.querySelector('[data-opponent=\"178\"] img').click()");
   assert.equal(await ev("document.activeElement.dataset.noteId"),'178');
   const note='Check <b>distance</b>; then dodge! '+String.fromCharCode(1057,1085,1077,1075)+' '+String.fromCodePoint(0x1F525);
   await ev("{const s=document.querySelector('[data-note-id=\"178\"]');s.value="+JSON.stringify(note)+";s.dispatchEvent(new Event('input',{bubbles:true}));}");
   await ev("document.querySelector('[data-open-picker=\"-1\"]').click()");
   assert.equal(await ev("!!document.querySelector('[data-opponent=\"178\"]')"),false);
   await ev("document.querySelector('[data-opponent=\"400000851\"] img').click(); document.querySelector('[data-save-matchups]').click()");
   await until("window.published==='178,1,none;400000851,-1,none'");
   assert.match(await ev("window.savedFields.notes.stringValue"),/^178,[A-Za-z0-9_-]+$/);
   await go('member','#profile/310');
   await until("!!document.querySelector('.opbr-matchup-item p')");
   assert.equal(await ev("document.querySelector('.opbr-matchup-item p').textContent"),note);
   assert.equal(await ev("!!document.querySelector('.opbr-matchup-item p b')"),false);
   assert.equal(await ev("!!document.querySelector('[data-owner-matchups], .opbr-matchup-quick')"),false);
   await go('guest','#profile/310');
   await until("!!document.querySelector('.opbr-matchup-item p')");
   assert.equal(await ev("!!document.querySelector('[data-owner-matchups], .opbr-matchup-quick')"),false);
  }
  console.log('PASS Chromium '+width+'px: profile grant/revoke, public badge, both lists editing, regular view');
 }
}finally{socket?.close();chrome.kill();server.close();}
