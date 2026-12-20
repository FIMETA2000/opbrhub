import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const project='demo-opbr-match-role';
const auth=process.env.FIREBASE_AUTH_EMULATOR_HOST, db=process.env.FIRESTORE_EMULATOR_HOST;
assert.match(auth||'',/^127\.0\.0\.1:\d+$/);
assert.match(db||'',/^127\.0\.0\.1:\d+$/);
const docs='projects/'+project+'/databases/(default)/documents', base='http://'+db+'/v1/'+docs;
const rq=(url,token,body,method=body?'POST':'GET')=>fetch(url,{method,
 headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
 body:body&&JSON.stringify(body)});
const code=async(p,n)=>{const r=await p;assert.equal(r.status,n,await r.clone().text());return r;};
const read=(path,token)=>rq(base+path,token);
const commit=(token,...writes)=>rq(base+':commit',token,{writes});
const sv=stringValue=>({stringValue});
const write=(p,fields)=>({update:{name:docs+p,fields}});
const remove=p=>({delete:docs+p});
const stamp=p=>({transform:{document:docs+p,fieldTransforms:[{fieldPath:'grantedAt',setToServerValue:'REQUEST_TIME'}]},currentDocument:{exists:false}});
const role=p=>'/character_matchup_editors/'+p;
const overrides='/character_matchup_overrides/';
const site='/site_roles/';
const id=n=>'10101010-0000-4000-8000-00000000000'+n;
async function signup(n){
 const {localId:uid,idToken:token}=await (await code(rq('http://'+auth+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',null,n?{email:n+'@local.test',password:'Fixture-Role-Only-815',returnSecureToken:true}:{returnSecureToken:true}),200)).json();
 return {uid,token};
}
const [owner,editor,member,anon]=await Promise.all([signup('owner'),signup('editor'),signup('member'),signup()]);
for(const [account,nick,cardId] of [[owner,'Owner',id(1)],[editor,'Editor',id(2)],[member,'Member',id(3)]]){
 await code(commit('owner',
  write('/player_profiles/'+account.uid,{nickname:sv(nick)}),
  write('/community_cards/'+cardId,{nick:sv(nick)}),
  write('/community_card_settings/'+account.uid,{cardId:sv(cardId)}),
  write('/community_card_owners/'+cardId,{uid:sv(account.uid)})
 ),200);
}
await code(commit('owner',write(site+owner.uid,{owner:{booleanValue:true}})),200);
const save=write(overrides+'310',{rows:sv('400000851,2,status;178,-2,range')});
await code(commit(owner.token,save),200);
for(const t of [editor.token,member.token,anon.token,null]){
 await code(commit(t,save),403);
 await code(commit(t,stamp(role(id(2)))),403);
}
await code(commit(owner.token,stamp(role(id(1)))),403);
await code(commit(owner.token,stamp(role(id(9)))),403);
await code(commit(owner.token,write(role(id(2)),{owner:{booleanValue:true}})),403);

let user=owner;
const context=vm.createContext({
 window:{},AbortSignal,Response,
 OPBRPlayerConfig:{projectId:project},
 OPBRAccountAPI:{identity:async()=>user?{id:user.uid,token:user.token}:null},
 OPBRMailAPI:{owner:async()=>user===owner},
 fetch:(url,opts)=>fetch(url.replace('https://firestore.googleapis.com','http://'+db),opts),
});
vm.runInContext(await readFile(new URL('../character-guide.js',import.meta.url),'utf8'),context);
const api=context.window.OPBRGuide;
assert.equal(await api.matchupEditorStatus(id(2)),false);
await api.setMatchupEditor(id(2),true);
assert.equal(await api.matchupEditorStatus(id(2)),true);
const row=await (await code(read(role(id(2))),200)).json();
assert.deepEqual(Object.keys(row.fields),['grantedAt']);
await code(read('/character_matchup_editors'),403);
await code(commit(editor.token,save),200);
const withNote=write(overrides+'310',{rows:sv('178,1,none'),notes:sv('178,'+Buffer.from('custom note; <b>literal</b>').toString('base64url'))});
await code(commit(owner.token,withNote),200);
await code(commit(editor.token,withNote),200);
for(const t of [member.token,anon.token,null])await code(commit(t,withNote),403);
for(const notes of ['bad','178,<b>','178,'+'a'.repeat(29500)])await code(commit(editor.token,write(overrides+'310',{rows:sv('178,1,none'),notes:sv(notes)})),403);
assert.equal((await (await code(read(overrides+'310'),200)).json()).fields.notes.stringValue,withNote.update.fields.notes.stringValue);
await code(commit(editor.token,write(overrides+'400000851',{rows:sv('178,1,treasure')})),200);
await code(commit(editor.token,write(overrides+'310',{rows:sv('178,0,custom')})),403);
await code(commit(editor.token,remove(overrides+'400000851')),200);
await code(commit(member.token,save),403);
await code(commit(editor.token,stamp(role(id(3)))),403);
await code(commit(editor.token,remove(role(id(2)))),403);
await code(commit(editor.token,write(site+editor.uid,{owner:{booleanValue:true}})),403);
await code(commit(editor.token,write('/community_owner_badge/current',{cardId:sv(id(2))})),403);
user=editor;
await assert.rejects(api.setMatchupEditor(id(3),true),/Not site owner/);
await code(read(overrides+'310'),200);

user=owner;
await api.setMatchupEditor(id(2),false);
assert.equal(await api.matchupEditorStatus(id(2)),false);
await code(commit(editor.token,save),403);
await code(commit(editor.token,remove(overrides+'310')),403);
await code(read(overrides+'310'),200); // Revoking a role leaves its published edits in place.
console.log('PASS: owner-only grant/revoke, badge, normal users unchanged, both matchup directions and nine-digit IDs, no other privileges, immediate revocation');
