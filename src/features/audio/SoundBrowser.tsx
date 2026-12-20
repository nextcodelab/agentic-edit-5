import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useState} from 'react';
import type {Asset} from '../../shared/types';
export interface SoundItem {id:string;name:string;author:string;duration:number;pageUrl:string;license:string}
export function SoundBrowser({onImport,onClose,t}:{onImport:(a:Asset)=>Promise<void>;onClose:()=>void;t:(s:string)=>string}){
 const [configured,setConfigured]=useState(false),[key,setKey]=useState(''),[editKey,setEditKey]=useState(false);
 const [query,setQuery]=useState(''),[last,setLast]=useState(''),[page,setPage]=useState(1),[items,setItems]=useState<SoundItem[]>([]);
 const [preview,setPreview]=useState<Asset|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[searched,setSearched]=useState(false);
 useEffect(()=>{void window.studio.soundConfigured().then(v=>{setConfigured(v);setEditKey(!v);}).catch(e=>setError(String(e)));},[]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const search=(q:string,p:number)=>run(async()=>{const result=await window.studio.searchSounds(q,p);setItems(result);setPage(p);setLast(q);setSearched(true);setPreview(null);});
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Sound library')} style={{width:'min(760px,90vw)',maxHeight:'85vh',overflow:'auto'}}>
  <h2>{t('Sound library')} · Freesound</h2>
  {editKey?<form onSubmit={e=>{e.preventDefault();void run(async()=>{await window.studio.configureSound(key.trim());setKey('');setConfigured(true);setEditKey(false);});}}>
   <label>{t('Freesound API key')}<Input type="password" autoComplete="off" value={key} required onChange={e=>setKey(e.target.value)}/></label>
   <Button title={t('Save')} disabled={busy||!key.trim()}><ActionIcon action={'Save'}/>{t('Save')}</Button>
  </form>:<Button title={t('Configure Freesound')} onClick={()=>setEditKey(true)}><ActionIcon action={'Configure Freesound'}/>{t('Configure Freesound')}</Button>}
  <form onSubmit={e=>{e.preventDefault();if(query.trim())void search(query.trim(),1);}}>
   <label>{t('Search sounds')}<Input value={query} maxLength={200} required onChange={e=>setQuery(e.target.value)}/></label>
   <Button title={t('Search')} className="primary" disabled={busy||!configured||!query.trim()}><ActionIcon action={'Search'}/>{t('Search')}</Button>
  </form>
  <p className="muted">{t('Downloads use the licensed MP3 preview. Check the license before use.')}</p>
  {preview&&<audio key={preview.id} controls autoPlay src={window.studio.mediaUrl(preview.id)}/>}
  {searched&&!items.length&&<p>{t('No stock results.')}</p>}
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))',gap:8,overflow:'auto',maxHeight:'45vh'}}>
   {items.map(item=><article key={item.id} style={{border:'1px solid var(--line)',padding:6,borderRadius:4}}>
    <b>{item.name}</b><small>{item.author} · {item.duration.toFixed(1)}s</small>
    <div><Button title={t('Source preview')} disabled={busy} onClick={()=>void run(async()=>setPreview(await window.studio.fetchSound(item.id)))}><ActionIcon action={'Source preview'}/>{t('Source preview')}</Button>
     <Button title={t('Add to project')} disabled={busy} onClick={()=>void run(async()=>onImport(await window.studio.fetchSound(item.id)))}><ActionIcon action={'Add to project'}/>{t('Add to project')}</Button></div>
    <div><Button title={t('View attribution')} onClick={()=>void run(()=>window.studio.openSoundPage(item.pageUrl))}><ActionIcon action={'View attribution'}/>{t('View attribution')}</Button>
     <Button title={t('License')} onClick={()=>void run(()=>window.studio.openSoundPage(item.license))}><ActionIcon action={'License'}/>{t('License')}</Button></div>
   </article>)}
  </div>
  {searched&&<div><Button title={t('Previous page')} disabled={busy||page<=1} onClick={()=>void search(last,page-1)}><ActionIcon action={'Previous page'}/>{t('Previous page')}</Button>
   <Button title={t('Next page')} disabled={busy||!items.length} onClick={()=>void search(last,page+1)}><ActionIcon action={'Next page'}/>{t('Next page')}</Button></div>}
  {busy&&<p role="status">{t('Working…')}</p>}{error&&<p role="alert">{error}</p>}
  <Button title={t('Close')} disabled={busy} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button>
 </section></DialogBackdrop>;
}
