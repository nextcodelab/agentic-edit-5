import {randomUUID} from 'node:crypto';
import {basename,dirname,extname,isAbsolute,relative,resolve,sep} from 'node:path';
import {realpath,readFile,stat} from 'node:fs/promises';
import {createProject,validate} from '../src/core/project.mjs';
import {mediaFrameLimit} from '../src/core/media-bounds.mjs';

const MICROSECONDS=1_000_000;
const MAX_DURATION=86_400*MICROSECONDS;
const supportedMedia=new Set(['.mp4','.mov','.m4v','.mkv','.webm','.avi','.mp3','.m4a','.wav','.aac','.flac','.ogg','.opus','.jpg','.jpeg','.png','.webp','.bmp','.gif']);
const mediaName=value=>String(value).split(/[\\/]/).at(-1);
const finiteRange=range=>range&&Number.isSafeInteger(range.start)&&Number.isSafeInteger(range.duration)&&range.start>=0&&range.duration>0&&range.start+range.duration<=MAX_DURATION;
const record=(warnings,code)=>warnings[code]=(warnings[code]??0)+1;
const texts=value=>{
 if(typeof value!=='string')return '';
 try{const parsed=JSON.parse(value);return typeof parsed==='string'?parsed:typeof parsed?.text==='string'?parsed.text:'';}
 catch{return value;}
};

/** Reads the plain JSON draft timeline schema. The plan contains no editable app state yet. */
export function planCapCutDraft(raw,fallbackName='CapCut draft'){
 let draft;
 try{draft=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('Unreadable or encrypted CapCut draft. Choose a plain JSON timeline.');}
 if(!draft||typeof draft.materials!=='object'||!draft.materials||!Array.isArray(draft.tracks)||draft.tracks.length>1000)throw Error('Invalid CapCut timeline.');
 const fps=Math.round(Number(draft.fps??30));
 const width=Number(draft.canvas_config?.width??1920),height=Number(draft.canvas_config?.height??1080);
 if(!Number.isInteger(fps)||fps<1||fps>120||!Number.isInteger(width)||width<2||width>7680||!Number.isInteger(height)||height<2||height>4320)throw Error('Unsupported canvas dimensions or frame rate.');
 const warnings={},materials=new Map(),sources=new Map(),segments=[];
 const frame=us=>Math.round(us*fps/MICROSECONDS);
 if(Number(draft.fps??30)!==fps)record(warnings,'frameRate');
 for(const [kind,items] of [['video',draft.materials.videos],['audio',draft.materials.audios],['text',draft.materials.texts]]){
  if(items===undefined)continue;
  if(!Array.isArray(items)||items.length>10000)throw Error('Invalid CapCut materials.');
  for(const item of items){
   if(!item||typeof item.id!=='string'||materials.has(item.id))throw Error('Invalid or duplicate CapCut material ID.');
   materials.set(item.id,{kind,item});
  }
 }
 let visualTrack=0,segmentCount=0,durationFrames=0;
 for(const track of draft.tracks){
  if(!track||!Array.isArray(track.segments))throw Error('Invalid CapCut track.');
  const trackIndex=track.type==='video'?visualTrack++:-1;
  for(const segment of track.segments){
   if(++segmentCount>10000)throw Error('CapCut draft is too large.');
   const material=materials.get(segment?.material_id);
   const target=segment?.target_timerange;
   if(!finiteRange(target)){record(warnings,'unsupported');continue;}
   const startFrame=frame(target.start),frames=Math.max(1,frame(target.start+target.duration)-startFrame);
   durationFrames=Math.max(durationFrames,startFrame+frames);
   if(!material||material.kind!==track.type||!['video','audio','text'].includes(track.type)){record(warnings,'unsupported');continue;}
   if(segment.reverse){record(warnings,'reverse');continue;}
   if(segment.keyframe_refs?.length||segment.common_keyframes?.length||segment.extra_material_refs?.length||segment.clip||material.kind==='text')record(warnings,'appearance');
   if(material.kind==='text'){
    const text=texts(material.item.content).trim();
    if(!text){record(warnings,'unsupported');continue;}
    segments.push({kind:'text',startFrame,frames,text});continue;
   }
   if(trackIndex>16){record(warnings,'trackLimit');continue;}
   const sourceRange=segment.source_timerange;
   if(sourceRange&&!finiteRange(sourceRange)){record(warnings,'sourceRange');continue;}
   const rate=Number(segment.speed??(sourceRange?sourceRange.duration/target.duration:1));
   if(!Number.isFinite(rate)||rate<.25||rate>4||(track.type==='audio'||trackIndex>0)&&Math.abs(rate-1)>.005){record(warnings,'speed');continue;}
   const path=typeof material.item.path==='string'?material.item.path:typeof material.item.material_name==='string'?material.item.material_name:typeof material.item.name==='string'?material.item.name:'';
   const name=mediaName(path);
   if(!name){record(warnings,'unsupported');continue;}
   const key=material.item.id;
   sources.set(key,{id:key,path,name});
   const volume=Number(segment.volume??1);
   const maxVolume=trackIndex===0?1:2;
   const safeVolume=Math.min(maxVolume,Math.max(0,Number.isFinite(volume)?volume:1));
   if(safeVolume!==volume)record(warnings,'volume');
   segments.push({kind:track.type,track:trackIndex,sourceId:key,startFrame,frames,inFrame:frame(sourceRange?.start??0),speed:trackIndex===0?rate:1,volume:safeVolume});
  }
 }
 if(!segments.length)throw Error('The draft contains no supported editable clips.');
 const name=typeof draft.name==='string'&&draft.name.trim()?draft.name.trim().slice(0,120):fallbackName.slice(0,120);
 return {name,width,height,fps,durationFrames,segments,sources:[...sources.values()],warnings};
}

