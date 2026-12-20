import { Button } from '../../components/ui';
import {useEffect,useRef,useState} from 'react';
import {ActionIcon} from '../../components/ActionIcon';
import type {RecentProjectDetails} from '../../shared/types';
import type {RecentProject} from './ProjectDashboard';

function formatDuration(frames:number,fps:number){
 const seconds=Math.floor(frames/fps);
 const hours=Math.floor(seconds/3600);
 const minutes=Math.floor(seconds/60)%60;
 const pad=(value:number)=>String(value).padStart(2,'0');
 return [pad(hours),pad(minutes),pad(seconds%60),pad(frames%fps)].join(':');
}

export function RecentProjectSummary({project,busy,onOpen,t}:{
 project:RecentProject;busy:boolean;onOpen:()=>void;t:(key:string)=>string;
}){
 const ref=useRef<HTMLDivElement>(null);
 const [details,setDetails]=useState<RecentProjectDetails|null>(null);
 useEffect(()=>{
  setDetails(null);
  if(!project.exists)return;
  let live=true,requested=false;
  const load=()=>{
   if(requested)return;
   requested=true;
   void window.studio.projectDetails(project.path).then(value=>{if(live)setDetails(value);}).catch(()=>{});
  };
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    load();
    observer.disconnect();
   }
  },{rootMargin:'120px'});
  if(ref.current)observer.observe(ref.current);
  return ()=>{live=false;observer.disconnect();};
 },[project.path,project.updatedAt,project.exists]);
 const metadata=details&&[
  details.width+' × '+details.height+' · '+details.fps+' fps',
  t('Duration')+' '+formatDuration(details.durationFrames,details.fps),
  details.assetCount+' '+t('Assets'),
  details.sequenceCount+' '+t('Sequences')
 ].join(' · ');
 return <div className="recent-project-summary" ref={ref}>
  <Button type="button" className="recent-project-poster" title={t('Open project')} aria-label={t('Open')+' '+project.name}
   disabled={!project.exists||busy} onClick={onOpen}>
   {details?.poster?<img src={details.poster} alt="" draggable={false}/>:<ActionIcon action="Project library"/>}
  </Button>
  <div className="recent-project-info">
   <b>{project.name}</b>
   <small title={project.path}>{project.path}</small>
   {metadata&&<small title={metadata}>{metadata}</small>}
   <small>{project.exists?new Date(project.updatedAt).toLocaleString():t('File missing')}</small>
  </div>
 </div>;
}
