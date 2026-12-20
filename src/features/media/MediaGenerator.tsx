import { Button, Progress, Select, TextArea } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useRef,useState} from 'react';
import type {Asset} from '../../shared/types';

export type GenerationKind='image'|'video'|'speech'|'music'|'sfx';
export function MediaGenerator({open,onImport,onClose,onBusyChange,t}:{open:boolean;onImport:(asset:Omit<Asset,'id'>)=>void;onClose:()=>void;onBusyChange:(busy:boolean)=>void;t:(s:string)=>string}){
 const [kind,setKind]=useState<GenerationKind>('image'),[prompt,setPrompt]=useState('');
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState('');
 const cancelled=useRef(false);
 useEffect(()=>window.studio.onGenerationProgress(n=>setProgress(Math.max(0,Math.min(100,n)))),[]);
 const generate=async()=>{
  if(busy||!prompt.trim())return;
  cancelled.current=false;setBusy(true);onBusyChange(true);setProgress(0);setError('');
  try{const asset=await window.studio.generateMedia(kind,prompt.trim());if(!cancelled.current){onImport(asset);onClose();}}
  catch(e){if(!cancelled.current)setError(String(e));}finally{setBusy(false);onBusyChange(false);}
 };
 const cancel=async()=>{
  cancelled.current=true;
  try{await window.studio.cancelGeneration();onClose();}catch(e){cancelled.current=false;setError(String(e));}
 };
 if(!open)return null;
 const labels:Record<GenerationKind,string>={image:'Image',video:'Video',speech:'Speech',music:'Music',sfx:'Sound effect'};
 return <DialogBackdrop onDismiss={onClose}><form className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Generate media')} onSubmit={e=>{e.preventDefault();void generate();}}>
  <h2>{t('Generate media')}</h2>
  <p className="muted">{t('Built-in generation creates procedural art, tones and system speech. Configure another local generator in Tools for advanced models.')}</p>
  <label>{t('Media type')}<Select value={kind} disabled={busy} onChange={e=>setKind(e.target.value as GenerationKind)}>
   {(Object.keys(labels) as GenerationKind[]).map(k=><option key={k} value={k}>{t(labels[k])}</option>)}
  </Select></label>
  <label>{t('Generation prompt')}<TextArea value={prompt} disabled={busy} required maxLength={4000} onChange={e=>setPrompt(e.target.value)}/></label>
  {busy&&<div role="status"><Progress max={100} value={progress}/> {progress}%</div>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t(busy?'Run in background':'Close')} type="button" onClick={onClose}><ActionIcon action={busy?'Run in background':'Close'}/>{t(busy?'Run in background':'Close')}</Button>
   {busy&&<Button title={t('Cancel')} type="button" onClick={()=>void cancel()}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button>}
   <Button title={t(busy?'Generating…':'Generate')} className="primary" disabled={busy||!prompt.trim()}><ActionIcon action={busy?'Generating…':'Generate'}/>{t(busy?'Generating…':'Generate')}</Button></div>
 </form></DialogBackdrop>;
}
