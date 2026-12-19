import roster from '../../opbr-token-roster.json';
import {compileRoster, createTokenService, createHttpHandler, stateDefault, wallet} from './core.mjs';
import {buyWithGems, createFirestoreGemSum} from './gem-purchase.mjs';
import {firebasePlayerAuth, firebaseWriterAuth, firestoreTokenStore} from './firebase.mjs';

const options=compileRoster(roster);
const origins=Object.freeze(['https://opbrbase.web.app','https://opbrbase.firebaseapp.com']);
let handler=null;
function configured(env){
 if(!env?.TOKEN_EDGE_LIMIT||!env?.TOKEN_ACCOUNT_LIMIT)throw Error('Worker rate limit bindings missing');
 const shared={project:env.FIREBASE_PROJECT,apiKey:env.FIREBASE_PUBLIC_API_KEY};
 const token=firebaseWriterAuth({...shared,uid:env.OPBR_TOKEN_WRITER_UID,refreshToken:env.OPBR_TOKEN_WRITER_REFRESH_TOKEN});
 const store=firestoreTokenStore({...shared,token});
 return createHttpHandler({
  service:createTokenService({store,roster:options,buyGem:(uid,itemId,{playerToken}={})=>buyWithGems({
   uid,itemId,store,initialState:stateDefault,wallet,
   sumGemAwards:createFirestoreGemSum({project:shared.project,token:async()=>playerToken})
  })}),
  authenticate:firebasePlayerAuth(shared),origins,
  gate:async request=>Boolean((await env.TOKEN_EDGE_LIMIT.limit({key:request.headers.get('cf-connecting-ip')||'unknown'})).success),
  allowOverride:async uid=>Boolean((await env.TOKEN_ACCOUNT_LIMIT.limit({key:uid})).success)
 });
}
export default { async fetch(request,env){
 try{handler ||=configured(env);return await handler(request);}
 catch{return new Response('{"error":"TEMPORARILY_UNAVAILABLE"}',{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
} };
