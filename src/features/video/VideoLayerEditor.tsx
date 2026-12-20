import { Button, Input, Select } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Project,VisualEffects} from '../../shared/types';
import {VisualEffectsControl} from './VisualEffectsControl';
import {TransformKeyframeEditor} from './TransformKeyframeEditor';
import {VisualLookControl} from './VisualLookControl';
import type {TransformKeyframe} from '../../core/transform-keyframes.mjs';
import {GainAutomationEditor} from '../audio/GainAutomationEditor';
import {sliceGainKeys,type GainKey} from '../../core/audio-envelope.mjs';

export function VideoLayerEditor({project,id,frame,onApply,onClose,t,inline=false}:{project:Project;id?:string|null;frame:number;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string;inline?:boolean}){
 const layer=project.videoLayers?.find(l=>l.id===id);
 const assets=project.assets.filter(a=>a.kind!=='audio');
 const total=project.clips.reduce((n,c)=>n+c.frames,0);
 const [assetId,setAssetId]=useState(layer?.assetId??assets[0]?.id??'');
 const [start,setStart]=useState(layer?.startFrame??Math.min(frame,Math.max(0,total-1)));
 const [source,setSource]=useState(layer?.inFrame??0);
 const [duration,setDuration]=useState(layer?.frames??Math.max(1,Math.min(project.fps*3,total-frame,Math.floor((assets[0]?.duration??0)*project.fps))));
 const [track,setTrack]=useState(layer?.track??1);
 const [x,setX]=useState(layer?.x??0.5),[y,setY]=useState(layer?.y??0.5);
 const [scale,setScale]=useState(layer?.scale??1),[opacity,setOpacity]=useState(layer?.opacity??1);
 const [visual,setVisual]=useState<VisualEffects>(layer?.visual??{});
 const [keyframes,setKeyframes]=useState<TransformKeyframe[]>(layer?.keyframes??[]);
 const [audioVolume,setAudioVolume]=useState(layer?.audioVolume??0);
 const [audioGainKeys,setAudioGainKeys]=useState<GainKey[]>(layer?.audioGainKeys??[]);
 const [error,setError]=useState('');
 const run=(action:Action)=>{try{onApply(action);onClose();}catch(e){setError(String(e));}};
 return <div className={inline?'video-layer-inline':'shade'}><form className="tool-dialog" role={inline?undefined:'dialog'} aria-modal={inline?undefined:true} aria-label={t('Video layer')} onSubmit={e=>{
  e.preventDefault();
  const gainKeys=layer&&(source!==layer.inFrame||duration!==layer.frames)?sliceGainKeys(audioGainKeys,source-layer.inFrame,duration):audioGainKeys;
  run({type:layer?'updateVideoLayer':'videoLayer',layerId:layer?.id,assetId,track,startFrame:start,inFrame:source,frames:duration,x,y,scale,opacity,visual,keyframes:keyframes.filter(k=>k.frame<duration),audioVolume,audioGainKeys:gainKeys??[]});
 }}>
  <h2>{t('Video layer')}</h2>
  <label>{t('Media')}<Select value={assetId} disabled={!!layer} required onChange={e=>{
   const a=assets.find(v=>v.id===e.target.value);setAssetId(e.target.value);setSource(0);
   if(a)setDuration(Math.max(1,Math.min(project.fps*3,total-start,Math.floor(a.duration*project.fps))));
  }}>{assets.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</Select></label>
  {([
   ['Track',track,setTrack,1,16,1],['Start frame',start,setStart,0,Math.max(0,total-1),1],
   ['Source in (frames)',source,setSource,0,undefined,1],['Duration (frames)',duration,setDuration,1,total,1],
   ['Horizontal position',x,setX,0,1,0.01],['Vertical position',y,setY,0,1,0.01],
   ['Scale',scale,setScale,0.05,4,0.01],['Opacity',opacity,setOpacity,0,1,0.01]
  ] as const).map(([label,value,set,min,max,step])=><label key={label}>{t(label)}
   <Input type="number" min={min} max={max} step={step} required value={value} onChange={e=>set(Number(e.target.value))}/>
  </label>)}
  {error&&<p role="alert">{error}</p>}
  {assets.find(a=>a.id===assetId)?.hasAudio&&<><label>{t('Volume')}<Input type="number" min={0} max={2} step={0.05} value={audioVolume} onChange={e=>setAudioVolume(Number(e.target.value))}/></label>
   <GainAutomationEditor keys={audioGainKeys} frames={duration} localFrame={frame-start} onChange={setAudioGainKeys} t={t}/></>}
  <TransformKeyframeEditor base={{x,y,scale,opacity}} keys={keyframes} localFrame={frame-start} frames={duration} onChange={setKeyframes} t={t}/>
  <VisualLookControl value={visual.looks??[]} onChange={looks=>setVisual(v=>({...v,looks}))} t={t}/>
  {assets.find(a=>a.id===assetId)?.kind!=='image'&&<VisualEffectsControl value={visual} onChange={setVisual} t={t}/>}
  <div><Button title={t('Cancel')} type="button" onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button>
   {layer&&<Button title={t('Remove')} type="button" onClick={()=>run({type:'removeVideoLayer',layerId:layer.id})}><ActionIcon action={'Remove'}/>{t('Remove')}</Button>}
   <Button title={t('Apply')} className="primary" disabled={!assetId||!total}><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </form></div>;
}
