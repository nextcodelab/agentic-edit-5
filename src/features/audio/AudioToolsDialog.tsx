import { Button, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Project} from '../../shared/types';

export function AudioToolsDialog({project,onApply,onClose,t}:{project:Project;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string}){
 const layers=project.audio??[], sources=project.assets.filter(a=>a.hasAudio);
 const [layerId,setLayerId]=useState(layers[0]?.id??'');
 const [aId,setAId]=useState(sources[0]?.id??''),[bId,setBId]=useState(sources[1]?.id??'');
 const [loud,setLoud]=useState<Awaited<ReturnType<typeof window.studio.analyzeLoudness>>|null>(null);
 const [sync,setSync]=useState<Awaited<ReturnType<typeof window.studio.analyzeSync>>|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const layer=layers.find(l=>l.id===layerId);
 const gain=layer&&loud?layer.volume*Math.pow(10,loud.gainDb/20):null;
 let cursor=0,baseStart:number|null=null;
 for(const c of project.clips){if(c.assetId===aId&&baseStart===null)baseStart=cursor-c.inFrame;cursor+=c.frames;}
 const b=project.assets.find(x=>x.id===bId);
 const rawStart=baseStart!==null&&sync?.offsetSeconds!=null?baseStart+Math.round(sync.offsetSeconds*project.fps):null;
 const start=rawStart===null?0:Math.max(0,rawStart),inFrame=rawStart===null?0:Math.max(0,-rawStart);
 const frames=b?Math.min(cursor-start,Math.floor(b.duration*project.fps)-inFrame):0;
 const track=Array.from({length:16},(_,i)=>i+1).find(n=>!(project.videoLayers??[]).some(l=>l.track===n&&l.startFrame<start+frames&&start<l.startFrame+l.frames));
 const canSync=!!sync&&!sync.ambiguous&&rawStart!==null&&frames>0&&!!b&&b.kind!=='audio'&&track!==undefined;
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const apply=(a:Action)=>{try{onApply(a);setError('');}catch(e){setError(String(e));}};
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><section className="tool-dialog audio-tools-dialog" role="dialog" aria-modal="true" aria-label={t('Audio tools')}>
  <h2>{t('Audio tools')}</h2>
  <label>{t('Audio layer')}<Select value={layerId} onChange={e=>{setLayerId(e.target.value);setLoud(null);}}>
   <option value="">{t('Select audio layer')}</option>{layers.map(l=><option key={l.id} value={l.id}>{project.assets.find(a=>a.id===l.assetId)?.name} · {(l.startFrame/project.fps).toFixed(2)}s</option>)}
  </Select></label>
  <Button title={t('Analyze loudness')} disabled={busy||!layer} onClick={()=>void run(async()=>{if(layer)setLoud(await window.studio.analyzeLoudness(layer.assetId,layer.inFrame/project.fps,layer.frames/project.fps));})}><ActionIcon action={'Analyze loudness'}/>{t('Analyze loudness')}</Button>
  {loud&&<div role="status">{loud.silent?t('Silent audio'):`${loud.integratedLufs?.toFixed(1)} LUFS · ${loud.gainDb.toFixed(1)} dB`}</div>}
  <Button title={t('Apply gain')} disabled={busy||!layer||!loud||loud.silent||gain===null||gain>2||gain<0} onClick={()=>{if(layer&&gain!==null){apply({type:'updateLayer',layerId:layer.id,volume:gain});setLoud(null);}}}><ActionIcon action={'Apply gain'}/>{t('Apply gain')}</Button>
  <hr/><h2>{t('Audio sync')}</h2>
  {([['A',aId,setAId],['B',bId,setBId]] as const).map(([label,value,set])=><label key={label}>{label}<Select value={value} onChange={e=>{set(e.target.value);setSync(null);}}>
   <option value="">{t('Select source')}</option>{sources.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
  </Select></label>)}
  <Button title={t('Compare audio')} disabled={busy||!aId||!bId||aId===bId} onClick={()=>void run(async()=>setSync(await window.studio.analyzeSync(aId,bId)))}><ActionIcon action={'Compare audio'}/>{t('Compare audio')}</Button>
  {sync&&<div role="status">{sync.offsetSeconds===null?t('No reliable match'):`${sync.offsetSeconds.toFixed(3)} s · ${Math.round(sync.confidence*100)}%`}{sync.ambiguous&&' · '+t('Ambiguous match')}</div>}
  <Button title={t('Add synchronized video')} disabled={busy||!canSync} onClick={()=>{if(track!==undefined)apply({type:'videoLayer',assetId:bId,track,startFrame:start,inFrame,frames});}}><ActionIcon action={'Add synchronized video'}/>{t('Add synchronized video')}</Button>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
