import {useEffect,useRef} from 'react';
import type {Asset,AudioLayer} from '../../shared/types';
import {sampleGain} from '../../core/audio-envelope.mjs';

let context:AudioContext|undefined;
export function AudioLayerPreview({asset,layer,frame,playing,fps,duckGain=1}:{asset:Asset;layer:AudioLayer;frame:number;playing:boolean;fps:number;duckGain?:number}){
 const ref=useRef<HTMLAudioElement>(null),gain=useRef<GainNode|null>(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  let source:MediaElementAudioSourceNode|undefined,node:GainNode|undefined;
  try{
   context??=new AudioContext();
   node=context.createGain();source=context.createMediaElementSource(el);
   source.connect(node);node.connect(context.destination);gain.current=node;
  }catch{node?.disconnect();}
  return ()=>{source?.disconnect();node?.disconnect();gain.current=null;};
 },[]);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const local=frame-layer.startFrame,target=(layer.inFrame+local)/fps;
  if(Math.abs(el.currentTime-target)>(playing?0.18:0.025))el.currentTime=target;
  const volume=layer.volume*sampleGain(layer.gainKeys,local)*duckGain;
  if(gain.current&&context){
   el.volume=1;gain.current.gain.setTargetAtTime(volume,context.currentTime,0.01);
   if(playing&&context.state==='suspended')void context.resume().catch(()=>{});
  }else el.volume=Math.min(1,volume);
  if(playing&&el.paused)void el.play().catch(()=>{});
  if(!playing&&!el.paused)el.pause();
 },[layer,frame,playing,fps,duckGain]);
 return <audio ref={ref} crossOrigin="anonymous" src={window.studio.mediaUrl(asset.id)}/>;
}
