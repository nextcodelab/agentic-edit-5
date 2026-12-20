import { Button, Input, Select } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {VisualLook,VisualLookType} from '../../core/visual-looks.mjs';
export type {VisualLook,VisualLookType} from '../../core/visual-looks.mjs';
const looks:readonly VisualLookType[]=['grayscale','sepia','invert','warm','cool','vignette','pixelate','blur','posterize','duotone','grain','mirror','fisheye','kaleidoscope','rgbSplit','custom'];
const names:Record<VisualLookType,string>={grayscale:'Grayscale',sepia:'Sepia',invert:'Invert',warm:'Warm',cool:'Cool',vignette:'Vignette',pixelate:'Pixelate',blur:'Blur',posterize:'Posterize',duotone:'Duotone',grain:'Film grain',mirror:'Mirror',fisheye:'Fisheye',kaleidoscope:'Kaleidoscope',rgbSplit:'RGB split',custom:'Custom pixel effect'};
/** Controlled ordered look stack. Effects are applied in the displayed order. */
export function VisualLookControl({value,onChange,t}:{value:VisualLook[];onChange:(v:VisualLook[])=>void;t:(s:string)=>string}){
 const [chosen,setChosen]=useState<VisualLookType>('grayscale');
 const update=(i:number,amount:number)=>onChange(value.map((v,j)=>i===j?{...v,amount}:v));
 const move=(i:number,delta:number)=>{const next=[...value],j=i+delta;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];onChange(next);};
 return <fieldset style={{display:'flex',flexDirection:'column',gap:6,minWidth:0,border:'1px solid var(--line)',borderRadius:4}}>
  <legend>{t('Visual looks')}</legend>
  <label>{t('Look')}<Select value={chosen} onChange={e=>setChosen(e.target.value as VisualLookType)}>
   {looks.map(l=><option key={l} value={l}>{t(names[l])}</option>)}
  </Select></label>
  <Button title={t('Add look')} type="button" disabled={value.length>=12} onClick={()=>onChange([...value,{type:chosen,amount:0.5,...(chosen==='custom'?{shader:{r:'r',g:'g',b:'b'}}:{})}])}><ActionIcon action={'Add look'}/>{t('Add look')}</Button>
  {value.map((v,i)=><div key={i} style={{display:'flex',flexDirection:'column',gap:3,borderTop:'1px solid var(--line)',paddingTop:5}}>
   <strong>{t(names[v.type])}</strong>
   {v.type==='custom'&&<>{(['r','g','b'] as const).map(c=><label key={c}>{t(c==='r'?'Red expression':c==='g'?'Green expression':'Blue expression')}
    <Input value={v.shader?.[c]??c} maxLength={256} onChange={e=>onChange(value.map((p,j)=>i===j?{...p,shader:{r:p.shader?.r??'r',g:p.shader?.g??'g',b:p.shader?.b??'b',[c]:e.target.value}}:p))}/></label>)}
    <small>{t('Pixel expression help')} <code>r g b x y t pi</code></small>
    <small><code>sin cos abs sqrt floor fract min max pow mod clamp mix sampleR sampleG sampleB</code></small>
    <Button title={t('Channel rotation')} type="button" onClick={()=>onChange(value.map((p,j)=>i===j?{...p,shader:{r:'b',g:'r',b:'g'}}:p))}><ActionIcon action={'Channel rotation'}/>{t('Channel rotation')}</Button>
   </>}
   {v.type==='duotone'&&<><label>{t('Shadow color')}<Input type="color" value={v.low??'#14243d'} onChange={e=>onChange(value.map((p,j)=>i===j?{...p,low:e.target.value}:p))}/></label>
    <label>{t('Highlight color')}<Input type="color" value={v.high??'#ffcf85'} onChange={e=>onChange(value.map((p,j)=>i===j?{...p,high:e.target.value}:p))}/></label></>}
   <label>{t('Amount')} <span style={{display:'flex',alignItems:'center',gap:5}}>
    <Input type="range" min={0} max={1} step={0.01} value={v.amount} onChange={e=>update(i,Number(e.target.value))}/>
    <output>{Math.round(v.amount*100)}%</output></span></label>
   <div style={{display:'flex',gap:4}}>
    <Button title={t('Move up')} type="button" disabled={!i} aria-label={t('Move up')} onClick={()=>move(i,-1)}><ActionIcon action={'Move up'}/></Button>
    <Button title={t('Move down')} type="button" disabled={i===value.length-1} aria-label={t('Move down')} onClick={()=>move(i,1)}><ActionIcon action={'Move down'}/></Button>
    <Button title={t('Remove')} type="button" onClick={()=>onChange(value.filter((_,j)=>i!==j))}><ActionIcon action={'Remove'}/>{t('Remove')}</Button>
   </div>
  </div>)}
 </fieldset>;
}
