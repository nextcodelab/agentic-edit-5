import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';
import {probe,exportProject} from '../desktop/media.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG,ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
test('speed changes duration and exports retimed audio and video',{skip:!ffmpeg},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-speed-'));
 try{
  const src=join(dir,'source.mp4'),out=join(dir,'out.mp4');
  await run(ffmpeg,['-v','error','-y','-f','lavfi','-i','testsrc2=s=160x90:r=10:d=2','-f','lavfi','-i','sine=frequency=440:duration=2','-c:v','libx264','-c:a','aac','-shortest',src]);
  let p=apply(createProject(),{type:'settings',settings:{name:'Speed',fps:10,width:160,height:90}});
  p=addAsset(p,await probe(src,{ffprobe}));p=apply(p,{type:'add',assetId:p.assets[0].id});
  p=apply(p,{type:'speed',clipId:p.clips[0].id,speed:2});assert.equal(p.clips[0].frames,10);
  const cut=rippleDelete(p,2,4);assert.equal(cut.clips[1].inFrame,8);
  await exportProject(p,out,{ffmpeg},()=>{});
  const info=await probe(out,{ffprobe});assert.ok(info.hasAudio);assert.ok(Math.abs(info.duration-1)<0.15);
 }finally{await rm(dir,{recursive:true,force:true});}
});
