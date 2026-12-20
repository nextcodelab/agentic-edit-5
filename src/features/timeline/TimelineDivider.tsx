import {useRef,type KeyboardEvent,type PointerEvent} from 'react';
export function TimelineDivider({height,min,max,onChange,onReset,label}:{height:number;min:number;max:number;onChange:(n:number)=>void;onReset:()=>void;label:string}){
 const drag=useRef<{id:number;y:number;height:number}|null>(null);
 const clamp=(n:number)=>Math.max(min,Math.min(max,n));
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();drag.current={id:e.pointerId,y:e.clientY,height};e.currentTarget.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(d?.id===e.pointerId)onChange(clamp(d.height+d.y-e.clientY));};
 const end=(e:PointerEvent<HTMLDivElement>)=>{if(drag.current?.id!==e.pointerId)return;drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{const step=e.shiftKey?32:8;let n:number;
  switch(e.key){case 'ArrowUp':n=height+step;break;case 'ArrowDown':n=height-step;break;case 'Home':n=min;break;case 'End':n=max;break;default:return;}
  e.preventDefault();onChange(clamp(n));
 };
 return <div className="timeline-divider" role="separator" aria-orientation="horizontal" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={height} tabIndex={0}
  onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={key} onDoubleClick={onReset}/>;
}
