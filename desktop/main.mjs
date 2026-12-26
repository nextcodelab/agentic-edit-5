import {createAgentPlanner} from './agent-planner.mjs';
import { captionsToSrt } from '../src/core/srt.mjs';
import { app, BrowserWindow, dialog, ipcMain, protocol, Menu, session, systemPreferences,safeStorage,shell,screen } from 'electron';
import { fileURLToPath } from 'node:url';
import {mediaResponse} from './media-stream.mjs';
import { basename,dirname, join, extname, isAbsolute,resolve as resolvePath } from 'node:path';
import { readFile, writeFile, mkdir, rename, copyFile, rm } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { probe, exportProject } from './media.mjs';
import { exportAudio } from './audio-export.mjs';
import { thumbnail } from './thumbnail.mjs';
import { analyzeLoudness } from './audio-loudness.mjs';
import { analyzeAudioSync } from './audio-sync.mjs';
import { projectToFcpxml } from './fcpxml.mjs';
import {readCube} from './lut-data.mjs';
import {saveVoiceRecording} from './voice-recording.mjs';
import {runGeneration} from './generation.mjs';
import {processAudio} from './audio-process.mjs';
import {computeWaveform} from './waveform.mjs';
import {analyzeReframe} from './reframe.mjs';
import {rampDuration} from '../src/core/speed-ramp.mjs';
import {clipTimelinePosition} from '../src/core/clip-time.mjs';
import {installPreset,listPresets,removePreset} from './preset-plugins.mjs';
import {listSkills,installSkill,removeSkill} from './skills.mjs';
import {loadLibrary,saveLibrary,addLibraryAsset,addLibraryAssets,updateLibraryEntry,removeLibraryEntry} from './media-library.mjs';
import {scanFolder} from './folder-scan.mjs';
import {findMissingMedia,relinkAsset} from './relink.mjs';
import {listRecentProjects,rememberProject,forgetProject,renameRecentProject,deleteRecentProject,duplicateProject,recentProjectDetails} from './project-catalog.mjs';
import {searchStock,downloadStock} from './stock.mjs';
import {snapshot,listVersions,restoreVersion,exportBundle,readBundle} from './project-library.mjs';
import { validate } from '../src/core/project.mjs';
import { serve } from './pipe.mjs';
import { askAssistant } from './assistant.mjs';
import { transcribeClip,transcribeWords } from './transcribe.mjs';
import {translateCaptions} from './caption-translation.mjs';
import {readDesign,writeDesign} from './graphic-design.mjs';
import {searchSounds,downloadSound} from './freesound.mjs';
import {listExportHistory,rememberExport,findExport} from './export-history.mjs';
import {defaultWorkspaceFolders,loadWorkspaceFolders,saveWorkspaceFolders,selectWorkspaceFolder,ensureWorkspaceFolder,workspaceFolderPath,suggestedWorkspaceFile} from './workspace-folders.mjs';
import {openCapCutDraft,capCutDraftSummary,matchCapCutSource,importCapCutSession} from './capcut-draft.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
protocol.registerSchemesAsPrivileged([{scheme:'studio-media', privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,corsEnabled:true}}]);
let win, currentFile, pendingProject, closing=false, tools={ffmpeg:'',ffprobe:''};
let workspaceFolders;
let capCutSession;
const media = new Map();
const configPath=()=>join(app.getPath('userData'),'tools.json');
const catalogRoot=()=>join(app.getPath('userData'),'catalog');
const workspacePreferences=()=>join(app.getPath('userData'),'workspace-folders.json');
const workspaceDefaults=()=>defaultWorkspaceFolders(process.env.AEP_USER_DATA_DIR?join(app.getPath('userData'),'Workspace'):join(app.getPath('documents'),'Agentic Editor Pro'));
async function workspaceDefaultPath(kind,filename){
 // The native chooser remains usable if a configured removable drive is offline.
 const path=await ensureWorkspaceFolder(workspaceFolders,kind).catch(()=>undefined);
 return path&&filename?join(path,filename):path??filename;
}
async function assetOutputDirectory(category){
 const path=join(await ensureWorkspaceFolder(workspaceFolders,'assets'),category);
 await mkdir(path,{recursive:true});return path;
}
async function recordOutput(path,format,project){
 if(path)await rememberExport(catalogRoot(),path,format,project.name).catch(error=>console.warn('Could not record export history:',error));
 return path;
}
const stockKeyPath=()=>join(app.getPath('userData'),'pexels-key.bin');
const soundKeyPath=()=>join(app.getPath('userData'),'freesound-key.bin');
async function soundKey(){
 if(process.env.FREESOUND_API_KEY)return process.env.FREESOUND_API_KEY;
 try{if(safeStorage.isEncryptionAvailable())return safeStorage.decryptString(await readFile(soundKeyPath()));}catch{}
 return '';
}
async function stockKey(){
 if(process.env.PEXELS_API_KEY)return process.env.PEXELS_API_KEY;
 try{if(safeStorage.isEncryptionAvailable())return safeStorage.decryptString(await readFile(stockKeyPath()));}catch{}
 return '';
}
async function atomicWrite(path, value) {
  const temp=path+'.'+randomUUID()+'.tmp';
  await writeFile(temp,JSON.stringify(value,null,2),'utf8');
  await rename(temp,path);
}
function trusted(event) {
  if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) throw Error('Untrusted window');
}
function handle(name,fn) { ipcMain.handle(name, async(event,...args)=>{trusted(event); return fn(...args);}); }
app.setName('Agentic Editor Pro');
if(process.env.AEP_USER_DATA_DIR&&isAbsolute(process.env.AEP_USER_DATA_DIR))app.setPath('userData',process.env.AEP_USER_DATA_DIR);
async function boot(){
await app.whenReady();
const agentPlanner=createAgentPlanner();
handle('assistant:plan',request=>agentPlanner.plan(request));
handle('assistant:cancel',()=>agentPlanner.cancel());
app.on('before-quit',()=>agentPlanner.cancel());
app.on('render-process-gone',(_event,contents)=>{if(contents===win?.webContents)agentPlanner.cancel();});
let microphoneUntil=0;
session.defaultSession.setPermissionRequestHandler((contents,permission,callback,details)=>{
 const allowed=contents===win?.webContents&&permission==='media'&&Date.now()<microphoneUntil&&
  Array.isArray(details.mediaTypes)&&details.mediaTypes.length>0&&details.mediaTypes.every(t=>t==='audio');
 if(allowed)microphoneUntil=0;callback(allowed);
});
if(process.platform!=='darwin')Menu.setApplicationMenu(null);
try { tools={...tools,...JSON.parse(await readFile(configPath(),'utf8'))}; } catch {}
workspaceFolders=await loadWorkspaceFolders(workspacePreferences(),workspaceDefaults());
handle('workspace-folders:get',()=>workspaceFolders);
let workspaceFolderPicker=false;
handle('workspace-folders:choose',async kind=>{
 workspaceFolderPath(workspaceFolders,kind);
 if(workspaceFolderPicker)throw Error('A workspace folder chooser is already open');
 workspaceFolderPicker=true;
 try{
  const result=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath(kind),properties:['openDirectory','createDirectory']});
  if(result.canceled||!result.filePaths[0])return null;
  const next=await selectWorkspaceFolder(workspaceFolders,kind,result.filePaths[0]);
  workspaceFolders=await saveWorkspaceFolders(workspacePreferences(),next);
  return workspaceFolders;
 }finally{workspaceFolderPicker=false;}
});
handle('workspace-folders:reveal',async kind=>{
 const path=await ensureWorkspaceFolder(workspaceFolders,kind);
 const error=await shell.openPath(path);if(error)throw Error(error);
});
protocol.handle('studio-media', async request=>{
  const id=new URL(request.url).hostname;
  const path=media.get(id);
  if (!path) return new Response('Unknown media',{status:404});
  return mediaResponse(path,request);
});
handle('media:import',async()=>{
  const result=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:['openFile','multiSelections'],filters:[{name:'Media',extensions:['mp4','mov','mkv','webm','avi','m4v','mp3','wav','m4a','aac','flac','ogg','png','jpg','jpeg','webp','bmp','tif','tiff']}]});
  if(result.canceled) return [];
  const assets=[];
  for(const path of result.filePaths) assets.push(await probe(path,tools));
  return assets;
});
handle('media:register',assets=>{
  for(const a of assets) { if(typeof a.id!=='string'||typeof a.path!=='string') throw Error('Invalid asset'); media.set(a.id,a.path); }
});
handle('media:import-paths',async paths=>{
 if(!Array.isArray(paths)||paths.length>100||paths.some(path=>typeof path!=='string'||!isAbsolute(path)))throw Error('Invalid local media paths');
 const assets=[],failed=[];
 for(const path of new Set(paths)){
  try{assets.push(await probe(path,tools));}catch{failed.push(path);}
 }
 return {assets,failed};
});
 handle('media:thumbnail',async (asset,seconds)=>{
 const path=media.get(asset?.id);
 if(!path||path!==asset.path)throw Error('Unknown media');
 return thumbnail({...asset,path},tools,join(app.getPath('userData'),'thumbnails'),seconds);
});
const registeredPath=id=>{const path=media.get(id);if(!path)throw Error('Unknown media');return path;};
const stockResults=new Map();
handle('stock:configured',async()=>!!await stockKey());
handle('stock:configure',async key=>{
 if(typeof key!=='string'||!key.trim()||key.length>256||/[\r\n]/.test(key))throw Error('Invalid Pexels key');
 if(!safeStorage.isEncryptionAvailable())throw Error('System credential encryption unavailable. Set PEXELS_API_KEY in the environment.');
 await mkdir(dirname(stockKeyPath()),{recursive:true});await writeFile(stockKeyPath(),safeStorage.encryptString(key.trim()),{mode:0o600});
});
handle('stock:search',async(query,kind,page)=>{
 const key=await stockKey();if(!key)throw Error('Configure Pexels first');
 const items=await searchStock({query,kind,page},key);
 for(const item of items)stockResults.set(item.kind+':'+item.id,item);
 while(stockResults.size>500)stockResults.delete(stockResults.keys().next().value);
 return items;
});
handle('stock:download',async(kind,id)=>{
 const item=stockResults.get(kind+':'+id);if(!item)throw Error('Search for this item first');
 const dir=await assetOutputDirectory('Stock');
 const result=await downloadStock(item,dir);const asset=await probe(result.path,tools);
 return {...asset,attribution:{provider:result.provider,author:result.author,pageUrl:result.pageUrl}};
});
handle('stock:page',async url=>{
 const u=new URL(url);if(u.protocol!=='https:'||!['pexels.com','www.pexels.com'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Invalid Pexels page');
 await shell.openExternal(u.href);
});
const soundResults=new Map(),soundCache=new Map();
handle('sound:configured',async()=>!!await soundKey());
handle('sound:configure',async key=>{
 if(typeof key!=='string'||key.length<10||key.length>200||!safeStorage.isEncryptionAvailable())throw Error('Invalid key or system credential encryption unavailable');
 await mkdir(dirname(soundKeyPath()),{recursive:true});await writeFile(soundKeyPath(),safeStorage.encryptString(key.trim()),{mode:0o600});
});
handle('sound:search',async(query,page)=>{
 const key=await soundKey();if(!key)throw Error('Configure Freesound first');
 const items=await searchSounds(query,page,key);
 for(const item of items)soundResults.set(item.id,item);
 while(soundResults.size>500)soundResults.delete(soundResults.keys().next().value);
 return items.map(({preview,...item})=>item);
});
handle('sound:fetch',async id=>{
 if(soundCache.has(id))return soundCache.get(id);
 const item=soundResults.get(id);if(!item)throw Error('Search for this sound first');
 const task=(async()=>{
  const path=await downloadSound(item,await assetOutputDirectory('Sounds')),asset=await probe(path,tools);
  const result={...asset,id:randomUUID(),name:item.name,attribution:{provider:'Freesound',author:item.author,pageUrl:item.pageUrl,license:item.license}};
  media.set(result.id,path);return result;
 })();
 soundCache.set(id,task);
 try{return await task;}catch(e){soundCache.delete(id);throw e;}
});
handle('sound:page',async url=>{
 const u=new URL(url);
 if(u.protocol!=='https:'||!['freesound.org','www.freesound.org','creativecommons.org','www.creativecommons.org'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Invalid sound page');
 await shell.openExternal(u.href);
});
handle('lut:choose',async()=>{
 const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:['openFile'],filters:[{name:'3D LUT',extensions:['cube']}]});
 if(r.canceled||!r.filePaths[0])return null;await readCube(r.filePaths[0]);return r.filePaths[0];
});
handle('lut:read',path=>readCube(path));
handle('recording:prepare',async()=>{
 if(process.platform==='darwin'&&!await systemPreferences.askForMediaAccess('microphone'))return false;
 microphoneUntil=Date.now()+15000;return true;
});
handle('recording:save',async(bytes,mime)=>saveVoiceRecording(bytes,mime,await assetOutputDirectory('Recordings'),tools));
let generationController;
handle('generation:start',async(kind,prompt)=>{
 if(generationController)throw Error('A generation job is already running');
 const controller=new AbortController();generationController=controller;
 try{
  const generatorRoot=app.isPackaged?join(process.resourcesPath,'app.asar.unpacked','tools'):join(root,'tools');
  const adapter=tools.generator||{path:process.execPath,args:[join(generatorRoot,'local-generator.mjs')],env:{ELECTRON_RUN_AS_NODE:'1',AEP_FFMPEG:tools.ffmpeg||'ffmpeg'}};
  const path=await runGeneration(adapter,{kind,prompt},await assetOutputDirectory('Generated'),n=>win?.webContents.send('generation:progress',n),controller.signal);
  return await probe(path,tools);
 }finally{if(generationController===controller)generationController=undefined;}
});
handle('generation:cancel',()=>{generationController?.abort();});
let translationController;
handle('captions:translate',async(p,language)=>{
 if(translationController)throw Error('Translation already running');
 const controller=new AbortController();translationController=controller;
 try{return await translateCaptions(p,language,tools,{signal:controller.signal,onProgress:n=>win?.webContents.send('translation:progress',n)});}
 finally{translationController=undefined;}
});
handle('captions:cancel-translation',()=>{translationController?.abort();});
handle('graphic-design:open',async()=>{
 const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:['openFile'],filters:[{name:'Graphic design',extensions:['json']}]});
 return r.canceled?null:readDesign(r.filePaths[0]);
});
handle('graphic-design:save',async design=>{
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('assets','graphic-design.json'),filters:[{name:'Graphic design',extensions:['json']}]});
 if(r.canceled||!r.filePath)return false;
 await writeDesign(r.filePath,design);return true;
});
handle('audio:analyze',async(id,start,duration)=>{
 if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0)throw Error('Invalid audio range');
 return analyzeLoudness(registeredPath(id),tools,{start,duration});
});
handle('audio:sync',async(a,b)=>analyzeAudioSync(registeredPath(a),registeredPath(b),tools));
handle('audio:waveform',(id,start,duration,bins)=>computeWaveform(registeredPath(id),{start,duration,bins},tools));
const presetRoot=()=>join(app.getPath('userData'),'editing-presets');
const libraryPath=()=>join(app.getPath('userData'),'media-library.json');
let libraryQueue=Promise.resolve();
const mutateLibrary=fn=>{const task=libraryQueue.then(async()=>{const entries=await loadLibrary(libraryPath()),next=fn(entries);await saveLibrary(libraryPath(),next);return next;});libraryQueue=task.catch(()=>{});return task;};
handle('library:list',async()=>{const entries=await loadLibrary(libraryPath());for(const e of entries)if(!media.has(e.asset.id))media.set(e.asset.id,e.asset.path);return entries;});
let folderController;
handle('library:scan-folder',async()=>{
 if(folderController)throw Error('Folder scan already running');
 const controller=new AbortController();folderController=controller;
 try{
  const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:['openDirectory']});
  if(r.canceled||!r.filePaths[0])return null;
  const result=await scanFolder(r.filePaths[0],path=>probe(path,tools),{signal:controller.signal,
   onProgress:p=>win?.webContents.send('library:scan-progress',p)});
  const entries=await mutateLibrary(current=>addLibraryAssets(current,result.assets));
  for(const e of entries)media.set(e.asset.id,e.asset.path);
  return {entries,failed:result.failed.length};
 }finally{folderController=undefined;}
});
handle('library:cancel-scan',()=>{folderController?.abort();});
handle('library:add',asset=>{
 if(!asset||registeredPath(asset.id)!==asset.path)throw Error('Unknown media');
 return mutateLibrary(entries=>addLibraryAsset(entries,asset));
});
handle('library:update',(id,patch)=>mutateLibrary(entries=>updateLibraryEntry(entries,id,patch)));
handle('library:remove',id=>mutateLibrary(entries=>removeLibraryEntry(entries,id)));
handle('media:missing',p=>findMissingMedia(p));
handle('media:relink',async(p,id)=>{
 validate(p);const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:['openFile']});
 if(r.canceled||!r.filePaths[0])return null;
 const next=await relinkAsset(p,id,r.filePaths[0],tools);media.set(id,next.assets.find(a=>a.id===id).path);return next;
});
const skillRoots=()=>[join(root,'.agents','skills'),join(app.getPath('userData'),'skills')];
handle('skills:list',()=>listSkills(...skillRoots()));
handle('skills:import',async()=>{
 const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Skill Markdown',extensions:['md']}]});
 if(r.canceled||!r.filePaths[0])return null;const [builtin,user]=skillRoots();return installSkill(r.filePaths[0],user,builtin);
});
handle('skills:remove',id=>removeSkill(id,skillRoots()[1]));
handle('presets:list',()=>listPresets(presetRoot()));
handle('presets:install',json=>installPreset(presetRoot(),json));
handle('presets:remove',id=>removePreset(presetRoot(),id));
handle('video:reframe',async(p,id)=>{
 validate(p);const c=p.clips.find(c=>c.id===id),a=p.assets.find(a=>a.id===c?.assetId);
 if(!c||!a||a.kind==='audio'||a.kind==='image')throw Error('Select a video clip');
 const duration=(c.speedRamp?rampDuration(c.speedRamp).sourceFrames:c.frames*(c.speed??1))/p.fps;
 if(duration>3600)throw Error('Select a clip shorter than one hour');
 const interval=Math.max(1,duration/240);
 const samples=await analyzeReframe(registeredPath(a.id),{ffmpeg:tools.ffmpeg||'ffmpeg',start:c.inFrame/p.fps,duration,interval});
 return [...new Map(samples.map(s=>{const frame=Math.min(c.frames-1,Math.round(clipTimelinePosition(c,c.inFrame+s.time*p.fps)));return [frame,{frame,x:s.x,y:s.y}];})).values()];
});
handle('audio:process',async request=>{
 const ids=[request?.assetId,request?.voiceAssetId].filter(Boolean);
 const assets=ids.map(id=>({id,path:registeredPath(id),hasAudio:true}));
 return processAudio(request,{assets},await assetOutputDirectory('Processed audio'),tools);
});
handle('project:fcpxml',async p=>{
 const xml=projectToFcpxml(p);
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(p.name,'.fcpxml')),filters:[{name:'FCPXML',extensions:['fcpxml']}]});
 if(r.canceled||!r.filePath)return null;
 if(!r.filePath.toLowerCase().endsWith('.fcpxml')||p.assets.some(a=>a.path.toLowerCase()===r.filePath.toLowerCase()))throw Error('Choose a separate .fcpxml file');
 await writeFile(r.filePath,xml,'utf8');return recordOutput(r.filePath,'FCPXML',p);
});
const versionsRoot=()=>join(app.getPath('userData'),'versions');
handle('versions:list',id=>listVersions(versionsRoot(),id));
handle('versions:snapshot',(p,label)=>snapshot(versionsRoot(),p,label));
handle('versions:restore',(id,version)=>restoreVersion(versionsRoot(),id,version));
handle('project:bundle-export',async p=>{
 validate(p);
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(p.name,'.aepbundle')),title:'Choose a new bundle directory'});
 if(r.canceled||!r.filePath)return null;
 return recordOutput(await exportBundle(p,r.filePath),'Bundle',p);
});
handle('project:bundle-open',async()=>{
 const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('projects'),properties:['openFile'],filters:[{name:'Project bundle manifest',extensions:['json']}]});
 if(r.canceled||!r.filePaths[0])return null;
 const p=await readBundle(r.filePaths[0]);currentFile=undefined;media.clear();for(const a of p.assets)media.set(a.id,a.path);return p;
});
handle('project:open',async path=>{
  if(path!==undefined){const recent=await listRecentProjects(catalogRoot());if(!recent.some(e=>e.path===path&&e.exists))throw Error('Project is not in recent files');}
  else{const r=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('projects'),properties:['openFile'],filters:[{name:'Agentic Editor Project',extensions:['aepstudio']}]});
   if(r.canceled||!r.filePaths[0])return null;path=r.filePaths[0];}
  const p=validate(JSON.parse(await readFile(path,'utf8')));
  currentFile=path; media.clear(); for(const a of p.assets) media.set(a.id,a.path);
  await rememberProject(catalogRoot(),path,p).catch(()=>{});
  return p;
});
handle('project:new',()=>{currentFile=undefined;media.clear();});
handle('samples:prepare-filmstrip',async id=>{
 const samples={motion:'filmstrip-motion.mp4',shapes:'filmstrip-shapes.mp4'};
 if(typeof id!=='string'||!Object.hasOwn(samples,id))throw Error('Unknown filmstrip sample');
 const name=samples[id],destination=join(app.getPath('userData'),'sample-media',name);
 await mkdir(dirname(destination),{recursive:true});
 try{await readFile(destination);}catch{await copyFile(join(root,'public','sample-media',name),destination);}
 return {kind:'video',path:destination,name,width:640,height:360,duration:6,hasAudio:false};
});
handle('capcut:inspect',async()=>{
 const result=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('projects'),properties:['openFile'],filters:[{name:'CapCut JSON draft',extensions:['json']}]});
 if(result.canceled||!result.filePaths[0])return null;
 capCutSession=undefined;
 capCutSession=await openCapCutDraft(result.filePaths[0]);
 return capCutDraftSummary(capCutSession);
});
handle('capcut:locate',async(id,sourceId)=>{
 const session=capCutSession;if(!session||session.id!==id)throw Error('Open this CapCut draft again.');
 if(sourceId!==null&&!session.plan.sources.some(source=>source.id===sourceId))throw Error('Unknown draft source.');
 const result=await dialog.showOpenDialog(win,{defaultPath:await workspaceDefaultPath('assets'),properties:sourceId===null?['openFile','multiSelections']:['openFile'],filters:[{name:'Local media',extensions:['mp4','mov','m4v','mkv','webm','avi','mp3','m4a','wav','aac','flac','ogg','opus','jpg','jpeg','png','webp','bmp','gif']}]});
 if(result.canceled)return capCutDraftSummary(session);
 if(capCutSession!==session)throw Error('Open this CapCut draft again.');
 return matchCapCutSource(session,sourceId,result.filePaths);
});
handle('capcut:build',async id=>{
 const session=capCutSession;if(!session||session.id!==id)throw Error('Open this CapCut draft again.');
 const snapshot={...session,matches:new Map(session.matches)};
 return importCapCutSession(snapshot,path=>probe(path,tools));
});
let saveQueue = Promise.resolve();
function queueProjectSave(p, saveAs = false, autosave = false) {
  const result = saveQueue.then(() => saveProject(p, saveAs, autosave));
  saveQueue = result.catch(() => {});
  return result;
}
async function saveProject(p,saveAs=false,autosave=false){
  validate(p);
  let file=currentFile;
  if (!file && autosave && !saveAs) {
    const folder = await ensureWorkspaceFolder(workspaceFolders, 'projects');
    const key = createHash('sha256').update(p.id).digest('hex');
    file = join(folder, key + '.aepstudio');
  }
  if(!file||saveAs) {
    const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('projects',suggestedWorkspaceFile(p.name,'.aepstudio')),filters:[{name:'Agentic Editor Project',extensions:['aepstudio']}]});
    if(r.canceled||!r.filePath) return false;
    file=r.filePath;
  }
    if(extname(file).toLowerCase()!=='.aepstudio'||p.assets.some(a=>resolvePath(a.path)===resolvePath(file)))throw Error('Choose a separate .aepstudio project file');
    await atomicWrite(file,p);currentFile=file;await rememberProject(catalogRoot(),file,p).catch(()=>{});return true;
}
handle('project:save',queueProjectSave);
handle('catalog:list',()=>listRecentProjects(catalogRoot()));
handle('catalog:details',path=>recentProjectDetails(catalogRoot(),path,tools,join(app.getPath('userData'),'thumbnails')));
handle('catalog:forget',path=>forgetProject(catalogRoot(),path));
handle('catalog:rename',async(path,name)=>{
 return renameRecentProject(catalogRoot(),path,name);
});
handle('catalog:delete',async(path,labels={})=>{
 const entries=await listRecentProjects(catalogRoot());
 if(!entries.some(entry=>entry.path===path&&entry.exists))throw Error('Project is not in recent files');
 const answer=await dialog.showMessageBox(win,{type:'warning',title:labels.title??'Delete project?',message:labels.message??'Delete this project file?',detail:labels.detail??'Only the project file will be deleted. Linked media files stay on disk.',buttons:[labels.deleteLabel??'Delete project',labels.cancelLabel??'Cancel'],defaultId:1,cancelId:1,noLink:true});
 if(answer.response!==0)return false;
 await deleteRecentProject(catalogRoot(),path);
 if(currentFile&&resolvePath(currentFile)===resolvePath(path)){currentFile=undefined;media.clear();}
 return true;
});
handle('catalog:export-bundle',async(path,title)=>{
 const entries=await listRecentProjects(catalogRoot());
 if(!entries.some(entry=>entry.path===path&&entry.exists))throw Error('Project is not in recent files');
 const project=validate(JSON.parse(await readFile(path,'utf8')));
 const result=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(project.name,'.aepbundle')),title:typeof title==='string'?title:'Export project bundle'});
 if(result.canceled||!result.filePath)return null;
 return recordOutput(await exportBundle(project,result.filePath),'Bundle',project);
});
handle('catalog:duplicate',async path=>{
 const entries=await listRecentProjects(catalogRoot());if(!entries.some(e=>e.path===path&&e.exists))throw Error('Project is not in recent files');
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('projects',suggestedWorkspaceFile(basename(path,'.aepstudio')+' Copy','.aepstudio')),filters:[{name:'Agentic Editor Project',extensions:['aepstudio']}]});
 if(r.canceled||!r.filePath)return;const p=await duplicateProject(path,r.filePath);await rememberProject(catalogRoot(),r.filePath,p);
});
let exporting=false,exportController;
handle('export:history',()=>listExportHistory(catalogRoot()));
handle('export:open-history-file',async(id,reveal)=>{
 const record=await findExport(catalogRoot(),id);
 if(!record.exists)throw Error('Export file is missing');
 if(reveal){shell.showItemInFolder(record.path);return;}
 const error=await shell.openPath(record.path);
 if(error)throw Error(error);
});
handle('export:cancel',()=>{exportController?.abort();});
handle('audio:export',async p=>{
 validate(p);if(exporting)throw Error('An export is already running');
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(p.name,'.wav')),filters:[{name:'WAV audio',extensions:['wav']}]});
 if(r.canceled||!r.filePath)return null;
 if(!r.filePath.toLowerCase().endsWith('.wav'))throw Error('Choose a .wav filename');
 exporting=true;exportController=new AbortController();
 try{return await recordOutput(await exportAudio(p,r.filePath,tools,n=>win?.webContents.send('export:progress',n),exportController.signal),'WAV',p);}
 finally{exporting=false;exportController=undefined;}
});
handle('project:export',async (p,options)=>{
  validate(p);if(exporting) throw Error('An export is already running');
  const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(p.name,'.mp4')),filters:[{name:'MP4 video',extensions:['mp4']}]});
  if(r.canceled||!r.filePath) return null;
  if(extname(r.filePath).toLowerCase()!=='.mp4')throw Error('Choose an .mp4 filename');
  exporting=true;exportController=new AbortController();
  try { return await recordOutput(await exportProject(p,r.filePath,tools,n=>win?.webContents.send('export:progress',n),exportController.signal,options),'MP4',p); }
  finally {exporting=false;exportController=undefined;}
});
handle('captions:export',async p=>{
 validate(p);
 if(!p.captions?.length)throw Error('No captions to export');
 const text=captionsToSrt(p.captions,p.fps);
 const r=await dialog.showSaveDialog(win,{defaultPath:await workspaceDefaultPath('exports',suggestedWorkspaceFile(p.name,'.srt')),filters:[{name:'SubRip subtitles',extensions:['srt']}]});
 if(r.canceled||!r.filePath)return null;
 if(!r.filePath.toLowerCase().endsWith('.srt'))throw Error('Choose an .srt filename');
 await writeFile(r.filePath,text,'utf8');
 return recordOutput(r.filePath,'SRT',p);
});
handle('window:dirty',project=>{
  pendingProject = project == null ? undefined : validate(project);
});
handle('dev:available',()=>!app.isPackaged);
handle('dev:action',async action=>{
  if(app.isPackaged) throw Error('Development commands are disabled');
  if(action==='inspect'){
    win.webContents.openDevTools({mode:'detach'});
    return;
  }
  if(action!=='reload') throw Error('Unknown development command');
  if(exporting) throw Error('Wait for the current export to finish');
  while(pendingProject){
    const snapshot=pendingProject;
    await queueProjectSave(snapshot,false,true);
    if(pendingProject===snapshot) pendingProject=undefined;
  }
  currentFile=undefined;
  media.clear();
  win.webContents.reloadIgnoringCache();
});
handle('window:control',action=>{
 if(action==='minimize')win.minimize();
 else if(action==='maximize')win.isMaximized()?win.unmaximize():win.maximize();
 else if(action==='close')win.close();
});
handle('media:transcribe',(p,id)=>transcribeClip(p,id,tools));
handle('media:transcribe-words',(p,id,diarize)=>transcribeWords(p,id,tools,diarize===true));
handle('assistant:ask',async(p,message,ids=[])=>{
 validate(p);if(!Array.isArray(ids)||ids.length>5||ids.some(id=>typeof id!=='string'))throw Error('Invalid skill selection');
 const skills=(await listSkills(...skillRoots())).filter(s=>ids.includes(s.id));
 return askAssistant(p,message,tools,skills);
});
handle('tools:get',()=>tools);
handle('tools:set',async config=>{
  for(const key of ['ffmpeg','ffprobe']) if(typeof config[key]!=='string') throw Error('Invalid tool path');
  const clean={};
 for(const key of ['ffmpeg','ffprobe','llama','model','whisper','whisperModel','diarizer','diarizerModel','generator'])clean[key]=typeof config[key]==='string'?config[key]:'';
 await mkdir(dirname(configPath()),{recursive:true});await atomicWrite(configPath(),clean);tools=clean;return tools;
});
function createWindow() {
  const area=screen.getPrimaryDisplay().workArea;
  const width=Math.min(1440,area.width),height=Math.min(900,area.height);
  win=new BrowserWindow({width,height,minWidth:Math.min(950,width),minHeight:Math.min(650,height),x:area.x+Math.round((area.width-width)/2),y:area.y+Math.round((area.height-height)/2),backgroundColor:'#181a1f',
    show:process.env.AEP_SMOKE_TEST!=='1',
    ...(process.platform==='darwin'?{titleBarStyle:'hiddenInset'}:{frame:false}),
    webPreferences:{preload:join(root,'desktop','preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.on('close',event=>{
    if (!pendingProject && !closing) return;
    event.preventDefault();
    if (closing) return;
    closing = true;
    void (async () => {
      try {
        while (pendingProject) {
          const snapshot = pendingProject;
          await queueProjectSave(snapshot, false, true);
          if (pendingProject === snapshot) pendingProject = undefined;
        }
        closing = false;
        win.close();
      } catch (error) {
        closing = false;
        dialog.showErrorBox('Could not save project', String(error));
      }
    })();
  });
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  const dev=process.env.STUDIO_DEV_URL;
  if(dev && !app.isPackaged) win.loadURL(dev);
  else win.loadFile(join(root,'dist','index.html'));
}
const pending=new Map();
handle('command:reply',(id,result)=>{
 const entry=pending.get(id);if(!entry)return;
 pending.delete(id);clearTimeout(entry.timer);entry.resolve(result);
});
createWindow();
const server=serve(command=>new Promise((resolve,reject)=>{
 if(!win||win.isDestroyed()||win.webContents.isLoading()) return reject(Error('Editor is loading'));
 if(!command || !['status','task','play','pause','splitter','caption','text','sticker','edit','import','seek','select','sequence','screenshot'].includes(command.command)) return reject(Error('Use status, task, play, pause, splitter, caption, text, sticker, edit, import, seek, select, sequence or screenshot'));
 if(command.command==='screenshot'){
  const filename=command.args?.filename??`editor-${Date.now()}.png`;
  if(typeof filename!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}\.png$/i.test(filename))return reject(Error('Screenshot filename must be a simple PNG filename'));
  const directory=join(app.getPath('userData'),'screenshots'),path=join(directory,filename);
  void mkdir(directory,{recursive:true}).then(async()=>{
   const image=await win.webContents.capturePage();
   if(image.isEmpty())throw Error('Editor screenshot is empty');
   const size=image.getSize();await writeFile(path,image.toPNG());resolve({ok:true,value:{path,width:size.width,height:size.height}});
  }).catch(reject);
  return;
 }
 const id=randomUUID();
 const timer=setTimeout(()=>{pending.delete(id);reject(Error('Editor did not respond'));},12000);
 pending.set(id,{resolve,reject,timer});
 if(command.command==='import'){
  const path=command.args?.path;
  if(typeof path!=='string'||!isAbsolute(path)){clearTimeout(timer);pending.delete(id);return reject(Error('Import requires an absolute local path'));}
  void probe(path,tools).then(asset=>win.webContents.send('command:request',id,{command:'import',args:{asset}})).catch(error=>{
   clearTimeout(timer);pending.delete(id);reject(error);
  });
 }else win.webContents.send('command:request',id,command);
}));
app.on('before-quit',()=>{generationController?.abort();exportController?.abort();translationController?.abort();folderController?.abort();server.close();});
app.on('window-all-closed',()=>app.quit());

}
void boot().catch(error=>{console.error(error);app.quit();});
