import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Asset,Project} from '../../shared/types';

export type AudioProcessRequest={kind:'duck'|'center'|'normalize';assetId:string;voiceAssetId?:string;target?:number};
export function AudioProcessDialog({project,onImport,onClose,t}:{project:Project;onImport:(a:Omit<Asset,'id'>)=>void;onClose:()=>void;t:(s:string)=>string}){
 const sources=project.assets.filter(a=>a.hasAudio);
 const [kind,setKind]=useState<AudioProcessRequest['kind']>('normalize');
 const [assetId,setAssetId]=useState(sources[0]?.id??''),[voiceAssetId,setVoiceAssetId]=useState(sources[1]?.id??'');
 const [target,setTarget]=useState(-16),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const process=async()=>{
  if(!assetId||busy||(kind==='duck'&&(!voiceAssetId||voiceAssetId===assetId)))return;
  setBusy(true);setError('');try{
   const asset=await window.studio.processAudio({kind,assetId,...(kind==='duck'?{voiceAssetId}:{}),...(kind==='normalize'?{target}:{})});onImport(asset);onClose();
  }catch(e){setError(String(e));}finally{setBusy(false);}
 };
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><form className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Process audio')} onSubmit={e=>{e.preventDefault();void process();}}>
  <h2>{t('Process audio')}</h2>
  <label>{t('Processing mode')}<Select value={kind} disabled={busy} onChange={e=>setKind(e.target.value as AudioProcessRequest['kind'])}>
   <option value="normalize">{t('Loudness normalization')}</option><option value="duck">{t('Auto-duck music under voice')}</option><option value="center">{t('Stereo center extraction')}</option>
  </Select></label>
  <label>{t(kind==='duck'?'Music source':'Audio source')}<Select value={assetId} disabled={busy} onChange={e=>setAssetId(e.target.value)}>
   <option value="">{t('Select source')}</option>{sources.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
  </Select></label>
  {kind==='duck'&&<label>{t('Voice source')}<Select value={voiceAssetId} disabled={busy} onChange={e=>setVoiceAssetId(e.target.value)}>
   <option value="">{t('Select source')}</option>{sources.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
  </Select></label>}
  {kind==='normalize'&&<label>{t('Target LUFS')}<Input type="number" min={-36} max={-5} step={1} value={target} required disabled={busy} onChange={e=>setTarget(Number(e.target.value))}/></label>}
  {kind==='center'&&<p className="muted">{t('Center extraction uses the stereo sum and may retain other centered sounds.')}</p>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} type="button" disabled={busy} onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t(busy?'Working…':'Process audio')} className="primary" disabled={busy||!assetId||(kind==='duck'&&(!voiceAssetId||voiceAssetId===assetId))}><ActionIcon action={busy?'Working…':'Process audio'}/>{t(busy?'Working…':'Process audio')}</Button></div>
 </form></DialogBackdrop>;
}
