import { Button, Input, TextArea } from '../../components/ui';
import {useState} from 'react';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import type {Action} from '../../shared/types';

export function CaptionCreateDialog({frame,total,fps,onApply,onClose,t}:{frame:number;total:number;fps:number;onApply:(action:Action)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [text,setText]=useState(''),[frames,setFrames]=useState(Math.max(1,Math.min(fps*3,total-frame))),[error,setError]=useState('');
 return <DialogBackdrop onDismiss={onClose}><form className="tool-dialog caption-create-dialog" role="dialog" aria-modal="true" aria-label={t('Caption')} onSubmit={e=>{
  e.preventDefault();try{if(!text.trim()||frames<1||frame+frames>total)throw Error(t('Check text and timing.'));onApply({type:'caption',text:text.trim(),startFrame:frame,frames});onClose();}catch(reason){setError(String(reason));}
 }}>
  <h2>{t('Caption')}</h2><label>{t('Text')}<TextArea autoFocus maxLength={240} value={text} required onChange={e=>setText(e.target.value)}/></label>
  <label>{t('Duration (frames)')}<Input type="number" min={1} max={Math.max(1,total-frame)} value={frames} onChange={e=>setFrames(Number(e.target.value))}/></label>
  {error&&<p role="alert">{error}</p>}<div><Button type="button" title={t('Cancel')} onClick={onClose}><ActionIcon action="Cancel"/>{t('Cancel')}</Button><Button className="primary" disabled={!total}><ActionIcon action="Add caption"/>{t('Add caption')}</Button></div>
 </form></DialogBackdrop>;
}
