import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash, randomUUID } from 'node:crypto';
import { stat, mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
const run=promisify(execFile);
const pending=new Map();
let active=0;
const waiters=[];
async function slot(fn){
 if(active>=3)await new Promise(resolve=>waiters.push(resolve));
 else active++;
 try{return await fn();}finally{const next=waiters.shift();if(next)next();else active--;}
}
export async function thumbnail(asset,tools,cacheDir,seconds){
 if(asset.kind==='audio'||!asset.width||!asset.height)return null;
 const s=await stat(asset.path);
 const at=asset.kind==='image'?0:Number.isFinite(seconds)?Math.max(0,Math.min(Math.max(0,asset.duration-0.05),Math.round(seconds*2)/2)):Math.max(0,Math.min(5,asset.duration*0.15));
 const key=createHash('sha256').update(JSON.stringify(['v2',asset.path,s.size,s.mtimeMs,at])).digest('hex');
 const path=join(cacheDir,key+'.jpg');
 const existing=pending.get(path);if(existing)return existing;
 const task=slot(async()=>{
  try{return 'data:image/jpeg;base64,'+(await readFile(path)).toString('base64');}catch{}
  const {stdout}=await run(tools.ffmpeg||'ffmpeg',['-v','error','-ss',String(at),'-i',asset.path,'-frames:v','1','-vf','scale=240:136:force_original_aspect_ratio=decrease','-f','image2pipe','-vcodec','mjpeg','pipe:1'],{encoding:'buffer',maxBuffer:4*1024*1024,windowsHide:true,timeout:30000});
  if(!stdout.length)throw Error('No thumbnail frame');
  await mkdir(cacheDir,{recursive:true});
  const tmp=path+'.'+randomUUID()+'.tmp';
  try{await writeFile(tmp,stdout);await rename(tmp,path);}finally{await rm(tmp,{force:true}).catch(()=>{});}
  return 'data:image/jpeg;base64,'+stdout.toString('base64');
 });
 pending.set(path,task);
 try{return await task;}finally{pending.delete(path);}
}
