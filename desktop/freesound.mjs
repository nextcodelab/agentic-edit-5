import {mkdir,open,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
function httpsUrl(raw,hosts){
 let u;try{u=new URL(raw);}catch{throw Error('Invalid sound URL');}
 if(u.protocol!=='https:'||!hosts.includes(u.hostname)||u.username||u.password||u.port)throw Error('Untrusted sound URL');
 return u;
}
export async function searchSounds(query,page,key,{fetchImpl=fetch}={}){
 if(typeof query!=='string'||!query.trim()||query.length>200||!Number.isInteger(page)||page<1||!key)throw Error('Invalid sound search');
 const url=new URL('https://freesound.org/apiv2/search/');
 for(const [k,v] of Object.entries({query:query.trim(),page:String(page),page_size:'12',fields:'id,name,username,previews,license,url,duration'}))url.searchParams.set(k,v);
 const response=await fetchImpl(url.href,{headers:{Authorization:'Token '+key},redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Freesound search failed ('+response.status+')');
 const data=await response.json();
 if(!Array.isArray(data.results))throw Error('Invalid Freesound response');
 return data.results.slice(0,12).flatMap(s=>{
  try{
   const preview=httpsUrl(s.previews?.['preview-hq-mp3'],['cdn.freesound.org']).href;
   const pageUrl=httpsUrl(s.url,['freesound.org','www.freesound.org']).href;
   const license=httpsUrl(String(s.license).replace(/^http:/,'https:'),['creativecommons.org','www.creativecommons.org','freesound.org']).href;
   if(!Number.isFinite(s.duration)||s.duration<=0)return [];
   return [{id:String(s.id),name:String(s.name),author:String(s.username),duration:s.duration,pageUrl,license,preview}];
  }catch{return [];}
 });
}
/** Freesound preview files retain their attribution and license metadata. */
export async function downloadSound(sound,directory,{fetchImpl=fetch}={}){
 let url=httpsUrl(sound.preview,['cdn.freesound.org']),response;
 for(let i=0;i<4;i++){
  response=await fetchImpl(url.href,{redirect:'manual',signal:AbortSignal.timeout(120000)});
  if([301,302,303,307,308].includes(response.status)){
   await response.body?.cancel();url=httpsUrl(new URL(response.headers.get('location'),url).href,['cdn.freesound.org']);continue;
  }
  break;
 }
 if(!response?.ok||!response.body)throw Error('Sound download failed');
 if(!(response.headers.get('content-type')??'').toLowerCase().includes('audio'))throw Error('Invalid sound response');
 await mkdir(directory,{recursive:true});
 const path=join(directory,'sound-'+randomUUID()+'.mp3'),file=await open(path,'wx');
 try{
  let size=0;for await(const chunk of response.body){
   size+=chunk.length;if(size>32*1024*1024)throw Error('Sound exceeds size limit');
   await file.writeFile(chunk);
  }
  if(!size)throw Error('Empty sound');await file.close();
  return path;
 }catch(e){await file.close().catch(()=>{});await rm(path,{force:true}).catch(()=>{});throw e;}
}