/** Only probes files previously selected or referenced by the user-selected draft. No source writes. */
async function localMedia(candidate){
 if(!isAbsolute(candidate)||candidate.startsWith('\\\\')||candidate.startsWith('//')||!supportedMedia.has(extname(candidate).toLowerCase()))return null;
 try{const canonical=await realpath(candidate);return (await stat(canonical)).isFile()?canonical:null;}catch{return null;}
}

export async function openCapCutDraft(draftPath){
 const info=await stat(draftPath);
 if(!info.isFile()||info.size>64*1024*1024)throw Error('CapCut draft must be a JSON file under 64 MB.');
 const plan=planCapCutDraft(await readFile(draftPath,'utf8'),basename(dirname(draftPath)));
 const matches=new Map();
 const directory=dirname(draftPath);
 for(const source of plan.sources){
  const candidate=isAbsolute(source.path)?source.path:resolve(directory,source.path);
  const rel=relative(directory,candidate);
  const withinDraft=rel!== '..'&&!rel.startsWith('..'+sep)&&!isAbsolute(rel);
  const found=(isAbsolute(source.path)||withinDraft)?await localMedia(candidate):null;
  if(found)matches.set(source.id,found);
  else if(source.name!==source.path&&plan.sources.filter(item=>item.name.toLowerCase()===source.name.toLowerCase()).every(item=>item.path===source.path)){
   const adjacent=await localMedia(resolve(directory,source.name));if(adjacent)matches.set(source.id,adjacent);
  }
 }
 return {id:randomUUID(),plan,matches};
}

export function capCutDraftSummary(session){
 const {plan,matches}=session;
 return {id:session.id,name:plan.name,width:plan.width,height:plan.height,fps:plan.fps,durationFrames:plan.durationFrames,segmentCount:plan.segments.length,warnings:plan.warnings,sources:plan.sources.map(source=>({...source,selected:matches.get(source.id)??null}))};
}

export async function matchCapCutSource(session,sourceId,files){
 if(sourceId!==null&&!session.plan.sources.some(s=>s.id===sourceId))throw Error('Unknown draft source.');
 if(!Array.isArray(files)||files.length>1000||sourceId!==null&&files.length!==1)throw Error('Invalid media selection.');
 const candidates=new Map();
 for(const file of files){
  const path=await localMedia(file);
  if(!path)throw Error('Select a supported local media file.');
  const name=mediaName(path).toLowerCase();
  if(candidates.has(name)&&candidates.get(name)!==path)throw Error('Multiple selected media files share a filename. Select each source separately.');
  candidates.set(name,path);
 }
 if(sourceId!==null)session.matches.set(sourceId,[...candidates.values()][0]);
 else for(const source of session.plan.sources){
  if(session.matches.has(source.id))continue;
  const name=source.name.toLowerCase();
  const aliases=session.plan.sources.filter(s=>s.name.toLowerCase()===name);
  if(aliases.every(s=>s.path===source.path)&&candidates.has(name))session.matches.set(source.id,candidates.get(name));
 }
 return capCutDraftSummary(session);
}

