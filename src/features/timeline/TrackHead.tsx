import { Button } from '../../components/ui';
import type {TrackId,TrackState} from '../../shared/types';
import {trackCapabilities} from '../../core/track-state.mjs';

export function TrackHead({id,label,state,onChange,t}:{id:TrackId;label:string;state?:TrackState;onChange:(patch:TrackState)=>void;t:(key:string)=>string}){
 const caps=trackCapabilities(id);
 return <div className="timeline-track-label track-head" data-track-id={id} onContextMenu={e=>e.stopPropagation()}>
  <span title={label}>{label}</span>
  <div className="track-head-actions">
   {caps?.hidden&&<Button type="button" title={t(state?.hidden?'Show track':'Hide track')} aria-label={t(state?.hidden?'Show track':'Hide track')+' · '+label} aria-pressed={!!state?.hidden} onClick={()=>onChange({hidden:!state?.hidden})}>
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M1.5 8C4.7 2.5 11.3 2.5 14.5 8 11.3 13.5 4.7 13.5 1.5 8Z"/><circle cx="8" cy="8" r="2"/>{state?.hidden&&<path d="m2 2 12 12" strokeWidth="1.7"/>}</svg>
   </Button>}
   {caps?.muted&&<Button type="button" title={t(state?.muted?'Unmute track':'Mute track')} aria-label={t(state?.muted?'Unmute track':'Mute track')+' · '+label} aria-pressed={!!state?.muted} onClick={()=>onChange({muted:!state?.muted})}>
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M2 6h3l4-3v10l-4-3H2Z"/>{state?.muted?<path d="m11 6 4 4m0-4-4 4"/>:<path d="M11 5c2 1.8 2 4.2 0 6m2-8c3 2.5 3 7.5 0 10"/>}</svg>
   </Button>}
   {caps?.locked&&<Button type="button" title={t(state?.locked?'Unlock track':'Lock track')} aria-label={t(state?.locked?'Unlock track':'Lock track')+' · '+label} aria-pressed={!!state?.locked} onClick={()=>onChange({locked:!state?.locked})}>
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="3" y="7" width="10" height="7" rx="1"/><path d={state?.locked?'M5 7V4a3 3 0 0 1 6 0v3':'M5 7V4a3 3 0 0 1 6 0'}/><path d="M8 9.5v2"/></svg>
   </Button>}
  </div>
 </div>;
}
