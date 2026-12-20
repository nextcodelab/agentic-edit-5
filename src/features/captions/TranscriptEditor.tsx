import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useMemo,useState} from 'react';
import type {Project} from '../../shared/types';
import {searchWords,findPauses,type TranscriptWord} from '../../core/transcript.mjs';
import './transcript-editor.css';

export function TranscriptEditor({project,clipId,onRippleDelete,onSeek,onClose,t}:{project:Project;clipId:string;onRippleDelete:(start:number,end:number)=>void;onSeek:(frame:number)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [words,setWords]=useState<TranscriptWord[]>([]),[query,setQuery]=useState(''),[diarize,setDiarize]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [anchor,setAnchor]=useState<number|null>(null),[focus,setFocus]=useState<number|null>(null);
 const [pending,setPending]=useState<{start:number;end:number}|null>(null);
 const hits=useMemo(()=>searchWords(words,query),[words,query]);
 const pauses=useMemo(()=>findPauses(words,{minFrames:Math.round(project.fps*0.5),paddingFrames:Math.ceil(project.fps*0.1)}),[words,project.fps]);
 const hitIndices=new Set(hits.flatMap(h=>Array.from({length:h.count},(_,i)=>h.index+i)));
 const lo=anchor===null||focus===null?-1:Math.min(anchor,focus),hi=anchor===null||focus===null?-1:Math.max(anchor,focus);
 const choose=(i:number,extend:boolean)=>{
  onSeek(words[i].startFrame);if(extend&&anchor!==null)setFocus(i);else{setAnchor(i);setFocus(i);}setPending(null);
 };
 const load=async()=>{setBusy(true);setError('');setPending(null);try{
  const result=await window.studio.transcribeWords(project,clipId,diarize);setWords(result);setAnchor(null);setFocus(null);
 }catch(e){setError(String(e));}finally{setBusy(false);}};
 const proposeSelection=()=>{if(lo>=0&&hi>=0)setPending({start:words[lo].startFrame,end:Math.max(...words.slice(lo,hi+1).map(w=>w.endFrame))});};
 return <div className="shade"><section className="transcript-editor" role="dialog" aria-modal="true" aria-label={t('Transcript editor')}>
  <header><h2>{t('Transcript editor')}</h2><Button title={t('Close')} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button></header>
  <div className="transcript-body">
   <Button title={t(busy?'Transcribing…':'Transcribe clip')} disabled={busy} onClick={()=>void load()}><ActionIcon action={busy?'Transcribing…':'Transcribe clip'}/>{t(busy?'Transcribing…':'Transcribe clip')}</Button>
   <label className="transcript-option"><Input type="checkbox" checked={diarize} disabled={busy} onChange={e=>setDiarize(e.target.checked)}/>{t('Identify speakers automatically')}</label>
   <small>{t('This uses the local diarization tool configured in Tools.')}</small>
   <label>{t('Search transcript')}<Input value={query} onChange={e=>setQuery(e.target.value)}/></label>
   {query&&<small>{hits.length} {t('Matches')}</small>}
   <p>{t('Click a word to seek. Shift-click to select a range.')}</p>
   <div className="transcript-words">{words.map((w,i)=><Button key={i} title={t('Click a word to seek. Shift-click to select a range.')} className={(i>=lo&&i<=hi?'selected ':'')+(hitIndices.has(i)?'match':'')} onClick={e=>choose(i,e.shiftKey)}>{w.text}</Button>)}</div>
   <Button title={t('Delete selected range')} disabled={lo<0} onClick={proposeSelection}><ActionIcon action={'Delete selected range'}/>{t('Delete selected range')}</Button>
   {!!pauses.length&&<><h3>{t('Suggested pauses')}</h3><div className="transcript-pauses">{pauses.map(p=><Button key={p.startFrame} title={t('Move playhead here')} onClick={()=>{onSeek(p.startFrame);setPending({start:p.startFrame,end:p.endFrame});}}>
    <ActionIcon action="Move playhead here"/>{(p.startFrame/project.fps).toFixed(2)}s · {(p.frames/project.fps).toFixed(2)}s
   </Button>)}</div></>}
   {pending&&<div className="transcript-confirm" role="alert"><span>{t('Delete this range and shift later clips?')} {(pending.start/project.fps).toFixed(2)}–{(pending.end/project.fps).toFixed(2)}s</span>
    <Button title={t('Cancel')} onClick={()=>setPending(null)}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Confirm delete')} onClick={()=>{try{onRippleDelete(pending.start,pending.end);setPending(null);setWords([]);setAnchor(null);setFocus(null);}catch(e){setError(String(e));}}}><ActionIcon action={'Confirm delete'}/>{t('Confirm delete')}</Button>
   </div>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </section></div>;
}