const gap=frames=>({id:randomUUID(),assetId:'',gap:true,inFrame:0,frames,muted:true});

/** Materialize the timeline into native editable ranges, preserving absolute layer times. */
export function buildCapCutProject(plan,assetsBySource){
 const warnings={...plan.warnings};
 const project={...createProject(plan.name),width:plan.width,height:plan.height,fps:plan.fps};
 const assets=new Map();
 const trackEnds=new Map();
 let captionEnd=0,imported=0;
 for(const segment of [...plan.segments].sort((a,b)=>a.startFrame-b.startFrame||a.track-b.track)){
  const {kind,startFrame}=segment;
  if(kind==='text'){
   if(startFrame>=captionEnd){
    if(segment.text.length>240)record(warnings,'textLength');
    project.captions.push({id:randomUUID(),startFrame,frames:segment.frames,text:segment.text.slice(0,240)});
    captionEnd=startFrame+segment.frames;
   }else{
    if(segment.text.length>160)record(warnings,'textLength');
    record(warnings,'overlappingText');
    project.graphics??=[];
    project.graphics.push({id:randomUUID(),template:'custom',startFrame,frames:segment.frames,text:segment.text.slice(0,160),color:'#000000',accent:'#ffffff',opacity:1,design:{fadeIn:0,fadeOut:0,elements:[{type:'text',x:.08,y:.42,width:.84,height:.16,text:'{text}',color:'text',fontSize:.055,align:'center'}]}});
   }
   imported++;continue;
  }
  const asset=assetsBySource.get(segment.sourceId);
  if(!asset)throw Error('Missing draft source.');
  if(kind==='video'&&asset.kind==='audio'||kind==='audio'&&!asset.hasAudio){record(warnings,'mediaKind');continue;}
  const inFrame=asset.kind==='image'?0:segment.inFrame;
  const speed=asset.kind==='image'?1:segment.speed;
  const available=Math.max(0,mediaFrameLimit(asset,plan.fps)-inFrame);
  const frames=Math.min(segment.frames,Math.floor(available/speed+1e-9));
  if(frames<segment.frames)record(warnings,'sourceRange');
  if(frames<1)continue;
  if(kind==='video'&&startFrame<(trackEnds.get(segment.track)??0)){record(warnings,'trackOverlap');continue;}
  if(!assets.has(asset.path))assets.set(asset.path,{...asset,id:randomUUID()});
  const assetId=assets.get(asset.path).id;
  if(kind==='audio'){
   project.audio.push({id:randomUUID(),assetId,startFrame,inFrame,frames,volume:segment.volume});
  }else if(segment.track===0){
   const end=trackEnds.get(0)??0;
   if(startFrame>end)project.clips.push(gap(startFrame-end));
   project.clips.push({id:randomUUID(),assetId,inFrame,frames,muted:segment.volume===0,volume:segment.volume,...(speed!==1?{speed}:{})});
   trackEnds.set(0,startFrame+frames);
  }else{
   project.videoLayers.push({id:randomUUID(),assetId,track:segment.track,startFrame,inFrame,frames,x:.5,y:.5,scale:1,opacity:1,audioVolume:asset.hasAudio?segment.volume:0});
   trackEnds.set(segment.track,startFrame+frames);
  }
  imported++;
 }
 if(!imported)throw Error('No supported clips could be imported with the selected sources.');
 const end=trackEnds.get(0)??0;
 if(end<plan.durationFrames)project.clips.push(gap(plan.durationFrames-end));
 project.assets=[...assets.values()];
 return {project:validate(project),imported,warnings};
}

export async function importCapCutSession(session,probe){
 const assetsByPath=new Map(),assetsBySource=new Map();
 for(const source of session.plan.sources){
  const path=session.matches.get(source.id);
  if(!path)throw Error('Missing draft media. Select a file for each source.');
  if(!assetsByPath.has(path))assetsByPath.set(path,await probe(path));
  assetsBySource.set(source.id,assetsByPath.get(path));
 }
 return buildCapCutProject(session.plan,assetsBySource);
}
