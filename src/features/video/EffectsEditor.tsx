import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import type {Clip,ClipEffects} from '../../shared/types';
export const neutralEffects:ClipEffects={zoomStart:1,zoomEnd:1,brightness:1,contrast:1,saturation:1,fadeIn:0,fadeOut:0};
export function EffectsEditor({clip,onApply,t}:{clip:Clip;onApply:(e:ClipEffects)=>void;t:(s:string)=>string}){
 const v=clip.effects??neutralEffects;
 const fields=[
  ['zoomStart','Start zoom',1,4,0.05],['zoomEnd','End zoom',1,4,0.05],
  ['brightness','Brightness',0,2,0.05],['contrast','Contrast',0,2,0.05],['saturation','Saturation',0,3,0.05],
  ['fadeIn','Fade in (frames)',0,clip.frames,1],['fadeOut','Fade out (frames)',0,clip.frames,1]
 ] as const;
 return <form className="effects-form" key={clip.id+JSON.stringify(v)} onSubmit={e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const next={...v};for(const [key] of fields)next[key]=Number(f.get(key));onApply(next);
 }}>
  <h2>{t('Clip effects')}</h2>
  {fields.map(([key,label,min,max,step])=><label className="effect-field" key={key}><span>{t(label)}</span>
   <Input type="number" name={key} min={min} max={max} step={step} defaultValue={v[key]} required/>
  </label>)}
  <Button title={t('Apply effects')} className="primary"><ActionIcon action={'Apply effects'}/>{t('Apply effects')}</Button>
 </form>;
}
