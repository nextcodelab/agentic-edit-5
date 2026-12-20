import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Clip} from '../../shared/types';
import type {GainKey} from '../../core/audio-envelope.mjs';
import {GainAutomationEditor} from './GainAutomationEditor';
export function ClipAudioEditor({clip,localFrame,onApply,t}:{clip:Clip;localFrame:number;onApply:(a:Action)=>void;t:(s:string)=>string}){
 const [volume,setVolume]=useState(clip.volume??1),[keys,setKeys]=useState<GainKey[]>(clip.gainKeys??[]),[error,setError]=useState('');
 return <details className="effects-panel"><summary>{t('Audio')}</summary>
  <form onSubmit={e=>{e.preventDefault();try{onApply({type:'clipAudio',clipId:clip.id,volume,gainKeys:keys});setError('');}catch(err){setError(String(err));}}}>
   <label>{t('Volume')}<Input type="number" min={0} max={1} step={.01} required value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label>
   <GainAutomationEditor keys={keys} frames={clip.frames} localFrame={localFrame} onChange={setKeys} t={t} maxGain={1}/>
   {error&&<p role="alert">{error}</p>}<Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button>
  </form>
 </details>;
}
