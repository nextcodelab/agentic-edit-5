import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject,apply,addAsset} from '../src/core/project.mjs';
import {compilePlan,buildPrompt,frameOf} from '../src/core/agent-plan.mjs';
const seed=addAsset(createProject(),{name:'Sample',path:'private/path.mp4',hasAudio:true,duration:8,width:1920,height:1080});
const project=apply(seed,{type:'add',assetId:seed.assets[0].id});
const clipId=project.clips[0].id;
const cmd=(command,args)=>({command,args:JSON.stringify(args)});
const cut=cmd('split',{clipId,offset:42});
test('AI changes use project actions and frame targets without exposing media paths',()=>{
 const prompt=buildPrompt(project,42,clipId,'Split here',false);
 assert.ok(!prompt.includes('private/path.mp4'));
 const action=compilePlan(project,[cut,cmd('text',{text:'Hello',startFrame:42,frames:30})],false);
 assert.equal(frameOf(project,action,0),42);
 const result=apply(project,action);
 assert.equal(result.graphics[0].text,'Hello');
 assert.deepEqual(result.clips.map(c=>c.frames),[42,198]);
 assert.equal(project.clips.length,1);
});
test('Read-only and invalid plans do not apply any edits',()=>{
 assert.throws(()=>compilePlan(project,[cut],true));
 assert.throws(()=>compilePlan(project,[cut,cut],false));
 assert.throws(()=>compilePlan(project,[cmd('import',{path:'file'})],false));
 assert.throws(()=>compilePlan(project,[cmd('move',{clipId,index:-2})],false));
 assert.equal(project.clips[0].frames,240);
});
