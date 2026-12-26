import { Button } from '../../components/ui';
import {useRef,useState} from 'react';
import type {Clip,Asset} from '../../shared/types';
import {Filmstrip} from './Filmstrip';
export function TimelineClip({clip,name,asset,fps,scale,maxFrames,selected,onSelect,onMove,onTrim,onFillGap,trimLabel,gapLabel,showLabel=true,showThumbnails=true}:{clip:Clip;name:string;asset?:Asset;fps:number;scale:number;maxFrames:number;selected:boolean;onSelect:(modifiers:{toggle:boolean;range:boolean})=>void;onMove:(id:string)=>void;onTrim:(inFrame:number,frames:number)=>void;onFillGap?:(assetId:string)=>void;trimLabel:string;gapLabel?:string;showLabel?:boolean;showThumbnails?:boolean}){
 const [target,setTarget]=useState(false);
 const drag=useRef<{x:number;side:'left'|'right';pointer:number;scroll:HTMLElement|null;scrollLeft:number}|null>(null);
 const [draft,setDraft]=useState<{inFrame:number;frames:number}|null>(null);

 const begin=(e:React.PointerEvent<HTMLSpanElement>,side:'left'|'right')=>{
  if(e.button!==0)return;
  e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);
  const scroll=e.currentTarget.closest<HTMLElement>('.track-scroll');
  drag.current={x:e.clientX,side,pointer:e.pointerId,scroll,scrollLeft:scroll?.scrollLeft??0};setDraft({inFrame:clip.inFrame,frames:clip.frames});
 };
 const move=(e:React.PointerEvent<HTMLSpanElement>)=>{
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const delta=Math.round((e.clientX-d.x+(d.scroll?.scrollLeft??0)-d.scrollLeft)/scale);
  const speed=clip.speed??1;
  const change=d.side==='left'?Math.max(clip.gap?0:-Math.floor(clip.inFrame/speed),Math.min(clip.frames-1,delta)):
    Math.max(1-clip.frames,Math.min(Math.floor((maxFrames-clip.inFrame)/speed)-clip.frames,delta));
  const next=d.side==='left'?{inFrame:clip.gap?0:Math.max(0,clip.inFrame+Math.round(change*speed)),frames:clip.frames-change}:{inFrame:clip.inFrame,frames:clip.frames+change};
  setDraft(next);return next;
 };
 const end=(e:React.PointerEvent<HTMLSpanElement>)=>{
  if(drag.current?.pointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();
  const next=move(e);drag.current=null;setDraft(null);
  if(next&&(next.inFrame!==clip.inFrame||next.frames!==clip.frames))onTrim(next.inFrame,next.frames);
 };
 const handle=(side:'left'|'right')=><span className={'trim-handle '+side} title={trimLabel} onPointerDown={e=>begin(e,side)} onPointerMove={move} onPointerUp={end} onLostPointerCapture={()=>{drag.current=null;setDraft(null);}} onClick={e=>e.stopPropagation()}/>;
 return <Button data-timeline-item={clip.id} data-cut={clip.inFrame+':'+clip.frames} data-adjusting={draft?drag.current?.side:undefined} data-drop-target={target?'':undefined} aria-label={name} title={clip.gap?gapLabel??name:name} className={'clip '+(clip.gap?'gap-clip ':'')+(selected?'selected':'')} draggable={!draft} onDragStart={e=>e.dataTransfer.setData('application/x-aep-clip',clip.id)}
  onDragOver={e=>{
    e.preventDefault();
    setTarget(e.dataTransfer.types.includes('application/x-aep-clip')||!!clip.gap&&e.dataTransfer.types.includes('application/x-aep-asset'));
  }} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node&&e.currentTarget.contains(e.relatedTarget)))setTarget(false);}}
  onDragEnd={()=>setTarget(false)} onDrop={e=>{
   setTarget(false);
   const id=e.dataTransfer.getData('application/x-aep-clip');
   const assetId=e.dataTransfer.getData('application/x-aep-asset');
   if(id){e.preventDefault();e.stopPropagation();onMove(id);}
   else if(clip.gap&&assetId&&onFillGap){e.preventDefault();e.stopPropagation();onFillGap(assetId);}
  }}
  style={{width:Math.max(3,(draft?.frames??clip.frames)*scale)}} onClick={e=>onSelect({toggle:e.ctrlKey||e.metaKey,range:e.shiftKey})}>
  {asset&&showThumbnails&&<Filmstrip asset={asset} inFrame={draft?.inFrame??clip.inFrame} frames={draft?.frames??clip.frames} fps={fps} speed={clip.speed} speedRamp={clip.speedRamp} width={Math.max(3,(draft?.frames??clip.frames)*scale)}/>}
  {!clip.speedRamp?.length&&handle('left')}{showLabel&&<span className="filmstrip-label"><b>{name}</b><small>{draft?.frames??clip.frames} f</small></span>}{!clip.speedRamp?.length&&handle('right')}
  {draft&&<span aria-hidden className="cut-delta">{draft.frames>clip.frames?'+':''}{draft.frames-clip.frames} f</span>}
 </Button>;
}
