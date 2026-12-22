import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
const publicMode=process.argv.includes('--public');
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
 socket.onmessage=async({data})=>{const q=JSON.parse(data);if(pending.has(q.id)){pending.get(q.id)(q);pending.delete(q.id);return;}if(q.method==='Fetch.requestPaused'){const {requestId,request}=q.params;try{const u=new URL(request.url);if(u.origin!=='https://fimeta2000.github.io'||!u.pathname.startsWith('/opbrhub/'))throw Error('external');if(publicMode){await cdp('Fetch.continueRequest',{requestId});return;}const f=resolve(root,decodeURIComponent(u.pathname.slice('/opbrhub/'.length))||'index.html');if(!f.startsWith(root+'\\'))throw Error('unsafe');const bytes=await readFile(f);await cdp('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:(types[extname(f)]||'application/octet-stream')+(extname(f)==='.html'?'; charset=utf-8':'')}],body:bytes.toString('base64')});}catch{await cdp('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'}).catch(()=>{});}}};
 await cdp('Fetch.enable',{patterns:[{urlPattern:'*'}]});await cdp('Page.enable');
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async q=>{for(let i=0;i<100;i++){if(await ev(q))return;await wait(60);}throw Error('Timeout: '+q);};
 const click=async q=>{await ev('document.querySelector('+JSON.stringify(q)+').click()');};
 const base='https://fimeta2000.github.io/opbrhub/';
 const mode=async(w,mobile)=>{await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:mobile?844:900,deviceScaleFactor:1,mobile});await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});};
 const to=async(route)=>{await ev('location.hash='+JSON.stringify(route));};
 const screenshot=async(name)=>{const r=await cdp('Page.captureScreenshot',{format:'png'});await writeFile(join(dir,name),Buffer.from(r.data,'base64'));console.log('Screenshot',join(dir,name));};
 const state2048=()=>ev("JSON.parse(localStorage.getItem('opbr.2048.mirror.v2'))");
 const st=()=>ev("JSON.parse(localStorage.getItem('opbr.treasure.mirror.v1'))");
 await mode(1280,false);await cdp('Page.navigate',{url:base+'#minigames'});await until("document.querySelectorAll('[data-arcade-game]').length===3");
 await until("Array.from(document.querySelectorAll('.arc-menu-demo img,.arc-menu-memory-preview img')).every(i=>i.complete&&i.naturalWidth>0)");await screenshot('arcade-desktop.png');
 await click('[data-arcade-game="2048"]');await until("document.querySelectorAll('[data-g2048-mode]').length===4");await click('[data-g2048-mode=expert]');await until("document.querySelector('[data-g2048-board]')&&document.querySelectorAll('[data-tile]').length===2");
 const start=await state2048();assert.equal(start.round.moves,0);const directions=['left','up','down','right'];let d=await ev("['left','up','down','right'].find(d=>OPBR2048.mechanics.move(JSON.parse(localStorage.getItem('opbr.2048.mirror.v2')).round.board,d).changed)");assert(d);await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Arrow'+d[0].toUpperCase()+d.slice(1)});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Arrow'+d[0].toUpperCase()+d.slice(1)});await until("JSON.parse(localStorage.getItem('opbr.2048.mirror.v2')).round.moves===1");
 await mode(390,true);await wait(350);assert(await ev("document.querySelector('[data-g2048-board]').getBoundingClientRect().width<=390"));await screenshot('2048-phone.png');
 const next=await ev("['right','left','down','up'].find(d=>OPBR2048.mechanics.move(JSON.parse(localStorage.getItem('opbr.2048.mirror.v2')).round.board,d).changed)");assert(next);const rect=await ev("(()=>{const r=document.querySelector('[data-g2048-board]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()");
 const x=rect.x,y=rect.y;const dx=next==='right'?66:next==='left'?-66:0,dy=next==='down'?66:next==='up'?-66:0;
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await until("JSON.parse(localStorage.getItem('opbr.2048.mirror.v2')).round.moves===2");assert(await ev("!document.querySelector('dialog[open]')"));
 await to('#minigames');await until("document.querySelectorAll('[data-arcade-game]').length===3");await screenshot('arcade-phone.png');await click('[data-arcade-game=treasure]');await until("document.querySelectorAll('[data-th-cell]').length===36");await screenshot('treasure-phone.png');
 await click('[data-th-action=flag]');await click('[data-th-cell="0"]');assert((await st()).game.flags.includes(0));await click('[data-th-cell="0"]');assert(!(await st()).game.flags.includes(0));await click('[data-th-action=dig]');await click('[data-th-cell="0"]');assert((await st()).game.open.includes(0));assert(!(await st()).game.bombs.includes(0));assert(await ev("document.querySelector('[data-th-board]').scrollWidth<=document.querySelector('[data-th-board]').clientWidth+1"));
 await cdp('Page.reload',{});await until("document.querySelector('[data-th-cell=\"0\"]')?.classList.contains('is-open')");await to('#minigames/2048');await until("document.querySelector('[data-g2048-board]')");assert.equal((await state2048()).round.moves,2);await to('#minigames/memory');await until("document.querySelectorAll('.mm-mode').length===4");assert.equal(await ev("OPBRTokens.demoGemBalance()"),12);
 // Inject a near-win only into this isolated mirror test profile. Verify the actual UI credits demo balance once.
 await to('#minigames/2048');await until("document.querySelector('[data-g2048-board]')");await ev("(()=>{const k='opbr.2048.mirror.v2',s=JSON.parse(localStorage.getItem(k));s.round.mode='easy';s.round.board=[128,128,...Array(14).fill(0)];s.round.status='active';s.round.rewarded=false;localStorage.setItem(k,JSON.stringify(s));})()");await cdp('Page.reload',{});await until("document.querySelectorAll('[data-tile=\"128\"]').length===2");await click('[data-g2048-dir=left]');await until("globalThis.OPBR2048?.earned()===20&&globalThis.OPBRTokens?.demoGemBalance()===32");assert.equal(await ev("OPBRTokens.demoGemBalance()"),32);await cdp('Page.reload',{});await until("globalThis.OPBR2048?.earned()===20&&globalThis.OPBRTokens?.demoGemBalance()===32");assert.equal(await ev("OPBRTokens.demoGemBalance()"),32);
 console.log('All three integrated routes, real keyboard/swipe, mobile flag/dig, reload, and one-time 2048 demo payout passed');
}finally{socket?.close();chrome.kill();}
