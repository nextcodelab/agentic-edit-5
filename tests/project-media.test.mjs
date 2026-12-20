import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProject,addAsset,apply,validate} from '../src/core/project.mjs';
import {createSequence,switchSequence} from '../src/core/sequences.mjs';
import {projectMediaUsage} from '../src/core/project-media.mjs';

const addMedia=(project,path)=>addAsset(project,{path,name:path,duration:10,width:1920,height:1080,hasAudio:true,kind:'video'});

test('project media usage protects clips and all media-backed layer types',()=>{
 let p=createProject();
 for(const path of ['main.mp4','support.mp4','audio.mp4','upper.mp4','unused.mp4'])p=addMedia(p,path);
 const [main,support,audio,upper,unused]=p.assets.map(asset=>asset.id);
 p=apply(p,{type:'add',assetId:main});
 p=apply(p,{type:'overlay',assetId:support,startFrame:0,frames:30});
 p=apply(p,{type:'audio',assetId:audio,startFrame:0,frames:30});
 p=apply(p,{type:'videoLayer',assetId:upper,startFrame:0,frames:30,track:1});
 const usage=projectMediaUsage(p);
 assert.deepEqual([...usage.keys()].sort(),[main,support,audio,upper].sort());
 assert.equal(usage.get(main),1);
 for(const assetId of usage.keys()){
  assert.throws(()=>apply(p,{type:'removeAsset',assetId}),/used in a project sequence/);
 }
 const next=apply(p,{type:'removeUnusedAssets'});
 assert.equal(next.assets.some(asset=>asset.id===unused),false);
 assert.equal(p.assets.length,5);
 assert.deepEqual(next.clips,p.clips);
 assert.deepEqual(next.overlays,p.overlays);
 assert.deepEqual(next.audio,p.audio);
 assert.deepEqual(next.videoLayers,p.videoLayers);
 assert.equal(apply(next,{type:'removeUnusedAssets'}),next);
 assert.throws(()=>apply(next,{type:'removeAsset'}),/not found/);
 assert.throws(()=>apply(next,{type:'removeAsset',assetId:'missing'}),/not found/);
});

test('unused removal respects inactive sequences and refreshes the active snapshot',()=>{
 let p=addMedia(createProject(),'original.mp4');
 const first=p.assets[0].id;
 p=apply(p,{type:'add',assetId:first});
 p=createSequence(p,'New');
 const activeSequenceId=p.activeSequenceId;
 const origin=p.sequences.find(sequence=>sequence.id!==activeSequenceId).id;
 p=addMedia(p,'later.mp4');
 const later=p.assets[1].id;
 p=apply(p,{type:'add',assetId:later});
 p=switchSequence(p,origin);
 p=switchSequence(p,activeSequenceId);
 p=apply(p,{type:'remove',clipId:p.clips[0].id});
 assert.equal(p.sequences.find(sequence=>sequence.id===activeSequenceId).clips.length,1);
 assert.throws(()=>apply(p,{type:'removeAsset',assetId:first}),/used in a project sequence/);
 assert.equal(projectMediaUsage(p).get(first),1);
 assert.equal(projectMediaUsage(p).has(later),false);
 const next=apply(p,{type:'removeAsset',assetId:later});
 assert.equal(next.sequences.find(sequence=>sequence.id===activeSequenceId).clips.length,0);
 assert.equal(next.assets.length,1);
 assert.equal(p.assets.length,2);
 assert.equal(switchSequence(next,origin).clips[0].assetId,first);
 validate(next);
});

test('only the project reference is removed and the original media file remains',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-project-media-'));
 try{
  const path=join(dir,'keep.mp4');
  const content=Buffer.from('original media');
  await writeFile(path,content);
  const original=addMedia(createProject(),path);
  const removed=apply(original,{type:'removeAsset',assetId:original.assets[0].id});
  assert.equal(removed.assets.length,0);
  assert.deepEqual(await readFile(path),content);
  assert.equal(original.assets.length,1);
 }finally{await rm(dir,{recursive:true,force:true});}
});
