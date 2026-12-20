import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';
import {exportProject,probe} from '../desktop/media.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG,ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
test('transition and animated transform export and preserve editable ranges',{skip:!ffmpeg},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-animation-'));
 try{
  const files=['red','blue'].map(c=>join(dir,c+'.mp4'));
  for(let i=0;i<2;i++)await run(ffmpeg,['-v','error','-y','-f','lavfi','-i','color=c='+['red','blue'][i]+':s=160x90:r=10:d=2','-c:v','libx264','-pix_fmt','yuv420p',files[i]]);
  let p=apply(createProject(),{type:'settings',settings:{name:'Animation',fps:10,width:160,height:90}});
  for(const f of files)p=addAsset(p,await probe(f,{ffprobe}));
  for(const a of p.assets)p=apply(p,{type:'add',assetId:a.id});
  p=apply(p,{type:'looks',clipId:p.clips[0].id,looks:[{type:'grayscale',amount:.7},{type:'vignette',amount:.4}]});
  p=apply(p,{type:'transition',clipId:p.clips[1].id,transition:{type:'crossfade',frames:5}});
  p=apply(p,{type:'videoLayer',assetId:p.assets[1].id,track:1,startFrame:0,frames:20,scale:.4,
   visual:{looks:[{type:'pixelate',amount:.25}]},
   keyframes:[{frame:0,x:.2,opacity:0},{frame:19,x:.8,scale:.6,opacity:1}]});
  assert.throws(()=>apply(p,{type:'updateVideoLayer',layerId:p.videoLayers[0].id,keyframes:[{frame:20,x:1}]}));
  const cut=rippleDelete(p,3,6);assert.ok(cut.videoLayers.every(l=>l.keyframes.every(k=>k.frame<l.frames)));
  const out=join(dir,'out.mp4');await exportProject(p,out,{ffmpeg},()=>{});
  const info=await probe(out,{ffprobe});assert.ok(Math.abs(info.duration-4)<.15);
 }finally{await rm(dir,{recursive:true,force:true});}
});
