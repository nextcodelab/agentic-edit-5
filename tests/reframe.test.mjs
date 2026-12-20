import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {saliencyCenter,smoothCenters,analyzeReframe} from '../desktop/reframe.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',run=promisify(execFile);
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('saliency favors a contrasting subject and smoothing limits motion',()=>{
 const rgb=new Uint8Array(64*36*3);
 for(let y=10;y<25;y++)for(let x=43;x<56;x++){const i=(y*64+x)*3;rgb[i]=255;rgb[i+1]=255;rgb[i+2]=255;}
 assert.ok(saliencyCenter(rgb).x>0.7);
 const sm=smoothCenters([{time:0,x:0,y:0},{time:1,x:1,y:1}],0);
 assert.ok(Math.hypot(sm[1].x-sm[0].x,sm[1].y-sm[0].y)<=0.200001);
 assert.deepEqual(saliencyCenter(new Uint8Array(64*36*3)),{x:0.5,y:0.5,strength:0});
});
test('local FFmpeg analysis samples a video',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-reframe-test-'));
 try{
  const path=join(dir,'test.mp4');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','testsrc2=size=160x90:rate=12','-t','2','-c:v','libx264','-threads','1',path]);
  const progress=[];
  const samples=await analyzeReframe(path,{ffmpeg,duration:2,interval:0.5,onProgress:n=>progress.push(n)});
  assert.equal(samples.length,4);assert.equal(samples[1].time,0.5);assert.equal(progress.at(-1),100);
  assert.ok(samples.every(s=>s.x>=0&&s.x<=1&&s.y>=0&&s.y<=1));
 }finally{await rm(dir,{recursive:true,force:true});}
});
