import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {probe} from './media.mjs';
import {validate} from '../src/core/project.mjs';
import {rampDuration} from '../src/core/speed-ramp.mjs';
import {mediaFrameLimit} from '../src/core/media-bounds.mjs';

/** Assets remain linked by ID when their file is replaced. */
export async function findMissingMedia(project){
 validate(project);
 const results=await Promise.all(project.assets.map(async a=>{
  try{if((await stat(a.path)).isFile())return null;}catch{}
  return a;
 }));
 return results.filter(Boolean);
}
export function requiredMediaFrames(project,id){
 let required=0;
 for(const seq of [project,...(project.sequences??[])]){
  for(const c of seq.clips??[])if(c.assetId===id&&!c.gap){
   const source=c.speedRamp?rampDuration(c.speedRamp).sourceFrames:c.frames*(c.speed??1);
   required=Math.max(required,c.inFrame+Math.ceil(source-1e-9));
  }
  for(const l of [...(seq.overlays??[]),...(seq.audio??[]),...(seq.videoLayers??[])])
   if(l.assetId===id)required=Math.max(required,l.inFrame+l.frames);
 }
 return required;
}
/** Probe and validate a replacement before changing any project data. */
export async function relinkAsset(project,id,path,tools={}){
 validate(project);
 const old=project.assets.find(a=>a.id===id);if(!old)throw Error('Asset not found');
 if(typeof path!=='string'||!path)throw Error('Replacement path required');
 const candidate=await probe(resolve(path),tools);
 const kind=a=>a.kind??(a.width>0&&a.height>0?'video':'audio');
 if(kind(old)!==kind(candidate))throw Error('Replacement media type does not match');
 if(old.hasAudio&&!candidate.hasAudio)throw Error('Replacement is missing audio');
 if(mediaFrameLimit(candidate,project.fps)<requiredMediaFrames(project,id))throw Error('Replacement is shorter than the used media range');
 const next={...project,assets:project.assets.map(a=>a.id===id?{...candidate,id}:a),updatedAt:new Date().toISOString()};
 return validate(next);
}
