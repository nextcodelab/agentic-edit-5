import {useMemo} from 'react';
/** Displays precomputed absolute peaks in a scalable, non-interactive waveform. */
export function Waveform({peaks,color='currentColor',className}:{peaks:number[];color?:string;className?:string}){
 const path=useMemo(()=>{
  if(!peaks.length)return '';
  const step=1000/peaks.length;
  return peaks.map((v,i)=>{const h=Math.max(0,Math.min(1,Number.isFinite(v)?v:0))*48,x=(i+.5)*step;return 'M'+x.toFixed(2)+' '+(50-h).toFixed(2)+'V'+(50+h).toFixed(2);}).join('');
 },[peaks]);
 return <svg className={className} aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none" style={{width:'100%',height:'100%',display:'block',pointerEvents:'none'}}>
  <path d={path} stroke={color} strokeWidth={Math.max(1,750/Math.max(1,peaks.length))} fill="none"/>
 </svg>;
}
