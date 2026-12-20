import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validatePreset,instantiatePreset} from '../src/core/preset-plugins.mjs';
import {installPreset,listPresets,exportPreset,removePreset} from '../desktop/preset-plugins.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
const preset={format:1,id:'split-here',name:'Split here',description:'Split selected clip',actions:[{type:'split',clipId:'$clip',offset:'$clipOffset'}]};
test('only allowlisted actions and context-resolved batches are accepted',()=>{
 assert.throws(()=>validatePreset({...preset,actions:[{type:'exec',command:'anything'}]}));
 let p=addAsset(createProject(),{path:'test.mp4',name:'Test',duration:3,width:320,height:180,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id});
 const batch=instantiatePreset(preset,p,{clipId:p.clips[0].id,frame:30});
 assert.equal(apply(p,batch).clips.length,2);
 assert.throws(()=>instantiatePreset(preset,p,{clipId:null,frame:30}));
});
test('local preset install, export and remove enforce IDs',async()=>{
 const root=await mkdtemp(join(tmpdir(),'aep-presets-'));
 try{
  await installPreset(root,JSON.stringify(preset));
  assert.equal((await listPresets(root)).length,1);
  assert.deepEqual(JSON.parse(await exportPreset(root,preset.id)),preset);
  await assert.rejects(()=>installPreset(root,JSON.stringify(preset)));
  await assert.rejects(()=>removePreset(root,'../bad'));
  await removePreset(root,preset.id);assert.equal((await listPresets(root)).length,0);
 }finally{await rm(root,{recursive:true,force:true});}
});
