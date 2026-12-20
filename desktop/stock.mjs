import {open,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

const mediaHosts=new Set(['images.pexels.com','videos.pexels.com']);
const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/quicktime':'mov'};
function safeMediaUrl(raw){
 let u;try{u=new URL(raw);}catch{throw Error('Invalid stock URL');}
 if(u.protocol!=='https:'||!mediaHosts.has(u.hostname)||u.username||u.password||u.port)throw Error('Untrusted stock URL');
 return u;
}
function pageUrl(raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&['www.pexels.com','pexels.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:'';}catch{return '';}
}
async function mediaFetch(raw,fetchImpl){
 let url=safeMediaUrl(raw);
 for(let i=0;i<4;i++){
  const response=await fetchImpl(url.href,{redirect:'manual',signal:AbortSignal.timeout(120000)});
  if([301,302,303,307,308].includes(response.status)){
   await response.body?.cancel();
   const location=response.headers.get('location');if(!location)throw Error('Invalid stock redirect');
   url=safeMediaUrl(new URL(location,url).href);continue;
  }
  if(!response.ok)throw Error('Stock download failed ('+response.status+')');
  return response;
 }
 throw Error('Too many stock redirects');
}
async function readLimited(response,limit,onChunk){
 const length=Number(response.headers.get('content-length'));
 if(length>limit){await response.body?.cancel();throw Error('Stock file exceeds size limit');}
 if(!response.body)throw Error('Empty stock response');
 let size=0;
 for await(const chunk of response.body){
  size+=chunk.length;if(size>limit)throw Error('Stock file exceeds size limit');
  await onChunk(chunk);
 }
 return size;
}
async function thumbnail(url,fetchImpl){
 const response=await mediaFetch(url,fetchImpl);
 const mime=(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase();
 if(!['image/jpeg','image/png','image/webp'].includes(mime))throw Error('Invalid thumbnail type');
 const chunks=[];await readLimited(response,1024*1024,c=>{chunks.push(Buffer.from(c));});
 return 'data:'+mime+';base64,'+Buffer.concat(chunks).toString('base64');
}
/** Search Pexels. The API key is sent only to api.pexels.com. */
export async function searchStock({query,kind='image',page=1,perPage=12},apiKey,{fetchImpl=fetch}={}){
 if(typeof apiKey!=='string'||!apiKey.trim()||typeof query!=='string'||!query.trim()||query.length>200||
  !['image','video'].includes(kind)||!Number.isInteger(page)||page<1||!Number.isInteger(perPage)||perPage<1||perPage>20)
  throw Error('Invalid stock search');
 const url=new URL('https://api.pexels.com/v1/'+(kind==='video'?'videos/':'')+'search');
 url.searchParams.set('query',query.trim());url.searchParams.set('page',String(page));url.searchParams.set('per_page',String(perPage));
 const response=await fetchImpl(url.href,{headers:{Authorization:apiKey},redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Pexels search failed ('+response.status+')');
 const chunks=[];await readLimited(response,8*1024*1024,c=>{chunks.push(Buffer.from(c));});
 const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 const rows=kind==='image'?data.photos:data.videos;
 if(!Array.isArray(rows))throw Error('Invalid Pexels response');
 const items=await Promise.all(rows.slice(0,perPage).map(async row=>{
  try{
   const files=kind==='video'?(row.video_files??[]).filter(f=>f.file_type==='video/mp4'&&f.width&&f.height).sort((a,b)=>Math.abs(a.width-1920)-Math.abs(b.width-1920)):[];
   const file=files[0],downloadUrl=kind==='image'?row.src?.original:file?.link;
   const thumb=kind==='image'?(row.src?.small??row.src?.medium):row.image;
   safeMediaUrl(downloadUrl);safeMediaUrl(thumb);
   const pageLink=pageUrl(row.url);if(!pageLink)return null;
   let thumbnailData='';try{thumbnailData=await thumbnail(thumb,fetchImpl);}catch{}
   return {id:String(row.id),kind,thumbnail:thumbnailData,downloadUrl,pageUrl:pageLink,
    author:kind==='image'?String(row.photographer??''):String(row.user?.name??''),
    width:Number(kind==='image'?row.width:file.width),height:Number(kind==='image'?row.height:file.height)};
  }catch{return null;}
 }));
 return items.filter(Boolean);
}
/** Download into an existing local directory without overwriting files. */
export async function downloadStock(item,directory,{fetchImpl=fetch,maxBytes=512*1024*1024}={}){
 if(!item||!['image','video'].includes(item.kind)||typeof directory!=='string'||!Number.isSafeInteger(maxBytes)||maxBytes<1)
  throw Error('Invalid stock download');
 const response=await mediaFetch(item.downloadUrl,fetchImpl);
 const mime=(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase(),ext=extensions[mime];
 if(!ext||!(item.kind==='image'?mime.startsWith('image/'):mime.startsWith('video/'))){await response.body?.cancel();throw Error('Unexpected stock media type');}
 const path=join(directory,'pexels-'+randomUUID()+'.'+ext);
 const file=await open(path,'wx');
 try{
  const bytes=await readLimited(response,maxBytes,async c=>{await file.writeFile(c);});
  if(!bytes)throw Error('Empty stock file');
  await file.close();
  return {path,author:String(item.author??''),pageUrl:pageUrl(item.pageUrl),provider:'Pexels'};
 }catch(e){await file.close().catch(()=>{});await rm(path,{force:true}).catch(()=>{});throw e;}
}
