import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {extname} from 'node:path';
import {Readable} from 'node:stream';
const types={'.mp4':'video/mp4','.m4v':'video/mp4','.mov':'video/quicktime','.webm':'video/webm','.mkv':'video/x-matroska','.avi':'video/x-msvideo',
 '.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.aac':'audio/aac','.flac':'audio/flac','.ogg':'audio/ogg',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.bmp':'image/bmp','.tif':'image/tiff','.tiff':'image/tiff'};
/** Parse a single HTTP byte range. Null denotes an invalid or unsatisfiable range. */
export function parseByteRange(header,size){
 if(!Number.isSafeInteger(size)||size<1||typeof header!=='string')return null;
 const match=/^bytes=(\d*)-(\d*)$/.exec(header.trim());
 if(!match||(!match[1]&&!match[2]))return null;
 if(!match[1]){
  const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<1)return null;
  return {start:Math.max(0,size-suffix),end:size-1};
 }
 const start=Number(match[1]),end=match[2]?Number(match[2]):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return null;
 return {start,end:Math.min(end,size-1)};
}
/** Stream registered media with explicit byte ranges for Chromium seeking. */
export async function mediaResponse(path,request){
 const headers=new Headers({'Accept-Ranges':'bytes','Access-Control-Allow-Origin':'*',
  'Access-Control-Expose-Headers':'Accept-Ranges, Content-Length, Content-Range',
  'Content-Type':types[extname(path).toLowerCase()]??'application/octet-stream'});
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers});
 let size;
 try{const info=await stat(path);if(!info.isFile())throw Error();size=info.size;}
 catch{return new Response(null,{status:404,headers});}
 const range=request.headers.get('range');
 const bounds=range?parseByteRange(range,size):null;
 if(range&&!bounds){headers.set('Content-Range','bytes */'+size);return new Response(null,{status:416,headers});}
 const start=bounds?.start??0,end=bounds?.end??size-1;
 headers.set('Content-Length',String(Math.max(0,end-start+1)));
 if(bounds)headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
 const body=request.method==='HEAD'||!size?null:Readable.toWeb(createReadStream(path,{start,end,signal:request.signal}));
 return new Response(body,{status:bounds?206:200,headers});
}
