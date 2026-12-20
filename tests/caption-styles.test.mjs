import test from 'node:test';
import assert from 'node:assert/strict';
import {captionStyles,captionStyleFor} from '../src/core/caption-styles.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
test('caption styles apply to selected captions and fit short durations',()=>{
 let p=addAsset(createProject(),{path:'video.mp4',name:'Video',kind:'video',duration:10,width:160,height:90,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id,frames:90});
 p=apply(p,{type:'caption',startFrame:0,frames:2,text:'Hello'});
 p=apply(p,{type:'caption',startFrame:2,frames:30,text:'World'});
 const next=apply(p,{type:'captionStyles',captionIds:[p.captions[0].id],captionStyleId:'soft'});
 assert.equal(next.captions[0].style.fadeIn+next.captions[0].style.fadeOut,2);
 assert.equal(next.captions[1].style,undefined);assert.equal(p.captions[0].style,undefined);
 for(const style of captionStyles)assert.ok(captionStyleFor(style.id,30));
 assert.throws(()=>apply(p,{type:'captionStyles',captionIds:['missing'],captionStyleId:'soft'}));
 assert.throws(()=>apply(p,{type:'captionStyles',captionIds:[p.captions[0].id],captionStyleId:'missing'}));
});
