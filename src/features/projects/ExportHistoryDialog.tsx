import { Button } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useEffect,useState} from 'react';
import type {ExportRecord} from '../../shared/types';
import {ActionIcon} from '../../components/ActionIcon';
import './export-history.css';

export function ExportHistoryDialog({onClose,t,onActivity}:{onClose:()=>void;t:(key:string)=>string;onActivity:(message:string)=>void}){
 const [records,setRecords]=useState<ExportRecord[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [revision,setRevision]=useState(0);

 useEffect(()=>{
  let live=true;
  setLoading(true);
  setError('');
  void window.studio.listExportHistory().then(items=>{if(live)setRecords(items);})
   .catch(error=>{if(live)setError(String(error));})
   .finally(()=>{if(live)setLoading(false);});
  return ()=>{live=false;};
 },[revision]);

 async function open(record:ExportRecord,reveal:boolean){
  setError('');
  try{
   await window.studio.openExportFile(record.id,reveal);
   onActivity((reveal?'export · reveal ':'export · open ')+record.name);
  }catch(error){setError(String(error));}
 }

 return <DialogBackdrop onDismiss={onClose}><section className="tool-dialog export-history" role="dialog" aria-modal="true" aria-label={t('Export history')}>
  <header className="export-history-header">
   <h2>{t('Export history')}</h2>
   <Button title={t('Refresh')} onClick={()=>setRevision(value=>value+1)} disabled={loading}><ActionIcon action="Refresh"/>{t('Refresh')}</Button>
  </header>
  {loading&&<p className="muted" role="status">{t('Loading exports…')}</p>}
  {!loading&&!records.length&&!error&&<p className="muted">{t('No completed exports.')}</p>}
  <div className="export-history-list">
   {records.map(record=><article key={record.id} className="export-history-row">
    <span className="export-format" title={record.format}>{record.format}</span>
    <section className="export-history-info">
     <strong title={record.path}>{record.name}</strong>
     <small>{record.project} · {new Date(record.createdAt).toLocaleString()} · {new Intl.NumberFormat(undefined,{style:'unit',unit:'megabyte',maximumFractionDigits:2}).format(record.size/1000000)}</small>
     <small className="export-path" title={record.path}>{record.path}</small>
     {!record.exists&&<small role="status">{t('File missing')}</small>}
    </section>
    <Button title={t('Open file')} disabled={!record.exists} onClick={()=>void open(record,false)}><ActionIcon action="Open file"/>{t('Open file')}</Button>
    <Button title={t('Show in folder')} disabled={!record.exists} onClick={()=>void open(record,true)}><ActionIcon action="Show in folder"/>{t('Show in folder')}</Button>
   </article>)}
  </div>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
