import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {renderLookCanvas,type VisualLook} from '../../core/visual-looks.mjs';
export interface LookCanvasProps {
 getSource:()=>HTMLVideoElement|HTMLImageElement|HTMLCanvasElement|null;
 looks:VisualLook[];
 sourceKey?:string;
 playing?:boolean;
 effectTime?:number;
 onReady?:(ready:boolean)=>void;
 onError?:(error:unknown)=>void;
 style?:CSSProperties;
}
/** Place over the source picture. The original remains visible until onReady(true). */
export function LookCanvas({getSource,looks,sourceKey,playing,effectTime=0,onReady,onError,style}:LookCanvasProps){
 const canvas=useRef<HTMLCanvasElement>(null);
 const latest=useRef({getSource,looks,playing,effectTime,onReady,onError});latest.current={getSource,looks,playing,effectTime,onReady,onError};
 const [ready,setReady]=useState(false);
 const signature=JSON.stringify(looks);
 useEffect(()=>{
  let raf=0,live=true,shown=false,previous:HTMLVideoElement|HTMLImageElement|HTMLCanvasElement|null=null,lastTime='',lastPaint=0;
  setReady(false);latest.current.onReady?.(false);
  const tick=(now:number)=>{
   if(!live)return;
   const el=latest.current.getSource(),target=canvas.current;
   if(el&&target){
    const video=el instanceof HTMLVideoElement,sourceCanvas=el instanceof HTMLCanvasElement;
    const w=video?el.videoWidth:sourceCanvas?el.width:el.naturalWidth;
    const h=video?el.videoHeight:sourceCanvas?el.height:el.naturalHeight;
    const animated=latest.current.looks.some(l=>l.type==='custom'||l.type==='grain');
    const time=String(video?el.currentTime:sourceCanvas&&(latest.current.playing??true)?now:0)+':'+(animated?latest.current.effectTime:0);
    if(w&&h&&(el!==previous||time!==lastTime||!shown)&&now-lastPaint>=30){
     try{
      const limit=latest.current.looks.some(l=>l.type==='custom')?480:960;
      const factor=Math.min(1,limit/w,limit/h),cw=Math.max(1,Math.round(w*factor)),ch=Math.max(1,Math.round(h*factor));
      if(target.width!==cw||target.height!==ch){target.width=cw;target.height=ch;}
      renderLookCanvas(target,el,latest.current.looks,latest.current.effectTime);
      previous=el;lastTime=time;lastPaint=now;
      if(!shown){shown=true;setReady(true);latest.current.onReady?.(true);}
     }catch(error){setReady(false);latest.current.onReady?.(false);latest.current.onError?.(error);return;}
    }
   }else if(shown){shown=false;previous=null;setReady(false);latest.current.onReady?.(false);}
   raf=requestAnimationFrame(tick);
  };
  raf=requestAnimationFrame(tick);
  return ()=>{live=false;cancelAnimationFrame(raf);latest.current.onReady?.(false);};
 },[signature,sourceKey]);
 return <canvas ref={canvas} aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none',...style,visibility:ready?'visible':'hidden'}}/>;
}
