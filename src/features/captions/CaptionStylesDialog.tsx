import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Project} from '../../shared/types';
import {captionStyles,captionStyleFor} from '../../core/caption-styles.mjs';
import {CaptionPreview} from './CaptionPreview';

export function CaptionStylesDialog({project,onApply,onClose,onSeek,t}:{project:Project;onApply:(a:Action)=>void;onClose:()=>void;onSeek:(frame:number)=>void;t:(s:string)=>string}){
 const captions=[...(project.captions??[])].sort((a,b)=>a.startFrame-b.startFrame);
 const [selected,setSelected]=useState(()=>new Set(captions.map(c=>c.id)));
 const [style,setStyle]=useState('subtitles'),[page,setPage]=useState(0),[error,setError]=useState('');
 const size=40;
 const toggle=(id:string)=>setSelected(prev=>{const next=new Set(prev);next.has(id)?next.delete(id):next.add(id);return next;});
 const example=captions.find(c=>selected.has(c.id))??captions[0];
 return <DialogBackdrop onDismiss={onClose}><section className="tool-dialog caption-translation" role="dialog" aria-modal="true" aria-label={t('Caption styles')}>
  <h2>{t('Caption styles')}</h2>
  <label>{t('Style')}<Select value={style} onChange={e=>setStyle(e.target.value)}>
   {captionStyles.map(p=><option key={p.id} value={p.id}>{t(p.name)}</option>)}
  </Select></label>
  {example&&<section style={{position:'relative',aspectRatio:project.width+'/'+project.height,background:'#242424',containerType:'inline-size',overflow:'hidden'}}>
   <CaptionPreview caption={{...example,startFrame:0,style:captionStyleFor(style,example.frames)}} frame={Math.floor(example.frames/2)}/>
  </section>}
  <div><Button title={t('Select all')} onClick={()=>setSelected(new Set(captions.map(c=>c.id)))}><ActionIcon action={'Select all'}/>{t('Select all')}</Button>
   <Button title={t('Clear selection')} onClick={()=>setSelected(new Set())}><ActionIcon action={'Clear selection'}/>{t('Clear selection')}</Button></div>
  <div className="translation-list">{captions.slice(page*size,(page+1)*size).map(c=><div key={c.id}>
   <Input type="checkbox" aria-label={c.text} checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/>
   <Button title={t('Move playhead here')} onClick={()=>onSeek(c.startFrame)}><ActionIcon action="Move playhead here"/>{(c.startFrame/project.fps).toFixed(2)}s</Button><span>{c.text}</span>
  </div>)}</div>
  <div><Button title={t('Previous page')} disabled={!page} onClick={()=>setPage(p=>p-1)}><ActionIcon action={'Previous page'}/>{t('Previous page')}</Button>
   <Button title={t('Next page')} disabled={(page+1)*size>=captions.length} onClick={()=>setPage(p=>p+1)}><ActionIcon action={'Next page'}/>{t('Next page')}</Button></div>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Close')} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button><Button title={t('Apply')} className="primary" disabled={!selected.size} onClick={()=>{
   try{onApply({type:'captionStyles',captionIds:[...selected],captionStyleId:style});onClose();}catch(e){setError(String(e));}
  }}><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </section></DialogBackdrop>;
}
