import { Button, Input, Select } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {validateDesign,fitDesignFades,type GraphicDesign,type GraphicElement} from '../../core/motion-graphics.mjs';
export function GraphicDesignEditor({design,frames,onChange,t}:{design:GraphicDesign;frames:number;onChange:(d:GraphicDesign)=>void;t:(s:string)=>string}){
 const [error,setError]=useState('');
 const change=(i:number,patch:Partial<GraphicElement>)=>onChange({...design,elements:design.elements.map((e,j)=>i===j?{...e,...patch}:e)});
 const add=(type:'rect'|'text')=>onChange({...design,elements:[...design.elements,type==='rect'
  ?{type,x:.1,y:.7,width:.7,height:.12,color:'background'}
  :{type,x:.12,y:.7,width:.65,height:.12,color:'text',text:'{text}',fontSize:.038,align:'left'}]});
 const move=(i:number,delta:number)=>{const elements=[...design.elements],j=i+delta;if(j<0||j>=elements.length)return;[elements[i],elements[j]]=[elements[j],elements[i]];onChange({...design,elements});};
 const run=async(fn:()=>Promise<void>)=>{setError('');try{await fn();}catch(e){setError(String(e));}};
 return <fieldset className="graphic-design-editor"><legend>{t('Graphic design')}</legend>
  <div><Button title={t('Import design')} type="button" onClick={()=>void run(async()=>{const d=await window.studio.openGraphicDesign();if(d)onChange(fitDesignFades(d,frames));})}><ActionIcon action={'Import design'}/>{t('Import design')}</Button>
   <Button title={t('Export design')} type="button" onClick={()=>void run(async()=>{validateDesign(fitDesignFades(design,frames),frames);await window.studio.saveGraphicDesign(fitDesignFades(design,frames));})}><ActionIcon action={'Export design'}/>{t('Export design')}</Button></div>
  {(['fadeIn','fadeOut'] as const).map(k=><label key={k}>{t(k==='fadeIn'?'Fade in (frames)':'Fade out (frames)')}
   <Input type="number" min={0} max={frames} step={1} value={design[k]} onChange={e=>onChange({...design,[k]:Number(e.target.value)})}/></label>)}
  <div><Button title={t('Add rectangle')} type="button" disabled={design.elements.length>=16} onClick={()=>add('rect')}><ActionIcon action={'Add rectangle'}/>{t('Add rectangle')}</Button>
   <Button title={t('Add text element')} type="button" disabled={design.elements.length>=16} onClick={()=>add('text')}><ActionIcon action={'Add text element'}/>{t('Add text element')}</Button></div>
  {design.elements.map((e,i)=><fieldset key={i}><legend>{t(e.type==='rect'?'Rectangle':'Text')} {i+1}</legend>
   {(['x','y','width','height'] as const).map(k=><label key={k}>{t(({x:'Horizontal position',y:'Vertical position',width:'Width',height:'Height'})[k])}
    <Input type="number" min={0} max={1} step={.001} value={e[k]} onChange={v=>change(i,{[k]:Number(v.target.value)})}/></label>)}
   <label>{t('Color')}<Select value={['background','accent','text'].includes(e.color)?e.color:'custom'} onChange={v=>change(i,{color:v.target.value==='custom'?'#ffffff':v.target.value})}>
    <option value="background">{t('Background color')}</option><option value="accent">{t('Accent color')}</option><option value="text">{t('Text color')}</option><option value="custom">{t('Custom color')}</option>
   </Select></label>
   {e.color.startsWith('#')&&<Input aria-label={t('Custom color')} type="color" value={e.color} onChange={v=>change(i,{color:v.target.value})}/>}
   {e.type==='text'&&<><label>{t('Text')}<Input maxLength={160} value={e.text??''} onChange={v=>change(i,{text:v.target.value})}/></label>
    <label>{t('Font size')}<Input type="number" min={.005} max={.2} step={.001} value={e.fontSize??.038} onChange={v=>change(i,{fontSize:Number(v.target.value)})}/></label>
    <label>{t('Alignment')}<Select value={e.align??'left'} onChange={v=>change(i,{align:v.target.value as GraphicElement['align']})}>
     <option value="left">{t('Left')}</option><option value="center">{t('Center')}</option><option value="right">{t('Right')}</option>
    </Select></label></>}
   <div><Button title={t('Move up')} type="button" disabled={!i} aria-label={t('Move up')} onClick={()=>move(i,-1)}><ActionIcon action={'Move up'}/></Button>
    <Button title={t('Move down')} type="button" disabled={i===design.elements.length-1} aria-label={t('Move down')} onClick={()=>move(i,1)}><ActionIcon action={'Move down'}/></Button>
    <Button title={t('Remove')} type="button" disabled={design.elements.length===1} onClick={()=>onChange({...design,elements:design.elements.filter((_,j)=>i!==j)})}><ActionIcon action={'Remove'}/>{t('Remove')}</Button></div>
  </fieldset>)}
  <small>{t('Use {text} to insert the graphic text.')}</small>{error&&<p role="alert">{error}</p>}
 </fieldset>;
}
