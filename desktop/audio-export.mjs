import {runExportProcess} from './export-process.mjs';
import {gainFilter,projectAudioLayers} from '../src/core/audio-envelope.mjs';
import {resolve,dirname,join} from 'node:path';
import {realpath,rename,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {validate} from '../src/core/project.mjs';
import {audioSpeedFilter} from './speed-filter.mjs';
import {buildAudioRampGraph} from './speed-ramp.mjs';
import {rampDuration} from '../src/core/speed-ramp.mjs';
import {trackMuted} from '../src/core/track-state.mjs';
import {buildDuckingPlan,duckFilter,layerTrackId} from '../src/core/ducking.mjs';

async function canonical(path) {
 try{return (await realpath(path)).toLowerCase();}
 catch{return resolve(path).toLowerCase();}
}

export async function exportAudio(project,destination,tools,progress=()=>{},signal) {
 validate(project);
 if(!project.clips.length)throw Error('Add clips before exporting audio');
 const target=await canonical(destination);
 for(const asset of project.assets)if(await canonical(asset.path)===target)throw Error('Export would overwrite source media');
 const output=join(dirname(destination),'.aep-audio-'+randomUUID()+'.wav');
 const fps=project.fps, args=['-hide_banner','-y'], filters=[], segments=[];
 const ducking=buildDuckingPlan(project);
 let input=0,cursor=0;
 for(const [i,clip] of project.clips.entries()){
  const asset=project.assets.find(a=>a.id===clip.assetId), seconds=clip.frames/fps;
  let source;
  if(asset?.hasAudio&&!clip.muted&&!trackMuted(project,'main')){
   const n=input++;args.push('-ss',String(clip.inFrame/fps),'-t',String(clip.speedRamp?rampDuration(clip.speedRamp).sourceFrames/fps:seconds*(clip.speed??1)),'-i',resolve(asset.path));
   if(clip.speedRamp){const ramp=buildAudioRampGraph({segments:clip.speedRamp,fps,audio:n+':a',prefix:'wr'+i});filters.push(ramp.graph);source='['+ramp.audioLabel+']';}
   else source='['+n+':a]'+((clip.speed??1)!==1?audioSpeedFilter(clip.speed)+',':'');
  }else source='anullsrc=r=48000:cl=stereo,';
  filters.push(source+'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,'+gainFilter(clip.volume??1,clip.gainKeys,clip.frames,fps)+','+duckFilter(project,ducking,'main',cursor,clip.frames)+',apad,atrim=duration='+seconds+',asetpts=PTS-STARTPTS[seg'+i+']');
  cursor+=clip.frames;
  segments.push('[seg'+i+']');
 }
 filters.push(segments.join('')+'concat=n='+segments.length+':v=0:a=1[base]');
 const labels=['[base]'];
 for(const [i,layer] of projectAudioLayers(project).entries()){
  const asset=project.assets.find(a=>a.id===layer.assetId), n=input++;
  args.push('-ss',String(layer.inFrame/fps),'-t',String(layer.frames/fps),'-i',resolve(asset.path));
  filters.push('['+n+':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,'+gainFilter(layer.volume,layer.gainKeys,layer.frames,fps)+','+duckFilter(project,ducking,layerTrackId(project,layer),layer.startFrame,layer.frames,layer)+',apad,atrim=duration='+layer.frames/fps+',asetpts=PTS-STARTPTS,adelay='+Math.round(layer.startFrame/fps*1000)+':all=1[layer'+i+']');
  labels.push('[layer'+i+']');
 }
 if(labels.length>1)filters.push(labels.join('')+'amix=inputs='+labels.length+':duration=first:normalize=0[out]');
 args.push('-filter_complex',filters.join(';'),'-map',labels.length>1?'[out]':'[base]','-vn','-c:a','pcm_s16le','-ar','48000','-ac','2','-progress','pipe:1','-nostats',output);
 const duration=project.clips.reduce((n,c)=>n+c.frames,0)/fps;
 try{
  progress(0);
  let last=0;
  await runExportProcess(tools?.ffmpeg||'ffmpeg',args,{}, {signal,onProgress:us=>{
   if(Number.isFinite(us)){last=Math.max(last,Math.min(99,Math.max(0,Math.floor(us/1e6/duration*100))));progress(last);}
  }});
  if(signal?.aborted)throw Error('Export cancelled');
  await rename(output,destination);progress(100);return destination;
 }finally{await rm(output,{force:true}).catch(()=>{});}
}
