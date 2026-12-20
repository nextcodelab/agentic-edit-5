import {useCallback,useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import type {Asset,VideoLayer} from '../../shared/types';
import {FilteredVideo,type LutData} from './FilteredVideo';
import {sampleTransform} from '../../core/transform-keyframes.mjs';
import {LookCanvas} from './LookCanvas';
import {AudioLayerPreview} from '../audio/AudioLayerPreview';

export function VideoLayerPreview({layer,asset,frame,fps,playing,hidden=false,muted=false,duckGain=1,selected=false,onSelect}:{layer:VideoLayer;asset:Asset;frame:number;fps:number;playing:boolean;hidden?:boolean;muted?:boolean;duckGain?:number;selected?:boolean;onSelect?:()=>void}){
 const ref=useRef<HTMLVideoElement>(null);
 const image=useRef<HTMLImageElement>(null),container=useRef<HTMLDivElement>(null);
 const [lookReady,setLookReady]=useState(false),looks=layer.visual?.looks??[],hasLooks=looks.some(l=>l.amount>0);
 const getSource=useCallback(()=>{
  if(image.current)return image.current;
  const canvas=container.current?.querySelector<HTMLCanvasElement>('.filtered-video-canvas');
  return canvas?.style.visibility==='visible'?canvas:ref.current;
 },[]);
 const [lutData,setLutData]=useState<LutData>();
 useEffect(()=>{let live=true;setLutData(undefined);if(layer.visual?.lut)void window.studio.readLut(layer.visual.lut).then(v=>{if(live)setLutData(v);}).catch(()=>{});return ()=>{live=false;};},[layer.visual?.lut]);
 const filters=useMemo(()=>({chroma:layer.visual?.chroma,lutData}),[layer.visual?.chroma,lutData]);
 const sync=(video:HTMLVideoElement)=>{
  const time=Math.max(0,(layer.inFrame+frame-layer.startFrame)/fps);
  if(Math.abs(video.currentTime-time)>(playing?0.15:0.02))video.currentTime=time;
  if(playing&&video.paused)void video.play().catch(()=>{});
  if(!playing&&!video.paused)video.pause();
 };
 useEffect(()=>{
  const video=ref.current;if(!video)return;
  sync(video);
 },[layer,frame,fps,playing]);
 const transform=sampleTransform(layer,layer.keyframes,frame-layer.startFrame);
 const style:CSSProperties={position:'absolute',left:transform.x*100+'%',top:transform.y*100+'%',width:'100%',height:'100%',
  transform:'translate(-50%, -50%) scale('+transform.scale+')',opacity:hidden?0:transform.opacity,zIndex:layer.track+1,pointerEvents:hidden||!onSelect?'none':'auto',objectFit:'contain',cursor:onSelect?'pointer':undefined,
  outline:selected?'2px solid var(--focus)':undefined,outlineOffset:'-2px'};
 return <><div ref={container} role={onSelect?'button':undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?asset.name:undefined} aria-pressed={selected} onClick={onSelect} onKeyDown={e=>{if(onSelect&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onSelect();}}} style={{...style,objectFit:undefined}}>
  <div style={{position:'absolute',inset:0,opacity:hasLooks&&lookReady?0:1}}>
   {asset.kind==='image'?<img ref={image} alt="" crossOrigin="anonymous" src={window.studio.mediaUrl(asset.id)} style={{width:'100%',height:'100%',objectFit:'contain'}}/>:
    <FilteredVideo ref={ref} src={window.studio.mediaUrl(asset.id)} crossOrigin="anonymous" muted playsInline filters={filters}
     style={{width:'100%',height:'100%',objectFit:'contain'}} onLoadedMetadata={e=>sync(e.currentTarget)}/>}
  </div>
  {hasLooks&&<LookCanvas getSource={getSource} looks={looks} playing={playing} effectTime={(frame-layer.startFrame)/fps} sourceKey={asset.id+(playing?'':':'+frame)} onReady={setLookReady}/>}
 </div>
 {!muted&&(layer.audioVolume??0)>0&&asset.hasAudio&&<AudioLayerPreview asset={asset} layer={{...layer,volume:layer.audioVolume??0,gainKeys:layer.audioGainKeys}} frame={frame} playing={playing} fps={fps} duckGain={duckGain}/>}
 </>;
}
