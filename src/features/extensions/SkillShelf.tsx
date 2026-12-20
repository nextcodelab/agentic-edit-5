import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useState} from 'react';
import type {LocalSkill} from '../../shared/types';
import {ActionIcon} from '../../components/ActionIcon';
import './extension-page.css';
export function SkillShelf({skills,active,onToggle,onInstall,onRemove,onClose,t,standalone=false}:{skills:LocalSkill[];active:string[];onToggle:(id:string)=>void;onInstall:()=>Promise<void>;onRemove:(id:string)=>Promise<void>;onClose:()=>void;t:(s:string)=>string;standalone?:boolean}){
 const [selected,setSelected]=useState(skills[0]?.id??''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const skill=skills.find(s=>s.id===selected);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const content=<section className={'tool-dialog extension-workspace'+(standalone?' extension-page':'')} role={standalone?'region':'dialog'} aria-modal={standalone?undefined:true} aria-label={t('Local skills')}>
  <header className="extension-header"><h2>{t('Local skills')}</h2>{standalone&&<Button title={t('Back to start')} onClick={onClose}><ActionIcon action="Back to start"/>{t('Back to start')}</Button>}</header>
  <div className="extension-tools"><Button title={t('Import skill')} disabled={busy} onClick={()=>void run(onInstall)}><ActionIcon action="Import skill"/>{t('Import skill')}</Button>
   <Button title={t('Remove')} disabled={busy||!skill||skill.builtin} onClick={()=>skill&&void run(async()=>{await onRemove(skill.id);setSelected('');})}><ActionIcon action="Remove"/>{t('Remove')}</Button></div>
  <div className="extension-split">
   <div className="extension-sidebar">{skills.map(s=><Button key={s.id} title={s.name} className={s.id===selected?'primary':''} onClick={()=>setSelected(s.id)}><ActionIcon action="Local skills"/>{s.name}</Button>)}</div>
   <div className="extension-details">{skill&&<><h3>{skill.name}</h3><p>{skill.description}</p>
    <label style={{flexDirection:'row'}}><Input type="checkbox" checked={active.includes(skill.id)} disabled={!active.includes(skill.id)&&active.length>=5} onChange={()=>onToggle(skill.id)}/>{t('Use with assistant')}</label>
    <pre style={{whiteSpace:'pre-wrap',maxHeight:'35vh',overflow:'auto',fontSize:11}}>{skill.text}</pre></>}</div>
  </div>
  {error&&<p role="alert">{error}</p>}
  {!standalone&&<div><Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></div>}
 </section>;
 return standalone?content:<DialogBackdrop onDismiss={onClose} disabled={busy}>{content}</DialogBackdrop>;
}
