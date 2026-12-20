import {useEffect,useRef,useState,type ReactNode,type RefObject} from 'react';

/** Dismiss a transient surface on an outside pointer, Escape, or window blur. */
export function useFlyoutDismiss<T extends HTMLElement>(ref:RefObject<T|null>,active:boolean,onDismiss:()=>void){
 const callback=useRef(onDismiss);
 callback.current=onDismiss;
 useEffect(()=>{
  if(!active)return;
  const outside=(event:PointerEvent)=>{
   if(ref.current&&!event.composedPath().includes(ref.current))callback.current();
  };
  const escape=(event:KeyboardEvent)=>{
   if(event.key!=='Escape'||!ref.current)return;
   event.preventDefault();callback.current();
  };
  const blur=()=>callback.current();
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',escape,true);
  window.addEventListener('blur',blur);
  return ()=>{
   document.removeEventListener('pointerdown',outside,true);
   document.removeEventListener('keydown',escape,true);
   window.removeEventListener('blur',blur);
  };
 },[active,ref]);
}

export function FlyoutMenu({label,children}:{label:ReactNode;children:ReactNode}){
 const ref=useRef<HTMLDetailsElement>(null);
 const [open,setOpen]=useState(false);
 const dismiss=()=>{
  if(ref.current?.open)ref.current.open=false;
  setOpen(false);
 };
 useFlyoutDismiss(ref,open,dismiss);
 return <details ref={ref} className="project-menu" onToggle={event=>{
  const current=event.currentTarget;
  setOpen(current.open);
  if(current.open){
   for(const menu of document.querySelectorAll<HTMLDetailsElement>('details.project-menu[open]')){
    if(menu!==current)menu.open=false;
   }
  }
 }} onClick={event=>{
  const action=(event.target as HTMLElement).closest('button');
  if(action&&!action.disabled)dismiss();
 }}>
  {label}
  <div>{children}</div>
 </details>;
}
