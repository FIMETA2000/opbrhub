export const SLOT_COUNT=3;
export function parseSlots(ids,exists){
 const a=Array.isArray(ids)?ids:[];
 return Array.from({length:SLOT_COUNT},(_,i)=>{
  const raw=a[i];
  const n=typeof raw==='number'||typeof raw==='string'&&/^\d+$/.test(raw)?Number(raw):null;
  return Number.isSafeInteger(n)&&n>0&&exists(n)?n:null;
 });
}
export function placeMedal(slots,index,id,from=null){
 if(!Number.isInteger(index)||index<0||index>=SLOT_COUNT||!Number.isSafeInteger(id)||id<=0)return slots;
 if(from!==null&&(!Number.isInteger(from)||from<0||from>=SLOT_COUNT||slots[from]!==id))return slots;
 if(from===index||from===null&&slots[index]===id)return slots;
 const next=[...slots];
 if(from!==null)next[from]=slots[index]??null;
 next[index]=id;
 return next;
}
export function slotQuery(slots){return slots.reduceRight((r,v)=>r.length||v!==null?[v??'',...r]:r,[]).join(',');}
