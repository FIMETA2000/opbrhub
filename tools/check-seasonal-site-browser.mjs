import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';

const base=process.cwd();
const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',woff2:'font/woff2'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const path=resolve(base,decodeURIComponent(u.pathname).replace(/^[/\\]+/,'')||'index.html');
 if(!path.startsWith(base+sep)){res.writeHead(403).end();return;}
 try{const bytes=await readFile(path);const binary=path.endsWith(sep+'app.js')?"{const clock=new URLSearchParams(location.search).get('clock');if(clock){window.fixtureNow=Date.parse(clock==='before'?'2026-12-31T21:55:00Z':'2026-12-31T22:00:00Z');Date.now=()=>window.fixtureNow;}}if(new URLSearchParams(location.search).has('owner')){window.fixtureOwner=true;window.OPBRAccountAPI={...window.OPBRAccountAPI,session:()=>window.fixtureOwner?{id:'owner-fixture'}:null};window.OPBRMailAPI={...window.OPBRMailAPI,owner:async()=>window.fixtureOwner};window.OPBRTokens={...window.OPBRTokens,demo:false,owned:async()=>[]};}\n"+bytes.toString('utf8'):bytes;res.writeHead(200,{'content-type':(mime[path.split('.').at(-1)]||'application/octet-stream')+'; charset=utf-8'}).end(binary);}
 catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const dir=await mkdtemp(join(tmpdir(),'opbr-season-browser-'));
const chrome=spawn(process.env.OPBR_TEST_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--disable-background-networking','--no-first-run','about:blank'],
 {windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let socket;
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
  const id=++seq;pending.set(id,x=>x.error?reject(x.error):resolve(x.result));socket.send(JSON.stringify({id,method,params}));
 });
 async function ev(expression){const r=await cdp('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
 async function until(q){for(let i=0;i<70;i++){if(await ev(q))return;await wait(100);}throw Error(q);}
 const tap=async(x,y)=>{
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
 };
 await cdp('Network.enable');
 await cdp('Network.setBlockedURLs',{urls:['https://*','http://0.0.0.0/*']});
 const winter='[data-theme-option=winter-fest]';
 const end=Date.parse('2026-12-31T22:00:00Z');
 const url=(query,hash='#home')=>'http://127.0.0.1:'+server.address().port+'/?'+query+hash;
 for(const width of [375,820,1280]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height:840,deviceScaleFactor:1,mobile:width<600});
  await cdp('Page.navigate',{url:url('clock=before&layout='+width)});
  await until("!!document.querySelector('.home-hero-flag')&&document.querySelector('"+winter+"')?.dataset.themeLocked==='false'");
  assert.equal(await ev("document.querySelector('[data-winter-offer]').hidden"),false);
  assert.equal(await ev("!!document.querySelector('[data-theme-option=halloween-night]')"),false);
  await ev("document.querySelector('"+winter+"').click()");
  await until("document.documentElement?.dataset.theme==='winter-fest'");
  assert.equal(await ev("document.querySelector('[data-theme-preview-banner]').hidden"),true);
  assert.equal(await ev("localStorage.getItem('opbr.theme.winter-guest')"),'winter-fest');
  await ev("window.artLoaded=false;{const i=new Image();i.onload=()=>window.artLoaded=i.naturalWidth>1000;i.src='/assets/site-winter-fest-v3.webp';}");
  await until('window.artLoaded');
  assert.equal(await ev("getComputedStyle(document.querySelector('.material-field'),'::after').animationName"),'season-snowfall');
  if(process.env.OPBR_SEASON_ART_SHOTS){
   const shot=await cdp('Page.captureScreenshot',{format:'jpeg',quality:86});
   await writeFile(join(process.env.OPBR_SEASON_ART_SHOTS,'winter-v3-'+width+'.jpg'),Buffer.from(shot.data,'base64'));
  }
  await tap(25,780);
  assert.equal(await ev("document.querySelector('.season-click')?.childElementCount"),7);
  await until("!document.querySelector('.season-click')");
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await tap(25,780);
  assert.equal(await ev("!!document.querySelector('.season-click')"),false);
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await ev("location.hash='catalog'");
  await until("location.hash==='#catalog'&&document.documentElement?.dataset.theme==='winter-fest'");
  await cdp('Page.reload');
  await until("location.hash==='#catalog'&&document.documentElement?.dataset.theme==='winter-fest'");
  await ev("window.fixtureNow="+(end-1)+";dispatchEvent(new Event('focus'))");
  assert.equal(await ev("document.documentElement?.dataset.theme"),'winter-fest');
  await ev("window.fixtureNow="+end+";dispatchEvent(new Event('focus'))");
  await until("document.documentElement?.dataset.theme==='ocean'&&document.querySelector('"+winter+"').disabled");
  assert.equal(await ev("document.querySelector('[data-winter-offer]').hidden"),true);
  await ev("location.hash='home'");
  await until("!document.querySelector('"+winter+"').disabled");
  await ev("document.querySelector('"+winter+"').click()");
  await until("document.documentElement?.dataset.theme==='winter-fest'&&!document.querySelector('[data-theme-preview-banner]').hidden");
  console.log('PASS '+width+'px: winter free before deadline, selection and snow work; locked at Kyiv midnight with preview only');
 }
 await cdp('Page.navigate',{url:url('clock=after&owner')});
 await until("window.fixtureOwner&&document.querySelector('"+winter+"')?.dataset.themeLocked==='false'");
 await ev("document.querySelector('"+winter+"').click(); location.hash='catalog'");
 await until("location.hash==='#catalog'&&document.documentElement?.dataset.theme==='winter-fest'");
 assert.equal(await ev("localStorage.getItem('opbr.theme.purchased.owner-fixture')"),'winter-fest');
 await cdp('Page.reload');
 await until("window.fixtureOwner&&document.documentElement?.dataset.theme==='winter-fest'");
 await ev("window.fixtureOwner=false;dispatchEvent(new Event('opbr:community-auth'))");
 await until("document.documentElement?.dataset.theme==='ocean'&&document.querySelector('"+winter+"').dataset.themeLocked==='true'");
 console.log('PASS owner still selects and saves winter after cutoff; logout locks it');
}finally{socket?.close();chrome.kill();server.close();}