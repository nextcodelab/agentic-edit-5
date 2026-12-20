import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {defaultWorkspaceFolders,validateWorkspaceFolders,loadWorkspaceFolders,saveWorkspaceFolders,selectWorkspaceFolder,ensureWorkspaceFolder,workspaceFolderPath,suggestedWorkspaceFile} from '../desktop/workspace-folders.mjs';

test('workspace folder selection persists separated directories without moving old media',async()=>{
 const root=await mkdtemp(join(tmpdir(),'aep-workspace-folders-'));
 try{
  const defaults=defaultWorkspaceFolders(join(root,'Workspace'));
  const preference=join(root,'preferences','workspace.json');
  assert.deepEqual(await loadWorkspaceFolders(preference,defaults),defaults);
  for(const kind of ['projects','assets','exports'])assert.ok((await stat(await ensureWorkspaceFolder(defaults,kind))).isDirectory());
  const source=join(defaults.assets,'old.mp4');await writeFile(source,'sample data');
  const newAssets=join(root,'External assets');await mkdir(newAssets);
  const next=await selectWorkspaceFolder(defaults,'assets',newAssets);
  assert.equal(next.projects,defaults.projects);assert.equal(next.exports,defaults.exports);
  assert.notEqual(next.assets,defaults.assets);
  await saveWorkspaceFolders(preference,next);
  assert.deepEqual(await loadWorkspaceFolders(preference,defaults),next);
  assert.equal(await readFile(source,'utf8'),'sample data');
  assert.equal(workspaceFolderPath(next,'assets'),next.assets);
  await assert.rejects(()=>selectWorkspaceFolder(next,'assets',source));
  await assert.rejects(()=>selectWorkspaceFolder(next,'assets',next.projects),/must be separate/);
  const nested=join(next.projects,'Nested media');await mkdir(nested);
  await assert.rejects(()=>selectWorkspaceFolder(next,'assets',nested),/must be separate/);
  await writeFile(preference,'{"assets":"relative-folder"}');
  assert.deepEqual(await loadWorkspaceFolders(preference,defaults),defaults);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('workspace validation rejects overlapping roots, relative paths, unknown roles and unsafe suggested names',()=>{
 const folders=defaultWorkspaceFolders(resolve('Workspace'));
 assert.throws(()=>validateWorkspaceFolders({...folders,exports:folders.assets}),/must be separate/);
 assert.throws(()=>validateWorkspaceFolders({...folders,exports:dirname(folders.assets)}),/must be separate/);
 assert.throws(()=>validateWorkspaceFolders({...folders,exports:'relative'}),/absolute/);
 assert.throws(()=>workspaceFolderPath(folders,'wrong'),/Invalid workspace folder/);
 assert.equal(suggestedWorkspaceFile('Folder/Child: Name?. ','.mp4'),'Folder-Child- Name-.mp4');
 assert.equal(suggestedWorkspaceFile('CON','.aepstudio'),'_CON.aepstudio');
 assert.equal(suggestedWorkspaceFile('..','.wav'),'Untitled project.wav');
});
