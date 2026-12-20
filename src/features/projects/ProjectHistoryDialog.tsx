import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useState} from 'react';
import type {Project} from '../../shared/types';

type Version={id:string;createdAt:string;label:string};
export function ProjectHistoryDialog({project,onRestore,onClose,t}:{project:Project;onRestore:(p:Project)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [versions,setVersions]=useState<Version[]>([]);
 const [label,setLabel]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const refresh=async()=>setVersions(await window.studio.listVersions(project.id));
 useEffect(()=>{let live=true;void window.studio.listVersions(project.id).then(v=>{if(live)setVersions(v);}).catch(e=>{if(live)setError(String(e));});return ()=>{live=false;};},[project.id]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Project history')}>
  <h2>{t('Project history')}</h2>
  <form onSubmit={e=>{e.preventDefault();void run(async()=>{await window.studio.snapshot(project,label);setLabel('');await refresh();});}}>
   <label>{t('Version label')}<Input value={label} maxLength={120} onChange={e=>setLabel(e.target.value)}/></label>
   <Button title={t('Create snapshot')} className="primary" disabled={busy}><ActionIcon action={'Create snapshot'}/>{t('Create snapshot')}</Button>
  </form>
  <div style={{maxHeight:'40vh',overflow:'auto',display:'flex',flexDirection:'column',gap:6}}>
   {!versions.length&&<p className="muted">{t('No saved versions.')}</p>}
   {versions.map(v=><div key={v.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
    <span>{v.label||t('Snapshot')}<br/><small>{new Date(v.createdAt).toLocaleString()}</small></span>
    <Button title={t('Restore')} disabled={busy} onClick={()=>void run(async()=>{
     const p=await window.studio.restoreVersion(project.id,v.id);
     await window.studio.snapshot(project,t('Before restore'));
     onRestore(p);onClose();
    })}><ActionIcon action={'Restore'}/>{t('Restore')}</Button>
   </div>)}
  </div>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} onClick={onClose} disabled={busy}><ActionIcon action={'Close'}/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
