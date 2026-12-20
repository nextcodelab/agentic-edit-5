import {useRef,type PointerEvent} from 'react';
export function TimelinePlayhead({frame,scale,onSeek,onScrubStart,onScrubEnd}:{frame:number;scale:number;onSeek:(frame:number)=>void;onScrubStart?:()=>void;onScrubEnd?:()=>void}){
 const pointer=useRef<number|null>(null);
 const grabOffset=useRef(0);
 const seek=(e:PointerEvent<HTMLDivElement>)=>{const track=e.currentTarget.parentElement;if(track)onSeek(Math.round((e.clientX-track.getBoundingClientRect().left-grabOffset.current)/scale));};
 return <div className="timeline-playhead" style={{left:frame*scale}} aria-hidden="true"
  onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();pointer.current=e.pointerId;
   const track=e.currentTarget.parentElement;if(!track)return;
   grabOffset.current=e.clientX-track.getBoundingClientRect().left-frame*scale;
   e.currentTarget.setPointerCapture(e.pointerId);onScrubStart?.();}}
  onPointerMove={e=>{if(pointer.current===e.pointerId)seek(e);}}
  onPointerUp={e=>{if(pointer.current!==e.pointerId)return;seek(e);pointer.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);onScrubEnd?.();}}
  onPointerCancel={()=>{if(pointer.current!==null){pointer.current=null;onScrubEnd?.();}}}
  onLostPointerCapture={()=>{if(pointer.current!==null){pointer.current=null;onScrubEnd?.();}}}/>;
}
