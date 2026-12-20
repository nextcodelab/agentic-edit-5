import {useEffect,useRef,useState,type ReactNode} from 'react';

/** Keep dialogs mounted briefly so their exit transition can finish. */
export function Presence({open,children}:{open:boolean;children:ReactNode}){
 const last=useRef<ReactNode>(null);
 const [mounted,setMounted]=useState(open);
 if(open)last.current=children;
 useEffect(()=>{
  if(open){setMounted(true);return;}
  const timer=window.setTimeout(()=>setMounted(false),170);
  return ()=>window.clearTimeout(timer);
 },[open]);
 if(!open&&!mounted)return null;
 return <div className={'presence '+(open?'':'exiting')} inert={!open} aria-hidden={!open}>{last.current}</div>;
}
