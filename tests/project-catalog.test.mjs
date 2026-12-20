import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {rememberProject,listRecentProjects,forgetProject,duplicateProject,recentProjectDetails} from '../desktop/project-catalog.mjs';
test('catalog tracks pointers and removal never deletes project files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-catalog-'));
 try{
  const p=createProject('Original'),source=join(dir,'original.aepstudio'),copy=join(dir,'copy.aepstudio'),root=join(dir,'catalog');
  await writeFile(source,JSON.stringify(p));
  assert.equal((await rememberProject(root,source,p))[0].exists,true);
  const next=await duplicateProject(source,copy);assert.notEqual(next.id,p.id);
  await assert.rejects(()=>duplicateProject(source,copy));
  await rememberProject(root,copy,next);assert.equal((await listRecentProjects(root)).length,2);
  await forgetProject(root,source);assert.equal((await listRecentProjects(root)).length,1);
  assert.equal(JSON.parse(await readFile(source,'utf8')).id,p.id);
  await rm(copy);assert.equal((await listRecentProjects(root))[0].exists,false);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('recent details reject unregistered paths and expose metadata with missing media',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-poster-'));
 try{
  const root=join(dir,'catalog'),source=join(dir,'source.aepstudio'),cache=join(dir,'cache');
  let p=addAsset(createProject(),{path:join(dir,'missing.mp4'),name:'Missing',kind:'video',duration:10,width:320,height:180,hasAudio:false});
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:45});
  await writeFile(source,JSON.stringify(p));
  await assert.rejects(()=>recentProjectDetails(root,source,{},cache),/not in recent files/);
  await rememberProject(root,source,p);
  const details=await recentProjectDetails(root,source,{},cache);
  assert.deepEqual(details,{poster:null,width:1920,height:1080,fps:30,durationFrames:45,assetCount:1,sequenceCount:1});
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('recent project poster uses the thumbnail cache without modifying media or project',{skip:!process.env.AEP_TEST_FFMPEG},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aep-project-poster-'));
 try{
  const root=join(dir,'catalog'),source=join(dir,'project.aepstudio'),cache=join(dir,'cache'),media=join(dir,'source.mp4');
  const ffmpeg=process.env.AEP_TEST_FFMPEG;
  await promisify(execFile)(ffmpeg,['-v','error','-y','-f','lavfi','-i','testsrc2=s=320x180:r=30:d=2','-c:v','libx264','-pix_fmt','yuv420p',media],{windowsHide:true});
  let p=addAsset(createProject(),{path:media,name:'Source',kind:'video',duration:2,width:320,height:180,hasAudio:false});
  p=apply(p,{type:'add',assetId:p.assets[0].id,frames:30});
  const sourceText=JSON.stringify(p),originalMedia=await readFile(media);
  await writeFile(source,sourceText);
  await rememberProject(root,source,p);
  const details=await recentProjectDetails(root,source,{ffmpeg},cache);
  assert.match(details.poster,/^data:image\/jpeg;base64,/);
  assert.equal(details.durationFrames,30);
  assert.equal((await recentProjectDetails(root,source,{ffmpeg:'missing-ffmpeg'},cache)).poster,details.poster);
  assert.equal(await readFile(source,'utf8'),sourceText);
  assert.deepEqual(await readFile(media),originalMedia);
 }finally{await rm(dir,{recursive:true,force:true});}
});
