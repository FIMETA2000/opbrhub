import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs';
import cp from 'node:child_process';
import os from 'node:os';
const root=process.cwd();
const chrome=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
async function browserTest(){
 const check=(v,msg)=>{if(!v)throw new Error(msg);};
 const wait=async(fn,s)=>{for(let i=0;i<250;i++){const r=fn();if(r)return r;await new Promise(r=>setTimeout(r,50));}throw Error(s);};
 try{
  for(const width of [360,1150]){
   const f=document.createElement('iframe');f.width=width;f.height=1200;document.body.append(f);f.src='/fixture?en='+(width===1150?1:0)+'#profile/293';
   const q=s=>f.contentDocument.querySelector(s), qa=s=>[...f.contentDocument.querySelectorAll(s)];
   const click=s=>q(s).click();
   const a=s=>'[data-support-action='+s+']';
   await wait(()=>q('[data-community-support]'),'support on Lucci profile').catch(e=>{throw Error(e.message+' '+f.contentDocument.body.innerText.slice(0,400)+' '+JSON.stringify(f.contentWindow.fixtureErrors||[])+' '+typeof f.contentWindow.OPBRCommunitySupport);});
   const win=f.contentWindow, setup=win.testSupport, host=q('[data-community-support]');
   check(f.contentDocument.documentElement.lang===(width===1150?'en':'ru'),'language');
   check(setup.read===0,'no eager Firestore reads');
   host.querySelector('details').open=true;
   await wait(()=>host.querySelector('[data-cs-list] .cs-card'),'public listing');
   check(host.querySelector('.cs-card h4').textContent==='Test <b>title</b>'&&!host.querySelector('.cs-card h4 b'),'escaped content');
   check(qa('[data-community-support] .cs-mini li').length===10,'all 10 selection cells visible');
   click(a('propose'));check(q('.cs-dialog[open] a[href="#player/login"]'),'guests directed to sign-in');
   click('.cs-dialog '+a('close'));await wait(()=>!q('.cs-dialog'),'close login dialog');
   setup.signed=true;win.dispatchEvent(new win.Event('opbr:community-auth'));
   click(a('propose'));check(q('.cs-dialog[open]'),'composer open');
   check(q('.cs-dialog').getBoundingClientRect().width<width,'dialog fits viewport');
   const search=q('.cs-form input[type=search]');search.value='Гунко';search.dispatchEvent(new win.Event('input'));
   check(qa('.cs-grid button').length===1&&q('.cs-grid button').dataset.csUnit==='365','RU search on both languages');
   click('.cs-grid button');check(q('.cs-selected b').textContent==='1/10','select one');
   click('.cs-selected button');check(q('.cs-selected b').textContent==='0/10','remove one');
   click(a('import'));check(q('.cs-selected b').textContent==='10/10','reuse builder');
   q('.cs-form input[name=title]').value='Blue Defense';
   click('.cs-form button[type=submit]');
   await wait(()=>!q('.cs-dialog')&&setup.submitted,'successful submit');
   check(setup.submitted.length===10&&new Set(setup.submitted).size===10,'10 distinct character versions');
   click(a('mine'));await wait(()=>q('[data-cs-records] [data-state=pending]'),'private pending status');
   check(!host.querySelector('[data-cs-list]').textContent.includes('Blue Defense'),'pending not public');
   const main=f.contentDocument.querySelector('#page');win.OPBRCommunitySupport.moderation(main);
   await wait(()=>q('.cs-moderation '+a('approve')),'admin sees requested lineup');
   click('.cs-moderation '+a('approve'));await wait(()=>setup.approved===true&&!q('.cs-moderation '+a('approve')),'admin approves, queue clears');
   f.remove();
  }
  document.querySelector('pre').textContent='PASS guest, no eager query, mobile and desktop, RU search in both languages, builder import, pending status, moderation';
 }catch(e){document.querySelector('pre').textContent='FAIL '+e.stack;}
}
const fixture=String.raw`
<script>
const pool=REAL_OPBR.characters.slice(0,10).map(c=>c.id), s=window.testSupport={read:0,signed:false,approved:false};
const row={id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',character:'293',title:'Test <b>title</b>',author:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',nick:'Player',ids:pool,note:'Test',status:'pending'};
window.OPBRSupportBuilder={savedLineup:()=>pool};
window.OPBRCommunitySupportAPI={viewer:()=>s.signed,login:()=>'#player/login',roster:()=>REAL_OPBR.characters,
 list:async()=>{s.read++;return {rows:[row],next:null}},mine:async()=>s.submitted?[{...row,title:'Blue Defense'}]:[],
 submit:async(id,form)=>{s.submitted=form.ids;},queue:async()=>s.approved?[]:[row],resolve:async(r,yes)=>{s.approved=yes;}};

</script>
`;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/test'){res.setHeader('Content-Type',types['.html']);return res.end('<meta charset=utf-8><pre>Testing</pre><script>('+browserTest.toString()+')()</script>');}
 if(url.pathname==='/fixture'){res.setHeader('Content-Type',types['.html']);const lang=url.searchParams.get('en')==='1'?'en':'ru';const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<script src="opbr-language.js',"<script>localStorage.setItem('opbr.ui.language.v1','"+lang+"')</script>"+'<script src="opbr-language.js').replace('<meta charset="utf-8">','<meta charset="utf-8"><script>window.fixtureErrors=[];window.addEventListener("error",e=>fixtureErrors.push(e.message+" "+e.filename+":"+e.lineno));const ce=console.error;console.error=(...a)=>{fixtureErrors.push(...a.map(x=>x?.stack||String(x)));ce(...a)};</script>');return res.end(html.replace('<script src="app.js',fixture+'<script src="app.js'));}
 const file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',()=>{
 const h=cp.spawn(chrome,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'opbr-cs-chrome-')),'--virtual-time-budget=25000','--dump-dom','http://127.0.0.1:'+server.address().port+'/test'],{windowsHide:true});
 let out='';h.stdout.on('data',d=>out+=d);h.on('error',e=>{console.error(e.message);server.close();process.exitCode=1;});
 h.on('close',()=>{const result=out.match(/<pre>([\s\S]*?)<\/pre>/)?.[1]||'FAIL no output';console.log(result);if(!result.startsWith('PASS'))process.exitCode=1;server.close();});
});
