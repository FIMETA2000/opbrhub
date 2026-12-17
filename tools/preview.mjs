import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const server=createServer(async(req,res)=>{
 try{
  let path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(path.endsWith('/'))path+='index.html';
  const type=types[extname(path)];
  if(req.headers.host!=='127.0.0.1:8189'||!type||!/^\/(?:[a-z\d_-]+\/)*[a-z\d_. ()'-]+$/i.test(path)||path.startsWith('/node_modules/'))throw Error();
  const bytes=await readFile(new URL('..'+path,import.meta.url));
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end()}
});
server.listen(8189,'127.0.0.1',()=>console.log('http://127.0.0.1:8189/editor.html'));
