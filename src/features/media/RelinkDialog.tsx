import { Button } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Asset} from '../../shared/types';
export function RelinkDialog({missing,onRelink,onClose,t}:{missing:Asset[];onRelink:(id:string)=>Promise<void>;onClose:()=>void;t:(s:string)=>string}){
 const [busy,setBusy]=useState<string|null>(null),[error,setError]=useState('');
 return <DialogBackdrop onDismiss={onClose} disabled={!!busy}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Relink media')}>
  <h2>{t('Relink media')}</h2>
  {!missing.length?<p>{t('All media is linked.')}</p>:<div style={{display:'flex',flexDirection:'column',alignItems:'stretch',gap:6,maxHeight:'55vh',overflow:'auto'}}>
   {missing.map(a=><div key={a.id} style={{display:'flex',alignItems:'center',gap:8}}>
    <span style={{flex:1,minWidth:0,overflowWrap:'anywhere'}}><strong>{a.name}</strong><small style={{display:'block',color:'var(--muted)'}}>{a.path}</small></span>
    <Button title={t(busy===a.id?'Checking…':'Locate file')} type="button" disabled={busy!==null} onClick={async()=>{
     setBusy(a.id);setError('');try{await onRelink(a.id);}catch(e){setError(String(e));}finally{setBusy(null);}
    }}><ActionIcon action="Relink media"/>{t(busy===a.id?'Checking…':'Locate file')}</Button>
   </div>)}
  </div>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} type="button" disabled={busy!==null} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
