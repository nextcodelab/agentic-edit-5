import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {thumbnail} from '../desktop/thumbnail.mjs';
const run=promisify(execFile);
const ffmpeg=process.env.AEP_TEST_FFMPEG;
test('local video thumbnail is cached and audio uses no video frame',{skip:!ffmpeg},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-thumb-test-'));
 try{
  const path=join(dir,'sample.mp4'),cache=join(dir,'cache');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','color=c=red:s=320x180:d=1','-c:v','libx264','-pix_fmt','yuv420p',path]);
  const asset={path,kind:'video',width:320,height:180,duration:1};
  const first=await thumbnail(asset,{ffmpeg},cache);
  assert.match(first,/^data:image\/jpeg;base64,/);
  assert.equal((await readdir(cache)).length,1);
  assert.equal(await thumbnail(asset,{ffmpeg:'missing-ffmpeg'},cache),first);
  const sampled=await thumbnail(asset,{ffmpeg},cache,0.5);
  assert.match(sampled,/^data:image\/jpeg;base64,/);
  assert.equal(await thumbnail(asset,{ffmpeg:'missing-ffmpeg'},cache,0.5),sampled);
  assert.equal(await thumbnail({...asset,kind:'audio'},{ffmpeg},cache),null);
 }finally{await rm(dir,{recursive:true,force:true});}
});
