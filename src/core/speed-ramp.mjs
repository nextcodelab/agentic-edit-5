import {validateSpeed} from './speed.mjs';

/**
 * Piecewise constant speeds. Segment frames are timeline frames; source spans
 * may be fractional at segment boundaries. Frames are relative to the clip.
 */
export function normalizeSpeedRamp(segments){
 if(!Array.isArray(segments)||!segments.length||segments.length>64)throw Error('Invalid speed ramp');
 return segments.map(s=>{
  if(!s||!Number.isInteger(s.frames)||s.frames<1)throw Error('Invalid speed segment');
  return {frames:s.frames,speed:validateSpeed(s.speed)};
 });
}
export function rampDuration(segments){
 const list=normalizeSpeedRamp(segments);
 return {timelineFrames:list.reduce((n,s)=>n+s.frames,0),sourceFrames:list.reduce((n,s)=>n+s.frames*s.speed,0)};
}
/** Exact fractional source offset; useful when splitting a ramp. */
export function rampSourceOffset(segments,frame){
 const list=normalizeSpeedRamp(segments),total=list.reduce((n,s)=>n+s.frames,0);
 if(!Number.isInteger(frame)||frame<0||frame>total)throw Error('Invalid ramp frame');
 let left=frame,source=0;
 for(const s of list){const count=Math.min(left,s.frames);source+=count*s.speed;left-=count;if(!left)break;}
 return source;
}
export function rampSourceFrame(segments,inFrame,frame){
 if(!Number.isInteger(inFrame)||inFrame<0)throw Error('Invalid source in');
 return inFrame+Math.floor(rampSourceOffset(segments,frame)+1e-9);
}
/** Split without rounding the source boundary. */
export function splitSpeedRamp(segments,frame){
 const list=normalizeSpeedRamp(segments),total=rampDuration(list).timelineFrames;
 if(!Number.isInteger(frame)||frame<=0||frame>=total)throw Error('Invalid ramp split');
 const left=[],right=[];let remaining=frame;
 for(const s of list){
  const n=Math.min(remaining,s.frames);
  if(n)left.push({...s,frames:n});
  if(n<s.frames)right.push({...s,frames:s.frames-n});
  remaining-=n;
 }
 return {left,right,sourceOffset:rampSourceOffset(list,frame)};
}
