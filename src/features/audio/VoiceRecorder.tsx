import { Button } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useEffect,useRef,useState} from 'react';
import type {Asset} from '../../shared/types';

export function VoiceRecorder({onImport,onClose,t}:{onImport:(a:Omit<Asset,'id'>)=>void;onClose:()=>void;t:(s:string)=>string}){
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),mounted=useRef(true);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),chunks=useRef<Blob[]>([]);
 const [recording,setRecording]=useState(false),[busy,setBusy]=useState(false),[blob,setBlob]=useState<Blob|null>(null);
 const [url,setUrl]=useState(''),[error,setError]=useState('');
 const release=()=>{stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;};
 useEffect(()=>{mounted.current=true;return ()=>{
  mounted.current=false;if(recorder.current?.state==='recording')recorder.current.stop();release();
 };},[]);
 useEffect(()=>{if(!blob){setUrl('');return;}const next=URL.createObjectURL(blob);setUrl(next);return ()=>URL.revokeObjectURL(next);},[blob]);
 const start=async()=>{
  setError('');setBusy(true);
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('Microphone recording is unavailable');
   if(!await window.studio.prepareRecording())throw Error(t('Microphone permission denied.'));
   const input=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!mounted.current){input.getTracks().forEach(track=>track.stop());return;}
   stream.current=input;
   const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
   const r=new MediaRecorder(input,mime?{mimeType:mime}:undefined);recorder.current=r;chunks.current=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data);};
   r.onerror=()=>{release();if(mounted.current){setRecording(false);setError(t('Recording failed.'));}};
   r.onstop=()=>{release();if(mounted.current){setRecording(false);setBlob(new Blob(chunks.current,{type:r.mimeType||'audio/webm'}));}};
   r.start();setBlob(null);setRecording(true);timer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},600000);
  }catch(e){release();if(mounted.current)setError(String(e));}finally{if(mounted.current)setBusy(false);}
 };
 const save=async()=>{if(!blob)return;setBusy(true);setError('');try{
  const asset=await window.studio.saveRecording(await blob.arrayBuffer(),blob.type);onImport(asset);onClose();
 }catch(e){setError(String(e));}finally{if(mounted.current)setBusy(false);}};
 return <DialogBackdrop onDismiss={onClose} disabled={busy||recording||!!blob}><section className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Voice-over recorder')}>
  <h2>{t('Voice-over recorder')}</h2>
  {recording&&<p role="status">● {t('Recording…')}</p>}
  {url&&<audio controls src={url}/>}
  {error&&<p role="alert">{error}</p>}
  <div>
   <Button title={t(recording?'Stop recording':'Record')} disabled={busy} onClick={()=>{if(recording){if(recorder.current?.state==='recording')recorder.current.stop();}else void start();}}><ActionIcon action={recording?'Stop recording':'Record'}/>{t(recording?'Stop recording':'Record')}</Button>
   <Button title={t('Save recording')} disabled={!blob||recording||busy} onClick={()=>void save()}><ActionIcon action={'Save recording'}/>{t('Save recording')}</Button>
   <Button title={t('Close')} disabled={busy} onClick={onClose}><ActionIcon action={'Close'}/>{t('Close')}</Button>
  </div>
 </section></DialogBackdrop>;
}
