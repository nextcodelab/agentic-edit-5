import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {createProject,addAsset,apply,validate} from '../src/core/project.mjs';
import {createSequence,switchSequence,renameSequence} from '../src/core/sequences.mjs';
import {trackHidden,trackMuted} from '../src/core/track-state.mjs';
import {projectAudioLayers} from '../src/core/audio-envelope.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';
import {exportProject} from '../desktop/media.mjs';
import {exportAudio} from '../desktop/audio-export.mjs';

const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg';
const available=spawnSync(ffmpeg,['-version'],{windowsHide:true,stdio:'ignore'}).status===0;
const toggle=(p,trackId,trackState)=>apply(p,{type:'trackState',trackId,trackState});

test('track states are validated, reversible and scoped to their sequence',()=>{
 const base=renameSequence(createProject(),'','Original');
 const original=base.activeSequenceId;
 let p=toggle(base,'main',{hidden:true,muted:true});
 p=toggle(p,'main',{muted:false});
 assert.equal(trackHidden(p,'main'),true);
 assert.equal(trackMuted(p,'main'),false);
 assert.equal(trackHidden(base,'main'),false);
 assert.throws(()=>toggle(p,'video:17',{hidden:true}),/Invalid track state/);
 assert.throws(()=>toggle(p,'caption',{muted:true}),/Invalid track state/);
 assert.throws(()=>toggle(p,'main',{hidden:'true'}),/Invalid track state/);
 p=createSequence(p,'Copy',true);const copy=p.activeSequenceId;
 assert.equal(trackHidden(p,'main'),true);
 p=toggle(p,'main',{hidden:false});
 p=switchSequence(p,original);assert.equal(trackHidden(p,'main'),true);
 p=switchSequence(p,copy);assert.equal(trackHidden(p,'main'),false);
 p=createSequence(p,'Empty');assert.deepEqual(p.trackStates,{});
 assert.doesNotThrow(()=>validate(JSON.parse(JSON.stringify(p))));
});

test('track mute selects only the enabled audio sources',()=>{
 let p=addAsset(createProject(),{path:'sample.mp4',name:'Sample',duration:3,width:160,height:90,hasAudio:true,kind:'video'});
 const assetId=p.assets[0].id;
 p=apply(p,{type:'add',assetId,frames:30});
 p=apply(p,{type:'audio',assetId,startFrame:0,frames:30,volume:.4});
 p=apply(p,{type:'videoLayer',assetId,track:1,startFrame:0,frames:30,audioVolume:.4});
 p=apply(p,{type:'videoLayer',assetId,track:2,startFrame:0,frames:30,audioVolume:.4});
 p=toggle(p,'video:1',{hidden:true});
 assert.equal(projectAudioLayers(p).length,3);
 p=toggle(p,'video:1',{muted:true});
 assert.deepEqual(projectAudioLayers(p).map(l=>l.id),[p.audio[0].id,p.videoLayers[1].id]);
 p=toggle(p,'audio',{muted:true});
 assert.deepEqual(projectAudioLayers(p).map(l=>l.id),[p.videoLayers[1].id]);
});

test('track locks reject additions, direct edits and ripple changes without altering the sequence',()=>{
 let p=addAsset(createProject(),{path:'clip.mp4',name:'Clip',duration:4,width:160,height:90,hasAudio:true,kind:'video'});
 const assetId=p.assets[0].id;
 p=apply(p,{type:'add',assetId,frames:90});
 p=apply(p,{type:'audio',assetId,startFrame:30,frames:30});
 p=toggle(p,'audio',{locked:true});
 assert.throws(()=>apply(p,{type:'audio',assetId,startFrame:0,frames:15}),/Track is locked: audio/);
 assert.throws(()=>apply(p,{type:'removeLayer',layerId:p.audio[0].id}),/Track is locked: audio/);
 assert.throws(()=>rippleDelete(p,0,15),/Track is locked: audio/);
 assert.equal(p.audio[0].startFrame,30);
 p=toggle(p,'main',{locked:true});
 assert.throws(()=>apply(p,{type:'split',clipId:p.clips[0].id,offset:15}),/Track is locked: main/);
 p=toggle(p,'main',{locked:false});
 assert.equal(apply(p,{type:'split',clipId:p.clips[0].id,offset:15}).clips.length,2);
});

test('MP4 visibility and WAV muting preserve edit timing and independently control audio',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-tracks-'));
 try{
  const source=join(dir,'source.mp4'),hidden=join(dir,'hidden.mp4'),muted=join(dir,'muted.wav');
  await run(ffmpeg,['-v','error','-y','-f','lavfi','-i','color=c=red:s=160x90:r=30:d=1','-f','lavfi','-i','sine=frequency=440:duration=1','-c:v','libx264','-c:a','aac','-shortest',source]);
  let p=addAsset({...createProject(),width:160,height:90},{path:source,name:'Red video',duration:1,width:160,height:90,hasAudio:true,kind:'video'});
  const assetId=p.assets[0].id;
  p=apply(p,{type:'add',assetId,frames:30});
  p=apply(p,{type:'videoLayer',assetId,track:1,startFrame:0,frames:30,audioVolume:.4});
  p=apply(p,{type:'audio',assetId,startFrame:0,frames:30,volume:.4});
  p=toggle(toggle(p,'main',{hidden:true}),'video:1',{hidden:true});
  await exportProject(p,hidden,{ffmpeg});
  const {stdout:pixel}=await run(ffmpeg,['-v','error','-i',hidden,'-frames:v','1','-vf','scale=2:2','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{encoding:'buffer'});
  assert.ok(pixel.length===12&&pixel.every(v=>v<8),'disabled visual tracks should render black');
  const samples=async(path)=>(await run(ffmpeg,['-v','error','-i',path,'-vn','-ac','1','-f','f32le','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024})).stdout;
  const peak=b=>{let max=0;for(let i=0;i<b.length;i+=4)max=Math.max(max,Math.abs(b.readFloatLE(i)));return max;};
  assert.ok(peak(await samples(hidden))>.01,'hiding video does not mute audio');
  p=toggle(toggle(toggle(p,'main',{muted:true}),'video:1',{muted:true}),'audio',{muted:true});
  await exportAudio(p,muted,{ffmpeg});
  const audio=await samples(muted);
  assert.ok(peak(audio)<.001);
  assert.equal(audio.length/4,48000);
  assert.equal(p.clips[0].frames,30);
 }finally{await rm(dir,{recursive:true,force:true});}
});
