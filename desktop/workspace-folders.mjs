import {isAbsolute,join,normalize,relative,resolve,sep,dirname} from 'node:path';
import {mkdir,readFile,realpath,rename,rm,stat,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

export const workspaceFolderKinds=['projects','assets','exports'];
export function defaultWorkspaceFolders(root){
 return {projects:join(root,'Projects'),assets:join(root,'Assets'),exports:join(root,'Exports')};
}
function checkedPath(path){
 if(typeof path!=='string'||!path.length||!isAbsolute(path)||path.includes('\0'))throw Error('Workspace folder must be an absolute path');
 return resolve(normalize(path));
}
function contains(root,path){
 const a=process.platform==='win32'?root.toLowerCase():root;
 const b=process.platform==='win32'?path.toLowerCase():path;
 const difference=relative(a,b);
 return difference===''||(!isAbsolute(difference)&&difference!=='..'&&!difference.startsWith('..'+sep));
}
export function validateWorkspaceFolders(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid workspace folders');
 const result=Object.fromEntries(workspaceFolderKinds.map(kind=>[kind,checkedPath(value[kind])]));
 for(let i=0;i<workspaceFolderKinds.length;i++)for(let j=i+1;j<workspaceFolderKinds.length;j++){
  const a=result[workspaceFolderKinds[i]],b=result[workspaceFolderKinds[j]];
  if(contains(a,b)||contains(b,a))throw Error('Projects, Assets and Exports folders must be separate');
 }
 return result;
}
export async function loadWorkspaceFolders(preferencePath,defaults){
 const fallback=validateWorkspaceFolders(defaults);
 try{return validateWorkspaceFolders({...fallback,...JSON.parse(await readFile(preferencePath,'utf8'))});}
 catch{return fallback;}
}
export async function saveWorkspaceFolders(preferencePath,value){
 const result=validateWorkspaceFolders(value);
 await mkdir(dirname(preferencePath),{recursive:true});
 const temporary=preferencePath+'.'+randomUUID()+'.tmp';
 try{await writeFile(temporary,JSON.stringify(result,null,2),'utf8');await rename(temporary,preferencePath);}
 finally{await rm(temporary,{force:true});}
 return result;
}
export function workspaceFolderPath(folders,kind){
 if(!workspaceFolderKinds.includes(kind))throw Error('Invalid workspace folder');
 return folders[kind];
}
export async function selectWorkspaceFolder(folders,kind,path){
 workspaceFolderPath(folders,kind);
 const resolved=await realpath(checkedPath(path));
 if(!(await stat(resolved)).isDirectory())throw Error('Select a folder');
 // Resolve existing paths too so junctions and symlinks cannot combine roles.
 const candidate={...folders,[kind]:resolved};
 const canonical=Object.fromEntries(await Promise.all(workspaceFolderKinds.map(async key=>[key,await realpath(candidate[key]).catch(()=>candidate[key])])));
 validateWorkspaceFolders(canonical);
 return validateWorkspaceFolders(candidate);
}
export async function ensureWorkspaceFolder(folders,kind){
 const path=workspaceFolderPath(folders,kind);
 await mkdir(path,{recursive:true});
 if(!(await stat(path)).isDirectory())throw Error('Workspace folder unavailable');
 return path;
}
export function suggestedWorkspaceFile(title,extension){
 const safe=String(title).replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').trim().replace(/[. ]+$/g,'').slice(0,120)||'Untitled project';
 const name=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safe)?'_'+safe:safe;
 return name+extension;
}
