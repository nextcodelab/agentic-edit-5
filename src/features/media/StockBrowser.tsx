import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
export interface StockItem {id:string;kind:'image'|'video';thumbnail:string;downloadUrl:string;pageUrl:string;author:string;width:number;height:number}
export function StockBrowser({configured,onConfigure,onSearch,onDownload,onOpenPage,onClose,t}:{configured:boolean;onConfigure:(key:string)=>Promise<void>;onSearch:(query:string,kind:'image'|'video',page:number)=>Promise<StockItem[]>;onDownload:(item:StockItem)=>Promise<void>;onOpenPage:(url:string)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [key,setKey]=useState(''),[editingKey,setEditingKey]=useState(!configured);
 const [query,setQuery]=useState(''),[kind,setKind]=useState<'image'|'video'>('image');
 const [items,setItems]=useState<StockItem[]>([]),[page,setPage]=useState(1),[searched,setSearched]=useState(false);
 const [last,setLast]=useState<{query:string;kind:'image'|'video'}|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const search=(q:string,k:'image'|'video',n:number)=>run(async()=>{
  const result=await onSearch(q,k,n);setItems(result);setPage(n);setLast({query:q,kind:k});setSearched(true);
 });
 const safeThumb=(url:string)=>/^data:image\/(jpeg|png|webp);base64,/i.test(url)||url.startsWith('studio-media://');
 return <DialogBackdrop onDismiss={onClose} disabled={busy}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Stock media')} style={{width:'min(820px,92vw)',maxHeight:'88vh',overflow:'auto'}}>
  <h2>{t('Stock media')} · <Button title={t('Visit Pexels')} type="button" onClick={()=>onOpenPage('https://www.pexels.com/')}><ActionIcon action="Open"/>Pexels</Button></h2>
  <Button title={t('Visit Pexels')} type="button" onClick={()=>onOpenPage('https://www.pexels.com/')}><ActionIcon action={'Visit Pexels'}/>{t('Visit Pexels')}</Button>
  {editingKey?<form onSubmit={e=>{e.preventDefault();void run(async()=>{await onConfigure(key.trim());setKey('');setEditingKey(false);});}}>
   <label>{t('Pexels API key')}<Input type="password" autoComplete="off" required value={key} onChange={e=>setKey(e.target.value)}/></label>
   <Button title={t('Save')} className="primary" disabled={busy||!key.trim()}><ActionIcon action={'Save'}/>{t('Save')}</Button>
  </form>:<Button title={t('Configure Pexels')} type="button" disabled={busy} onClick={()=>setEditingKey(true)}><ActionIcon action={'Configure Pexels'}/>{t('Configure Pexels')}</Button>}
  <form onSubmit={e=>{e.preventDefault();if(query.trim())void search(query.trim(),kind,1);}}>
   <label>{t('Media type')}<Select value={kind} onChange={e=>setKind(e.target.value as 'image'|'video')}><option value="image">{t('Image')}</option><option value="video">{t('Video')}</option></Select></label>
   <label>{t('Search stock media')}<Input value={query} maxLength={200} required onChange={e=>setQuery(e.target.value)}/></label>
   <Button title={t('Search')} className="primary" disabled={busy||!configured||!query.trim()}><ActionIcon action={'Search'}/>{t('Search')}</Button>
  </form>
  {busy&&<p role="status">{t('Working…')}</p>}
  {searched&&!items.length&&<p>{t('No stock results.')}</p>}
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:8,overflow:'auto',maxHeight:'48vh'}}>
   {items.map(item=><article key={item.kind+item.id} style={{border:'1px solid var(--line)',borderRadius:4,padding:6}}>
    {safeThumb(item.thumbnail)&&<img src={item.thumbnail} alt="" style={{width:'100%',aspectRatio:'16/9',objectFit:'cover'}}/>}
    <small>{item.width} × {item.height} · {item.author}</small>
    <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
     <Button title={t('Download')} disabled={busy} onClick={()=>void run(()=>onDownload(item))}><ActionIcon action={'Download'}/>{t('Download')}</Button>
     <Button title={t('View attribution')} onClick={()=>onOpenPage(item.pageUrl)}><ActionIcon action={'View attribution'}/>{t('View attribution')}</Button>
    </div>
   </article>)}
  </div>
  {searched&&<div><Button title={t('Previous page')} disabled={busy||page<=1||!last} onClick={()=>last&&void search(last.query,last.kind,page-1)}><ActionIcon action={'Previous page'}/>{t('Previous page')}</Button>
   <Button title={t('Next page')} disabled={busy||!items.length||!last} onClick={()=>last&&void search(last.query,last.kind,page+1)}><ActionIcon action={'Next page'}/>{t('Next page')}</Button></div>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} disabled={busy} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
