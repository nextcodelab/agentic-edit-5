import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useState,type ReactNode} from 'react';
import type {Asset} from '../../shared/types';
import {ActionIcon} from '../../components/ActionIcon';
export interface MediaLibraryEntry {id:string;asset:Asset;tags:string[];favorite:boolean}
export function LibraryBrowser({entries,onImport,onUpdate,onRemove,onClose,onScan,scanning,renderThumbnail,t}:{entries:MediaLibraryEntry[];onImport:(a:Asset)=>void;onUpdate:(id:string,patch:Partial<Pick<MediaLibraryEntry,'tags'|'favorite'>>)=>void;onRemove:(id:string)=>void;onClose:()=>void;onScan:()=>void;scanning:boolean;renderThumbnail?:(a:Asset)=>ReactNode;t:(s:string)=>string}){
 const [query,setQuery]=useState(''),[tag,setTag]=useState(''),[favorites,setFavorites]=useState(false);
 const [editing,setEditing]=useState<string|null>(null),[tagText,setTagText]=useState('');
 const tags=[...new Set(entries.flatMap(e=>e.tags))].sort();
 const filtered=entries.filter(e=>(!favorites||e.favorite)&&(!tag||e.tags.includes(tag))&&
  (e.asset.name+' '+e.asset.path+' '+e.tags.join(' ')).toLowerCase().includes(query.toLowerCase().trim()));
 return <DialogBackdrop onDismiss={onClose} disabled={scanning}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Media library')} style={{width:'min(760px,90vw)',maxHeight:'85vh',overflow:'auto'}}>
  <h2>{t('Media library')}</h2>
  <Button title={t('Add media folder')} disabled={scanning} onClick={onScan}><ActionIcon action="Add media folder"/>{t('Add media folder')}</Button>
  <label>{t('Search library')}<Input value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label>{t('Tags')}<Select value={tag} onChange={e=>setTag(e.target.value)}><option value="">{t('All tags')}</option>{tags.map(v=><option key={v}>{v}</option>)}</Select></label>
  <label style={{flexDirection:'row',alignItems:'center'}}><Input type="checkbox" style={{width:16,minHeight:0}} checked={favorites} onChange={e=>setFavorites(e.target.checked)}/>{t('Favorites')}</label>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:8,maxHeight:'52vh',overflow:'auto'}}>
   {filtered.map(e=><article key={e.id} style={{border:'1px solid var(--line)',borderRadius:4,padding:6,minWidth:0}}>
    {renderThumbnail?renderThumbnail(e.asset):<div style={{aspectRatio:'16/9',display:'grid',placeItems:'center',background:'var(--screen)'}}>{e.asset.kind==='audio'?'♫':'▶'}</div>}
    <b style={{display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} title={e.asset.path}>{e.asset.name}</b>
    <small>{e.tags.join(' · ')}</small>
    <div style={{display:'flex',flexWrap:'wrap',gap:3}}>
     <Button title={t('Favorite')} aria-label={t('Favorite')} aria-pressed={e.favorite} className={e.favorite?'active':''} onClick={()=>onUpdate(e.id,{favorite:!e.favorite})}><ActionIcon action="Favorite"/></Button>
     <Button title={t('Add to project')} onClick={()=>onImport(e.asset)}><ActionIcon action="Add to project"/>{t('Add to project')}</Button>
     <Button title={t('Edit tags')} onClick={()=>{setEditing(e.id);setTagText(e.tags.join(', '));}}><ActionIcon action="Edit tags"/>{t('Edit tags')}</Button>
     <Button title={t('Remove')} onClick={()=>onRemove(e.id)}><ActionIcon action="Remove"/>{t('Remove')}</Button>
    </div>
    {editing===e.id&&<form onSubmit={event=>{event.preventDefault();onUpdate(e.id,{tags:[...new Set(tagText.split(',').map(s=>s.trim().slice(0,80)).filter(Boolean))].slice(0,32)});setEditing(null);}}>
     <Input aria-label={t('Tags')} value={tagText} onChange={event=>setTagText(event.target.value)}/><Button title={t('Apply')}><ActionIcon action="Apply"/>{t('Apply')}</Button>
    </form>}
   </article>)}
   {!filtered.length&&<p className="muted">{t('No library items found.')}</p>}
  </div>
  <div><Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></div>
 </section></DialogBackdrop>;
}
