import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {rampDuration,rampSourceOffset,rampSourceFrame,splitSpeedRamp} from '../src/core/speed-ramp.mjs';
import {buildSpeedRampGraph} from '../desktop/speed-ramp.mjs';
const segments=[{frames:30,speed:0.5},{frames:30,speed:1.5}];
test('ramp mapping and split preserve fractional source position',()=>{
 assert.deepEqual(rampDuration(segments),{timelineFrames:60,sourceFrames:60});
 assert.equal(rampSourceOffset(segments,31),16.5);
 assert.equal(rampSourceFrame(segments,10,31),26);
 const split=splitSpeedRamp(segments,31);
 assert.equal(split.sourceOffset,16.5);
 assert.deepEqual(split.right,[{frames:29,speed:1.5}]);
 assert.equal(rampDuration(split.left).timelineFrames+rampDuration(split.right).timelineFrames,60);
 assert.throws(()=>rampSourceOffset(segments,61));
 assert.throws(()=>rampDuration([{frames:2,speed:5}]));
});
test('graph rejects unsafe labels',()=>assert.throws(()=>buildSpeedRampGraph({segments,video:'0:v];evil'})));
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
const available=[ffmpeg,ffprobe].every(p=>spawnSync(p,['-version'],{stdio:'ignore',windowsHide:true}).status===0);
test('FFmpeg renders video and audio ramp segments',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-ramp-test-')),run=promisify(execFile);
 try{
  const graph=buildSpeedRampGraph({segments,fps:30,video:'0:v',audio:'1:a'});
  const output=join(dir,'out.mp4');
  await run(ffmpeg,['-v','error','-filter_complex_threads','1','-f','lavfi','-i','testsrc2=size=160x90:rate=30:duration=3',
   '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=3','-filter_complex',graph.graph,
   '-map','['+graph.videoLabel+']','-map','['+graph.audioLabel+']','-c:v','libx264','-threads','1','-c:a','aac',output]);
  const {stdout}=await run(ffprobe,['-v','error','-show_entries','format=duration','-of','json',output]);
  assert.ok(Math.abs(Number(JSON.parse(stdout).format.duration)-2)<0.12);
 }finally{await rm(dir,{recursive:true,force:true});}
});
