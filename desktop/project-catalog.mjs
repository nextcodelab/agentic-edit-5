import {mkdir,readFile,writeFile,rename,rm,stat} from 'node:fs/promises';
import {join,resolve,basename,dirname,extname,isAbsolute} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validate} from '../src/core/project.mjs';
import {clipSourcePosition} from '../src/core/clip-time.mjs';
import {trackHidden} from '../src/core/track-state.mjs';
import {thumbnail} from './thumbnail.mjs';
const catalogPath=root=>join(root,'recent-projects.json');
function projectPath(path){
 if(typeof path!=='string'||!isAbsolute(path)||extname(path).toLowerCase()!=='.aepstudio')throw Error('Invalid project path');
 return resolve(path);
}
async function writeCatalog(root,entries){
 await mkdir(root,{recursive:true});const temp=catalogPath(root)+'.'+randomUUID()+'.tmp';
 try{await writeFile(temp,JSON.stringify(entries,null,2),{flag:'wx'});await rename(temp,catalogPath(root));}
 finally{await rm(temp,{force:true}).catch(()=>{});}
}
async function readCatalog(root){
 let entries;try{entries=JSON.parse(await readFile(catalogPath(root),'utf8'));}catch(e){if(e.code==='ENOENT')return [];throw e;}
 if(!Array.isArray(entries))throw Error('Invalid project catalog');
 return entries.slice(0,100);
}
export async function listRecentProjects(root){
 const entries=await readCatalog(root);
 const result=[];
 for(const item of entries){
  try{const path=projectPath(item.path);let exists=true;try{exists=(await stat(path)).isFile();}catch{exists=false;}
   result.push({path,name:String(item.name||basename(path,extname(path))).slice(0,120),updatedAt:String(item.updatedAt||''),exists});
  }catch{}
 }
 return result;
}
/** A representative source image for the active sequence, prioritized by time and track. */
function posterCandidates(project){
 const index=new Map(project.assets.map(asset=>[asset.id,asset]));
 const candidates=[];
 let cursor=0;
 for(const clip of project.clips){
  if(!trackHidden(project,'main')&&!clip.gap){
   const frame=Math.min(clip.frames-1,Math.floor(project.fps*.35));
   candidates.push({asset:index.get(clip.assetId),seconds:clipSourcePosition(clip,frame)/project.fps,start:cursor,track:0});
  }
  cursor+=clip.frames;
 }
 for(const layer of project.videoLayers??[]){
  if(!trackHidden(project,'video:'+layer.track))candidates.push({
   asset:index.get(layer.assetId),seconds:layer.inFrame/project.fps,start:layer.startFrame,track:layer.track
  });
 }
 for(const layer of project.overlays??[]){
  if(!trackHidden(project,'support'))candidates.push({
   asset:index.get(layer.assetId),seconds:layer.inFrame/project.fps,start:layer.startFrame,track:-1
  });
 }
 candidates.sort((a,b)=>a.start-b.start||b.track-a.track);
 return [...candidates,...project.assets.map(asset=>({asset,seconds:undefined}))];
}

/** Lazy details for an existing catalog entry. The renderer never supplies a media path. */
export async function recentProjectDetails(root,path,tools,cacheDir){
 path=projectPath(path);
 const normalize=value=>process.platform==='win32'?value.toLowerCase():value;
 const entries=await readCatalog(root);
 const match=entries.some(item=>{
  try{return normalize(projectPath(item.path))===normalize(path);}catch{return false;}
 });
 if(!match)throw Error('Project is not in recent files');
 const p=validate(JSON.parse(await readFile(path,'utf8')));
 let poster=null;
 const attempted=new Set();
 for(const {asset,seconds} of posterCandidates(p)){
  if(!asset||asset.kind==='audio'||!asset.width||!asset.height||!isAbsolute(asset.path)||attempted.has(asset.path))continue;
  if(attempted.size>=3)break;
  attempted.add(asset.path);
  try{poster=await thumbnail(asset,tools,cacheDir,seconds);}catch{}
  if(poster)break;
 }
 return {poster,width:p.width,height:p.height,fps:p.fps,durationFrames:p.clips.reduce((total,clip)=>total+clip.frames,0),
  assetCount:p.assets.length,sequenceCount:p.sequences?.length??1};
}
export async function rememberProject(root,path,project){
 path=projectPath(path);validate(project);
 const entries=await listRecentProjects(root);
 const same=p=>process.platform==='win32'?p.toLowerCase()===path.toLowerCase():p===path;
 const entry={path,name:project.name,updatedAt:new Date().toISOString()};
 await writeCatalog(root,[entry,...entries.filter(e=>!same(e.path)).map(({exists,...e})=>e)].slice(0,100));
 return listRecentProjects(root);
}
export async function forgetProject(root,path){
 path=projectPath(path);const entries=await listRecentProjects(root);
 const normalize=p=>process.platform==='win32'?p.toLowerCase():p;
 await writeCatalog(root,entries.filter(e=>normalize(e.path)!==normalize(path)).map(({exists,...e})=>e));
 return listRecentProjects(root);
}
export async function renameRecentProject(root,path,name){
 path=projectPath(path);
 const normalized=typeof name==='string'?name.trim():'';
 if(!normalized||normalized.length>120)throw Error('Project name must contain 1 to 120 characters');
 const entries=await listRecentProjects(root),same=p=>process.platform==='win32'?p.toLowerCase()===path.toLowerCase():p===path;
 if(!entries.some(entry=>same(entry.path)&&entry.exists))throw Error('Project is not in recent files');
 const project=validate(JSON.parse(await readFile(path,'utf8')));
 project.name=normalized;project.updatedAt=new Date().toISOString();validate(project);
 const temp=path+'.'+randomUUID()+'.tmp';
 try{await writeFile(temp,JSON.stringify(project,null,2),'utf8');await rename(temp,path);}
 finally{await rm(temp,{force:true}).catch(()=>{});}
 return rememberProject(root,path,project);
}
/** Delete only the registered project document; linked media is never touched. */
export async function deleteRecentProject(root,path){
 path=projectPath(path);
 const entries=await listRecentProjects(root),same=p=>process.platform==='win32'?p.toLowerCase()===path.toLowerCase():p===path;
 if(!entries.some(entry=>same(entry.path)&&entry.exists))throw Error('Project is not in recent files');
 await rm(path);return forgetProject(root,path);
}
/** Copy the project JSON to a new file. Media references continue to point to originals. */
export async function duplicateProject(source,destination){
 source=projectPath(source);destination=projectPath(destination);
 if(source.toLowerCase()===destination.toLowerCase())throw Error('Choose a different project file');
 const p=validate(JSON.parse(await readFile(source,'utf8')));
 const next={...p,id:randomUUID(),name:(p.name+' Copy').slice(0,120),updatedAt:new Date().toISOString()};
 await writeFile(destination,JSON.stringify(next,null,2),{encoding:'utf8',flag:'wx'});
 return next;
}
