import { Button } from '../../components/ui';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ActionIcon} from '../../components/ActionIcon';
import {useFlyoutDismiss} from '../../components/FlyoutMenu';
export interface TimelineMenuItem {label:string;action?:string;title?:string;shortcut?:string;disabled?:boolean;checked?:boolean;danger?:boolean;separator?:boolean;run?:()=>void}
export function TimelineContextMenu({x,y,items,onClose}:{x:number;y:number;items:TimelineMenuItem[];onClose:()=>void}){
 const ref=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:x,top:y});
 useFlyoutDismiss(ref,true,onClose);
 useLayoutEffect(()=>{
  const el=ref.current;if(!el)return;
  const r=el.getBoundingClientRect();
  setPosition({left:Math.max(6,Math.min(x,window.innerWidth-r.width-6)),top:Math.max(6,Math.min(y,window.innerHeight-r.height-6))});
 },[x,y,items.length]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();const buttons=[...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
   const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
   buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
  };
  window.addEventListener('keydown',key,true);
  return ()=>window.removeEventListener('keydown',key,true);
 },[]);
 return createPortal(<div ref={ref} className="timeline-context-menu" role="menu" style={position} onContextMenu={e=>e.preventDefault()}>
  {items.map((item,i)=>item.separator?<div key={i} role="separator" className="timeline-menu-separator"/>:
   <Button key={i} role={item.checked===undefined?'menuitem':'menuitemcheckbox'} aria-checked={item.checked}
    disabled={item.disabled} title={item.title??item.label} className={item.danger?'danger':''} onClick={()=>{onClose();item.run?.();}}>
    <ActionIcon action={item.action??item.label}/><span>{item.label}</span>
    {item.checked!==undefined&&<span className="timeline-menu-check">{item.checked?<ActionIcon action="Apply"/>:null}</span>}
    {item.shortcut&&<kbd>{item.shortcut}</kbd>}
   </Button>)}
 </div>,document.body);
}
