import { Button, Input } from '../../components/ui';
import {useState} from 'react';
import './timeline-range.css';

export interface TimelineMarker {id:string;frame:number;label:string}
interface Props {
 frame:number;fps:number;total:number;markers:TimelineMarker[];
 onChangeMarkers:(markers:TimelineMarker[])=>void;
 onSeek:(frame:number)=>void;
 onRippleDelete:(startFrame:number,endFrame:number)=>void;
 t:(key:string)=>string;
}
export function TimelineRange({frame,fps,total,markers,onChangeMarkers,onSeek,onRippleDelete,t}:Props){
 const [open,setOpen]=useState(false),[start,setStart]=useState<number|null>(null),[end,setEnd]=useState<number|null>(null);
 const [label,setLabel]=useState(''),[error,setError]=useState('');
 const ordered=[...markers].sort((a,b)=>a.frame-b.frame);
 const stamp=(n:number)=>Math.floor(n/fps)+':'+String(n%fps).padStart(2,'0');
 const previous=ordered.filter(m=>m.frame<frame).at(-1),next=ordered.find(m=>m.frame>frame);
 const valid=start!==null&&end!==null&&start<end&&end<=total;
 const add=()=>{
  if(!total)return;
  onChangeMarkers([...markers,{id:crypto.randomUUID(),frame:Math.max(0,Math.min(frame,total-1)),label:label.trim()||t('Marker')}]);
  setLabel('');
 };
 return <div className="timeline-range">
  <Button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t('Markers and range')}</Button>
  {open&&<div className="range-content">
   <div className="range-actions">
    <Button type="button" disabled={!previous} onClick={()=>previous&&onSeek(previous.frame)}>{t('Previous marker')}</Button>
    <Button type="button" disabled={!next} onClick={()=>next&&onSeek(next.frame)}>{t('Next marker')}</Button>
    <Input aria-label={t('Marker name')} placeholder={t('Marker name')} value={label} maxLength={80} onChange={e=>setLabel(e.target.value)}/>
    <Button type="button" disabled={!total} onClick={add}>{t('Add marker')}</Button>
   </div>
   <div className="range-actions">
    <Button type="button" disabled={!total} onClick={()=>{setStart(frame);setError('');}}>{t('Set in')}</Button>
    <Button type="button" disabled={!total} onClick={()=>{setEnd(Math.min(total,frame+1));setError('');}}>{t('Set out')}</Button>
    <span>{start===null?'—':stamp(start)} – {end===null?'—':stamp(end)}</span>
    <Button type="button" onClick={()=>{setStart(null);setEnd(null);setError('');}}>{t('Clear range')}</Button>
    <Button type="button" disabled={!valid} onClick={()=>{
     if(start===null||end===null)return;
     try{onRippleDelete(start,end);setStart(null);setEnd(null);setError('');}catch(e){setError(String(e));}
    }}>{t('Ripple delete range')}</Button>
   </div>
   <div className="range-markers">{ordered.map(m=><span key={m.id}>
    <Button type="button" onClick={()=>onSeek(m.frame)}>{m.label} · {stamp(m.frame)}</Button>
    <Button type="button" aria-label={t('Remove marker')} onClick={()=>onChangeMarkers(markers.filter(x=>x.id!==m.id))}>×</Button>
   </span>)}</div>
   {error&&<p role="alert">{error}</p>}
  </div>}
 </div>;
}
