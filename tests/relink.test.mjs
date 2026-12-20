import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {findMissingMedia,requiredMediaFrames,relinkAsset} from '../desktop/relink.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
const available=[ffmpeg,ffprobe].every(p=>spawnSync(p,['-version'],{stdio:'ignore',windowsHide:true}).status===0);
test('relink verifies type and used duration, retaining asset IDs',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-relink-test-')),run=promisify(execFile);
 try{
  const missing=join(dir,'missing.wav'),short=join(dir,'short.wav'),good=join(dir,'good.wav'),video=join(dir,'video.mp4');
  for(const [path,d] of [[short,'0.5'],[good,'2']])await run(ffmpeg,['-v','error','-f','lavfi','-i','sine=duration='+d,path]);
  await run(ffmpeg,['-v','error','-f','lavfi','-i','color=red:s=64x48:d=2','-c:v','libx264','-threads','1',video]);
  let p=addAsset(createProject(),{path:missing,name:'Missing',kind:'audio',duration:3,width:0,height:0,hasAudio:true});
  // Audio-only assets can be used on an audio layer over a base gap.
  p=apply(p,{type:'addGap',frames:60});
  p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:0,inFrame:0,frames:45});
  const id=p.assets[0].id;
  assert.equal(requiredMediaFrames(p,id),45);assert.equal((await findMissingMedia(p)).length,1);
  await assert.rejects(()=>relinkAsset(p,id,short,{ffprobe}),/shorter/);
  await assert.rejects(()=>relinkAsset(p,id,video,{ffprobe}),/type/);
  const next=await relinkAsset(p,id,good,{ffprobe});
  assert.equal(next.assets[0].id,id);assert.equal(next.assets[0].path,good);assert.equal(p.assets[0].path,missing);
  assert.equal((await findMissingMedia(next)).length,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
