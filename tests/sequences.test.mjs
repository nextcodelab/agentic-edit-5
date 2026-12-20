import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {createSequence,switchSequence,removeSequence,renameSequence} from '../src/core/sequences.mjs';
test('sequence switching preserves independent edits and shared assets',()=>{
 let p=addAsset(createProject(),{path:'a.mp4',duration:10,width:320,height:180,hasAudio:false});
 p=apply(p,{type:'add',assetId:p.assets[0].id});
 p=renameSequence(p,'','Original');const original=p.activeSequenceId;
 p=createSequence(p,'Copy',true);const copy=p.activeSequenceId;
 assert.equal(p.clips.length,1);
 p=apply(p,{type:'remove',clipId:p.clips[0].id});
 p=switchSequence(p,original);assert.equal(p.clips.length,1);
 p=switchSequence(p,copy);assert.equal(p.clips.length,0);
 p=createSequence(p,'Empty');assert.equal(p.clips.length,0);
 p=removeSequence(p,p.activeSequenceId);assert.equal(p.activeSequenceId,copy);
 assert.equal(p.assets.length,1);
 assert.throws(()=>removeSequence(removeSequence(p,copy),original));
});
