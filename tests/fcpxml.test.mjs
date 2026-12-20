import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {projectToFcpxml} from '../desktop/fcpxml.mjs';
import {resolve} from 'node:path';

test('FCPXML preserves source timing, resources, layers and escaped text',()=>{
 let p=addAsset(createProject('A & B'),{path:resolve('clip #1.mp4'),name:'Clip & 1',duration:10,width:1920,height:1080,hasAudio:true,kind:'video'});
 const id=p.assets[0].id;
 p=apply(p,{type:'add',assetId:id,inFrame:30,frames:90});
 p=apply(p,{type:'caption',startFrame:15,frames:30,text:'Hello <world>'});
 p=apply(p,{type:'audio',assetId:id,startFrame:30,frames:30});
 const result=projectToFcpxml(p);
 assert.match(result,/A &amp; B/);
 assert.match(result,/clip%20%231.mp4/);
 assert.match(result,/start="1\/1s" duration="3\/1s"/);
 assert.match(result,/lane="-1"/);
 assert.match(result,/Hello &lt;world&gt;/);
 assert.match(result,/frameDuration="1\/30s"/);
});
test('FCPXML rejects empty timelines',()=>assert.throws(()=>projectToFcpxml(createProject())));
test('FCPXML exports connected video lanes and transforms',()=>{
 let p=addAsset(createProject(),{path:resolve('video.mp4'),name:'Video',duration:10,width:1920,height:1080,hasAudio:true,kind:'video'});
 const assetId=p.assets[0].id;
 p=apply(p,{type:'add',assetId,frames:90});
 p=apply(p,{type:'videoLayer',assetId,track:2,startFrame:15,inFrame:30,frames:30,x:0.5,y:0.5,scale:0.5,opacity:0.7});
 const result=projectToFcpxml(p);
 assert.match(result,/offset="1\/2s" start="1\/1s" duration="1\/1s" lane="4"/);
 assert.match(result,/<adjust-transform position="0 0" scale="0.5 0.5"/);
 assert.match(result,/<adjust-blend amount="0.7" mode="normal"/);
});
