import { Button } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import {VisualLookControl,type VisualLook} from './VisualLookControl';
import {normalizeLooks} from '../../core/visual-looks.mjs';
export function VisualLooksEditor({value,onApply,t}:{value:VisualLook[];onApply:(v:VisualLook[])=>void;t:(s:string)=>string}){
 const [looks,setLooks]=useState(value);
 const [error,setError]=useState('');
 return <div className="tool-dialog"><VisualLookControl value={looks} onChange={setLooks} t={t}/>
  {error&&<p role="alert">{error}</p>}
  <Button title={t('Apply')} className="primary" onClick={()=>{try{onApply(normalizeLooks(looks));setError('');}catch(e){setError(String(e));}}}><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>;
}
