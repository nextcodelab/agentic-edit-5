/** Snap a proposed frame to the nearest timeline boundary within a pixel radius. */
export function snapFrame(project,frame,{pixelsPerFrame=1,thresholdPx=8,playhead=null,excludeId=null,enabled=true}={}){
 if(!Number.isFinite(frame)||!Number.isFinite(pixelsPerFrame)||pixelsPerFrame<=0||!Number.isFinite(thresholdPx)||thresholdPx<0)throw Error('Invalid snapping parameters');
 const total=project.clips.reduce((n,c)=>n+c.frames,0);
 const clamp=n=>Math.max(0,Math.min(total,Math.round(n)));
 const proposed=clamp(frame);
 if(!enabled)return {frame:proposed,snapped:false,target:null};
 const candidates=[];
 const add=(n,kind,id)=>{if(Number.isInteger(n)&&n>=0&&n<=total)candidates.push({frame:n,kind,id});};
 if(playhead!==null)add(playhead,'playhead',null);
 for(const m of project.markers??[])if(m.id!==excludeId)add(m.frame,'marker',m.id);
 let cursor=0;
 for(const c of project.clips){if(c.id!==excludeId){add(cursor,'edge',c.id);add(cursor+c.frames,'edge',c.id);}cursor+=c.frames;}
 for(const l of [...(project.overlays??[]),...(project.audio??[]),...(project.videoLayers??[]),...(project.captions??[]),...(project.graphics??[])]){
  if(l.id!==excludeId){add(l.startFrame,'edge',l.id);add(l.startFrame+l.frames,'edge',l.id);}
 }
 const priority={playhead:0,marker:1,edge:2};
 candidates.sort((a,b)=>Math.abs(a.frame-proposed)-Math.abs(b.frame-proposed)||priority[a.kind]-priority[b.kind]||a.frame-b.frame);
 const target=candidates[0];
 if(!target||Math.abs(target.frame-proposed)*pixelsPerFrame>thresholdPx)return {frame:proposed,snapped:false,target:null};
 return {frame:target.frame,snapped:true,target};
}
