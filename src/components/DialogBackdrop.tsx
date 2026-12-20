import {useEffect,useRef,type ReactNode} from 'react';

/** A dialog's outside surface acts like its idle Close action. */
export function DialogBackdrop({children,onDismiss,disabled=false}:{children:ReactNode;onDismiss:()=>void;disabled?:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 const startedOutside=useRef(false);
 const current=useRef({onDismiss,disabled});
 current.current={onDismiss,disabled};
 useEffect(()=>{
  const escape=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||event.defaultPrevented||current.current.disabled)return;
   if(document.querySelector('[role="menu"],details.project-menu[open]'))return;
   const visible=[...document.querySelectorAll<HTMLElement>('.shade')].filter(layer=>!layer.closest('.presence.exiting')&&layer.getClientRects().length>0);
   if(visible.at(-1)!==ref.current)return;
   event.preventDefault();current.current.onDismiss();
  };
  document.addEventListener('keydown',escape);
  return ()=>document.removeEventListener('keydown',escape);
 },[]);
 return <div ref={ref} className="shade" role="presentation"
  onPointerDown={event=>{startedOutside.current=event.target===event.currentTarget;}}
  onPointerCancel={()=>{startedOutside.current=false;}}
  onClick={event=>{
   const dismiss=startedOutside.current&&event.target===event.currentTarget;
   startedOutside.current=false;
   if(dismiss&&!disabled)onDismiss();
  }}>{children}</div>;
}
