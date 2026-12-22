import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
const dir=await mkdtemp(join(tmpdir(),'opbr-memory-browser-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--disable-background-networking','--no-first-run','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let socket;
try{
 let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();}catch{await wait(100);}}
 const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 let seq=0;const pending=new Map();
 function cdp(method,params={}){return new Promise((r,j)=>{const id=++seq;pending.set(id,x=>x.error?j(x.error):r(x.result));socket.send(JSON.stringify({id,method,params}));});}
 const root=resolve('.');
 const types={'.js':'application/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
 socket.onmessage=async({data})=>{const q=JSON.parse(data);if(pending.has(q.id)){pending.get(q.id)(q);pending.delete(q.id);return;}if(q.method==='Fetch.requestPaused'){const {requestId,request}=q.params;try{const u=new URL(request.url);if(u.origin!=='https://fimeta2000.github.io'||!u.pathname.startsWith('/opbrhub/'))throw Error('external');const f=resolve(root,decodeURIComponent(u.pathname.slice('/opbrhub/'.length))||'index.html');if(!f.startsWith(root+'\\'))throw Error('unsafe');const bytes=await readFile(f);await cdp('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:(types[extname(f)]||'application/octet-stream')+(extname(f)==='.html'?'; charset=utf-8':'')}],body:bytes.toString('base64')});}catch{await cdp('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(()=>{});}}};
 await cdp('Fetch.enable',{patterns:[{urlPattern:'*'}]});await cdp('Page.enable');
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async q=>{for(let i=0;i<100;i++){if(await ev(q))return;await wait(60);}throw Error('Timeout: '+q);};
 const click=async q=>{await ev('document.querySelector('+JSON.stringify(q)+').click()');};
 const state=()=>ev("JSON.parse(localStorage.getItem('opbr.memory.mirror.v1'))");
 const base='https://fimeta2000.github.io/opbrhub/';
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:base+'#minigames'});await until("document.querySelector('[data-arcade-game=memory]')");await click('[data-arcade-game=memory]');await until("document.querySelectorAll('.mm-mode').length===4");
 assert.equal(await ev("document.querySelectorAll('.mm-mode').length"),4);assert.equal(await ev("OPBRMemory.enabled"),true);
 await cdp('Page.captureScreenshot',{format:'png'}).then(r=>writeFile('memory-menu-test.png',Buffer.from(r.data,'base64')));
 const seen=new Set();
 for(const [idx,mode,n,reward] of [[0,'easy',12,30],[1,'medium',16,50],[2,'hard',24,70],[3,'expert',36,100],[4,'easy',12,30]]){
  if(idx===3)await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click('[data-mode='+mode+']');await until("document.querySelectorAll('[data-card]').length==="+n);
  const s=await state();assert.equal(s.played,idx+1);assert.equal(new Set(s.round.deck).size,n/2);for(const p of new Set(s.round.deck)){assert(!seen.has(p),'Repeated icon');seen.add(p);}if(mode==='hard'||mode==='expert'){const count=await ev('(()=>{const chosen=new Set(JSON.parse(localStorage.getItem(\'opbr.memory.mirror.v1\')).round.deck);return OPBRMemoryIcons.similar.filter(([a,b])=>chosen.has(OPBRMemoryIcons.pool[a])&&chosen.has(OPBRMemoryIcons.pool[b])).length})()');assert(count>=(mode==='expert'?5:3),'Missing visual lookalikes');console.log('similar duos',count);}for(const src of new Set(s.round.deck))assert.equal(s.round.deck.filter(x=>x===src).length,2);
  await until("Array.from(document.querySelectorAll('.mm-card-front img')).every(i=>i.complete&&i.naturalWidth>0)");
  assert(await ev("document.querySelector('.mm-board').scrollWidth<=document.querySelector('.mm-board').clientWidth+1"));
  if(idx===0){
   const j=s.round.deck.findIndex(x=>x!==s.round.deck[0]);await click('[data-card="0"]');await until("document.querySelector('[data-card=\"0\"]').classList.contains('is-open')");await click('[data-card="'+j+'"]');await until("document.querySelectorAll('.mm-card.is-open').length===2");await until("document.querySelectorAll('.mm-card.is-open').length===0");assert.equal((await state()).round.moves,1);
   await cdp('Page.reload',{});await until("document.querySelectorAll('[data-card]').length===12");assert.equal((await state()).played,1);
  }
  if(idx===3){await cdp('Page.captureScreenshot',{format:'png'}).then(r=>writeFile('memory-phone-test.png',Buffer.from(r.data,'base64')));}
  const remain=new Map();s.round.deck.forEach((x,i)=>{if(!remain.has(x))remain.set(x,[]);remain.get(x).push(i);});
  for(const [a,b] of remain.values()){await click('[data-card="'+a+'"]');await until("document.querySelector('[data-card=\""+a+"\"]')?.classList.contains('is-open')");await click('[data-card="'+b+'"]');await until("document.querySelector('.mm-win')||document.querySelector('[data-card=\""+b+"\"]')?.classList.contains('is-matched')");}
  const end=await state();assert(end.round.won);assert.equal(end.earned,[30,80,150,250,280][idx]);assert.equal(await ev("OPBRTokens.demoGemBalance()"),12+end.earned);
  await until("document.querySelector('.mm-win')");console.log('Passed',mode,n,reward,'earned',end.earned);
 }
 assert.equal(await ev("document.querySelectorAll('.mm-mode:disabled').length"),4);
 await cdp('Page.reload',{});await until("document.querySelectorAll('.mm-mode:disabled').length===4");assert.equal((await state()).earned,280);
 await ev("location.hash='#shop'");await until("document.querySelector('[data-shop-panel]')");assert.equal(await ev("OPBRTokens.demoGemBalance()"),292);
 console.log('All five attempts, mismatch, reload, skill images, mobile sizing, demo balance, cap passed.');
}finally{socket?.close();chrome.kill();}
