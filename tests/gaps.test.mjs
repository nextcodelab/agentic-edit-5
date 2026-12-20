import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {probe,exportProject} from '../desktop/media.mjs';
import {exportAudio} from '../desktop/audio-export.mjs';
import {projectToFcpxml} from '../desktop/fcpxml.mjs';
test('gaps split, trim, move and reject media-only operations',()=>{
 let p=apply(createProject(),{type:'addGap',frames:60});
 const id=p.clips[0].id;
 assert.throws(()=>apply(p,{type:'mute',clipId:id}));
 assert.throws(()=>apply(p,{type:'speed',clipId:id,speed:2}));
 assert.throws(()=>apply(p,{type:'trim',clipId:id,inFrame:1}));
 p=apply(p,{type:'split',clipId:id,offset:20});
 assert.deepEqual(p.clips.map(c=>[c.gap,c.inFrame,c.frames]),[[true,0,20],[true,0,40]]);
 p=apply(p,{type:'trim',clipId:id,frames:10});
 p=apply(p,{type:'move',clipId:id,index:1});
 p=apply(p,{type:'remove',clipId:id});
 assert.equal(p.clips.length,1);
 assert.match(projectToFcpxml(p),/duration="4\/3s"/);
});
test('filling a template gap retains its timeline length and caption positions',()=>{
 let p=apply(createProject(),{type:'addGap',frames:90});
 p=apply(p,{type:'caption',startFrame:30,frames:40,text:'Keep timing'});
 p=addAsset(p,{path:'video.mp4',name:'video.mp4',kind:'video',width:320,height:180,duration:2,hasAudio:false});
 const gapId=p.clips[0].id;
 const filled=apply(p,{type:'fillGap',clipId:gapId,assetId:p.assets[0].id});
 assert.equal(filled.clips[0].id,gapId);
 assert.deepEqual(filled.clips.map(c=>[!!c.gap,c.frames]),[[false,60],[true,30]]);
 assert.deepEqual(filled.captions,p.captions);
 assert.equal(p.clips[0].gap,true);
 const locked=apply(p,{type:'trackState',trackId:'main',trackState:{locked:true}});
 assert.throws(()=>apply(locked,{type:'fillGap',clipId:gapId,assetId:p.assets[0].id}));
});
const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
const available=[ffmpeg,ffprobe].every(p=>spawnSync(p,['-version'],{stdio:'ignore',windowsHide:true}).status===0);
test('black and silent gaps export with media',{skip:!available},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-gap-test-')),run=promisify(execFile);
 try{
  const input=join(dir,'input.mp4'),out=join(dir,'output.mp4'),wav=join(dir,'out.wav');
  await run(ffmpeg,['-v','error','-f','lavfi','-i','color=red:s=160x90:r=30:d=1','-c:v','libx264','-threads','1',input]);
  let p=addAsset({...createProject(),width:160,height:90},await probe(input,{ffprobe}));
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:15});
  p=apply(p,{type:'addGap',frames:30});
  await exportProject(p,out,{ffmpeg},()=>{});await exportAudio(p,wav,{ffmpeg},()=>{});
  const result=await probe(out,{ffprobe});assert.ok(Math.abs(result.duration-1.5)<0.1);
  const {stdout}=await run(ffmpeg,['-v','error','-ss','0.8','-i',out,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-threads','1','pipe:1'],{encoding:'buffer'});
  assert.ok(stdout[0]<5&&stdout[1]<5&&stdout[2]<5);
 }finally{await rm(dir,{recursive:true,force:true});}
});
