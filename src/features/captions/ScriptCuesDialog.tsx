import { Button, Input, TextArea } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {createScriptCues,scriptCueBatch,type ScriptCue} from '../../core/script-cues.mjs';
import type {Action} from '../../shared/types';
export function ScriptCuesDialog({total,fps,startFrame,onApply,onClose,t}:{total:number;fps:number;startFrame:number;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [text,setText]=useState(''),[start,setStart]=useState(Math.min(startFrame,Math.max(0,total-1)));
 const [end,setEnd]=useState(total),[split,setSplit]=useState(true),[maxChars,setMaxChars]=useState(42);
 const [cues,setCues]=useState<ScriptCue[]>([]),[error,setError]=useState('');
 const clear=()=>{setCues([]);setError('');};
 const preview=()=>{try{
  if(end>total||start<0||end<=start)throw Error('Invalid caption range');
  const next=createScriptCues(text,{startFrame:start,frames:end-start,maxChars,splitLines:split});
  if(!next.length)throw Error('Enter a script');setCues(next);setError('');
 }catch(e){setError(String(e));setCues([]);}};
 const update=(i:number,patch:Partial<ScriptCue>)=>setCues(old=>old.map((c,j)=>j===i?{...c,...patch}:c));
 return <DialogBackdrop onDismiss={onClose}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Script to captions')} style={{maxHeight:'85vh',overflow:'auto'}}>
  <h2>{t('Script to captions')}</h2>
  <label>{t('Script')}<TextArea value={text} onChange={e=>{setText(e.target.value);clear();}} maxLength={100000}/></label>
  <label>{t('Start frame')}<Input type="number" min={0} max={Math.max(0,total-1)} value={start} onChange={e=>{setStart(Number(e.target.value));clear();}}/></label>
  <label>{t('End frame')}<Input type="number" min={1} max={total} value={end} onChange={e=>{setEnd(Number(e.target.value));clear();}}/></label>
  <label>{t('Maximum characters')}<Input type="number" min={10} max={240} value={maxChars} onChange={e=>{setMaxChars(Number(e.target.value));clear();}}/></label>
  <label><span><Input type="checkbox" checked={split} onChange={e=>{setSplit(e.target.checked);clear();}}/> {t('Respect line breaks')}</span></label>
  <Button title={t('Preview captions')} onClick={preview} disabled={!text.trim()||!total}><ActionIcon action={'Preview captions'}/>{t('Preview captions')}</Button>
  {cues.map((c,i)=><label key={i}>{(c.startFrame/fps).toFixed(2)}s · {(c.frames/fps).toFixed(2)}s
   <Input value={c.text} maxLength={240} onChange={e=>update(i,{text:e.target.value})}/></label>)}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Add captions')} className="primary" disabled={!cues.length} onClick={()=>{
   try{onApply(scriptCueBatch(cues));onClose();}catch(e){setError(String(e));}
  }}><ActionIcon action={'Add captions'}/>{t('Add captions')}</Button></div>
 </section></DialogBackdrop>;
}
