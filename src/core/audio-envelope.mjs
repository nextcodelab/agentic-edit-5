import {trackMuted} from './track-state.mjs';
/** Linear gain automation, in layer-local project frames. Gain multiplies volume. */
export function projectAudioLayers(project){
 return [...(trackMuted(project,'audio')?[]:project.audio??[]),...(project.videoLayers??[]).filter(l=>(l.audioVolume??0)>0&&!trackMuted(project,'video:'+l.track))
  .map(l=>({id:l.id,assetId:l.assetId,startFrame:l.startFrame,inFrame:l.inFrame,frames:l.frames,
   volume:l.audioVolume,gainKeys:l.audioGainKeys}))];
}
export function normalizeGainKeys(keys,frames){
 if(!Number.isInteger(frames)||frames<1||!Array.isArray(keys)||keys.length>256)throw Error('Invalid audio gain keys');
 let previous=-1;
 return [...keys].sort((a,b)=>a.frame-b.frame).map(k=>{
  if(!k||!Number.isInteger(k.frame)||k.frame<0||k.frame>=frames||k.frame===previous||
    !Number.isFinite(k.gain)||k.gain<0||k.gain>2)throw Error('Invalid audio gain key');
  previous=k.frame;return {frame:k.frame,gain:k.gain};
 });
}
export function sampleGain(keys,frame){
 if(!Number.isFinite(frame))throw Error('Invalid audio frame');
 const list=keys?.length?normalizeGainKeys(keys,Math.max(1,...keys.map(k=>k.frame+1))):[];
 let a={frame:0,gain:1};
 for(const b of list){
  if(frame<b.frame){if(b.frame===a.frame)return b.gain;return a.gain+(b.gain-a.gain)*(Math.max(a.frame,frame)-a.frame)/(b.frame-a.frame);}
  a=b;
 }
 return a.gain;
}
/** Preserve the curve when a source-backed layer is trimmed or split. */
export function sliceGainKeys(keys,offset,frames){
 if(!keys?.length)return undefined;
 if(!Number.isInteger(offset)||!Number.isInteger(frames)||frames<1)throw Error('Invalid audio slice');
 const end=offset+frames-1;
 const out=[{frame:0,gain:sampleGain(keys,offset)}];
 for(const k of keys)if(k.frame>offset&&k.frame<end)out.push({...k,frame:k.frame-offset});
 if(frames>1)out.push({frame:frames-1,gain:sampleGain(keys,end)});
 return out;
}
/** FFmpeg volume expression evaluated on audio frames, with time starting at zero. */
export function gainFilter(volume,keys,frames,fps){
 if(!Number.isFinite(volume)||volume<0||volume>2||!Number.isInteger(fps)||fps<1)throw Error('Invalid audio volume');
 const list=normalizeGainKeys(keys??[],frames);
 if(!list.length)return 'volume='+volume;
 if(list[0].frame!==0)list.unshift({frame:0,gain:1});
 let expr=String(list.at(-1).gain);
 for(let i=list.length-2;i>=0;i--){
  const a=list[i],b=list[i+1],start=a.frame/fps,end=b.frame/fps;
  const segment='('+a.gain+'+('+String(b.gain-a.gain)+')*(t-'+start+')/'+(end-start)+')';
  expr='if(lt(t,'+end+'),'+segment+','+expr+')';
 }
 return "volume='("+expr+")*"+volume+"':eval=frame";
}
