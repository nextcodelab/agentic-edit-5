import { Button, Input, Select } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {sampleTransform,type Transform,type TransformKeyframe,type TransformEasing} from '../../core/transform-keyframes.mjs';

interface Props {
 base:Transform;
 keys:TransformKeyframe[];
 localFrame:number;
 frames:number;
 onChange:(keys:TransformKeyframe[])=>void;
 t:(key:string)=>string;
}
const easings:TransformEasing[]=['linear','easeIn','easeOut','easeInOut'];
const names:Record<TransformEasing,string>={linear:'Linear',easeIn:'Ease in',easeOut:'Ease out',easeInOut:'Ease in and out'};
export function TransformKeyframeEditor({base,keys,localFrame,frames,onChange,t}:Props){
 const [selected,setSelected]=useState<number|null>(null);
 const sorted=[...keys].sort((a,b)=>a.frame-b.frame);
 const key=sorted.find(k=>k.frame===selected);
 const current=Math.max(0,Math.min(Math.max(0,frames-1),Math.round(localFrame)));
 const existing=sorted.some(k=>k.frame===current);
 const add=()=>{
  if(existing){setSelected(current);return;}
  const value=sampleTransform(base,keys,current);
  onChange([...keys,{frame:current,...value,easing:'linear' as const}].sort((a,b)=>a.frame-b.frame));setSelected(current);
 };
 const patch=(change:Partial<TransformKeyframe>)=>{
  if(!key)return;
  if(change.frame!==undefined&&(!Number.isInteger(change.frame)||change.frame<0||change.frame>=frames||
   sorted.some(k=>k!==key&&k.frame===change.frame)))return;
  onChange(keys.map(k=>k.frame===key.frame?{...k,...change}:k).sort((a,b)=>a.frame-b.frame));
  if(change.frame!==undefined)setSelected(change.frame);
 };
 return <fieldset style={{display:'flex',flexDirection:'column',gap:6,minWidth:0,border:'1px solid var(--line)',borderRadius:4}}>
  <legend>{t('Transform keyframes')}</legend>
  <Button title={t(existing?'Select keyframe at playhead':'Add keyframe at playhead')} type="button" disabled={frames<1} onClick={add}><ActionIcon action={existing?'Select keyframe at playhead':'Add keyframe at playhead'}/>{t(existing?'Select keyframe at playhead':'Add keyframe at playhead')}</Button>
  <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>
   {sorted.map(k=><Button key={k.frame} type="button" title={t('Keyframe frame')+' '+k.frame} className={selected===k.frame?'primary':''} aria-pressed={selected===k.frame}
    onClick={()=>setSelected(k.frame)}><ActionIcon action="Marker"/>{k.frame}</Button>)}
  </div>
  {key&&<>
   <label>{t('Keyframe frame')}<Input type="number" min={0} max={frames-1} step={1} value={key.frame}
    onChange={e=>patch({frame:Number(e.target.value)})}/></label>
   {([
    ['x','Horizontal position',0,1,0.01],['y','Vertical position',0,1,0.01],
    ['scale','Scale',0.05,4,0.01],['opacity','Opacity',0,1,0.01]
   ] as const).map(([prop,label,min,max,step])=><label key={prop}>{t(label)}
    <Input type="number" min={min} max={max} step={step} value={key[prop]??sampleTransform(base,keys,key.frame)[prop]}
     onChange={e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>=min&&v<=max)patch({[prop]:v});}}/>
   </label>)}
   <label>{t('Easing')}<Select value={key.easing??'linear'} onChange={e=>patch({easing:e.target.value as TransformEasing})}>
    {easings.map(v=><option key={v} value={v}>{t(names[v])}</option>)}
   </Select></label>
   <Button title={t('Remove keyframe')} type="button" onClick={()=>{onChange(keys.filter(k=>k.frame!==key.frame));setSelected(null);}}><ActionIcon action={'Remove keyframe'}/>{t('Remove keyframe')}</Button>
  </>}
 </fieldset>;
}
