import { Button, Input } from '../../components/ui';
import {useState} from 'react';
import type {SequencedProject} from '../../core/sequences.mjs';
import {ActionIcon} from '../../components/ActionIcon';
export function SequenceTabs({project,onCreate,onSwitch,onRemove,onRename,t}:{project:SequencedProject;onCreate:(name:string,duplicate:boolean)=>void;onSwitch:(id:string)=>void;onRemove:(id:string)=>void;onRename:(id:string,name:string)=>void;t:(s:string)=>string}){
 const [editing,setEditing]=useState(false),[name,setName]=useState('');
 const active=project.sequences?.find(s=>s.id===project.activeSequenceId);
 return <div className="sequence-tabs" style={{display:'flex',alignItems:'center',gap:4,overflowX:'auto',padding:'3px 8px',borderBottom:'1px solid var(--line)'}}>
  <div role="tablist" aria-label={t('Sequences')} style={{display:'flex',gap:3}}>
   {(project.sequences?.length?project.sequences:[{id:'',name:t('Sequence 1')}]).map(s=><div key={s.id} className="sequence-tab" role="presentation"><Button type="button" role="tab" title={s.name} aria-selected={s.id===project.activeSequenceId||!s.id} onClick={()=>s.id&&onSwitch(s.id)}><ActionIcon action="Sequences"/>{s.name}</Button>{s.id&&!!project.sequences&&project.sequences.length>1&&<Button type="button" className="sequence-tab-close" aria-label={t('Remove sequence')} title={t('Remove sequence')} onClick={()=>{const filled=['clips','overlays','captions','audio','videoLayers','markers','graphics'].some(k=>Array.isArray((s as unknown as Record<string,unknown>)[k])&&((s as unknown as Record<string,unknown[]>)[k]?.length??0)>0);if(filled&&!window.confirm(t('Remove sequence?')))return;onRemove(s.id);}}><ActionIcon action="Remove sequence"/></Button>}</div>)}
  </div>
  <Button type="button" aria-label={t('New sequence')} title={t('New sequence')} onClick={()=>onCreate('',false)}><ActionIcon action="New sequence"/></Button>
  <Button type="button" title={t('Duplicate sequence')} onClick={()=>onCreate('',true)}><ActionIcon action="Duplicate sequence"/>{t('Duplicate sequence')}</Button>
  <Button type="button" title={t('Rename')} onClick={()=>{setName(active?.name??t('Sequence 1'));setEditing(true);}}><ActionIcon action="Rename"/>{t('Rename')}</Button>
  {editing&&<form style={{display:'flex',gap:4}} onSubmit={e=>{e.preventDefault();if(name.trim()){onRename(active?.id??'',name.trim());setEditing(false);}}}>
   <Input aria-label={t('Sequence name')} value={name} required maxLength={120} onChange={e=>setName(e.target.value)}/>
   <Button type="submit" title={t('Apply')}><ActionIcon action="Apply"/>{t('Apply')}</Button><Button type="button" title={t('Cancel')} onClick={()=>setEditing(false)}><ActionIcon action="Cancel"/>{t('Cancel')}</Button>
  </form>}
 </div>;
}
