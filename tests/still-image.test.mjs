import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {isStillImage,probeStillImage,stillImageInputArgs} from '../desktop/still-image.mjs';
const run=promisify(execFile);
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
const available=[ffmpeg,ffprobe].every(p=>spawnSync(p,['-version'],{stdio:'ignore',windowsHide:true}).status===0);
test('still image detection and argument validation',async()=>{
 assert.ok(isStillImage('photo.JPEG'));assert.ok(!isStillImage('clip.mp4'));
 assert.throws(()=>stillImageInputArgs('clip.mp4',30,5));
 await assert.rejects(()=>probeStillImage('clip.mp4'));
});
test('probe and loop still image for export',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-still-test-'));
 try{
  const image=join(dir,'photo.png'),output=join(dir,'output.mp4');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','color=c=red:s=64x48','-frames:v','1','-threads','1',image]);
  const asset=await probeStillImage(image,{ffprobe});
  assert.equal(asset.kind,'image');assert.equal(asset.duration,5);assert.equal(asset.width,64);
  await run(ffmpeg,['-v','error',...stillImageInputArgs(image,30,1),'-c:v','libx264','-pix_fmt','yuv420p',output]);
  const {stdout}=await run(ffprobe,['-v','error','-show_entries','format=duration','-of','json',output]);
  assert.equal(Number(JSON.parse(stdout).format.duration),1);
 }finally{await rm(dir,{recursive:true,force:true});}
});
