import { Button, Input, Progress, TextArea } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useRef,useState} from 'react';
import type {Action,CaptionChange,Project} from '../../shared/types';
export function CaptionTranslationDialog({project,onApply,onClose,t}:{project:Project;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [language,setLanguage]=useState('Spanish'),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0);
 const [changes,setChanges]=useState<CaptionChange[]>([]),[error,setError]=useState(''),[page,setPage]=useState(0);
 const cancelled=useRef(false),pageSize=40;
 useEffect(()=>window.studio.onTranslationProgress(setProgress),[]);
 const translate=async()=>{
  cancelled.current=false;setBusy(true);setProgress(0);setError('');setChanges([]);setPage(0);
  try{const result=await window.studio.translateCaptions(project,language);if(!cancelled.current)setChanges(result);}
  catch(e){if(!cancelled.current)setError(String(e));}
  finally{setBusy(false);}
 };
 const close=()=>{
  if(busy){cancelled.current=true;void window.studio.cancelTranslation().catch(()=>{});}
  onClose();
 };
 return <DialogBackdrop onDismiss={close} disabled={busy}><section className="tool-dialog caption-translation" role="dialog" aria-modal="true" aria-label={t('Translate captions')}>
  <header><h2>{t('Translate captions')}</h2></header>
  <p>{t('Translation uses the configured local model. Review changes before applying.')}</p>
  <label>{t('Target language')}<Input value={language} maxLength={60} disabled={busy} onChange={e=>{setLanguage(e.target.value);setChanges([]);}}/></label>
  <Button title={t('Translate')} disabled={busy||!language.trim()||!project.captions?.length} onClick={()=>void translate()}><ActionIcon action={'Translate'}/>{t('Translate')}</Button>
  {busy&&<Progress max={100} value={progress}/>}
  {!!changes.length&&<><div className="translation-list">{changes.slice(page*pageSize,(page+1)*pageSize).map((c,i)=><label key={c.id}>
   <small>{c.originalText}</small><TextArea maxLength={240} value={c.text} onChange={e=>setChanges(all=>all.map((v,j)=>j===page*pageSize+i?{...v,text:e.target.value}:v))}/>
  </label>)}</div>
  <div><Button title={t('Previous page')} disabled={!page} onClick={()=>setPage(p=>p-1)}><ActionIcon action={'Previous page'}/>{t('Previous page')}</Button>
   <Button title={t('Next page')} disabled={(page+1)*pageSize>=changes.length} onClick={()=>setPage(p=>p+1)}><ActionIcon action={'Next page'}/>{t('Next page')}</Button></div></>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} onClick={close}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Apply')} className="primary" disabled={busy||!changes.length||changes.some(c=>!c.text.trim())} onClick={()=>{
   try{onApply({type:'captionTexts',captionTexts:changes});onClose();}catch(e){setError(String(e));}
  }}><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </section></DialogBackdrop>;
}
