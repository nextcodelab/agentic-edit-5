import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,addAsset,apply,validate} from '../src/core/project.mjs';
import {rippleDelete} from '../src/core/ripple.mjs';

function fixture(){
 let p=addAsset(createProject(),{path:'test.mp4',name:'Test',kind:'video',duration:20,width:1920,height:1080,hasAudio:true});
 return apply(p,{type:'add',assetId:p.assets[0].id,frames:300});
}
test('ripple removes interval and splits source-backed layers with correct offsets',()=>{
 let p=fixture();const id=p.assets[0].id;
 p=apply(p,{type:'videoLayer',assetId:id,track:1,startFrame:30,inFrame:60,frames:210});
 p=apply(p,{type:'audio',assetId:id,startFrame:30,inFrame:10,frames:210});
 p=apply(p,{type:'caption',startFrame:30,frames:210,text:'Keep text'});
 const next=rippleDelete(p,90,150);
 assert.deepEqual(next.clips.map(c=>[c.inFrame,c.frames]),[[0,90],[150,150]]);
 assert.equal(next.clips[0].id,p.clips[0].id);
 assert.deepEqual(next.videoLayers.map(c=>[c.startFrame,c.inFrame,c.frames]),[[30,60,60],[90,180,90]]);
 assert.deepEqual(next.audio.map(c=>[c.startFrame,c.inFrame,c.frames]),[[30,10,60],[90,130,90]]);
 assert.equal(next.captions.length,1);assert.equal(next.captions[0].frames,150);
 assert.equal(next.captions[0].text,'Keep text');assert.equal(validate(next),next);
 assert.equal(p.clips[0].frames,300);
});
test('ripple handles edge cuts, complete deletion and invalid ranges',()=>{
 const p=fixture();
 assert.equal(rippleDelete(p,0,30).clips[0].inFrame,30);
 assert.equal(rippleDelete(p,270,300).clips[0].frames,270);
 assert.equal(rippleDelete(p,0,300).clips.length,0);
 for(const [a,b] of [[-1,10],[0,301],[5,5],[1.5,4]])assert.throws(()=>rippleDelete(p,a,b));
});
