import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {processAudio} from '../desktop/audio-process.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
test('local audio processing produces new files and preserves source',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-process-'));
 try{
  const a=join(dir,'a.wav'),b=join(dir,'b.wav');
  for(const [path,freq] of [[a,440],[b,660]])await run(ffmpeg,['-v','error','-f','lavfi','-i',`sine=frequency=${freq}:duration=2`,'-ac','2','-y',path]);
  const original=await readFile(a),project={assets:[{id:'a',path:a,hasAudio:true},{id:'b',path:b,hasAudio:true}]};
  for(const kind of ['normalize','center','duck']){
   const result=await processAudio({kind,assetId:'a',voiceAssetId:'b'},project,dir,{ffmpeg});
   assert.notEqual(result.path,a);assert.ok(result.hasAudio);assert.ok(result.duration>0);
  }
  assert.deepEqual(await readFile(a),original);
  await assert.rejects(()=>processAudio({kind:'duck',assetId:'a',voiceAssetId:'a'},project,dir,{ffmpeg}));
 }finally{await rm(dir,{recursive:true,force:true});}
});
