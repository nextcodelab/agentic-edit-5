import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {VisualEffects} from '../../shared/types';
const defaultKey={color:'#00ff00',similarity:0.15,blend:0.05};

/** Controlled settings for a video layer's chroma key and local 3D LUT. */
export function VisualEffectsControl({value,onChange,t}:{value?:VisualEffects;onChange:(next:VisualEffects)=>void;t:(key:string)=>string}){
 const [error,setError]=useState('');
 const effects=value??{};
 const patchKey=(patch:Partial<typeof defaultKey>)=>onChange({...effects,chroma:{...(effects.chroma??defaultKey),...patch}});
 const choose=async()=>{
  try{
   setError('');
   const path=await window.studio.chooseLut();
   if(path)onChange({...effects,lut:path});
  }catch(e){setError(String(e));}
 };
 return <fieldset style={{display:'flex',flexDirection:'column',gap:6,minWidth:0,border:'1px solid var(--line)',borderRadius:4}}>
  <legend>{t('Visual effects')}</legend>
  <label style={{flexDirection:'row',alignItems:'center'}}><Input type="checkbox" style={{width:16,minHeight:0}} checked={!!effects.chroma}
   onChange={e=>onChange({...effects,chroma:e.target.checked?{...defaultKey}:undefined})}/>{t('Chroma key')}</label>
  {effects.chroma&&<>
   <label>{t('Key color')}<Input type="color" value={effects.chroma.color} onChange={e=>patchKey({color:e.target.value})}/></label>
   {(['similarity','blend'] as const).map(k=><label key={k}>{t(k==='similarity'?'Similarity':'Blend')}
    <span style={{display:'flex',alignItems:'center',gap:6}}><Input type="range" min={k==='similarity'?0.01:0} max={1} step={0.01}
     value={effects.chroma![k]} onChange={e=>patchKey({[k]:Number(e.target.value)})}/>
     <output>{effects.chroma![k].toFixed(2)}</output></span>
   </label>)}
  </>}
  <label>{t('3D LUT')}<span title={effects.lut} style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
   {effects.lut?.split(/[\\/]/).at(-1)??t('No LUT selected')}
  </span></label>
  <div style={{display:'flex',gap:5}}>
   <Button title={t('Choose LUT')} type="button" onClick={()=>void choose()}><ActionIcon action={'Choose LUT'}/>{t('Choose LUT')}</Button>
   <Button title={t('Clear LUT')} type="button" disabled={!effects.lut} onClick={()=>onChange({...effects,lut:undefined})}><ActionIcon action={'Clear LUT'}/>{t('Clear LUT')}</Button>
  </div>
  {error&&<p role="alert">{error}</p>}
 </fieldset>;
}
