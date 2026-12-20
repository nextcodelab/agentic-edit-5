import { Button, Input, Select } from '../../components/ui';
import {applyControlAppearance,loadControlAppearance} from '../../components/ui/appearance';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useState,useRef} from 'react';
import {builtins,paletteKeys,validTheme,type StudioTheme} from '../../theme';
import {ActionIcon} from '../../components/ActionIcon';
export function ThemeEditor({themes,active,onChange,onClose,t}:{themes:StudioTheme[];active:StudioTheme;onChange:(themes:StudioTheme[],id:string)=>void;onClose:()=>void;t:(s:string)=>string}){
 const [appearance,setAppearance]=useState(loadControlAppearance);
 const [draft,setDraft]=useState<StudioTheme>(()=>structuredClone(active));
 const file=useRef<HTMLInputElement>(null);
 const update=(theme:StudioTheme)=>{
  const id=builtins.some(b=>b.id===theme.id)?crypto.randomUUID():theme.id;
  const next={...theme,id};
  const list=[...themes.filter(x=>x.id!==id),next];
  setDraft(next);onChange(list,id);
 };
 const exportTheme=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=draft.name.replace(/[^a-z0-9_-]/gi,'-')+'.theme.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <DialogBackdrop onDismiss={onClose}><section className="theme-editor" role="dialog" aria-modal="true" aria-label={t('Theme editor')}>
  <header><h2>{t('Theme editor')}</h2><Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></header>
  <div className="theme-body">
   <label>{t('Control style')}<Select value={appearance} onChange={event=>{
    const next=event.target.value==='material'?'material':'compact';
    setAppearance(next);
    applyControlAppearance(next);
   }}>
    <option value="compact">{t('Compact')}</option>
    <option value="material">{t('Material')}</option>
   </Select></label>
   <label>{t('Theme')}<Select value={draft.id} onChange={e=>setDraft(structuredClone([...builtins,...themes].find(x=>x.id===e.target.value)!))}>
    {[...builtins,...themes].map(x=><option value={x.id} key={x.id}>{x.name}</option>)}
   </Select></label>
   <Button title={t('Create theme')} onClick={()=>setDraft({...structuredClone(draft),id:crypto.randomUUID(),name:draft.name+' Copy'})}><ActionIcon action="Create theme"/>{t('Create theme')}</Button>
   <label>{t('Theme name')}<Input value={draft.name} maxLength={60} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
   <div className="palette">{paletteKeys.map(key=><label key={key} className="swatch"><span>{t('Color '+key)}</span>
    <Input aria-label={t('Color '+key)} type="color" value={draft.colors[key]} onChange={e=>setDraft({...draft,colors:{...draft.colors,[key]:e.target.value}})}/>
    <code>{draft.colors[key]}</code></label>)}</div>
  </div>
  <footer>
   <Input hidden type="file" accept=".json" ref={file} onChange={async e=>{
    const f=e.target.files?.[0];if(!f)return;
    try{const parsed=JSON.parse(await f.text());if(!validTheme(parsed))throw Error();setDraft({...parsed,id:crypto.randomUUID()});}
    catch{window.alert(t('Invalid theme file.'));}e.target.value='';
   }}/>
   <Button title={t('Import theme')} onClick={()=>file.current?.click()}><ActionIcon action="Import theme"/>{t('Import theme')}</Button>
   <Button title={t('Export theme')} onClick={exportTheme}><ActionIcon action="Export theme"/>{t('Export theme')}</Button>
   <Button title={t('Delete theme')} disabled={builtins.some(b=>b.id===draft.id)} onClick={()=>{
    const remaining=themes.filter(x=>x.id!==draft.id);onChange(remaining,builtins[0].id);setDraft(structuredClone(builtins[0]));
   }}><ActionIcon action="Delete theme"/>{t('Delete theme')}</Button>
   <Button title={t('Apply')} className="primary" disabled={!validTheme(draft)} onClick={()=>update(draft)}><ActionIcon action="Apply"/>{t('Apply')}</Button>
  </footer>
 </section></DialogBackdrop>;
}
