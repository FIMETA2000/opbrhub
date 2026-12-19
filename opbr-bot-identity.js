(()=>{
 'use strict';
 const name='TanaP BOT', id='6e3234a3-d89e-4e63-96e6-06414ccdad28', avatar=178;
 const matches=row=>row?.nick===name&&(row.authorId||row.id)===id;
 globalThis.OPBRBotIdentity=Object.freeze({name,id,avatar,matches});
})();