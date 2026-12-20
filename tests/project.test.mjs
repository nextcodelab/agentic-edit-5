import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,addAsset,apply,validate} from '../src/core/project.mjs';
const media={path:'sample.mp4',name:'sample',duration:10,width:1920,height:1080,hasAudio:true};
test('independent project editing and bounds',()=>{
 let p=addAsset(createProject(),media);
 p=apply(p,{type:'add',assetId:p.assets[0].id});
 const original=p;
 p=apply(p,{type:'split',clipId:p.clips[0].id,offset:90});
 assert.equal(p.clips.length,2);assert.equal(p.clips[1].inFrame,90);
 assert.equal(original.clips.length,1);
 p=apply(p,{type:'trim',clipId:p.clips[1].id,frames:30});
 assert.equal(p.clips[1].frames,30);
 assert.throws(()=>apply(p,{type:'trim',clipId:p.clips[1].id,frames:9999}));
 p=apply(p,{type:'move',clipId:p.clips[1].id,index:0});
 p=apply(p,{type:'remove',clipId:p.clips[0].id});
 assert.equal(p.clips.length,1);assert.equal(validate(p),p);
});
test('project settings rescale clip and layer times',()=>{
 let p=addAsset(createProject(),media);p=apply(p,{type:'add',assetId:p.assets[0].id});
 p=apply(p,{type:'caption',startFrame:30,frames:30,text:'Hello'});
 p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:60,frames:30});
 const next=apply(p,{type:'settings',settings:{name:'Portrait',fps:24,width:1080,height:1920}});
 assert.equal(next.clips[0].frames,240);assert.equal(next.captions[0].startFrame,24);
 assert.equal(next.audio[0].frames,24);assert.equal(next.width,1080);assert.equal(p.fps,30);
 assert.throws(()=>apply(p,{type:'settings',settings:{name:'Bad',fps:30,width:101,height:100}}));
});
test('batch edits are validated without mutating the original',()=>{
 const p=addAsset(createProject(),media);
 const next=apply(p,{type:'batch',actions:[{type:'add',assetId:p.assets[0].id}]});
 assert.equal(next.clips.length,1);assert.equal(p.clips.length,0);
 assert.throws(()=>apply(p,{type:'batch',actions:[{type:'add',assetId:p.assets[0].id},{type:'remove',clipId:'missing'}]}));
 assert.equal(p.clips.length,0);
});
