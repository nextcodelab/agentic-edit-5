import { Button, Input, Select, TextArea } from '../../components/ui';
import {useEffect,useState,type FormEvent} from 'react';
import {ActionIcon} from '../../components/ActionIcon';
import type {Action} from '../../shared/types';
import {defaultDesign,fitDesignFades,validateDesign,type MotionGraphic} from '../../core/motion-graphics.mjs';
import {GraphicDesignEditor} from './GraphicDesignEditor';
import './motion-graphics-inspector.css';

type Tab='content'|'style'|'position'|'animation';
export function MotionGraphicsEditor({graphic,frame,total,fps,initialText='',onApply,onClose,t}:{graphic?:MotionGraphic;frame:number;total:number;fps:number;initialText?:string;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [tab,setTab]=useState<Tab>('content');
 const [template,setTemplate]=useState<MotionGraphic['template']>(graphic?.template??'title');
 const [text,setText]=useState(graphic?.text??initialText);
 const [color,setColor]=useState(graphic?.color??'#18243a'),[accent,setAccent]=useState(graphic?.accent??'#54d9bc');
 const [opacity,setOpacity]=useState(graphic?.opacity??0.9);
 const [start,setStart]=useState(graphic?.startFrame??Math.min(frame,Math.max(0,total-1)));
 const [frames,setFrames]=useState(graphic?.frames??Math.max(1,Math.min(3*fps,total-frame)));
 const [design,setDesign]=useState(()=>graphic?.design??fitDesignFades(defaultDesign(fps),Math.max(1,Math.min(3*fps,total-frame))));
 const [error,setError]=useState('');
 useEffect(()=>{if(!graphic)return;setTemplate(graphic.template);setText(graphic.text);setColor(graphic.color);setAccent(graphic.accent);setOpacity(graphic.opacity);setStart(graphic.startFrame);setFrames(graphic.frames);if(graphic.design)setDesign(graphic.design);},[graphic?.id,graphic?.design,graphic?.text,graphic?.color,graphic?.accent,graphic?.opacity,graphic?.startFrame,graphic?.frames]);
 const run=(a:Action,close=false)=>{try{onApply(a);if(close)onClose();}catch(e){setError(String(e));}};
 const save=(e:FormEvent)=>{e.preventDefault();if((template!=='custom'&&!text.trim())||start<0||frames<1||start+frames>total){setError(t('Check graphic timing and text.'));return;}
  if(template==='custom'){try{validateDesign(design,frames);}catch(e){setError(String(e));return;}}
  const values={template,text,color,accent,opacity,startFrame:start,frames,...(template==='custom'?{design}:{})};
  run(graphic?{type:'updateGraphic',layerId:graphic.id,graphic:values}:{type:'graphic',graphic:values});
 };
 return <section className="motion-graphics-inspector" aria-label={t('Motion graphics')}>
  <header><strong>{graphic?t('Text properties'):t('Add text')}</strong><Button type="button" title={t('Close')} aria-label={t('Close')} onClick={onClose}><ActionIcon action="Close"/></Button></header>
  <div className="caption-tabs graphic-tabs" role="tablist" aria-label={t('Text properties')}>
   {(['content','style','position','animation'] as const).map((value,i)=><Button key={value} type="button" role="tab" aria-selected={tab===value} tabIndex={tab===value?0:-1} title={t(value==='content'?'Content':value==='style'?'Style':value==='position'?'Position':'Animation')} onClick={()=>setTab(value)} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:3))%4;setTab((['content','style','position','animation'] as const)[next]);}}}><ActionIcon action={value==='content'?'Text':value==='style'?'Visual looks':value==='position'?'Move playhead here':'Animation'}/>{t(value==='content'?'Content':value==='style'?'Style':value==='position'?'Position':'Animation')}</Button>)}
  </div>
  <form onSubmit={save}>
   {tab==='content'&&<div className="caption-fields" role="tabpanel">
    <label>{t('Template')}<Select value={template} onChange={e=>setTemplate(e.target.value as MotionGraphic['template'])}><option value="title">{t('Title')}</option><option value="lowerThird">{t('Lower third')}</option><option value="progress">{t('Progress')}</option><option value="custom">{t('Custom design')}</option></Select></label>
    <label>{t('Text')}<TextArea value={text} required={template!=='custom'} maxLength={160} onChange={e=>setText(e.target.value)}/></label>
   </div>}
   {tab==='style'&&<div className="caption-fields" role="tabpanel">
    <label>{t('Background color')}<Input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label><label>{t('Accent color')}<Input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label><label>{t('Opacity')}<Input type="number" min={0} max={1} step={0.01} value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
   </div>}
   {tab==='position'&&<div role="tabpanel" className="graphic-position-panel">{template==='custom'?<GraphicDesignEditor design={design} frames={frames} onChange={setDesign} t={t}/>:<p className="muted">{t('Drag the graphic in the preview to position it. Use its corner handles to resize.')}</p>}</div>}
   {tab==='animation'&&<div className="caption-fields" role="tabpanel">
    <label>{t('Start frame')}<Input type="number" min={0} max={Math.max(0,total-1)} value={start} onChange={e=>setStart(Number(e.target.value))}/></label>
    <label>{t('Duration (frames)')}<Input type="number" min={1} max={Math.max(1,total-start)} value={frames} onChange={e=>{const n=Number(e.target.value);setFrames(n);if(n>=1)setDesign(d=>fitDesignFades(d,n));}}/></label>
    {template==='custom'&&<><label>{t('Fade in (frames)')}<Input type="number" min={0} max={frames} value={design.fadeIn} onChange={e=>setDesign(d=>fitDesignFades({...d,fadeIn:Number(e.target.value)},frames))}/></label><label>{t('Fade out (frames)')}<Input type="number" min={0} max={frames} value={design.fadeOut} onChange={e=>setDesign(d=>fitDesignFades({...d,fadeOut:Number(e.target.value)},frames))}/></label></>}
    {template!=='custom'&&<p className="muted">{t('The graphic fades in and out over a quarter second.')}</p>}
   </div>}
   {error&&<p role="alert">{error}</p>}
   <div className="graphic-actions"><Button type="button" title={t('Cancel')} onClick={onClose}><ActionIcon action="Cancel"/>{t('Cancel')}</Button>{graphic&&<Button type="button" title={t('Remove')} onClick={()=>run({type:'removeGraphic',layerId:graphic.id},true)}><ActionIcon action="Remove"/>{t('Remove')}</Button>}<Button title={t('Apply')} className="primary" disabled={!total}><ActionIcon action="Apply"/>{t('Apply')}</Button></div>
  </form>
 </section>;
}
