import {access,mkdtemp,writeFile} from 'node:fs/promises';
import {dirname,delimiter,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runExportProcess} from './export-process.mjs';

const sourceRoot=fileURLToPath(new URL('../tools/engines/hyperframes/',import.meta.url));

async function available(path,label){
 try{await access(path);}
 catch{throw Error('HyperFrames '+label+' is missing. Set up tools/engines/hyperframes first.');}
 return path;
}

/** Render the same HTML used by the caption preview to a local transparent layer. */
export async function renderHyperFramesCaption(html,{workDir,fps,tools,signal}){
 if(signal?.aborted)throw Error('Export cancelled');
 const root=process.resourcesPath&&sourceRoot.includes('app.asar')
  ?join(process.resourcesPath,'engines','hyperframes'):sourceRoot;
 const win=process.platform==='win32';
 const node=await available(process.env.AEP_HYPERFRAMES_NODE||process.execPath,'Node runtime');
 const browser=await available(process.env.AEP_HYPERFRAMES_BROWSER||(win
  ?join(root,'browser','chrome-headless-shell-158.0.8127.36-win64','chrome-headless-shell.exe')
  :join(root,'browser','chrome-headless-shell')),'browser');
 const cli=await available(join(root,'app','node_modules','hyperframes','bin','hyperframes.mjs'),'CLI');
 const ffmpeg=tools?.ffmpeg||'ffmpeg';
 const ffprobe=tools?.ffprobe||'ffprobe';
 const path=[...new Set([ffmpeg,ffprobe].filter(isAbsolute).map(dirname)),process.env.PATH].filter(Boolean).join(delimiter);
 // Keep the producer on the locally provisioned browser and media binaries.
 const env={...process.env,ELECTRON_RUN_AS_NODE:'1',PATH:path,HYPERFRAMES_BROWSER_PATH:browser,
  ...(isAbsolute(ffmpeg)?{HYPERFRAMES_FFMPEG_PATH:ffmpeg,FFMPEG_PATH:ffmpeg}:{}),
  ...(isAbsolute(ffprobe)?{FFPROBE_PATH:ffprobe}:{}),
  HYPERFRAMES_NO_TELEMETRY:'1',DO_NOT_TRACK:'1'};
 const directory=await mkdtemp(join(workDir,'hf-caption-'));
 const output=join(directory,'caption.mov');
 await writeFile(join(directory,'index.html'),html,'utf8');
 await runExportProcess(node,[cli,'render',directory,'--output',output,'--fps',String(fps),
  '--format','mov','--prores-profile','4444','--low-memory-mode','--no-browser-gpu'],
  {cwd:directory,env},{signal});
 return available(output,'caption render');
}
