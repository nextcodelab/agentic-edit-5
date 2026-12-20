import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {computeWaveform} from '../desktop/waveform.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('waveform validates bounds',async()=>{
 await assert.rejects(()=>computeWaveform('none',{duration:-1}),/range/);
 await assert.rejects(()=>computeWaveform('none',{duration:1,bins:5000}),/range/);
});
test('waveform decodes local audio into bounded peaks',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-wave-'));
 try{
  const path=join(dir,'tone.wav');await run(ffmpeg,['-v','error','-f','lavfi','-i','sine=frequency=440:duration=2','-y',path]);
  const opts={duration:1,start:0.5,bins:64},peaks=await computeWaveform(path,opts,{ffmpeg});
  assert.equal(peaks.length,64);assert.ok(peaks.every(x=>x>0&&x<=1));
  assert.deepEqual(await computeWaveform(path,opts,{ffmpeg}),peaks);
 }finally{await rm(dir,{recursive:true,force:true});}
});
