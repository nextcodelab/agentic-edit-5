import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {scanFolder} from '../desktop/folder-scan.mjs';
import {addLibraryAssets} from '../desktop/media-library.mjs';
test('folder scan indexes nested media, reports failures and deduplicates',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-scan-'));
 try{
  await mkdir(join(dir,'nested'));for(const file of ['one.mp4','ignore.txt','nested/two.wav','nested/bad.mp4'])await writeFile(join(dir,file),'');
  const progress=[];
  const result=await scanFolder(dir,async path=>{
   if(basename(path)==='bad.mp4')throw Error('bad media');
   return {path,name:basename(path),duration:1,width:0,height:0,hasAudio:true};
  },{onProgress:p=>progress.push(p)});
  assert.equal(result.assets.length,2);assert.equal(result.failed.length,1);assert.equal(progress.at(-1).done,3);
  const entries=addLibraryAssets([],result.assets);
  assert.equal(addLibraryAssets(entries,result.assets).length,2);
  const controller=new AbortController();controller.abort();
  await assert.rejects(scanFolder(dir,()=>{},{signal:controller.signal}),/cancelled/);
  await assert.rejects(scanFolder(dir,()=>{},{limit:1}),/limit/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
