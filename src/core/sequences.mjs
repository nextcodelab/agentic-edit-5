const randomUUID=()=>globalThis.crypto.randomUUID();
const keys=['clips','overlays','captions','audio','videoLayers','markers','graphics','layout','trackStates'];
function capture(p){return Object.fromEntries(keys.map(k=>[k,structuredClone(p[k]??(k==='layout'?'fit':k==='trackStates'?{}:[]))]));}
function empty(){return capture({});}
/** Active sequence is edited in the normal project fields. Stored records are
 * synchronized when switching, creating, removing or renaming. */
function sync(p){
 if(!p.sequences?.length)return {...p,activeSequenceId:randomUUID(),sequences:[]};
 if(!p.sequences.some(s=>s.id===p.activeSequenceId))throw Error('Active sequence missing');
 return {...p,sequences:p.sequences.map(s=>s.id===p.activeSequenceId?{...s,...capture(p)}:s)};
}
/** Refresh the active snapshot without creating a sequence for older projects. */
export function syncActiveSequence(p){
 return p.sequences?.length?sync(p):p;
}
function initialized(p){
 if(p.sequences?.length)return sync(p);
 const id=randomUUID();
 return {...p,activeSequenceId:id,sequences:[{id,name:'Sequence 1',...capture(p)}]};
}
function activate(p,id){
 const s=p.sequences.find(x=>x.id===id);if(!s)throw Error('Sequence not found');
 return {...p,...capture(s),activeSequenceId:id,updatedAt:new Date().toISOString()};
}
export function createSequence(p,name,duplicate=false){
 const next=initialized(p),id=randomUUID();
 const label=String(name??'').trim()||'Sequence '+(next.sequences.length+1);
 if(label.length>120)throw Error('Invalid sequence name');
 const sequence={id,name:label,...(duplicate?capture(p):empty())};
 return activate({...next,sequences:[...next.sequences,sequence]},id);
}
export function switchSequence(p,id){
 const next=initialized(p);return activate(next,id);
}
export function removeSequence(p,id){
 const next=initialized(p);
 if(next.sequences.length<2)throw Error('Keep at least one sequence');
 const i=next.sequences.findIndex(s=>s.id===id);if(i<0)throw Error('Sequence not found');
 const sequences=next.sequences.filter(s=>s.id!==id);
 return id===next.activeSequenceId?activate({...next,sequences},sequences[Math.min(i,sequences.length-1)].id):{...next,sequences,updatedAt:new Date().toISOString()};
}
export function renameSequence(p,id,name){
 const next=initialized(p),label=String(name??'').trim();
 if(!id)id=next.activeSequenceId;
 if(!label||label.length>120||!next.sequences.some(s=>s.id===id))throw Error('Invalid sequence name or ID');
 return {...next,sequences:next.sequences.map(s=>s.id===id?{...s,name:label}:s),updatedAt:new Date().toISOString()};
}
