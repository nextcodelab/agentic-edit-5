import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Clip} from '../../shared/types';
export interface SpeedSegment {frames:number;speed:number}
export function SpeedRampEditor({clip,fps,maxSourceFrames,onApply,t}:{clip:Clip&{speedRamp?:SpeedSegment[]};fps:number;maxSourceFrames:number;onApply:(segments:SpeedSegment[]|undefined)=>void;t:(s:string)=>string}){
 const initial=clip.speedRamp?.length?clip.speedRamp:[{frames:clip.frames,speed:clip.speed??1}];
 const [segments,setSegments]=useState<SpeedSegment[]>(()=>initial.map(s=>({...s})));
 const [preserve,setPreserve]=useState(true),[error,setError]=useState('');
 const target=initial.reduce((n,s)=>n+s.frames*s.speed,0);
 const effective=segments.map(s=>({...s}));
 if(preserve&&effective.length){
  const used=effective.slice(0,-1).reduce((n,s)=>n+s.frames*s.speed,0),last=effective[effective.length-1];
  last.speed=(target-used)/Math.max(1,last.frames);
 }
 const timeline=effective.reduce((n,s)=>n+s.frames,0),source=effective.reduce((n,s)=>n+s.frames*s.speed,0);
 const change=(i:number,patch:Partial<SpeedSegment>)=>setSegments(old=>old.map((s,j)=>i===j?{...s,...patch}:s));
 return <form className="tool-dialog" onSubmit={e=>{e.preventDefault();
  try{
   if(!effective.length||effective.some(s=>!Number.isInteger(s.frames)||s.frames<1||!Number.isFinite(s.speed)||s.speed<0.25||s.speed>4)||clip.inFrame+source>maxSourceFrames+0.00001)throw Error(t('Check speed segments and source bounds.'));
   onApply(effective);setError('');
  }catch(err){setError(String(err));}
 }}>
  <h3>{t('Speed ramp')}</h3>
  <label style={{flexDirection:'row',alignItems:'center'}}><Input type="checkbox" style={{width:16,minHeight:0}} checked={preserve} onChange={e=>setPreserve(e.target.checked)}/>{t('Preserve source span')}</label>
  {segments.map((s,i)=><div key={i} style={{display:'flex',gap:6,alignItems:'end'}}>
   <label>{t('Duration (frames)')}<Input type="number" min={1} step={1} required value={s.frames} onChange={e=>change(i,{frames:Number(e.target.value)})}/></label>
   <label>{t('Speed')}<Input type="number" min={0.25} max={4} step="any" required disabled={preserve&&i===segments.length-1} value={preserve&&i===segments.length-1?Number(effective[i].speed.toFixed(6)):s.speed} onChange={e=>change(i,{speed:Number(e.target.value)})}/></label>
   <Button title={t('Remove')} type="button" disabled={segments.length===1} onClick={()=>setSegments(old=>old.filter((_,j)=>j!==i))}><ActionIcon action={'Remove'}/>{t('Remove')}</Button>
  </div>)}
  <Button title={t('Add speed segment')} type="button" disabled={segments.length>=16} onClick={()=>setSegments(old=>{
   const next=old.map(s=>({...s})),last=next[next.length-1];
   if(last.frames>=2){const half=Math.floor(last.frames/2);last.frames-=half;next.push({frames:half,speed:last.speed});}
   else next.push({frames:1,speed:last.speed});return next;
  })}><ActionIcon action={'Add speed segment'}/>{t('Add speed segment')}</Button>
  <small>{t('Timeline duration')}: {(timeline/fps).toFixed(2)} s · {t('Source duration')}: {(source/fps).toFixed(2)} s</small>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Reset speed')} type="button" onClick={()=>onApply(undefined)}><ActionIcon action={'Reset speed'}/>{t('Reset speed')}</Button><Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </form>;
}
