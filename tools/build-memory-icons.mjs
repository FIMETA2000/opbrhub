import assert from 'node:assert/strict';
import {readFile,readdir,writeFile,mkdtemp} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
const refs=new Set(),root=resolve('.');
const profiles=(await readdir('data/profiles')).filter(f=>f.endsWith('.json')).sort((a,b)=>Number(a.split('.')[0])-Number(b.split('.')[0]));
function walk(o){if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){for(const [k,v] of Object.entries(o)){if(k==='img'&&typeof v==='string'&&/^images\/(?:db|skills)\/[a-z0-9/_-]+\.(?:webp|png)(?:\?v=\d+)?$/i.test(v)&&/skill/i.test(v))refs.add(v);else walk(v);}}}
for(const f of profiles)walk(JSON.parse(await readFile('data/profiles/'+f,'utf8')));
const profileCount=refs.size;
for(const name of await readdir('images/db'))if(/skill.*\.(webp|png)$/i.test(name))refs.add('images/db/'+name);
for(const name of await readdir('images/db/form-skills'))if(/\.(webp|png)$/i.test(name))refs.add('images/db/form-skills/'+name);
for(const name of await readdir('images/skills'))if(/\.png$/i.test(name)&&!name.startsWith('fimeta'))refs.add('images/skills/'+name);
refs.add('assets/akainu/skill1.png');refs.add('assets/akainu/skill2.png');
const paths=[...refs];const bytes=await Promise.all(paths.map(x=>readFile(x.split('?')[0])));
const server=createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset=utf-8>');return;}const n=Number(u.searchParams.get('i'));if(u.pathname!=='/icon'||!Number.isInteger(n)||n<0||n>=paths.length){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',paths[n].includes('.png')?'image/png':'image/webp');res.end(bytes[n]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const dir=await mkdtemp(join(tmpdir(),'opbr-skill-bank-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--disable-background-networking','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let socket;
try{
 let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0].trim();}catch{await wait(100);}}assert(port);
 const [p]=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(p.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 let seq=0;const pending=new Map();socket.onmessage=({data})=>{const q=JSON.parse(data);if(pending.has(q.id)){pending.get(q.id)(q);pending.delete(q.id);}};
 const cdp=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,x=>x.error?j(x.error):r(x.result));socket.send(JSON.stringify({id,method,params}));});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});await wait(300);
 const fingerprints=[];for(let i=0;i<paths.length;i+=32){const r=await cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`Promise.all(Array.from({length:${Math.min(32,paths.length-i)}},(_,j)=>new Promise((resolve,reject)=>{const im=new Image();im.onerror=()=>reject(Error('decode '+j));im.onload=()=>{const out=[];for(const size of [16,48]){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#647488';ctx.fillRect(0,0,size,size);const scale=Math.min(size/im.width,size/im.height),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,(size-w)/2,(size-h)/2,w,h);const data=ctx.getImageData(0,0,size,size).data;const arr=[];for(let k=0;k<data.length;k+=4)arr.push(data[k],data[k+1],data[k+2]);out.push(arr);if(size===16){ctx.clearRect(0,0,size,size);ctx.drawImage(im,(size-w)/2,(size-h)/2,w,h);const alpha=ctx.getImageData(0,0,size,size).data;out.push(Array.from({length:size*size},(_,k)=>alpha[k*4+3]));}}resolve(out);};im.src='/icon?i='+(${i}+j);})))`});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));fingerprints.push(...r.result.value);}
 assert.equal(fingerprints.length,paths.length);
 const chosen=[],small=[],fine=[],masks=[],dupes=[],hashes=new Map();
 const rms=(a,b)=>{let d=0;for(let k=0;k<a.length;k++){const x=a[k]-b[k];d+=x*x;}return Math.sqrt(d/a.length);};
 for(let i=0;i<paths.length;i++){const [a,mask,b]=fingerprints[i],hash=createHash('sha256').update(Buffer.from(b)).digest('hex');let dup=hashes.get(hash);
  if(dup===undefined){for(let j=0;j<small.length;j++){if(rms(a,small[j])<8&&rms(b,fine[j])<12){dup=j;break;}}}
  if(dup!==undefined){dupes.push([paths[i],chosen[dup]]);continue;}
  const range=Math.max(...a)-Math.min(...a);if(range<12){console.log('Uniform excluded',paths[i]);continue;}
  hashes.set(hash,chosen.length);chosen.push(paths[i]);small.push(Uint8Array.from(a));fine.push(Uint8Array.from(b));masks.push(Uint8Array.from(mask));
 }
 const near=Array.from({length:chosen.length},()=>[]);
 for(let i=0;i<chosen.length;i++)for(let j=i+1;j<chosen.length;j++){const coarse=rms(small[i],small[j]);if(coarse<50){let union=0,intersection=0,err=0;for(let k=0;k<256;k++){const a=masks[i][k],b=masks[j][k],weight=Math.max(a,b)/255;union+=weight;intersection+=Math.min(a,b)/255;const c=k*3;for(let t=0;t<3;t++){const d=small[i][c+t]-small[j][c+t];err+=weight*d*d;}}const score=Math.sqrt(err/(Math.max(1,union)*3))+35*(1-intersection/Math.max(1,union));if(score>=12&&score<68&&intersection/Math.max(1,union)>.55){near[i].push([j,score]);near[j].push([i,score]);}}}
 const edges=new Map();for(let i=0;i<near.length;i++){near[i].sort((a,b)=>a[1]-b[1]);for(const [j,dist] of near[i].slice(0,4)){const a=Math.min(i,j),b=Math.max(i,j);edges.set(a+':'+b,[a,b,Math.round(dist*10)/10]);}}
 const links=[...edges.values()].sort((a,b)=>a[2]-b[2]);
 const koby=chosen.map((p,i)=>[p,i]).filter(([p])=>/309-skill|362-skill|coby_capt/i.test(p));
 console.log('Koby',JSON.stringify(koby.map(([p,i])=>({path:p,similar:koby.filter(([,j])=>j!==i).map(([q,j])=>[q,Math.round(rms(small[i],small[j])*10)/10])}))));
 console.log('Sources',profileCount,'all',paths.length,'unique',chosen.length,'duplicate',dupes.length,'pairs',links.length,'range',links[0],links.at(-1));
 console.log('Top examples',JSON.stringify(links.slice(0,12).map(([a,b,d])=>[chosen[a],chosen[b],d])));
 assert(chosen.length>600&&links.length>100);
 const samples=links.slice(0,30).map(([a,b,d])=>[paths.indexOf(chosen[a]),paths.indexOf(chosen[b]),d]);
 await cdp('Emulation.setDeviceMetricsOverride',{width:1000,height:1000,deviceScaleFactor:1,mobile:false});
 await cdp('Runtime.evaluate',{expression: 'document.body.innerHTML='+JSON.stringify('<style>body{background:#192636;color:white;font:12px sans-serif;display:grid;grid-template-columns:repeat(5,1fr);gap:12px}div{padding:4px;background:#2b4051}img{width:80px;height:80px;object-fit:contain}p{margin:2px 0}</style>'+samples.map(([a,b,d])=>'<div><img src="/icon?i='+a+'"><img src="/icon?i='+b+'"><p>'+d+' '+paths[a].split('/').pop()+' / '+paths[b].split('/').pop()+'</p></div>').join(''))});await wait(1000);const ss=await cdp('Page.captureScreenshot',{format:'png'});await writeFile('memory-similar-preview.png',Buffer.from(ss.data,'base64'));
 await writeFile('opbr-memory-icons.js','// Generated by tools/build-memory-icons.mjs from the real profile and skill assets.\n(() => {\n  const pool = '+JSON.stringify(chosen,null,2)+';\n  const similar = '+JSON.stringify(links)+';\n  globalThis.OPBRMemoryIcons=Object.freeze({pool:Object.freeze(pool),similar:Object.freeze(similar)});\n})();\n');
 await writeFile('memory-bank-audit.json',JSON.stringify({profiles:profiles.length,profileCount,sourceCount:paths.length,unique:chosen.length,dupes,links:links.length,koby},null,2));
}finally{socket?.close();chrome.kill();server.close();}
