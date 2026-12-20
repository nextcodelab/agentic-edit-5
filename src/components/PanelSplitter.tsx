import {useRef} from 'react';
import type {KeyboardEvent,PointerEvent} from 'react';

export interface PanelSplitterProps {
  label:string;
  value:number;
  min:number;
  max:number;
  direction:1|-1;
  onChange:(value:number)=>void;
  onReset?:()=>void;
}

export function PanelSplitter({label,value,min,max,direction,onChange,onReset}:PanelSplitterProps) {
  const drag=useRef<{id:number;x:number;value:number}|null>(null);
  const clamp=(n:number)=>Math.max(min,Math.min(max,n));
  const down=(e:PointerEvent<HTMLDivElement>)=>{
    if(e.button!==0)return;
    e.preventDefault();e.currentTarget.focus();
    drag.current={id:e.pointerId,x:e.clientX,value};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move=(e:PointerEvent<HTMLDivElement>)=>{
    const d=drag.current;if(!d||d.id!==e.pointerId)return;
    onChange(clamp(d.value+(e.clientX-d.x)*direction));
  };
  const end=(e:PointerEvent<HTMLDivElement>)=>{
    if(drag.current?.id!==e.pointerId)return;
    drag.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{
    const step=e.shiftKey?32:8;
    let next:number;
    switch(e.key){
      case 'ArrowLeft':next=value-step*direction;break;
      case 'ArrowRight':next=value+step*direction;break;
      case 'Home':next=min;break;
      case 'End':next=max;break;
      default:return;
    }
    e.preventDefault();onChange(clamp(next));
  };
  return <div className="panel-splitter" role="separator" aria-orientation="vertical" aria-label={label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.round(clamp(value))}
    tabIndex={0} style={{cursor:'col-resize',touchAction:'none'}}
    onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
    onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={key} onDoubleClick={onReset}/>;
}
