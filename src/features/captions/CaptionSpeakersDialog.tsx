import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Project} from '../../shared/types';
export function CaptionSpeakersDialog({project,onApply,onClose,onSeek,t}:{project:Project;onApply:(a:Action)=>void;onClose:()=>void;onSeek:(frame:number)=>void;t:(s:string)=>string}){
 const [selected,setSelected]=useState<Set<string>>(new Set()),[speaker,setSpeaker]=useState(''),[page,setPage]=useState(0),[error,setError]=useState('');
 const captions=[...(project.captions??[])].sort((a,b)=>a.startFrame-b.startFrame),size=40;
 const names=[...new Set(captions.map(c=>c.speaker).filter((s):s is string=>!!s))];
 const toggle=(id:string)=>setSelected(prev=>{const next=new Set(prev);next.has(id)?next.delete(id):next.add(id);return next;});
 return <DialogBackdrop onDismiss={onClose}><section className="tool-dialog caption-translation" role="dialog" aria-modal="true" aria-label={t('Caption speakers')}>
  <h2>{t('Caption speakers')}</h2>
  <label>{t('Speaker')}<Input value={speaker} maxLength={60} list="speaker-names" onChange={e=>setSpeaker(e.target.value)}/></label>
  <datalist id="speaker-names">{names.map(n=><option key={n} value={n}/>)}</datalist>
  <div><Button title={t('Select all')} onClick={()=>setSelected(new Set(captions.map(c=>c.id)))}><ActionIcon action={'Select all'}/>{t('Select all')}</Button>
   <Button title={t('Clear selection')} onClick={()=>setSelected(new Set())}><ActionIcon action={'Clear selection'}/>{t('Clear selection')}</Button></div>
  <div className="translation-list">{captions.slice(page*size,(page+1)*size).map(c=><div key={c.id}>
   <Input type="checkbox" aria-label={c.text} checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/>
   <Button title={t('Move playhead here')} onClick={()=>onSeek(c.startFrame)}><ActionIcon action="Move playhead here"/>{(c.startFrame/project.fps).toFixed(2)}s</Button>
   <span>{c.speaker?c.speaker+': ':''}{c.text}</span>
  </div>)}</div>
  <div><Button title={t('Previous page')} disabled={!page} onClick={()=>setPage(p=>p-1)}><ActionIcon action={'Previous page'}/>{t('Previous page')}</Button>
   <Button title={t('Next page')} disabled={(page+1)*size>=captions.length} onClick={()=>setPage(p=>p+1)}><ActionIcon action={'Next page'}/>{t('Next page')}</Button></div>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button><Button title={t('Assign speaker')} className="primary" disabled={!selected.size} onClick={()=>{
   try{onApply({type:'captionSpeakers',captionIds:[...selected],speaker});onClose();}catch(e){setError(String(e));}
  }}><ActionIcon action={'Assign speaker'}/>{t('Assign speaker')}</Button></div>
 </section></DialogBackdrop>;
}
