import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {parseSrt,type ImportedCaption} from '../../core/srt-import.mjs';

export function SrtImportDialog({fps,total,onImport,onClose,t}:{fps:number;total:number;onImport:(captions:ImportedCaption[])=>void;onClose:()=>void;t:(s:string)=>string}){
 const [captions,setCaptions]=useState<ImportedCaption[]>([]),[error,setError]=useState('');
 const [name,setName]=useState('');
 return <DialogBackdrop onDismiss={onClose}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Import SRT')}>
  <h2>{t('Import SRT')}</h2>
  <label>{t('Subtitle file')}<Input type="file" accept=".srt,application/x-subrip" onChange={async e=>{
   const file=e.target.files?.[0];setCaptions([]);setError('');setName('');if(!file)return;
   try{if(file.size>5*1024*1024)throw Error('SRT file exceeds 5 MB');const parsed=parseSrt(await file.text(),{fps,totalFrames:total});
    if(!parsed.length)throw Error('No captions found');setCaptions(parsed);setName(file.name);
   }catch(err){setError(String(err));}
  }}/></label>
  {name&&<p>{name} · {captions.length} {t('Captions')}</p>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Import captions')} className="primary" disabled={!captions.length} onClick={()=>{
   try{onImport(captions);onClose();}catch(e){setError(String(e));}
  }}><ActionIcon action={'Import captions'}/>{t('Import captions')}</Button></div>
 </section></DialogBackdrop>;
}
