import { Button } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useEffect,useState} from 'react';
import {ActionIcon} from '../../components/ActionIcon';
import type {WorkspaceFolderKind,WorkspaceFolders} from '../../shared/types';
import './workspace-folders.css';

export function WorkspaceFoldersDialog({onClose,onActivity,t}:{onClose:()=>void;onActivity:(message:string)=>void;t:(key:string)=>string}){
 const [folders,setFolders]=useState<WorkspaceFolders|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{
  let live=true;
  void window.studio.getWorkspaceFolders().then(result=>{if(live)setFolders(result);})
   .catch(reason=>{if(live)setError(String(reason));});
  return ()=>{live=false;};
 },[]);
 const rows:{kind:WorkspaceFolderKind;label:string;description:string}[]=[
  {kind:'projects',label:t('Projects folder'),description:t('Project files saved by the editor.')},
  {kind:'assets',label:t('Assets folder'),description:t('Reusable media, downloads and generated assets.')},
  {kind:'exports',label:t('Exports folder'),description:t('Rendered videos, audio and other exports.')}
 ];
 async function choose(kind:WorkspaceFolderKind){
  setBusy(true);setError('');
  try{
   const result=await window.studio.chooseWorkspaceFolder(kind);
   if(result){setFolders(result);onActivity('workspace folder · '+kind+' · '+result[kind]);}
  }catch(reason){setError(String(reason));}
  finally{setBusy(false);}
 }
 async function reveal(kind:WorkspaceFolderKind){
  setBusy(true);setError('');
  try{await window.studio.revealWorkspaceFolder(kind);onActivity('workspace folder · open '+kind);}
  catch(reason){setError(String(reason));}
  finally{setBusy(false);}
 }
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><section className="tool-dialog workspace-folders" role="dialog" aria-modal="true" aria-label={t('Workspace folders')}>
  <h2>{t('Workspace folders')}</h2>
  {!folders&&!error&&<p className="muted" role="status">{t('Loading folders…')}</p>}
  {folders&&rows.map(row=><section key={row.kind} className="workspace-folder-row">
   <strong>{row.label}</strong><small>{row.description}</small>
   <code title={folders[row.kind]}>{folders[row.kind]}</code>
   <div className="workspace-folder-actions">
    <Button type="button" disabled={busy} title={t('Change folder')} aria-label={t('Change folder')+' · '+row.label} onClick={()=>void choose(row.kind)}><ActionIcon action="Open"/>{t('Change folder')}</Button>
    <Button type="button" disabled={busy} title={t('Open folder')} aria-label={t('Open folder')+' · '+row.label} onClick={()=>void reveal(row.kind)}><ActionIcon action="Show in folder"/>{t('Open folder')}</Button>
   </div>
  </section>)}
  {error&&<p role="alert">{error}</p>}
  <div className="workspace-folder-actions"><Button type="button" disabled={busy} title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
