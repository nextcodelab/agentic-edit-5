import {useRef,useState,type PointerEvent,type KeyboardEvent} from 'react';
import type {Asset} from '../../shared/types';
import {Filmstrip} from './Filmstrip';
import {mediaFrameLimit} from '../../core/media-bounds.mjs';
import {AudioWaveform} from './AudioWaveform';
type Range={startFrame:number;frames:number;inFrame?:number;track?:number};
export function TimelineLayerClip({range,total,scale,fps,asset,audioAsset,label,onSelect,onChange,snap,itemId,selected=false,showLabel=true,showThumbnails=true,showWaveforms=true}:{range:Range;total:number;scale:number;fps:number;asset?:Asset;audioAsset?:Asset;label:string;onSelect:()=>void;onChange:(r:Range)=>void;snap?:(frame:number)=>number|null;itemId?:string;selected?:boolean;showLabel?:boolean;showThumbnails?:boolean;showWaveforms?:boolean}){
 const drag=useRef<{id:number;x:number;y:number;edge:'left'|'right'|'move';moved:boolean;next:Range;scroll:HTMLElement|null;scrollLeft:number}|null>(null);
 const [draft,setDraft]=useState<Range|null>(null);
 const shown=draft??range;
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();e.currentTarget.focus();
  const edge=(e.target as HTMLElement).closest<HTMLElement>('[data-edge]')?.dataset.edge;
  const scroll=e.currentTarget.closest<HTMLElement>('.track-scroll');
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,edge:edge==='left'||edge==='right'?edge:'move',moved:false,next:range,scroll,scrollLeft:scroll?.scrollLeft??0};e.currentTarget.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x+(d.scroll?.scrollLeft??0)-d.scrollLeft,dy=e.clientY-d.y;if(Math.abs(dx)>=Math.min(scale,3)||Math.abs(dy)>6)d.moved=true;if(!d.moved)return;
  let delta=Math.round(dx/scale);const maxSource=asset?mediaFrameLimit(asset,fps):Infinity;
  if(snap){
   const start=range.startFrame,end=start+range.frames;
   if(d.edge==='left'){const v=snap(start+delta);if(v!==null)delta=v-start;}
   else if(d.edge==='right'){const v=snap(end+delta);if(v!==null)delta=v-end;}
   else{const av=snap(start+delta),bv=snap(end+delta),a=av===null?Infinity:av-(start+delta),b=bv===null?Infinity:bv-(end+delta);
    if(Number.isFinite(a)||Number.isFinite(b))delta+=Math.abs(a)<=Math.abs(b)?a:b;}
  }
  let next:Range;
  if(d.edge==='move'){
   next={...range,startFrame:Math.max(0,Math.min(total-range.frames,range.startFrame+delta))};
   if(range.track!==undefined)next.track=Math.max(1,Math.min(16,range.track-Math.round(dy/88)));
  }else if(d.edge==='left'){
   const change=Math.max(-range.startFrame,range.inFrame===undefined?-Infinity:-range.inFrame,Math.min(range.frames-1,delta));
   next={...range,startFrame:range.startFrame+change,frames:range.frames-change,...(range.inFrame===undefined?{}:{inFrame:range.inFrame+change})};
  }else{
   const max=Math.min(total-range.startFrame,maxSource-(range.inFrame??0));
   next={...range,frames:Math.max(1,Math.min(max,range.frames+delta))};
  }
  d.next=next;setDraft(next);
 };
 const end=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;move(e);drag.current=null;setDraft(null);
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  if(d.moved)onChange(d.next);else onSelect();
 };
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect();}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const n=range.startFrame+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?fps:1);
   onChange({...range,startFrame:Math.max(0,Math.min(total-range.frames,n))});}
 };
 return <div data-timeline-item={itemId} data-cut={(range.inFrame??0)+':'+range.frames} data-adjusting={draft?drag.current?.edge:undefined} role="button" tabIndex={0} aria-label={label} aria-selected={selected} title={label} className={'timeline-layer-clip '+(asset?'visual-layer-clip':'')}
  style={{left:shown.startFrame*scale,width:Math.max(12,shown.frames*scale)}} onPointerDown={down} onPointerMove={move} onPointerUp={end}
  onLostPointerCapture={()=>{drag.current=null;setDraft(null);}} onKeyDown={key}>
  {asset&&showThumbnails&&<Filmstrip asset={asset} inFrame={shown.inFrame??0} frames={shown.frames} fps={fps} width={Math.max(12,shown.frames*scale)}/>}
  {audioAsset&&showWaveforms&&<AudioWaveform assetId={audioAsset.id} start={(shown.inFrame??0)/fps} duration={shown.frames/fps}/>}
  <span data-edge="left" className="layer-handle left"/>{showLabel&&<span className="layer-clip-label">{label}</span>}<span data-edge="right" className="layer-handle right"/>
  {draft&&<span aria-hidden className="cut-delta">{drag.current?.edge==='move'?draft.startFrame:draft.frames} f{draft.track!==undefined?' · V'+(draft.track+1):''}</span>}
 </div>;
}
