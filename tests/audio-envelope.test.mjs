import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeGainKeys,sampleGain,sliceGainKeys,gainFilter} from '../src/core/audio-envelope.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';

test('gain automation validates and interpolates local frames',()=>{
 const keys=[{frame:0,gain:0},{frame:10,gain:1},{frame:20,gain:0}];
 assert.equal(sampleGain(keys,5),.5);assert.equal(sampleGain(keys,15),.5);
 assert.equal(sampleGain([],10),1);
 assert.throws(()=>normalizeGainKeys([{frame:1,gain:1},{frame:1,gain:0}],10));
 assert.throws(()=>normalizeGainKeys([{frame:10,gain:1}],10));
 assert.throws(()=>normalizeGainKeys([{frame:0,gain:3}],10));
 assert.match(gainFilter(0.5,keys,21,10),/eval=frame/);
 const slice=sliceGainKeys(keys,5,11);
 assert.equal(sampleGain(slice,0),.5);assert.equal(sampleGain(slice,5),1);assert.equal(sampleGain(slice,10),.5);
});

test('trims, frame-rate changes and ripple cuts preserve audio automation',()=>{
 let p=addAsset(createProject(),{path:'test.mp4',name:'Test',kind:'video',duration:20,width:160,height:90,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id,frames:100});
 p=apply(p,{type:'audio',assetId:p.assets[0].id,startFrame:0,frames:100,gainKeys:[{frame:0,gain:0},{frame:99,gain:1}]});
 const trimmed=apply(p,{type:'updateLayer',layerId:p.audio[0].id,inFrame:20,frames:80});
 assert.ok(Math.abs(sampleGain(trimmed.audio[0].gainKeys,0)-20/99)<1e-9);
 const cut=rippleDelete(p,30,60);
 assert.equal(cut.audio.length,2);
 assert.ok(Math.abs(sampleGain(cut.audio[1].gainKeys,0)-60/99)<1e-9);
 const scaled=apply(p,{type:'settings',settings:{name:'Test',fps:15,width:1920,height:1080}});
 assert.ok(scaled.audio[0].gainKeys.every(k=>k.frame<scaled.audio[0].frames));
});

test('main clip audio controls survive split, ripple and frame-rate changes',()=>{
 let p=addAsset(createProject(),{path:'test.mp4',name:'Test',kind:'video',duration:20,width:160,height:90,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id,frames:100});
 const id=p.clips[0].id;
 p=apply(p,{type:'clipAudio',clipId:id,volume:.5,gainKeys:[{frame:0,gain:0},{frame:99,gain:1}]});
 const split=apply(p,{type:'split',clipId:id,offset:50});
 assert.ok(Math.abs(sampleGain(split.clips[1].gainKeys,0)-50/99)<1e-9);
 const cut=rippleDelete(p,30,60);
 assert.ok(Math.abs(sampleGain(cut.clips[1].gainKeys,0)-60/99)<1e-9);
 const scaled=apply(p,{type:'settings',settings:{name:'Test',fps:15,width:1920,height:1080}});
 assert.ok(scaled.clips[0].gainKeys.every(k=>k.frame<scaled.clips[0].frames));
 assert.throws(()=>apply(p,{type:'clipAudio',clipId:id,volume:2}));
 assert.throws(()=>apply(p,{type:'clipAudio',clipId:id,gainKeys:[{frame:0,gain:2}]}));
});
