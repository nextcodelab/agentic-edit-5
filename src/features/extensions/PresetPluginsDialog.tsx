import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useState} from 'react';
import {instantiatePreset,validatePreset,type PresetManifest} from '../../core/preset-plugins.mjs';
import type {Action,Project} from '../../shared/types';
import {ActionIcon} from '../../components/ActionIcon';
import './extension-page.css';
export function PresetPluginsDialog({presets,project,clipId,frame,onInstall,onRemove,onRun,onClose,t,standalone=false}:{
 presets:PresetManifest[];project:Project;clipId:string|null;frame:number;
 onInstall:(json:string)=>Promise<void>;onRemove:(id:string)=>Promise<void>;onRun:(action:Action)=>void;
 onClose:()=>void;t:(s:string)=>string;standalone?:boolean;
}){
 const [selected,setSelected]=useState(''),[confirm,setConfirm]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const preset=presets.find(p=>p.id===selected);
 const exportJson=(p:PresetManifest)=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=p.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const content=<section className={'tool-dialog extension-workspace'+(standalone?' extension-page':'')} role={standalone?'region':'dialog'} aria-modal={standalone?undefined:true} aria-label={t('Editing presets')}>
  <header className="extension-header"><h2>{t(standalone?'Plugins':'Editing presets')}</h2>{standalone&&<Button title={t('Back to start')} onClick={onClose}><ActionIcon action="Back to start"/>{t('Back to start')}</Button>}</header>
  <label>{t('Install preset JSON')}<Input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{
   const file=e.target.files?.[0];if(!file)return;
   void run(async()=>{if(file.size>65536)throw Error('Invalid preset size');const json=await file.text();validatePreset(JSON.parse(json));await onInstall(json);});
  }}/></label>
  {standalone?<div className="extension-split"><div className="extension-sidebar">
   {presets.map(p=><Button key={p.id} title={p.name} className={selected===p.id?'primary':''} onClick={()=>{setSelected(p.id);setConfirm(false);}}><ActionIcon action="Plugins"/>{p.name}</Button>)}
   {!presets.length&&<p className="muted">{t('No installed presets.')}</p>}
  </div><div className="extension-details">{preset?<><h3>{preset.name}</h3><p>{preset.description}</p></>:<p className="muted">{t('Select preset')}</p>}</div></div>:<label>{t('Preset')}<Select value={selected} onChange={e=>{setSelected(e.target.value);setConfirm(false);}}>
   <option value="">{t('Select preset')}</option>{presets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
  </Select></label>}
  {!standalone&&preset&&<p className="muted">{preset.description}</p>}
  {confirm&&preset&&<p role="alert">{t('Apply this preset to the current selection?')}</p>}
  {error&&<p role="alert">{error}</p>}
  <div>
   <Button title={t('Export')} disabled={busy||!preset} onClick={()=>{if(preset)exportJson(preset);}}><ActionIcon action="Export"/>{t('Export')}</Button>
   <Button title={t('Remove')} disabled={busy||!preset} onClick={()=>{if(preset)void run(async()=>{await onRemove(preset.id);setSelected('');setConfirm(false);});}}><ActionIcon action="Remove"/>{t('Remove')}</Button>
   <Button title={t(confirm?'Confirm apply':'Apply')} disabled={busy||!preset} onClick={()=>{if(!preset)return;if(!confirm){setConfirm(true);return;}
    try{onRun(instantiatePreset(preset,project,{clipId,frame}));setConfirm(false);if(!standalone)onClose();}catch(e){setError(String(e));}
   }}><ActionIcon action="Apply"/>{t(confirm?'Confirm apply':'Apply')}</Button>
   {!standalone&&<Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button>}
  </div>
 </section>;
 return standalone?content:<DialogBackdrop onDismiss={onClose} disabled={busy}>{content}</DialogBackdrop>;
}
