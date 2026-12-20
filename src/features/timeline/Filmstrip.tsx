import {useEffect,useRef,useState} from 'react';
import type {Asset} from '../../shared/types';
import type {Clip} from '../../shared/types';
import {clipSourcePosition} from '../../core/clip-time.mjs';

function Frame({asset,seconds}:{asset:Asset;seconds:number}){
 const ref=useRef<HTMLSpanElement>(null);
 const [url,setUrl]=useState<string|null>(null);
 useEffect(()=>{
  let live=true,requested=false;
  const load=()=>{if(requested)return;requested=true;void window.studio.thumbnail(asset,seconds).then(u=>{if(live)setUrl(u);}).catch(()=>{});};
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();observer.disconnect();}},{rootMargin:'240px'});
  if(ref.current)observer.observe(ref.current);
  return ()=>{live=false;observer.disconnect();};
 },[asset.id,asset.path,seconds]);
 return <span ref={ref} className="filmstrip-frame">{url&&<img src={url} alt="" draggable={false}/>}</span>;
}

export function Filmstrip({asset,inFrame,frames,fps,width,speed=1,speedRamp}:{asset:Asset;inFrame:number;frames:number;fps:number;width:number;speed?:number;speedRamp?:Clip['speedRamp']}){
 const count=Math.max(1,Math.min(256,Math.ceil(width/112)));
 return <span className="filmstrip" aria-hidden="true">
  {Array.from({length:count},(_,i)=>{
   const offset=Math.min(frames-1,Math.floor((i+0.5)*frames/count));
   const seconds=Math.floor(clipSourcePosition({inFrame,frames,speed,speedRamp} as Clip,offset))/fps;
   return <Frame key={i+':'+seconds} asset={asset} seconds={seconds}/>;
  })}
 </span>;
}
