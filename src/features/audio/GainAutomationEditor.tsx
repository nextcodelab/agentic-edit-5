import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import type {GainKey} from '../../core/audio-envelope.mjs';
import {sampleGain} from '../../core/audio-envelope.mjs';
export function GainAutomationEditor({keys,frames,localFrame,onChange,t,maxGain=2}:{keys:GainKey[];frames:number;localFrame:number;onChange:(keys:GainKey[])=>void;t:(s:string)=>string;maxGain?:number}){
 const at=Math.max(0,Math.min(frames-1,Math.round(localFrame)));
 const add=()=>{
  const next=keys.filter(k=>k.frame!==at);next.push({frame:at,gain:sampleGain(keys,at)});
  onChange(next.sort((a,b)=>a.frame-b.frame));
 };
 const fade=(mode:'in'|'out'|'both')=>{
  const last=frames-1;if(!last)return;
  const span=Math.max(1,Math.floor(last/3));
  const points=mode==='in'?[{frame:0,gain:0},{frame:span,gain:1}]:
   mode==='out'?[{frame:0,gain:1},{frame:last-span,gain:1},{frame:last,gain:0}]:
   [{frame:0,gain:0},{frame:span,gain:1},{frame:last-span,gain:1},{frame:last,gain:0}];
  onChange([...new Map(points.map(k=>[k.frame,k])).values()]);
 };
 return <fieldset className="gain-automation"><legend>{t('Gain automation')}</legend>
  <div><Button title={t('Add gain key at playhead')} type="button" onClick={add} disabled={keys.length>=256}><ActionIcon action={'Add gain key at playhead'}/>{t('Add gain key at playhead')}</Button></div>
  <div><Button title={t('Fade in')} type="button" onClick={()=>fade('in')}><ActionIcon action={'Fade in'}/>{t('Fade in')}</Button> <Button title={t('Fade out')} type="button" onClick={()=>fade('out')}><ActionIcon action={'Fade out'}/>{t('Fade out')}</Button> <Button title={t('Both fades')} type="button" onClick={()=>fade('both')}><ActionIcon action={'Both fades'}/>{t('Both fades')}</Button></div>
  {keys.map((k,i)=><div key={i} className="gain-key">
   <label>{t('Keyframe frame')}<Input type="number" min={0} max={frames-1} step={1} required value={k.frame} onChange={e=>onChange(keys.map((p,j)=>i===j?{...p,frame:Number(e.target.value)}:p))}/></label>
   <label>{t('Gain multiplier')}<Input type="number" min={0} max={maxGain} step={0.01} required value={k.gain} onChange={e=>onChange(keys.map((p,j)=>i===j?{...p,gain:Number(e.target.value)}:p))}/></label>
   <Button title={t('Remove')} type="button" onClick={()=>onChange(keys.filter((_,j)=>i!==j))}><ActionIcon action={'Remove'}/>{t('Remove')}</Button>
  </div>)}
  {!!keys.length&&<Button title={t('Clear gain keys')} type="button" onClick={()=>onChange([])}><ActionIcon action={'Clear gain keys'}/>{t('Clear gain keys')}</Button>}
 </fieldset>;
}
