import { Button, Input, Select } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {transitionTypes,type ClipTransition} from '../../core/transitions.mjs';
const labels:Record<ClipTransition['type'],string>={fade:'Fade',crossfade:'Crossfade',wipeleft:'Wipe left',wiperight:'Wipe right',
 wipeup:'Wipe up',wipedown:'Wipe down',slideleft:'Slide left',slideright:'Slide right',slideup:'Slide up',slidedown:'Slide down',
 fadeblack:'Dip to black',fadewhite:'Dip to white',circleopen:'Circle open'};
export function TransitionEditor({transition,frames,fps,onApply,t}:{transition?:ClipTransition;frames:number;fps:number;onApply:(t:ClipTransition|undefined)=>void;t:(s:string)=>string}){
 const [type,setType]=useState<ClipTransition['type']|'none'>(transition?.type??'none');
 const [duration,setDuration]=useState(transition?.frames??Math.max(1,Math.min(frames,Math.round(fps/2))));
 const [error,setError]=useState('');
 return <form className="tool-dialog" onSubmit={e=>{e.preventDefault();try{
  onApply(type==='none'?undefined:{type,frames:duration});setError('');
 }catch(err){setError(String(err));}}}>
  <h3>{t('Transition')}</h3>
  <label>{t('Type')}<Select value={type} onChange={e=>setType(e.target.value as typeof type)}>
   <option value="none">{t('None')}</option>{transitionTypes.map(v=><option key={v} value={v}>{t(labels[v])}</option>)}
  </Select></label>
  {type!=='none'&&<label>{t('Duration (frames)')}<Input type="number" min={1} max={frames} step={1} required value={duration} onChange={e=>setDuration(Number(e.target.value))}/></label>}
  {error&&<p role="alert">{error}</p>}
  <Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button>
 </form>;
}
