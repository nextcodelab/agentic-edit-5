import {useEffect,useRef,useState} from 'react';
import type {Asset} from '../../shared/types';
import {Waveform} from '../timeline/Waveform';
export function MediaThumbnail({asset}:{asset:Asset}){
 const ref=useRef<HTMLSpanElement>(null);
 const [url,setUrl]=useState<string|null>(null);
 const [peaks,setPeaks]=useState<number[]>([]);
 useEffect(()=>{
  setUrl(null);setPeaks([]);
  let live=true,requested=false;
  const load=()=>{
   if(requested)return;requested=true;
   if(asset.kind==='audio'){
    if(asset.duration>0)void window.studio.waveform(asset.id,0,Math.min(asset.duration,30),96).then(v=>{if(live)setPeaks(v);}).catch(()=>{});
   }else void window.studio.thumbnail(asset).then(v=>{if(live)setUrl(v);}).catch(()=>{});
  };
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();observer.disconnect();}},{rootMargin:'200px'});
  if(ref.current)observer.observe(ref.current);
  return ()=>{live=false;observer.disconnect();};
 },[asset.id,asset.path,asset.kind,asset.duration]);
 return <span className="media-thumbnail" ref={ref} aria-hidden="true">
  {url?<img src={url} alt="" draggable={false}/>:asset.kind==='audio'&&peaks.length?<span className="audio-thumbnail audio-thumbnail-peaks"><Waveform peaks={peaks}/></span>:asset.kind==='audio'?
   <svg viewBox="0 0 100 50" className="audio-thumbnail"><path d="M3 25h8l3-9 4 19 5-29 5 38 5-30 5 20 5-26 5 34 5-25 5 16 5-10 5 4h9l4-12 5 24 5-17 5 7h9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>:
   <svg viewBox="0 0 48 32" className="video-placeholder"><rect x="3" y="3" width="42" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="2"/><path d="m20 10 12 6-12 6z" fill="currentColor"/></svg>}
 </span>;
}
