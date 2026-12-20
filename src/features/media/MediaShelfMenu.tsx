import { Button } from '../../components/ui';
import {ActionIcon} from '../../components/ActionIcon';
import {TimelineContextMenu,type TimelineMenuItem} from '../timeline/TimelineContextMenu';

type Translate=(label:string)=>string;

export function MediaShelfMenu({
 x,y,usage,onClose,onPreview,onAdd,onSave,onCopyPath,onRemove,t
}:{
 x:number;y:number;usage:number;t:Translate;
 onClose:()=>void;onPreview:()=>void;onAdd:()=>void;onSave:()=>void;
 onCopyPath:()=>void;onRemove:()=>void;
}){
 const item=(action:string,run:()=>void,extra:Partial<TimelineMenuItem>={}):TimelineMenuItem=>({
  action,label:t(action),run,...extra
 });
 const items:TimelineMenuItem[]=[
  item('Preview media',onPreview),
  item('Add to timeline',onAdd),
  item('Save to library',onSave),
  item('Copy file path',onCopyPath),
  {label:'',separator:true},
  item('Remove from project',onRemove,{
   disabled:usage>0,danger:true,
   title:usage>0?t('Media is used in a project sequence.'):t('Remove from project shelf')
  })
 ];
 return <TimelineContextMenu x={x} y={y} items={items} onClose={onClose}/>;
}

export function MediaShelfMenuButton({onOpen,t}:{onOpen:(x:number,y:number)=>void;t:Translate}){
 return <Button type="button" className="media-more-button" aria-label={t('Media actions')} title={t('Media actions')} aria-haspopup="menu"
  onClick={event=>{
   const bounds=event.currentTarget.getBoundingClientRect();
   onOpen(bounds.left,bounds.bottom+3);
  }}><ActionIcon action="Media actions"/></Button>;
}

export function MediaShelfCleanupButton({unused,onRemove,t}:{unused:number;onRemove:()=>void;t:Translate}){
 const label=t('Remove unused media');
 return <Button type="button" disabled={!unused} title={label} aria-label={label} onClick={onRemove}>
  <ActionIcon action="Remove unused media"/>
 </Button>;
}
