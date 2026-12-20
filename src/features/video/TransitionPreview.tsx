import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import type {Asset,Clip} from '../../shared/types';
import type {ClipTransition} from '../../core/transitions.mjs';
import {transitionAt} from '../../core/transitions.mjs';
import {clipSourcePosition} from '../../core/clip-time.mjs';
import {reframePosition} from '../../core/reframe.mjs';
import {LookCanvas} from './LookCanvas';

/** Outgoing held frame. Render beneath the incoming picture in the preview canvas. */
export function TransitionPreview({clip,asset,transition,localFrame,fps,stacked=false}:{clip:Clip;asset:Asset;transition:ClipTransition;localFrame:number;fps:number;stacked?:boolean}){
 const video=useRef<HTMLVideoElement>(null),image=useRef<HTMLImageElement>(null),container=useRef<HTMLDivElement>(null);
 const [lookReady,setLookReady]=useState(false),[size,setSize]=useState({width:0,height:0});
 const getSource=useCallback(()=>asset.kind==='image'?image.current:video.current,[asset.kind]);
 useEffect(()=>{
  const el=container.current;if(!el)return;
  const update=()=>setSize({width:el.clientWidth,height:el.clientHeight});
  update();const observer=new ResizeObserver(update);observer.observe(el);return ()=>observer.disconnect();
 },[stacked]);
 const state=transitionAt(transition,localFrame);
 if(!state)return null;
 const last=Math.max(0,clip.frames-1),fx=clip.effects;
 const zoom=fx?fx.zoomStart+(fx.zoomEnd-fx.zoomStart)*last/Math.max(1,clip.frames-1):1;
 const opacity=fx?Math.max(0,Math.min(1,fx.fadeIn?last/fx.fadeIn:1,fx.fadeOut?0:1)):1;
 const crop=clip.reframe?.length&&asset.width>0&&asset.height>0&&size.width>0&&size.height>0
  ?reframePosition(asset.width,asset.height,size.width,size.height,clip.reframe,last):null;
 const picture:CSSProperties={width:'100%',height:'100%',objectFit:crop||stacked?'cover':'contain',
  objectPosition:crop?crop.x*100+'% '+crop.y*100+'%':undefined};
 const looks=clip.looks??[],hasLooks=looks.some(l=>l.amount>0);
 return <div ref={container} aria-hidden="true" style={{position:'absolute',inset:0,height:stacked?'50%':undefined,
  overflow:'hidden',background:'var(--screen)',pointerEvents:'none',...state.outgoing}}>
  <div style={{position:'absolute',inset:0,transform:'scale('+zoom+')',opacity,
   filter:fx?'brightness('+fx.brightness+') contrast('+fx.contrast+') saturate('+fx.saturation+')':undefined}}>
   <div style={{position:'absolute',inset:0,opacity:hasLooks&&lookReady?0:1}}>
    {asset.kind==='image'?<img ref={image} crossOrigin="anonymous" src={window.studio.mediaUrl(asset.id)} alt="" style={picture}/>:
     <video ref={video} crossOrigin="anonymous" muted playsInline preload="auto" src={window.studio.mediaUrl(asset.id)} style={picture} onLoadedMetadata={e=>{
      const el=e.currentTarget;el.currentTime=Math.min(Math.max(0,el.duration-0.001),clipSourcePosition(clip,last)/fps);
     }}/>}
   </div>
   {hasLooks&&<LookCanvas getSource={getSource} looks={looks} effectTime={last/fps} sourceKey={clip.id} playing={false} onReady={setLookReady} style={picture}/>}
  </div>
 </div>;
}
