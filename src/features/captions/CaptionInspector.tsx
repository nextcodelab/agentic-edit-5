import { Button, Input, Select, TextArea } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useState} from 'react';
import rise from '../../../templates/animation/captions/rise.json';
import type {Action,Caption,CaptionStyle} from '../../shared/types';
import './caption-inspector.css';

export type CaptionTextStyle = CaptionStyle;
const defaults:CaptionTextStyle={fontSize:0.045,color:'#ffffff',outline:'#000000',x:0.5,y:0.5,align:'center',fadeIn:0,fadeOut:0};

export function CaptionInspector({caption,fps,onApply,onPreviewChange,onClose,t}:{caption:Caption;fps:number;onApply:(action:Action)=>void;onPreviewChange?:(style:CaptionTextStyle,text?:string,speaker?:string)=>void;onClose?:()=>void;t:(s:string)=>string}){
 const savedStyle=(caption as Caption & {style?:CaptionTextStyle}).style;
 const [tab,setTab]=useState<'content'|'style'|'position'|'animation'>('content');
 const [text,setText]=useState(caption.text);
 const [speaker,setSpeaker]=useState(caption.speaker??'');
 const [style,setStyle]=useState<CaptionTextStyle>(()=>({...defaults,...(caption as Caption & {style?:CaptionTextStyle}).style}));
 const [error,setError]=useState('');
 useEffect(()=>{
  setText(caption.text);setSpeaker(caption.speaker??'');setStyle({...defaults,...savedStyle});setError('');
 },[caption.id,caption.text,caption.speaker,savedStyle]);
 const patch=(change:Partial<CaptionTextStyle>)=>{
  const next={...style,...change};
  setStyle(next);
  onPreviewChange?.(next,text,speaker);
 };
 const apply=()=>{
  try{
   if(!text.trim()||style.fontSize<0.02||style.fontSize>0.15||style.x<0||style.x>1||style.y<0||style.y>1||
    !Number.isInteger(style.fadeIn)||!Number.isInteger(style.fadeOut)||style.fadeIn<0||style.fadeOut<0||
    style.fadeIn+style.fadeOut>caption.frames)throw Error(t('Check text and fade durations.'));
   onApply({type:'updateLayer',layerId:caption.id,text,style,speaker} as Action);
   onPreviewChange?.(style,text,speaker);
   setError('');
  }catch(e){setError(String(e));}
 };
 return <section className="caption-inspector" aria-label={t('Caption')}>
  <header><strong>{t('Caption')}</strong>{onClose&&<Button title={t('Close')} type="button" onClick={onClose} aria-label={t('Close')}><ActionIcon action={'Close'}/></Button>}</header>
  <div className="caption-tabs" role="tablist" aria-label={t('Caption properties')}>
   {(['content','style','position','animation'] as const).map((v,i)=><Button key={v} type="button" role="tab" title={t(v==='content'?'Content':v==='style'?'Style':v==='position'?'Position':'Animation')} aria-selected={tab===v}
    tabIndex={tab===v?0:-1} onClick={()=>setTab(v)} onKeyDown={e=>{
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:3))%4;
      const nextTab=(['content','style','position','animation'] as const)[next];setTab(nextTab);
      (e.currentTarget.parentElement?.querySelectorAll('button')[next] as HTMLButtonElement)?.focus();}
    }}><ActionIcon action={v==='content'?'Text':v==='style'?'Visual looks':v==='position'?'Move playhead here':'Animation'}/>{t(v==='content'?'Content':v==='style'?'Style':v==='position'?'Position':'Animation')}</Button>)}
  </div>
  <form onSubmit={e=>{e.preventDefault();apply();}}>
   {tab==='content'?<div className="caption-fields" role="tabpanel">
    <label>{t('Text')}<TextArea value={text} maxLength={240} required onChange={e=>{const value=e.target.value;setText(value);onPreviewChange?.(style,value,speaker);}}/></label>
    <label>{t('Speaker')}<Input value={speaker} maxLength={60} onChange={e=>{const value=e.target.value;setSpeaker(value);onPreviewChange?.(style,text,value);}}/></label>
   </div>:tab==='style'?<div className="caption-fields" role="tabpanel">
    <label>{t('Font size')}<Input type="number" min={0.02} max={0.15} step={0.001} value={style.fontSize} onChange={e=>patch({fontSize:Number(e.target.value)})}/></label>
    <label>{t('Text color')}<Input type="color" value={style.color} onChange={e=>patch({color:e.target.value})}/></label>
    <label>{t('Outline color')}<Input type="color" value={style.outline} onChange={e=>patch({outline:e.target.value})}/></label>
    <label>{t('Alignment')}<Select value={style.align} onChange={e=>patch({align:e.target.value as CaptionTextStyle['align']})}>
     {(['left','center','right'] as const).map(a=><option key={a} value={a}>{t(a==='left'?'Left':a==='right'?'Right':'Center')}</option>)}
    </Select></label>
   </div>:tab==='position'?<div className="caption-fields" role="tabpanel">
    <span className="caption-property-label">{t('Position presets')}</span>
    <div className="caption-position-presets">
     {([
      ['Top left',.08,.1,'left'],['Top center',.5,.1,'center'],['Top right',.92,.1,'right'],
      ['Center left',.08,.5,'left'],['Center',.5,.5,'center'],['Center right',.92,.5,'right'],
      ['Lower third',.5,.78,'center'],['Bottom left',.08,.9,'left'],['Bottom center',.5,.9,'center'],['Bottom right',.92,.9,'right'],
     ] as const).map(([name,x,y,align])=><Button key={name} type="button" aria-pressed={Math.abs(style.x-x)<.001&&Math.abs(style.y-y)<.001&&style.align===align} title={t(name)} onClick={()=>patch({x,y,align})}><ActionIcon action="Position"/>{t(name)}</Button>)}
    </div>
    {(['x','y'] as const).map(k=><label key={k}>{t(k==='x'?'Horizontal position (%)':'Vertical position (%)')}
     <Input type="number" min={0} max={100} step={0.1} value={Number((style[k]*100).toFixed(1))} onChange={e=>patch({[k]:Math.max(0,Math.min(1,Number(e.target.value)/100))})}/></label>)}
    <label>{t('Alignment')}<Select value={style.align} onChange={e=>patch({align:e.target.value as CaptionTextStyle['align']})}>{(['left','center','right'] as const).map(a=><option key={a} value={a}>{t(a==='left'?'Left':a==='right'?'Right':'Center')}</option>)}</Select></label>
   </div>:<div className="caption-fields" role="tabpanel">
    <label>{t('Animation preset')}
     <Select value={style.hyperframes?.preset??''} onChange={e=>patch({hyperframes:e.target.value?{
      ...rise.animation,preset:'rise',entranceFrames:Math.min(caption.frames,rise.animation.entranceFrames),
     }:undefined})}>
      <option value="">{t('None')}</option>
      <option value="rise">{t('Rise (HyperFrames)')}</option>
     </Select>
    </label>
    {style.hyperframes&&(()=>{
     const animation=style.hyperframes;
     return <>
      <label>{t('Entrance duration (frames)')}
       <Input type="number" min={1} max={caption.frames} step={1} value={animation.entranceFrames}
        onChange={e=>patch({hyperframes:{...animation,entranceFrames:Math.max(1,Math.min(caption.frames,Math.round(Number(e.target.value))))}})}/>
      </label>
      <label>{t('Rise distance (%)')}
       <Input type="number" min={0} max={100} step={0.1} value={Number((animation.distance*100).toFixed(1))}
        onChange={e=>patch({hyperframes:{...animation,distance:Math.max(0,Math.min(1,Number(e.target.value)/100))}})}/>
      </label>
      <label>{t('Caption background')}
       <Input type="color" value={animation.background} onChange={e=>patch({hyperframes:{...animation,background:e.target.value}})}/>
      </label>
     </>;
    })()}
    {(['fadeIn','fadeOut'] as const).map(k=><label key={k}>{t(k==='fadeIn'?'Fade in (frames)':'Fade out (frames)')}
     <Input type="number" min={0} max={caption.frames} step={1} value={style[k]} onChange={e=>patch({[k]:Number(e.target.value)})}/>
     <small>{(style[k]/fps).toFixed(2)} s</small></label>)}
   </div>}
   {error&&<p role="alert">{error}</p>}
   <Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button>
  </form>
 </section>;
}
