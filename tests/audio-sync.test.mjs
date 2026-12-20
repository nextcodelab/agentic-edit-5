import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {correlateAudio,analyzeAudioSync} from '../desktop/audio-sync.mjs';
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{stdio:'ignore',windowsHide:true}).status===0;
function noise(n){let state=12345;return Float32Array.from({length:n},()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2147483648-1;});}
test('correlates offsets in either direction and rejects silence',()=>{
 const a=noise(5000),b=a.slice(700);
 assert.equal(correlateAudio(a,b).offsetSeconds,0.7);
 assert.equal(correlateAudio(b,a).offsetSeconds,-0.7);
 assert.equal(correlateAudio(a,new Float32Array(5000)).offsetSeconds,null);
});
test('reads local audio through FFmpeg',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-sync-'));
 function wav(samples){const rate=8000,buf=Buffer.alloc(44+samples.length*2);buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(samples.length*2,40);samples.forEach((v,i)=>buf.writeInt16LE(Math.round(v*25000),44+i*2));return buf;}
 try{
  const a=noise(40000),pa=join(dir,'a.wav'),pb=join(dir,'b.wav');
  await writeFile(pa,wav(a));await writeFile(pb,wav(a.slice(8000)));
  const result=await analyzeAudioSync(pa,pb,{ffmpeg},{durationSeconds:5,maxOffsetSeconds:2});
  assert.ok(Math.abs(result.offsetSeconds-1)<0.01);assert.ok(result.confidence>0.9);
 }finally{await rm(dir,{recursive:true,force:true});}
});
