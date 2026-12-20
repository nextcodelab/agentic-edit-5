import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {reframePosition,sliceReframe} from '../src/core/reframe.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';
import {exportProject,probe} from '../desktop/media.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG,ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
test('reframe crop positioning and slicing',()=>{
 const points=[{frame:0,x:.25,y:.5},{frame:19,x:.75,y:.5}];
 assert.equal(reframePosition(320,180,90,160,points,0).y,.5);
 assert.equal(sliceReframe(points,5,5).at(-1).frame,4);
});
test('reframed video exports and survives cuts',{skip:!ffmpeg},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-reframe-'));
 try{
  const src=join(dir,'source.mp4'),out=join(dir,'out.mp4');
  await run(ffmpeg,['-v','error','-y','-f','lavfi','-i','testsrc2=s=320x180:r=10:d=2','-c:v','libx264',src]);
  let p=apply(createProject(),{type:'settings',settings:{name:'Portrait',fps:10,width:90,height:160}});
  p=addAsset(p,await probe(src,{ffprobe}));p=apply(p,{type:'add',assetId:p.assets[0].id});
  p=apply(p,{type:'reframe',clipId:p.clips[0].id,reframe:[{frame:0,x:.25,y:.5},{frame:19,x:.75,y:.5}]});
  assert.ok(rippleDelete(p,5,10).clips.every(c=>c.reframe.every(k=>k.frame<c.frames)));
  await exportProject(p,out,{ffmpeg},()=>{});
  const info=await probe(out,{ffprobe});assert.equal(info.width,90);assert.equal(info.height,160);
 }finally{await rm(dir,{recursive:true,force:true});}
});
