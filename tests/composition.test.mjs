import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {exportProject,probe} from '../desktop/media.mjs';
const run=promisify(execFile),ffmpeg=process.env.AEP_TEST_FFMPEG,ffprobe=process.env.AEP_TEST_FFPROBE||'ffprobe';
test('video tracks validate, transform and export with styled captions',{skip:!ffmpeg},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-composite-'));
 try{
  const files=['red','blue'].map(c=>join(dir,c+'.mp4'));
  for(let i=0;i<2;i++)await run(ffmpeg,['-v','error','-y','-f','lavfi','-i','color=c='+['red','blue'][i]+':s=320x180:r=10:d=2','-c:v','libx264','-pix_fmt','yuv420p',files[i]],{windowsHide:true});
  let p=apply(createProject(),{type:'settings',settings:{name:'Composite',fps:10,width:320,height:180}});
  for(const f of files)p=addAsset(p,await probe(f,{ffprobe}));
  p=apply(p,{type:'add',assetId:p.assets[0].id});
  p=apply(p,{type:'videoLayer',assetId:p.assets[1].id,track:1,startFrame:0,frames:20,scale:.5,x:.5,y:.5});
  assert.throws(()=>apply(p,{type:'videoLayer',assetId:p.assets[1].id,track:1,startFrame:1,frames:3}));
  p=apply(p,{type:'caption',startFrame:0,frames:10,text:'Test'});
  p=apply(p,{type:'updateLayer',layerId:p.captions[0].id,style:{fontSize:.04,color:'#ffffff',outline:'#000000',x:.5,y:.9,align:'center',fadeIn:2,fadeOut:2}});
  const out=join(dir,'out.mp4');await exportProject(p,out,{ffmpeg},()=>{});
  const {stdout}=await run(ffmpeg,['-v','error','-ss','1.2','-i',out,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024});
  const center=(90*320+160)*3,edge=(10*320+10)*3;
  assert.ok(stdout[center+2]>stdout[center]+80);assert.ok(stdout[edge]>stdout[edge+2]+80);
 }finally{await rm(dir,{recursive:true,force:true});}
});
