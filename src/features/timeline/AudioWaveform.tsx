import {useEffect,useRef,useState} from 'react';
import {Waveform} from './Waveform';
export function AudioWaveform({assetId,start,duration}:{assetId:string;start:number;duration:number}){
 const ref=useRef<HTMLSpanElement>(null),[peaks,setPeaks]=useState<number[]>([]);
 useEffect(()=>{
  let live=true,requested=false;setPeaks([]);
  const load=()=>{if(requested||duration<=0||duration>86400)return;requested=true;
   void window.studio.waveform(assetId,start,duration,256).then(v=>{if(live)setPeaks(v);}).catch(()=>{});};
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();observer.disconnect();}},{rootMargin:'200px'});
  if(ref.current)observer.observe(ref.current);return ()=>{live=false;observer.disconnect();};
 },[assetId,start,duration]);
 return <span ref={ref} className="audio-waveform" aria-hidden="true"><Waveform peaks={peaks}/></span>;
}
