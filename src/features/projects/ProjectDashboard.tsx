import { Button, Input } from '../../components/ui';
import {DialogBackdrop} from '../../components/DialogBackdrop';
import {useState} from 'react';
import {ActionIcon} from '../../components/ActionIcon';
import {RecentProjectSummary} from './RecentProjectSummary';
import {projectTemplates,type ProjectTemplate} from './project-templates.mjs';
export type {ProjectTemplate} from './project-templates.mjs';
import './project-dashboard.css';
import {animationTemplates,type AnimationTemplate,createAnimationTemplateProject} from './animation-templates.mjs';
import {filmstripSamples,type FilmstripSample} from './filmstrip-samples.mjs';
export interface RecentProject {path:string;name:string;updatedAt:string;exists:boolean}
export {projectTemplates};

export function ProjectDashboard({entries,onOpen,onNew,onDuplicate,onRename,onDelete,onExport,onClose,t,standalone=false,onStartAnimation,onOpenSample}:{
 entries:RecentProject[];onOpen:(path?:string)=>Promise<void>;onNew:(template?:ProjectTemplate)=>void;
 onDuplicate:(path:string)=>Promise<void>;onRename:(path:string,name:string)=>Promise<void>;onDelete:(path:string)=>Promise<boolean>;onExport:(path:string)=>Promise<void>;onClose:()=>void;t:(s:string)=>string;
 standalone?:boolean;onStartAnimation:(template:AnimationTemplate)=>void;onOpenSample:(id:FilmstripSample['id'])=>void;
}){
 const [query,setQuery]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[animation,setAnimation]=useState<AnimationTemplate|null>(null);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const visible=entries.filter(p=>(p.name+' '+p.path).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 const content=<section className={'project-dashboard'+(standalone?' start-page':'')} role={standalone?'region':'dialog'} aria-modal={standalone?undefined:true} aria-label={t(standalone?'Start':'Project dashboard')}>
  {!standalone&&<header><h2>{t('Project dashboard')}</h2><Button title={t('Close')} onClick={onClose}><ActionIcon action="Close"/>{t('Close')}</Button></header>}
  {!standalone&&<div className="dashboard-actions"><Button title={t('New project')} className="primary" disabled={busy} onClick={()=>onNew()}><ActionIcon action="New project"/>{t('New project')}</Button>
   <Button title={t('Browse projects')} disabled={busy} onClick={()=>void run(()=>onOpen())}><ActionIcon action="Browse projects"/>{t('Browse projects')}</Button></div>}
  <div className="start-page-body">
  <section className="start-project-content">
  <div className="projects-heading"><h3>{t('Projects')}</h3>{standalone&&<div className="dashboard-actions"><Button title={t('New project')} className="primary" disabled={busy} onClick={()=>onNew()}><ActionIcon action="New project"/>{t('New project')}</Button>
   <label className="project-search"><Input aria-label={t('Search recent projects')} placeholder={t('Search recent projects')} value={query} onChange={e=>setQuery(e.target.value)}/></label></div>}</div>
  {!standalone&&<label className="project-search"><span>{t('Search recent projects')}</span><Input aria-label={t('Search recent projects')} value={query} onChange={e=>setQuery(e.target.value)}/></label>}
  <div className="dashboard-list">
   <article className="start-entry-card"><Button type="button" className="recent-project-poster" title={t('Open editor')} aria-label={t('Open editor')} onClick={onClose}><ActionIcon action="Open editor"/></Button><div className="recent-project-info"><b>{t('Editor')}</b><small>{t('Open editor')}</small></div><div className="dashboard-item-actions"><Button title={t('Open editor')} onClick={onClose}><ActionIcon action="Open editor"/></Button></div></article>
   {filmstripSamples.map(sample=><article className="start-entry-card" key={sample.id}><Button type="button" className="recent-project-poster" title={t('Open sample project')} aria-label={t(sample.name)} onClick={()=>onOpenSample(sample.id)}><img src={sample.poster} alt="" draggable={false}/></Button><div className="recent-project-info"><b>{t(sample.name)}</b><small>{t('Filmstrip sample · 2 clips · 6 seconds')}</small></div><div className="dashboard-item-actions"><Button title={t('Open sample project')} onClick={()=>onOpenSample(sample.id)}><ActionIcon action="Open"/></Button></div></article>)}
   {!entries.length&&<article className="start-entry-card"><div className="recent-project-poster empty-project-poster"><ActionIcon action="Project library"/></div><div className="recent-project-info"><b>{t('No recent projects')}</b><small>{t('Saved projects will appear here.')}</small></div><div className="dashboard-item-actions" aria-hidden="true"/></article>}
   {visible.map(p=><article key={p.path}>
    <RecentProjectSummary project={p} busy={busy} t={t} onOpen={()=>void run(()=>onOpen(p.path))}/>
    <div className="dashboard-item-actions">
     <Button title={t('Rename project')} disabled={busy||!p.exists} onClick={()=>{const name=window.prompt(t('Rename project'),p.name)?.trim();if(name&&name!==p.name)void run(()=>onRename(p.path,name));}}><ActionIcon action="Rename"/></Button>
     <Button title={t('Duplicate')} disabled={busy||!p.exists} onClick={()=>void run(()=>onDuplicate(p.path))}><ActionIcon action="Duplicate"/></Button>
     <Button title={t('Export project')} disabled={busy||!p.exists} onClick={()=>void run(()=>onExport(p.path))}><ActionIcon action="Export"/></Button>
     <Button title={t('Delete project')} disabled={busy||!p.exists} onClick={()=>void run(async()=>{await onDelete(p.path);})}><ActionIcon action="Delete"/></Button>
    </div>
   </article>)}
  </div>
  {error&&<p role="alert">{error}</p>}
  <h3>{t('Video Templates')}</h3>
  <div className="project-template-grid">
   {projectTemplates.map(template=><Button className="project-template-card" key={template.id} title={t(template.name)} disabled={busy} onClick={()=>onNew(template)}>
    <span className="template-stage" aria-hidden="true"><span className={'template-frame template-'+template.id+(template.layout==='stacked'?' stacked':'')} style={{aspectRatio:template.width+'/'+template.height}}><span/><i/></span></span>
    <strong>{t(template.name)}</strong><small>{template.width} × {template.height} · {template.duration?`${template.duration}s`:`${template.fps} fps`}</small>
   </Button>)}
  </div>
  <section className="animation-template-section" aria-labelledby="animation-template-heading">
   <header><div><h3 id="animation-template-heading">{t('Animation Templates')}</h3><p>{t('Pick a visual reference and start with an editable animated title.')}</p></div>
    <Button type="button" className="primary" disabled={!animation||busy} onClick={()=>animation&&onStartAnimation(animation)}><ActionIcon action="New project"/>{t('Start Animation')}</Button>
   </header>
   <div className="animation-template-grid" role="group" aria-label={t('Animation styles')}>
    {animationTemplates.map((template,index)=><article key={template.id} className="animation-template-card">
     <Button type="button" aria-pressed={animation?.id===template.id} title={t(template.name)} onClick={()=>setAnimation(template)}>
      <img src={'./animation-styles/'+index+'.webp'} alt="" loading="lazy"/><strong>{t(template.name)}</strong>
     </Button>
     <Button type="button" className="animation-template-info" title={t('Template info')} aria-label={t('Template info')+': '+t(template.name)} onClick={()=>setAnimation(animation?.id===template.id?null:template)}>ⓘ</Button>
     {animation?.id===template.id&&<p>{t(template.description)}</p>}
    </article>)}
   </div>
  </section>
  </section>
  </div>
 </section>;
 return standalone?content:<DialogBackdrop onDismiss={onClose} disabled={busy}>{content}</DialogBackdrop>;
}
