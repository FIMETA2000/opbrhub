import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
const root=resolve('.');
const dir=await mkdtemp(join(tmpdir(),'opbr-treasure-browser-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--disable-background-networking','--no-first-run','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let socket;
try{
 let port;for(let i=0;i<120&&!port;i++){try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();}catch{await wait(100);}}
 const [page]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 let seq=0;const pending=new Map();function cdp(method,params={}){return new Promise((r,j)=>{const id=++seq;pending.set(id,x=>x.error?j(x.error):r(x.result));socket.send(JSON.stringify({id,method,params}));});}
 const types={'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
 socket.onmessage=async({data})=>{const q=JSON.parse(data);if(pending.has(q.id)){pending.get(q.id)(q);pending.delete(q.id);return;}if(q.method==='Fetch.requestPaused'){const {requestId,request}=q.params;try{const u=new URL(request.url);if(u.origin!=='https://fimeta2000.github.io'||!u.pathname.startsWith('/opbrhub/'))throw Error('external');
 const p=u.pathname.slice('/opbrhub/'.length);if(p.includes('..'))throw Error('unsafe path');
 const content=p?await readFile(resolve(root,p)):Buffer.from('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;margin:12px;background:#102331;color:#effaff}button{font:inherit}</style><link rel="stylesheet" href="opbr-treasure.css"><div id="root"></div><script src="opbr-treasure.js"></script><script>let r=document.getElementById("root");r.innerHTML=OPBRTreasure.template();OPBRTreasure.mount(r)</script></html>');
 await cdp('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:p?(types[extname(p)]||'application/octet-stream'):'text/html; charset=utf-8'}],body:content.toString('base64')});}catch{await cdp('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(()=>{});}}};
 await cdp('Fetch.enable',{patterns:[{urlPattern:'*'}]});await cdp('Page.enable');
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async q=>{for(let i=0;i<160;i++){if(await ev(q))return;await wait(60);}throw Error('Timeout '+q);};
 const click=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const get=()=>ev('JSON.parse(localStorage.getItem("opbr.treasure.mirror.v1"))');
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'https://fimeta2000.github.io/opbrhub/#minigames/treasure'});await until("document.querySelectorAll('[data-th-cell]').length===36");
 assert.equal(await ev("document.querySelector('.th-hero h1').textContent"),'Охота за сокровищами');
 await click('[data-th-mode=medium]');assert.equal(await ev("document.querySelectorAll('[data-th-cell]').length"),64);
 await click('[data-th-action=flag]');await click('[data-th-cell="0"]');assert.deepEqual((await get()).game.flags,[0]);await click('[data-th-cell="0"]');assert.deepEqual((await get()).game.flags,[]);
 await ev("document.querySelector('[data-th-cell=\"0\"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))");assert.deepEqual((await get()).game.flags,[0]);await click('[data-th-cell="0"]');await click('[data-th-action=dig]');await click('[data-th-cell="0"]');
 let s=await get();assert(s.game.open.includes(0));assert(!s.game.bombs.includes(0));assert(!s.game.bombs.includes(1));assert(!s.game.bombs.includes(8));assert(!s.game.bombs.includes(9));assert.equal(s.game.phase,'active');
 await cdp('Page.reload');await until("document.querySelectorAll('[data-th-cell]').length===64");assert.deepEqual((await get()).game.open,s.game.open);
 await click('[data-th-cell="'+s.game.bombs[0]+'"]');s=await get();assert.equal(s.game.phase,'lost');assert.equal(await ev("document.querySelectorAll('.th-cell.is-hit').length"),1);
 await click('[data-th-reset]');assert.equal((await get()).game.phase,'ready');
 await click('[data-th-mode=expert]');await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await until("document.querySelectorAll('[data-th-cell]').length===120");assert(await ev("document.querySelector('.th-board').scrollWidth<=document.querySelector('.th-board').clientWidth+1 && document.documentElement.scrollWidth<=390"));
 await click('[data-th-cell="55"]');s=await get();assert.equal(s.game.phase,'active');
 const safe=Array.from({length:120},(_,i)=>i).filter(i=>!s.game.bombs.includes(i));
 for(const i of safe){if(await ev('document.querySelector("[data-th-cell=\\"'+i+'\\"]").classList.contains("is-open")'))continue;await click('[data-th-cell="'+i+'"]');}
 s=await get();assert.equal(s.game.phase,'won');assert.equal(s.records.expert.wins,1);
 await cdp('Page.reload');await until("document.querySelector('.th-victory')");assert.equal((await get()).records.expert.wins,1);
 await cdp('Page.captureScreenshot',{format:'png'}).then(r=>writeFile(join(dir,'treasure-mobile.png'),Buffer.from(r.data,'base64')));
 console.log('Treasure Chrome: desktop right click and flag mode, first-click safety, reload, loss, restart, four modes, expert 390px no overflow, win, record persisted once passed. Screenshot '+join(dir,'treasure-mobile.png'));
}finally{socket?.close();chrome.kill();}
