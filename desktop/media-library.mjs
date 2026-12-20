import {readFile,writeFile,mkdir,rename,rm} from 'node:fs/promises';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
function validate(entries){
 if(!Array.isArray(entries)||entries.length>100000)throw Error('Invalid media library');
 const ids=new Set(),paths=new Set();
 for(const e of entries){
  if(!e||typeof e.id!=='string'||ids.has(e.id)||!e.asset||typeof e.asset.path!=='string'||paths.has(e.asset.path)||
   typeof e.asset.name!=='string'||!Number.isFinite(e.asset.duration)||e.asset.duration<=0||
   typeof e.favorite!=='boolean'||!Array.isArray(e.tags)||e.tags.some(t=>typeof t!=='string'||t.length>80)||e.tags.length>32)throw Error('Invalid media library entry');
  ids.add(e.id);paths.add(e.asset.path);
 }
 return entries;
}
export async function loadLibrary(path){
 try{return validate(JSON.parse(await readFile(path,'utf8')));}
 catch(e){if(e.code==='ENOENT')return [];throw e;}
}
export async function saveLibrary(path,entries){
 validate(entries);await mkdir(dirname(path),{recursive:true});
 const temp=path+'.'+randomUUID()+'.tmp';
 try{await writeFile(temp,JSON.stringify(entries,null,2),'utf8');await rename(temp,path);}
 finally{await rm(temp,{force:true}).catch(()=>{});}
}
export function addLibraryAsset(entries,asset){
 validate(entries);
 const existing=entries.find(e=>e.asset.path===asset.path);
 if(existing)return entries;
 return validate([...entries,{id:randomUUID(),asset:{...asset},tags:[],favorite:false}]);
}
export function addLibraryAssets(entries,assets){
 validate(entries);
 const key=p=>process.platform==='win32'?p.toLowerCase():p,paths=new Set(entries.map(e=>key(e.asset.path)));
 const next=[...entries];
 for(const asset of assets){
  if(paths.has(key(asset.path)))continue;
  paths.add(key(asset.path));next.push({id:randomUUID(),asset:{...asset},tags:[],favorite:false});
 }
 return validate(next);
}
export function updateLibraryEntry(entries,id,patch){
 validate(entries);if(!entries.some(e=>e.id===id))throw Error('Library entry not found');
 return validate(entries.map(e=>e.id===id?{...e,...(patch.tags!==undefined?{tags:patch.tags}:{}),...(patch.favorite!==undefined?{favorite:patch.favorite}:{})}:e));
}
export function removeLibraryEntry(entries,id){return validate(entries.filter(e=>e.id!==id));}
