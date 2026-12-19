import roster from '../../opbr-token-roster.json';
import {compileRoster, createTokenService, createHttpHandler, stateDefault, wallet} from './core.mjs';
import {buyWithGems, createFirestoreGemSum} from './gem-purchase.mjs';
import {firebasePlayerAuth, firebaseWriterAuth, firestoreTokenStore} from './firebase.mjs';

import {firestoreShopPrice} from './price-config.mjs';

const options=compileRoster(roster);
const projects=new Set(['opbrbase','opbrbase-stage-261220']);
let handler=null;
function configured(env){
 if(!env?.TOKEN_EDGE_LIMIT||!env?.TOKEN_ACCOUNT_LIMIT)throw Error('Worker rate limit bindings missing');
 const shared={project:env.FIREBASE_PROJECT,apiKey:env.FIREBASE_PUBLIC_API_KEY};
 if(!projects.has(shared.project))throw Error('Firebase project is not an authorized OPBRBase environment');
 const origins=Object.freeze(['https://'+shared.project+'.web.app','https://'+shared.project+'.firebaseapp.com']);
 const token=firebaseWriterAuth({...shared,uid:env.OPBR_TOKEN_WRITER_UID,refreshToken:env.OPBR_TOKEN_WRITER_REFRESH_TOKEN});
 const store=firestoreTokenStore({...shared,token});
 return createHttpHandler({
  service:createTokenService({store,roster:options,readPrice:firestoreShopPrice(shared),buyGem:(uid,itemId,{playerToken,trustedPrice,validateQuote}={})=>buyWithGems({
   uid,itemId,store,initialState:stateDefault,wallet,trustedPrice,validateQuote,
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
