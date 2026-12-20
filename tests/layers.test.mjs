import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
const asset={path:'fixture.mp4',name:'Fixture',duration:10,width:1920,height:1080,hasAudio:true};
function fixture(){
 let p=addAsset(createProject(),asset);
 return apply(p,{type:'add',assetId:p.assets[0].id});
}
test('stacked footage, captions and audio remain editable',()=>{
 let p=fixture(); const id=p.assets[0].id;
 p=apply(p,{type:'overlay',assetId:id,startFrame:0,frames:90});
 assert.equal(p.layout,'stacked');assert.equal(p.width,1080);
 p=apply(p,{type:'caption',startFrame:0,frames:30,text:'Hello'});
 p=apply(p,{type:'audio',assetId:id,startFrame:30,frames:60,volume:0.5});
 p=apply(p,{type:'updateLayer',layerId:p.captions[0].id,text:'Edited'});
 assert.equal(p.captions[0].text,'Edited');
 p=apply(p,{type:'removeLayer',layerId:p.audio[0].id});
 assert.equal(p.audio.length,0);
});
test('reject overlapping support and out-of-range layers',()=>{
 const p=fixture(),id=p.assets[0].id;
 const stacked=apply(p,{type:'overlay',assetId:id,startFrame:0,frames:90});
 assert.throws(()=>apply(stacked,{type:'overlay',assetId:id,startFrame:30,frames:90}));
 assert.throws(()=>apply(p,{type:'caption',startFrame:299,frames:2,text:'Outside'}));
 assert.throws(()=>apply(p,{type:'audio',assetId:id,startFrame:0,frames:20,volume:3}));
 assert.throws(()=>apply(p,{type:'caption',startFrame:0,frames:1,text:''}));
 assert.throws(()=>apply(stacked,{type:'layout',layout:'fit'}));
 const captioned=apply(p,{type:'caption',startFrame:0,frames:30,text:'First'});
 assert.throws(()=>apply(captioned,{type:'caption',startFrame:20,frames:30,text:'Overlap'}));
});
