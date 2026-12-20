import {readdir} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {randomUUID} from 'node:crypto';
const extensions=new Set(['.mp4','.mov','.mkv','.webm','.avi','.m4v','.mp3','.wav','.m4a','.aac','.flac','.ogg','.png','.jpg','.jpeg','.webp','.bmp','.tif','.tiff']);
/** Index local files without following symlinks or changing source media. */
export async function scanFolder(root,probe,{signal,onProgress=()=>{},limit=5000}={}){
 const files=[],failed=[],dirs=[{path:root,depth:0}];let visited=0;
 const check=()=>{if(signal?.aborted)throw Error('Folder scan cancelled');};
 while(dirs.length){
  check();const dir=dirs.pop();if(++visited>20000)throw Error('Folder contains too many directories');
  let entries;
  try{entries=await readdir(dir.path,{withFileTypes:true});}
  catch(e){if(!dir.depth)throw e;failed.push({path:dir.path,error:String(e.message??e)});continue;}
  for(const e of entries){
   const path=join(dir.path,e.name);
   if(e.isDirectory()&&dir.depth<8)dirs.push({path,depth:dir.depth+1});
   else if(e.isFile()&&extensions.has(extname(e.name).toLowerCase())){
    if(files.length>=limit)throw Error('Folder exceeds the media file limit');
    files.push(path);
   }
  }
 }
 const assets=[];let cursor=0,done=0;
 onProgress({done,total:files.length});
 const worker=async()=>{
  while(true){
   check();const index=cursor++;if(index>=files.length)return;
   try{assets.push({...await probe(files[index]),id:randomUUID()});}
   catch(e){if(signal?.aborted)throw Error('Folder scan cancelled');failed.push({path:files[index],error:String(e.message??e)});}
   onProgress({done:++done,total:files.length});
  }
 };
 const workers=await Promise.allSettled(Array.from({length:Math.min(3,files.length)},worker));
 const failure=workers.find(w=>w.status==='rejected');if(failure)throw failure.reason;
 check();
 return {assets:assets.sort((a,b)=>a.path.localeCompare(b.path)),failed};
}
