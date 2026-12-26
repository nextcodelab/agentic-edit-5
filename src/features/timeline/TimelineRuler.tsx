import {useTimelineFeedback} from './useTimelineFeedback';
import {useEffect,useRef,useState,type PointerEvent,type KeyboardEvent} from 'react';
export function TimelineRuler({frame,total,fps,scale,width,onSeek,label,onScrubStart,onScrubEnd}:{frame:number;total:number;fps:number;scale:number;width:number;onSeek:(f:number)=>void;label:string;onScrubStart?:()=>void;onScrubEnd?:()=>void}){
 const pointer=useRef<number|null>(null);
 const ruler=useRef<HTMLDivElement>(null);
 useTimelineFeedback(ruler,scale);
 const [viewport,setViewport]=useState({left:0,width:0});
 useEffect(()=>{
  const scroll=ruler.current?.closest('.track-scroll');
  if(!scroll)return;
  const update=()=>setViewport({left:scroll.scrollLeft,width:scroll.clientWidth});
  const observer=new ResizeObserver(update);
  observer.observe(scroll);
  scroll.addEventListener('scroll',update,{passive:true});
  update();
  return ()=>{observer.disconnect();scroll.removeEventListener('scroll',update);};
 },[]);
 const seek=(e:PointerEvent<HTMLDivElement>)=>{const box=e.currentTarget.getBoundingClientRect();onSeek(Math.round((e.clientX-box.left)/scale));};
 const frameStep=[1,2,5,10,15,30].find(step=>step*scale>=65&&step<fps);
 const step=frameStep??fps*Math.max(1,Math.ceil(65/(scale*fps)));
 const spacing=step*scale;
 const first=Math.max(0,Math.floor(viewport.left/spacing)-1);
 const last=Math.min(Math.floor(width/spacing),Math.ceil((viewport.left+viewport.width)/spacing)+1);
 const count=Math.max(0,last-first+1);
 const stamp=(f:number)=>{const s=Math.floor(f/fps);return String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+(frameStep?':'+String(f%fps).padStart(2,'0'):'');};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{let n:number;switch(e.key){case 'ArrowLeft':n=frame-(e.shiftKey?fps:1);break;case 'ArrowRight':n=frame+(e.shiftKey?fps:1);break;case 'Home':n=0;break;case 'End':n=total-1;break;default:return;}e.preventDefault();onSeek(n);};
 return <div ref={ruler} className="ruler" role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(0,total-1)} aria-valuenow={frame} tabIndex={0}
  onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);onScrubStart?.();seek(e);}}
  onPointerMove={e=>{if(pointer.current===e.pointerId)seek(e);}}
  onPointerUp={e=>{if(pointer.current!==e.pointerId)return;seek(e);pointer.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);onScrubEnd?.();}}
  onPointerCancel={()=>{if(pointer.current!==null){pointer.current=null;onScrubEnd?.();}}}
  onLostPointerCapture={()=>{if(pointer.current!==null){pointer.current=null;onScrubEnd?.();}}} onKeyDown={key}>
  {Array.from({length:count},(_,i)=>{const n=first+i;return <span key={n} style={{left:n*spacing}}>{stamp(n*step)}</span>;})}
 </div>;
}
