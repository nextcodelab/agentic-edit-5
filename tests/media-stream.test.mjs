import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseByteRange,mediaResponse} from '../desktop/media-stream.mjs';

test('single byte ranges support bounds, suffixes and open ends',()=>{
 assert.deepEqual(parseByteRange('bytes=2-5',10),{start:2,end:5});
 assert.deepEqual(parseByteRange('bytes=7-',10),{start:7,end:9});
 assert.deepEqual(parseByteRange('bytes=-3',10),{start:7,end:9});
 assert.deepEqual(parseByteRange('bytes=8-99',10),{start:8,end:9});
 for(const value of ['bytes=10-','bytes=5-2','bytes=-0','bytes=0-1,4-5','bytes=-'])assert.equal(parseByteRange(value,10),null);
});

test('media responses stream exact ranges and handle HEAD and missing files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-range-test-'));
 try{
  const path=join(dir,'sample.mp4');await writeFile(path,'0123456789');
  const request=(method,range)=>new Request('http://localhost/media',{method,headers:range?{range}:{}});
  const partial=await mediaResponse(path,request('GET','bytes=2-5'));
  assert.equal(partial.status,206);assert.equal(partial.headers.get('content-range'),'bytes 2-5/10');
  assert.equal(partial.headers.get('content-type'),'video/mp4');assert.equal(await partial.text(),'2345');
  const full=await mediaResponse(path,request('GET'));assert.equal(full.status,200);assert.equal(await full.text(),'0123456789');
  const head=await mediaResponse(path,request('HEAD'));assert.equal(head.headers.get('content-length'),'10');assert.equal(await head.text(),'');
  const invalid=await mediaResponse(path,request('GET','bytes=20-'));assert.equal(invalid.status,416);assert.equal(invalid.headers.get('content-range'),'bytes */10');
  assert.equal((await mediaResponse(join(dir,'missing.mp4'),request('GET'))).status,404);
  assert.equal((await mediaResponse(path,request('POST'))).status,405);
 }finally{await rm(dir,{recursive:true,force:true});}
});
