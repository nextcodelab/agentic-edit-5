import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {probe,exportProject} from '../desktop/media.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
const run=promisify(execFile);
test('local FFmpeg stacked export with captions', {skip:!process.env.AEP_TEST_FFMPEG}, async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-test-'));
 const ffmpeg=process.env.AEP_TEST_FFMPEG,ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
 try{
  const path=join(dir,'input.mp4'),out=join(dir,'output.mp4');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','testsrc2=size=320x180:rate=30','-f','lavfi','-i','sine=frequency=440','-t','2','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',path]);
  let p=addAsset(createProject(),await probe(path,{ffprobe}));
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:45});
  p=apply(p,{type:'overlay',assetId:p.assets[0].id,startFrame:0,frames:45});
  p={...p,width:180,height:320};
  p=apply(p,{type:'caption',startFrame:0,frames:30,text:'Local preview'});
  p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:0,frames:30,volume:0.3});
  p=apply(p,{type:'effects',clipId:p.clips[0].id,effects:{zoomStart:1,zoomEnd:1.2,brightness:1,contrast:1,saturation:1,fadeIn:3,fadeOut:3}});
  const values=[];await exportProject(p,out,{ffmpeg},n=>values.push(n));
  const result=await probe(out,{ffprobe});assert.equal(result.width,180);assert.equal(result.height,320);
  assert.equal(values.at(-1),100);assert.ok((await stat(out)).size>0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
