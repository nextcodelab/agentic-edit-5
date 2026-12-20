import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {probe,exportProject} from '../desktop/media.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
const available=[ffmpeg,ffprobe].every(p=>spawnSync(p,['-version'],{stdio:'ignore',windowsHide:true}).status===0);
test('ramp validates source bounds and splits only on whole source frames',()=>{
 let p=addAsset(createProject(),{path:'test.mp4',name:'test',duration:10,width:160,height:90,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id,frames:60});
 const id=p.clips[0].id;
 p=apply(p,{type:'speedRamp',clipId:id,speedRamp:[{frames:30,speed:0.5},{frames:30,speed:1.5}]});
 assert.throws(()=>apply(p,{type:'split',clipId:id,offset:1}),/between source frames/);
 const split=apply(p,{type:'split',clipId:id,offset:30});
 assert.equal(split.clips[1].inFrame,15);assert.equal(split.clips[1].speedRamp[0].speed,1.5);
 assert.throws(()=>apply(p,{type:'trim',clipId:id,frames:20}),/Clear the speed ramp/);
 assert.throws(()=>apply(p,{type:'speedRamp',clipId:id,speedRamp:[{frames:500,speed:2}]}));
});
test('project export renders ramp with audio',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-ramp-project-')),run=promisify(execFile);
 try{
  const input=join(dir,'input.mp4'),output=join(dir,'output.mp4');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','testsrc2=size=160x90:rate=30:duration=3',
   '-f','lavfi','-i','sine=frequency=440:duration=3','-c:v','libx264','-threads','1','-c:a','aac',input]);
  let p=addAsset({...createProject(),width:160,height:90},await probe(input,{ffprobe}));
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:60});
  p=apply(p,{type:'speedRamp',clipId:p.clips[0].id,speedRamp:[{frames:30,speed:0.5},{frames:30,speed:1.5}]});
  await exportProject(p,output,{ffmpeg},()=>{});
  const result=await probe(output,{ffprobe});
  assert.equal(result.hasAudio,true);assert.ok(Math.abs(result.duration-2)<0.15);
 }finally{await rm(dir,{recursive:true,force:true});}
});
