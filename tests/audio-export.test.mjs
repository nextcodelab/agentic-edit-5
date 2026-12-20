import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {exportAudio} from '../desktop/audio-export.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
const run=promisify(execFile);
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{windowsHide:true,stdio:'ignore'}).status===0;
function tone(){
 const rate=48000,count=rate*2,data=Buffer.alloc(44+count*2);
 data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVE',8);
 data.write('fmt ',12);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);
 data.writeUInt16LE(1,22);data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);
 data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(count*2,40);
 for(let i=0;i<count;i++)data.writeInt16LE(Math.round(6000*Math.sin(2*Math.PI*440*i/rate)),44+i*2);
 return data;
}
test('WAV export respects mute, extra audio, progress and source protection',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-audio-test-'));
 try{
  const source=join(dir,'source.wav'),output=join(dir,'out.wav');await writeFile(source,tone());
  let p=addAsset(createProject(),{path:source,name:'Tone',duration:2,width:0,height:0,hasAudio:true});
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:30});
  p=apply(p,{type:'mute',clipId:p.clips[0].id});
  p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:15,frames:15,volume:0.5});
  const progress=[];await exportAudio(p,output,{ffmpeg},x=>progress.push(x));
  assert.equal(progress.at(-1),100);assert.ok((await stat(output)).size>44);
  const {stdout}=await run(ffmpeg,['-v','error','-i',output,'-f','f32le','-ac','1','-ar','48000','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024});
  let early=0,late=0;
  for(let i=0;i<stdout.length/4;i++){const v=Math.abs(stdout.readFloatLE(i*4));if(i<12000)early=Math.max(early,v);if(i>30000)late=Math.max(late,v);}
  assert.ok(early<0.001);assert.ok(late>0.01);
  await assert.rejects(()=>exportAudio(p,source,{ffmpeg}),/overwrite/);
  assert.deepEqual(await readFile(source),tone());
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('WAV export applies layer gain automation over time',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-gain-test-'));
 try{
  const source=join(dir,'source.wav'),output=join(dir,'out.wav');await writeFile(source,tone());
  let p=addAsset(createProject(),{path:source,name:'Tone',kind:'audio',duration:2,width:0,height:0,hasAudio:true});
  p=addAsset(p,{path:join(dir,'video.mp4'),name:'Video',kind:'video',duration:2,width:160,height:90,hasAudio:false});
  p=apply(p,{type:'add',assetId:p.assets[1].id,frames:30});
  p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:0,frames:30,volume:1,gainKeys:[{frame:0,gain:0},{frame:29,gain:1}]});
  await exportAudio(p,output,{ffmpeg});
  const {stdout}=await run(ffmpeg,['-v','error','-i',output,'-f','f32le','-ac','1','-ar','48000','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024});
  const peak=(a,b)=>{let max=0;for(let i=a;i<b;i++)max=Math.max(max,Math.abs(stdout.readFloatLE(i*4)));return max;};
  assert.ok(peak(36000,42000)>peak(3000,9000)*4);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('WAV export includes audio from enabled video layers',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-video-audio-'));
 try{
  const source=join(dir,'source.wav'),output=join(dir,'out.wav');await writeFile(source,tone());
  let p=addAsset(createProject(),{path:source,name:'Video with audio',kind:'video',duration:2,width:160,height:90,hasAudio:true});
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:30});
  p=apply(p,{type:'mute',clipId:p.clips[0].id});
  p=apply(p,{type:'videoLayer',assetId:p.assets[0].id,track:1,startFrame:0,frames:30,audioVolume:.5});
  await exportAudio(p,output,{ffmpeg});
  const {stdout}=await run(ffmpeg,['-v','error','-i',output,'-f','f32le','-ac','1','-ar','48000','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024});
  let peak=0;for(let i=0;i<stdout.length/4;i++)peak=Math.max(peak,Math.abs(stdout.readFloatLE(i*4)));
  assert.ok(peak>.01);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('WAV export applies main clip volume and gain automation',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-clip-gain-'));
 try{
  const source=join(dir,'source.wav'),output=join(dir,'out.wav');await writeFile(source,tone());
  let p=addAsset(createProject(),{path:source,name:'Video audio',kind:'video',duration:2,width:160,height:90,hasAudio:true});
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:30});
  p=apply(p,{type:'clipAudio',clipId:p.clips[0].id,volume:.5,gainKeys:[{frame:0,gain:0},{frame:29,gain:1}]});
  await exportAudio(p,output,{ffmpeg});
  const {stdout}=await run(ffmpeg,['-v','error','-i',output,'-f','f32le','-ac','1','-ar','48000','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024});
  const peak=(a,b)=>{let max=0;for(let i=a;i<b;i++)max=Math.max(max,Math.abs(stdout.readFloatLE(i*4)));return max;};
  assert.ok(peak(36000,42000)>peak(3000,9000)*4);assert.ok(peak(36000,42000)<.15);
 }finally{await rm(dir,{recursive:true,force:true});}
});
