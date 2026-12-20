import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {analyzeLoudness} from '../desktop/audio-loudness.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
const run=promisify(execFile);
test('loudness validates parameters',async()=>{
 await assert.rejects(()=>analyzeLoudness('unused',{}, {target:0}),/target/);
 await assert.rejects(()=>analyzeLoudness('unused',{}, {duration:0}),/range/);
});
test('measures tone and handles silence without modifying source',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-loudness-'));
 try{
  const tone=join(dir,'tone.wav'),silence=join(dir,'silence.wav');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','sine=frequency=440:duration=2','-y',tone]);
  await run(ffmpeg,['-v','error','-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t','2','-y',silence]);
  const original=await readFile(tone),result=await analyzeLoudness(tone,{ffmpeg});
  assert.equal(result.silent,false);assert.ok(Number.isFinite(result.integratedLufs));
  assert.ok(result.gainDb>0);assert.ok(result.truePeakDbfs+result.gainDb<=-0.99);
  assert.deepEqual(await readFile(tone),original);
  const quiet=await analyzeLoudness(silence,{ffmpeg});assert.equal(quiet.silent,true);assert.equal(quiet.gainDb,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
