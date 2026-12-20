import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {snapshot,listVersions,restoreVersion,exportBundle,readBundle} from '../desktop/project-library.mjs';
import {createSequence} from '../src/core/sequences.mjs';
test('versions restore independently and portable bundle copies media',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-library-'));
 try{
  const source=join(dir,'source.mp4');await writeFile(source,'fixture');
  let p=addAsset(createProject(),{path:source,name:'Source',duration:2,width:320,height:180,hasAudio:false,kind:'video'});
  p=apply(p,{type:'add',assetId:p.assets[0].id});
  const version=await snapshot(join(dir,'versions'),p,'First');
  assert.equal((await listVersions(join(dir,'versions'),p.id))[0].id,version.id);
  assert.deepEqual(await restoreVersion(join(dir,'versions'),p.id,version.id),p);
  await assert.rejects(()=>restoreVersion(join(dir,'versions'),p.id,'../bad'));
  const manifest=await exportBundle(p,join(dir,'bundle'));
  await assert.rejects(()=>exportBundle(p,join(dir,'bundle')));
  const imported=await readBundle(manifest);
  assert.equal(await readFile(imported.assets[0].path,'utf8'),'fixture');
  assert.equal(imported.clips[0].id,p.clips[0].id);
  const data=JSON.parse(await readFile(manifest,'utf8'));data.project.assets[0].path='../source.mp4';
  await writeFile(manifest,JSON.stringify(data));await assert.rejects(()=>readBundle(manifest),/path/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('portable bundles copy LUTs and reject escaping paths',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-lut-bundle-'));
 try{
  const source=join(dir,'source.mp4'),lut=join(dir,'look.cube');
  await writeFile(source,'media');await writeFile(lut,'LUT_3D_SIZE 2\n');
  let p=addAsset(createProject(),{path:source,name:'Source',duration:2,width:320,height:180,hasAudio:false,kind:'video'});
  p=apply(p,{type:'add',assetId:p.assets[0].id});
  p=apply(p,{type:'videoLayer',assetId:p.assets[0].id,startFrame:0,frames:30,visual:{lut}});
  const manifest=await exportBundle(p,join(dir,'bundle'));
  const imported=await readBundle(manifest);
  assert.equal(await readFile(imported.videoLayers[0].visual.lut,'utf8'),'LUT_3D_SIZE 2\n');
  const data=JSON.parse(await readFile(manifest,'utf8'));
  assert.equal(data.project.videoLayers[0].visual.lut,'luts/lut-0.cube');
  data.project.videoLayers[0].visual.lut='../look.cube';
  await writeFile(manifest,JSON.stringify(data));
  await assert.rejects(()=>readBundle(manifest),/path/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('inactive sequence LUTs are portable, deduplicated and validated',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-seq-lut-'));
 try{
  const source=join(dir,'source.mp4'),lut=join(dir,'look.cube');
  await writeFile(source,'media');await writeFile(lut,'LUT_3D_SIZE 2\n');
  let p=addAsset(createProject(),{path:source,name:'Source',duration:2,width:320,height:180,hasAudio:false,kind:'video'});
  p=apply(p,{type:'add',assetId:p.assets[0].id});
  p=apply(p,{type:'videoLayer',assetId:p.assets[0].id,startFrame:0,frames:30,visual:{lut}});
  p=createSequence(p,'Copy',true);
  const manifest=await exportBundle(p,join(dir,'bundle'));
  const data=JSON.parse(await readFile(manifest,'utf8'));
  assert.equal(data.project.sequences[0].videoLayers[0].visual.lut,data.project.videoLayers[0].visual.lut);
  const imported=await readBundle(manifest);
  assert.equal(imported.sequences[0].videoLayers[0].visual.lut,imported.videoLayers[0].visual.lut);
  const inactive=data.project.sequences.find(s=>s.id!==data.project.activeSequenceId);
  inactive.videoLayers[0].visual.lut='../look.cube';
  await writeFile(manifest,JSON.stringify(data));await assert.rejects(()=>readBundle(manifest),/path/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
