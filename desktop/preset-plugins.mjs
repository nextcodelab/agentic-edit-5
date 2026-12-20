import {mkdir,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {validatePreset} from '../src/core/preset-plugins.mjs';
const safe=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id);
function path(root,id){if(!safe(id))throw Error('Invalid preset ID');return join(root,id+'.json');}
export async function installPreset(root,json){
 if(typeof json!=='string'||Buffer.byteLength(json,'utf8')>65536)throw Error('Invalid preset size');
 const p=validatePreset(JSON.parse(json));await mkdir(root,{recursive:true});
 await writeFile(path(root,p.id),JSON.stringify(p,null,2),{encoding:'utf8',flag:'wx'});return p;
}
export async function listPresets(root){
 let names;try{names=await readdir(root);}catch(e){if(e.code==='ENOENT')return [];throw e;}
 const result=[];
 for(const name of names){if(!name.endsWith('.json')||!safe(name.slice(0,-5)))continue;
  try{const p=validatePreset(JSON.parse(await readFile(path(root,name.slice(0,-5)),'utf8')));if(p.id+'.json'===name)result.push(p);}catch{}
 }
 return result.sort((a,b)=>a.name.localeCompare(b.name));
}
export async function exportPreset(root,id){
 const p=validatePreset(JSON.parse(await readFile(path(root,id),'utf8')));
 if(p.id!==id)throw Error('Preset ID mismatch');
 return JSON.stringify(p,null,2);
}
export async function removePreset(root,id){await rm(path(root,id),{force:true});}
