import {mkdir,readFile,writeFile,rename,rm,copyFile,stat,realpath} from 'node:fs/promises';
import {join,resolve,extname,relative,isAbsolute,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validate} from '../src/core/project.mjs';
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);
function folder(root,id){if(!safeId(id))throw Error('Invalid project ID');return join(root,id);}
function inside(root,path){
 const rel=relative(root,path);
 return !!rel&&rel!=='..'&&!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&!isAbsolute(rel);
}
async function bundleFile(root,dir,path){
 if(typeof path!=='string'||isAbsolute(path)||path.includes('\\')||!inside(resolve(root,dir),resolve(root,path)))throw Error('Invalid bundle path');
 const actualRoot=await realpath(root),actualDir=await realpath(join(root,dir)),actual=await realpath(resolve(root,path));
 if(!inside(actualRoot,actualDir)||!inside(actualDir,actual)||(await stat(actual)).isFile()===false)throw Error('Invalid bundle path');
 return actual;
}
async function mapProjectLuts(project,transform){
 const mapLayers=async layers=>{
  if(!Array.isArray(layers))throw Error('Invalid video layers');
  return Promise.all(layers.map(async layer=>{
   const lut=layer.visual?.lut;if(lut===undefined)return layer;
   if(typeof lut!=='string'||extname(lut).toLowerCase()!=='.cube')throw Error('Invalid LUT path');
   return {...layer,visual:{...layer.visual,lut:await transform(lut)}};
  }));
 };
 const result={...project};
 if(project.videoLayers!==undefined)result.videoLayers=await mapLayers(project.videoLayers);
 if(project.sequences!==undefined){
  if(!Array.isArray(project.sequences))throw Error('Invalid sequences');
  result.sequences=[];
  for(const sequence of project.sequences){
   // Active fields are authoritative until the next sequence switch.
   const layers=sequence.id===project.activeSequenceId?project.videoLayers:sequence.videoLayers;
   result.sequences.push(layers===undefined?sequence:{...sequence,videoLayers:await mapLayers(layers)});
  }
 }
 return result;
}
function validateSequences(project){
 validate(project);
 for(const s of project.sequences??[]){
  // Each stored sequence shares the project's media pool and format.
  validate({...project,...s,id:project.id,name:project.name,sequences:undefined,activeSequenceId:undefined});
 }
 return project;
}
async function atomic(path,value){
 const tmp=path+'.'+randomUUID()+'.tmp';
 try{await writeFile(tmp,JSON.stringify(value,null,2),'utf8');await rename(tmp,path);}
 finally{await rm(tmp,{force:true}).catch(()=>{});}
}
export async function snapshot(root,project,label=''){
 validate(project);
 const dir=folder(root,project.id);await mkdir(dir,{recursive:true});
 const id=randomUUID(),createdAt=new Date().toISOString();
 const entry={id,createdAt,label:String(label).slice(0,120),project};
 await atomic(join(dir,id+'.json'),entry);
 return {id,createdAt,label:entry.label};
}
export async function listVersions(root,projectId){
 const {readdir}=await import('node:fs/promises');
 const dir=folder(root,projectId);
 let names;try{names=await readdir(dir);}catch(e){if(e.code==='ENOENT')return [];throw e;}
 const entries=[];
 for(const name of names.filter(n=>/^[a-f0-9-]{36}\.json$/.test(n))){
  try{const v=JSON.parse(await readFile(join(dir,name),'utf8'));if(v.id&&v.createdAt)entries.push({id:v.id,createdAt:v.createdAt,label:v.label});}catch{}
 }
 return entries.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export async function restoreVersion(root,projectId,versionId){
 if(!safeId(versionId))throw Error('Invalid version ID');
 const v=JSON.parse(await readFile(join(folder(root,projectId),versionId+'.json'),'utf8'));
 if(v.id!==versionId||v.project.id!==projectId)throw Error('Version mismatch');
 return validate(v.project);
}
/** Create a new portable directory. Existing destinations are never overwritten. */
export async function exportBundle(project,destination){
 validateSequences(project);
 await mkdir(destination); // exclusive
 try{
  const mediaDir=join(destination,'media');await mkdir(mediaDir);
  const assets=[];
  for(const asset of project.assets){
   if(!safeId(asset.id))throw Error('Invalid asset ID');
   const ext=extname(asset.path).toLowerCase().replace(/[^.a-z0-9]/g,'').slice(0,12);
   const name=asset.id+ext, target=join(mediaDir,name);
   await copyFile(asset.path,target);
   assets.push({...asset,path:'media/'+name});
  }
  const luts=new Map();
  const mapped=await mapProjectLuts(project,async lut=>{
   const source=await realpath(lut);
   if(!luts.has(source)){
    const lutDir=join(destination,'luts');await mkdir(lutDir,{recursive:true});
    const name='lut-'+luts.size+'.cube';luts.set(source,'luts/'+name);await copyFile(source,join(lutDir,name));
   }
   return luts.get(source);
  });
  await atomic(join(destination,'project.aepbundle.json'),{format:1,project:{...mapped,assets}});
 }catch(e){await rm(destination,{recursive:true,force:true});throw e;}
 return join(destination,'project.aepbundle.json');
}
/** Read a bundle without modifying its contents. Reject paths escaping its media folder. */
export async function readBundle(manifest){
 const data=JSON.parse(await readFile(manifest,'utf8'));
 if(data.format!==1||!data.project||!Array.isArray(data.project.assets))throw Error('Invalid bundle');
 const root=resolve(dirname(manifest));
 const assets=[];
 for(const a of data.project.assets){
  const path=await bundleFile(root,'media',a.path);
  assets.push({...a,path});
 }
 const paths=new Map();
 const mapped=await mapProjectLuts(data.project,async lut=>{
  if(!paths.has(lut))paths.set(lut,await bundleFile(root,'luts',lut));
  return paths.get(lut);
 });
 return validateSequences({...mapped,assets});
}
