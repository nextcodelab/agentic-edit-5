import { Button, Input } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {useState} from 'react';
import type {Action,Project} from '../../shared/types';
import {GainAutomationEditor} from '../audio/GainAutomationEditor';
import type {GainKey} from '../../core/audio-envelope.mjs';
import {sliceGainKeys} from '../../core/audio-envelope.mjs';
export function LayerEditor({project,id,onApply,onClose,t,inline=false,frame=0}:{project:Project;id:string;onApply:(a:Action)=>void;onClose:()=>void;t:(s:string)=>string;inline?:boolean;frame?:number}){
 const [error,setError]=useState('');
 const layer=[...(project.overlays??[]),...(project.audio??[]),...(project.captions??[])].find(x=>x.id===id);
 const [gainKeys,setGainKeys]=useState<GainKey[]>(()=>layer&&'gainKeys' in layer?layer.gainKeys??[]:[]);
 if(!layer)return null;
 return <div className={inline?'video-layer-inline':'shade'}><form className="tool-dialog" role={inline?undefined:'dialog'} aria-modal={inline?undefined:true} onSubmit={e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);
  const action:Action={type:'updateLayer',layerId:id,startFrame:Number(f.get('start')),frames:Number(f.get('frames'))};
  if('inFrame' in layer)action.inFrame=Number(f.get('in'));
  if('volume' in layer){
   action.volume=Number(f.get('volume'));
   action.gainKeys=gainKeys.length&&(action.frames!==layer.frames||action.inFrame!==layer.inFrame)
    ?sliceGainKeys(gainKeys,(action.inFrame??layer.inFrame)-layer.inFrame,action.frames??layer.frames):gainKeys;
  }
  if('text' in layer)action.text=String(f.get('text'));
  try{onApply(action);onClose();}catch(e){setError(String(e));}
 }}>
  <h2>{t('Edit layer')}</h2>
  <label>{t('Start frame')}<Input type="number" name="start" min={0} defaultValue={layer.startFrame} required/></label>
  <label>{t('Duration (frames)')}<Input type="number" name="frames" min={1} defaultValue={layer.frames} required/></label>
  {'inFrame' in layer&&<label>{t('Source in (frames)')}<Input name="in" type="number" min={0} defaultValue={layer.inFrame} required/></label>}
  {'volume' in layer&&<label>{t('Volume')}<Input name="volume" type="number" min={0} max={2} step={0.05} defaultValue={layer.volume} required/></label>}
  {'volume' in layer&&<GainAutomationEditor keys={gainKeys} frames={layer.frames} localFrame={frame-layer.startFrame} onChange={setGainKeys} t={t}/>}
  {'text' in layer&&<label>{t('Caption')}<Input name="text" maxLength={240} defaultValue={layer.text} required/></label>}
  {'volume' in layer&&<Button
    type="button"
    title={t('Split at playhead')}
    disabled={frame<=layer.startFrame||frame>=layer.startFrame+layer.frames}
    onClick={()=>onApply({type:'splitAudio',layerId:id,startFrame:frame})}
  ><ActionIcon action="Split at playhead"/>{t('Split at playhead')}</Button>}
  {error&&<p role="alert">{error}</p>}
  <div><Button title={t('Cancel')} type="button" onClick={onClose}><ActionIcon action={'Cancel'}/>{t('Cancel')}</Button><Button title={t('Apply')} className="primary"><ActionIcon action={'Apply'}/>{t('Apply')}</Button></div>
 </form></div>;
}
