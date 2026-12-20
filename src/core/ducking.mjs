import {trackMuted} from './track-state.mjs';

export const defaultDuckDepth=-12;

/** Track roles are sequence-wide. Audio layers can override the shared audio track. */
export function audioRouting(project,trackId,layer){
 const track=project.trackStates?.[trackId];
 const override=layer?.audioRole&&layer.audioRole!=='inherit';
 return {role:override?layer.audioRole:track?.audioRole??'none',depth:override?layer.duckDepthDb??track?.duckDepthDb??defaultDuckDepth:track?.duckDepthDb??defaultDuckDepth};
}

function audible(project,assetId,volume,keys){
 if(volume<=0||!project.assets.some(asset=>asset.id===assetId&&asset.hasAudio))return false;
 return !keys?.length||keys.every(key=>key.frame!==0)||keys.some(key=>key.gain>0);
}

/** Build the timeline anchor ranges once per project. Muted and silent layers
 * cannot trigger the envelope. Adjacent clips form one continuous region. */
export function buildDuckingPlan(project){
 const ranges=[];
 function add(trackId,start,frames,assetId,volume,keys,layer){
  if(!trackMuted(project,trackId)&&audioRouting(project,trackId,layer).role==='anchor'&&audible(project,assetId,volume,keys))ranges.push({start,end:start+frames});
 }
 let cursor=0;
 for(const clip of project.clips){
  if(!clip.gap&&!clip.muted)add('main',cursor,clip.frames,clip.assetId,clip.volume??1,clip.gainKeys);
  cursor+=clip.frames;
 }
 for(const layer of project.audio??[])add('audio',layer.startFrame,layer.frames,layer.assetId,layer.volume,layer.gainKeys,layer);
 for(const layer of project.videoLayers??[])add('video:'+layer.track,layer.startFrame,layer.frames,layer.assetId,layer.audioVolume??0,layer.audioGainKeys);
 const merged=[];
 for(const range of ranges.sort((a,b)=>a.start-b.start)){
  const prior=merged.at(-1);
  if(prior&&range.start<=prior.end)prior.end=Math.max(prior.end,range.end);
  else merged.push(range);
 }
 return {ranges:merged,fps:project.fps,attack:Math.max(1,Math.round(project.fps*.12)),release:Math.max(1,Math.round(project.fps*.2))};
}

function strength(plan,frame){
 let amount=0;
 for(const {start,end} of plan.ranges){
  if(frame<start-plan.attack)break;
  amount+=Math.max(0,Math.min(1,(frame-start+plan.attack)/plan.attack,(end+plan.release-frame)/plan.release));
  if(amount>=1)return 1;
 }
 return amount;
}

export function duckGainAt(project,plan,trackId,frame,layer){
 const {role,depth}=audioRouting(project,trackId,layer);
 if(role!=='follower')return 1;
 return 1+(10**(depth/20)-1)*strength(plan,frame);
}

/** Equivalent FFmpeg envelope evaluated on local audio timestamps. */
export function duckFilter(project,plan,trackId,startFrame,frames,layer){
 const {role,depth}=audioRouting(project,trackId,layer);
 if(role!=='follower'||depth===0)return 'anull';
 const scale=plan.fps,x='(t*'+scale+'+'+startFrame+')';
 const applicable=plan.ranges.filter(range=>range.end+plan.release>startFrame&&range.start-plan.attack<startFrame+frames);
 if(!applicable.length)return 'anull';
 const terms=applicable.map(({start,end})=>'max(0,min(1,min(('+x+'-'+(start-plan.attack)+')/'+plan.attack+',('+(end+plan.release)+'-'+x+')/'+plan.release+')))');
 return "volume='1+"+(10**(depth/20)-1)+'*min(1,'+terms.join('+')+")':eval=frame";
}

export function layerTrackId(project,layer){
 const video=project.videoLayers?.find(item=>item.id===layer.id);
 return video?'video:'+video.track:'audio';
}
