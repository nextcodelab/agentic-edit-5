import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {addAsset,createProject} from '../src/core/project.mjs';
import {rememberProject,listRecentProjects,renameRecentProject,deleteRecentProject} from '../desktop/project-catalog.mjs';
import {createFilmstripSample} from '../src/features/projects/filmstrip-samples.mjs';

const media=[
 {kind:'video',path:'C:/sample-media/filmstrip-motion.mp4',name:'filmstrip-motion.mp4',width:640,height:360,duration:6,hasAudio:false},
 {kind:'video',path:'C:/sample-media/filmstrip-shapes.mp4',name:'filmstrip-shapes.mp4',width:640,height:360,duration:6,hasAudio:false}
];

test('filmstrip samples create two editable ordered clips with bounded source media',()=>{
 const first=createFilmstripSample('motion',media),second=createFilmstripSample('shapes',media);
 assert.deepEqual(first.clips.map(c=>first.assets.find(a=>a.id===c.assetId).name),['filmstrip-motion.mp4','filmstrip-shapes.mp4']);
 assert.deepEqual(second.clips.map(c=>second.assets.find(a=>a.id===c.assetId).name),['filmstrip-shapes.mp4','filmstrip-motion.mp4']);
 assert.deepEqual(first.clips.map(c=>c.frames),[90,90]);
 assert.notEqual(first.id,second.id);
 assert.throws(()=>createFilmstripSample('missing',media),/Unknown filmstrip sample/);
});

test('recent-project rename is persisted and delete removes only the project file',async()=>{
 const root=await mkdtemp(join(tmpdir(),'aep-project-actions-'));
 try{
  const path=join(root,'sample.aepstudio'),mediaPath=join(root,'source.mp4');
  await writeFile(mediaPath,'source media');
  const project=addAsset(createProject('Before'),{kind:'video',path:mediaPath,name:'source.mp4',width:640,height:360,duration:6,hasAudio:false});
  await writeFile(path,JSON.stringify(project));await rememberProject(join(root,'catalog'),path,project);
  const renamed=await renameRecentProject(join(root,'catalog'),path,'  After  ');
  assert.equal(renamed[0].name,'After');
  assert.equal(JSON.parse(await readFile(path,'utf8')).name,'After');
  const deleted=await deleteRecentProject(join(root,'catalog'),path);
  assert.equal(deleted.length,0);
  await assert.rejects(readFile(path,'utf8'),{code:'ENOENT'});
  assert.equal(await readFile(mediaPath,'utf8'),'source media');
 }finally{await rm(root,{recursive:true,force:true});}
});
