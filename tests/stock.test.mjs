import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {searchStock,downloadStock} from '../desktop/stock.mjs';
test('search sends key only to API and returns attributed thumbnails',async()=>{
 const calls=[];
 const fetchImpl=async(url,options)=>{
  calls.push({url,options});
  if(url.startsWith('https://api.pexels.com/'))return Response.json({photos:[{id:123,width:1920,height:1080,
   url:'https://www.pexels.com/photo/test-123/',photographer:'Artist',
   src:{original:'https://images.pexels.com/photos/123/original.jpg',small:'https://images.pexels.com/photos/123/small.jpg'}}]});
  return new Response(Buffer.from([1,2,3]),{headers:{'content-type':'image/jpeg'}});
 };
 const [item]=await searchStock({query:'ocean'},'secret',{fetchImpl});
 assert.equal(item.author,'Artist');assert.match(item.thumbnail,/^data:image\/jpeg;base64,/);
 assert.equal(calls[0].options.headers.Authorization,'secret');assert.equal(calls[1].options.headers,undefined);
});
test('downloads reject untrusted hosts and redirects and clean partial files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-stock-test-'));
 const item={kind:'image',downloadUrl:'https://images.pexels.com/photo.jpg',pageUrl:'https://www.pexels.com/photo/test-123/',author:'Artist'};
 try{
  await assert.rejects(()=>downloadStock({...item,downloadUrl:'https://127.0.0.1/private'},dir,{fetchImpl:()=>{throw Error('unexpected');}}),/Untrusted/);
  await assert.rejects(()=>downloadStock(item,dir,{fetchImpl:async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1/'}})}),/Untrusted/);
  await assert.rejects(()=>downloadStock(item,dir,{maxBytes:2,fetchImpl:async()=>new Response('abc',{headers:{'content-type':'image/jpeg'}})}),/size limit/);
  assert.deepEqual(await readdir(dir),[]);
  const out=await downloadStock(item,dir,{fetchImpl:async()=>new Response('abc',{headers:{'content-type':'image/jpeg'}})});
  assert.equal((await readFile(out.path,'utf8')),'abc');assert.equal(out.author,'Artist');
 }finally{await rm(dir,{recursive:true,force:true});}
});
