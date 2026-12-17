import {pathToFileURL} from "node:url";
// An opt-in mirror of public post references, not copies of third-party content.
// The production site is never pushed or redeployed by this job.
const branch='opbr-x-feed', path='opbr-posts.json', account='OPBR_global';
async function jsonRequest(url, token, data){
 const r=await fetch(url,{
  method:data?'POST':'GET',
  headers:{Authorization:'Bearer '+token,Accept:'application/json','User-Agent':'OPBRBase-feed','Content-Type':'application/json'},
  ...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(15000)
 });
 if(!r.ok)throw new Error('Request to '+new URL(url).hostname+' returned '+r.status);
 return r.json();
}
export function mergePosts(previous, incoming){
 const valid=x=>/^\d{15,22}$/.test(x?.id||'')&&typeof x.created_at==='string'&&Number.isFinite(Date.parse(x.created_at));
 return [...new Map([...previous,...incoming].filter(valid).map(p=>[p.id,{id:p.id,created_at:p.created_at}])).values()]
  .sort((a,b)=>BigInt(a.id)>BigInt(b.id)?-1:BigInt(a.id)<BigInt(b.id)?1:0);
}
async function run(env){
 const {GITHUB_REPOSITORY,GITHUB_TOKEN,GITHUB_SHA,OPBR_X_BEARER_TOKEN}=env;
 if(!OPBR_X_BEARER_TOKEN){console.log('Not configured: skipping X sync.');return;}
 if(!/^[\w.-]+\/[\w.-]+$/.test(GITHUB_REPOSITORY||'')||!GITHUB_TOKEN||!/^[0-9a-f]{40}$/.test(GITHUB_SHA||''))throw Error('Missing repository configuration');
 const api='https://api.github.com/repos/'+GITHUB_REPOSITORY, endpoint=api+'/contents/'+path;
 const gitHeaders={Authorization:'Bearer '+GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'OPBRBase-feed','Content-Type':'application/json'};
 const lookup=await fetch(endpoint+'?ref='+branch,{headers:gitHeaders,signal:AbortSignal.timeout(15000)});
 let previous=[], fileSha=null, userId=null;
 if(lookup.ok){
  const data=await lookup.json();
  const archive=JSON.parse(Buffer.from(data.content,'base64').toString('utf8'));
  if(archive.account!==account||!Array.isArray(archive.posts))throw Error('Invalid archive; not overwriting');
  previous=mergePosts([],archive.posts);fileSha=data.sha;
  userId=/^\d{1,25}$/.test(archive.user_id||'')?archive.user_id:null;
 }else if(lookup.status!==404)throw Error('GitHub archive lookup returned '+lookup.status);
 if(!userId){
  const info=await jsonRequest('https://api.x.com/2/users/by/username/'+account,OPBR_X_BEARER_TOKEN);
  userId=info?.data?.id;
  if(!/^\d{1,25}$/.test(userId||'')||info?.data?.username?.toLowerCase()!==account.toLowerCase())throw Error('X account lookup did not match');
 }
 const params=new URLSearchParams({'tweet.fields':'created_at',exclude:'replies,retweets',max_results:previous.length?'100':'20'});
 if(previous.length)params.set('since_id',previous[0].id);
 const incoming=[];
 for(let i=0;i<20;i++){
  const page=await jsonRequest('https://api.x.com/2/users/'+userId+'/tweets?'+params,OPBR_X_BEARER_TOKEN);
  if(page.errors?.length)throw Error('Incomplete response from X; archive left unchanged');
  incoming.push(...(page.data||[]));
  if(!previous.length||!page.meta?.next_token)break;
  if(i===19)throw Error('Feed pagination exceeded the safety limit; archive left unchanged');
  params.set('pagination_token',page.meta.next_token);
 }
 const posts=mergePosts(previous,incoming);
 if(fileSha&&posts.length===previous.length){console.log('No new public posts.');return;}
 const ref=await fetch(api+'/git/ref/heads/'+branch,{headers:gitHeaders,signal:AbortSignal.timeout(15000)});
 if(ref.status===404)await jsonRequest(api+'/git/refs',GITHUB_TOKEN,{ref:'refs/heads/'+branch,sha:GITHUB_SHA});
 else if(!ref.ok)throw Error('GitHub branch lookup returned '+ref.status);
 const content=Buffer.from(JSON.stringify({account,user_id:userId,posts})+'\n').toString('base64');
 const saved=await fetch(endpoint,{method:'PUT',headers:gitHeaders,body:JSON.stringify({message:'Update official OPBR post references',content,branch,...(fileSha?{sha:fileSha}:{})}),signal:AbortSignal.timeout(15000)});
 if(!saved.ok)throw Error('GitHub archive update returned '+saved.status);
 console.log('Official archive contains '+posts.length+' public post references.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 await run(process.env).catch(e=>{console.error(e.message);process.exitCode=1;});
}
