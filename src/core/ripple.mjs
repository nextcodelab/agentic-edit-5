import {validate} from './project.mjs';
import {sourceFrameAt} from './speed.mjs';
import {sampleTransform} from './transform-keyframes.mjs';
import {sliceReframe} from './reframe.mjs';
import {rampSourceOffset} from './speed-ramp.mjs';
import {sliceGainKeys} from './audio-envelope.mjs';
import {fitDesignFades} from './motion-graphics.mjs';
import {assertUnlockedTrackChanges} from './track-state.mjs';

/**
 * Delete the half-open timeline range [startFrame,endFrame).
 * Source-backed layers split when the cut crosses their middle. Captions keep
 * their full text on surviving portions and join across the removed interval.
 * IDs are retained for the first surviving portion, with new IDs for splits.
 */
export function rippleDelete(project,startFrame,endFrame){
 validate(project);
 const total=project.clips.reduce((n,c)=>n+c.frames,0);
 if(!Number.isInteger(startFrame)||!Number.isInteger(endFrame)||startFrame<0||endFrame<=startFrame||endFrame>total)
  throw Error('Invalid ripple range');
 const removed=endFrame-startFrame;
 const uuid=()=>globalThis.crypto.randomUUID();
 const parts=(start,frames)=>{
  const end=start+frames,result=[];
  const leftEnd=Math.min(end,startFrame);
  if(leftEnd>start)result.push({sourceOffset:0,start,frames:leftEnd-start});
  const rightStart=Math.max(start,endFrame);
  if(end>rightStart)result.push({sourceOffset:rightStart-start,start:rightStart-removed,frames:end-rightStart});
  return result;
 };
 const effectSlice=(e,originalFrames,offset,frames)=>{
  if(!e)return undefined;
  const zoomAt=n=>e.zoomStart+(e.zoomEnd-e.zoomStart)*Math.min(1,n/Math.max(1,originalFrames-1));
  const fadeIn=Math.max(0,Math.min(frames,e.fadeIn-offset));
  const fadeOut=Math.max(0,Math.min(frames-fadeIn,offset+frames-(originalFrames-e.fadeOut)));
  return {...e,zoomStart:zoomAt(offset),zoomEnd:zoomAt(offset+frames-1),fadeIn,fadeOut};
 };
 let cursor=0;
 const clips=[];
 for(const c of project.clips){
  const pieces=parts(cursor,c.frames);
  for(const [i,p] of pieces.entries()){
   const next={...c,id:i?uuid():c.id,inFrame:sourceFrameAt(c.inFrame,p.sourceOffset,c.speed??1),frames:p.frames};
   if(c.gap)next.inFrame=0;
   if(c.speedRamp?.length){
    const offset=rampSourceOffset(c.speedRamp,p.sourceOffset);
    if(Math.abs(offset-Math.round(offset))>1e-7)throw Error('Cut falls between source frames in a speed ramp');
    next.inFrame=c.inFrame+Math.round(offset);
    let cursor=0;next.speedRamp=[];
    for(const s of c.speedRamp){const end=cursor+s.frames,start=Math.max(cursor,p.sourceOffset),stop=Math.min(end,p.sourceOffset+p.frames);
     if(stop>start)next.speedRamp.push({...s,frames:stop-start});cursor=end;}
   }
   if(c.effects)next.effects=effectSlice(c.effects,c.frames,p.sourceOffset,p.frames);
   if(c.reframe)next.reframe=sliceReframe(c.reframe,p.sourceOffset,p.frames);
   if(c.gainKeys)next.gainKeys=sliceGainKeys(c.gainKeys,p.sourceOffset,p.frames);
   if(next.transition){if(p.sourceOffset||!clips.length)delete next.transition;else next.transition={...next.transition,frames:Math.min(next.transition.frames,next.frames)};}
   clips.push(next);
  }
  cursor+=c.frames;
 }
 const sourceLayers=layers=>(layers??[]).flatMap(l=>parts(l.startFrame,l.frames).map((p,i)=>{
  const next={...l,id:i?uuid():l.id,startFrame:p.start,inFrame:l.inFrame+p.sourceOffset,frames:p.frames};
  if(l.gainKeys)next.gainKeys=sliceGainKeys(l.gainKeys,p.sourceOffset,p.frames);
  if(l.audioGainKeys)next.audioGainKeys=sliceGainKeys(l.audioGainKeys,p.sourceOffset,p.frames);
  if(l.keyframes?.length){
   next.keyframes=[{frame:0,...sampleTransform(l,l.keyframes,p.sourceOffset)},
    ...l.keyframes.filter(k=>k.frame>p.sourceOffset&&k.frame<p.sourceOffset+p.frames).map(k=>({...k,frame:k.frame-p.sourceOffset}))];
  }
  return next;
 }));
 const captions=(project.captions??[]).flatMap(c=>{
  const pieces=parts(c.startFrame,c.frames);
  if(!pieces.length)return [];
  const frames=pieces.reduce((n,p)=>n+p.frames,0);
  const next={...c,startFrame:pieces[0].start,frames};
  if(c.style){
   const fadeIn=Math.min(c.style.fadeIn??0,frames);
   next.style={...c.style,fadeIn,fadeOut:Math.min(c.style.fadeOut??0,frames-fadeIn)};
  }
  return [next];
 });
 const markers=(project.markers??[]).filter(m=>m.frame<startFrame||m.frame>=endFrame).map(m=>({...m,frame:m.frame>=endFrame?m.frame-removed:m.frame}));
 const graphics=(project.graphics??[]).flatMap(g=>{
  const pieces=parts(g.startFrame,g.frames),frames=pieces.reduce((n,p)=>n+p.frames,0);
  return pieces.length?[{...g,startFrame:pieces[0].start,frames,...(g.design?{design:fitDesignFades(g.design,frames)}:{})}]:[];
 });
 const next={...project,clips,markers,graphics,overlays:sourceLayers(project.overlays),audio:sourceLayers(project.audio),
  videoLayers:sourceLayers(project.videoLayers),captions,updatedAt:new Date().toISOString()};
 assertUnlockedTrackChanges(project,next);
 return validate(next);
}
