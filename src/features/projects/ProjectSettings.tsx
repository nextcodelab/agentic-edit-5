import { Button, Input, Select } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Project} from '../../shared/types';
export function ProjectSettings({project,t,onApply,onClose}:{project:Project;t:(s:string)=>string;onApply:(s:{name:string;fps:number;width:number;height:number})=>void;onClose:()=>void}){
 const [name,setName]=useState(project.name),[fps,setFps]=useState(project.fps);
 const [width,setWidth]=useState(project.width),[height,setHeight]=useState(project.height);
 const [error,setError]=useState('');
 return <DialogBackdrop onDismiss={onClose}><form className="tool-dialog" role="dialog" aria-modal="true" aria-label={t('Project settings')} onSubmit={e=>{
  e.preventDefault();try{onApply({name,fps,width,height});onClose();}catch(err){setError(String(err));}
 }}>
  <h2>{t('Project settings')}</h2>
  <label>{t('Project name')}<Input value={name} maxLength={120} required onChange={e=>setName(e.target.value)}/></label>
  <label>{t('Resolution')}<Select value={width+'x'+height} onChange={e=>{
   const [w,h]=e.target.value.split('x').map(Number);if(w&&h){setWidth(w);setHeight(h);}
  }}>
   {!['1920x1080','1080x1920','1080x1080','3840x2160'].includes(width+'x'+height)&&<option value={width+'x'+height}>{t('Custom')}</option>}
   {['1920x1080','1080x1920','1080x1080','3840x2160'].map(v=><option key={v} value={v}>{v.replace('x',' × ')}</option>)}
  </Select></label>
  <label>{t('Width')}<Input type="number" min={4} max={7680} step={2} value={width} required onChange={e=>setWidth(Number(e.target.value))}/></label>
  <label>{t('Height')}<Input type="number" min={4} max={4320} step={2} value={height} required onChange={e=>setHeight(Number(e.target.value))}/></label>
  <label>{t('Frame rate')}<Input type="number" min={1} max={120} step={1} value={fps} required onChange={e=>setFps(Number(e.target.value))}/></label>
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} type="button" onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </form></DialogBackdrop>;
}
