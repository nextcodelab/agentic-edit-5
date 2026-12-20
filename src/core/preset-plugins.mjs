import {apply} from './project.mjs';
const idPattern=/^[a-z0-9][a-z0-9_-]{0,63}$/;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const keys=(x,allowed)=>Object.keys(x).every(k=>allowed.includes(k));
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
/** Declarative presets contain only a small allowlist of editor actions. */
export function validatePreset(p){
 if(!object(p)||!keys(p,['format','id','name','description','actions'])||p.format!==1||typeof p.id!=='string'||!idPattern.test(p.id)||
  typeof p.name!=='string'||!p.name.trim()||p.name.length>80||typeof p.description!=='string'||p.description.length>500||
  !Array.isArray(p.actions)||!p.actions.length||p.actions.length>20)throw Error('Invalid preset manifest');
 for(const a of p.actions){
  if(!object(a))throw Error('Invalid preset action');
  let ok=false;
  switch(a.type){
   case 'mute':ok=keys(a,['type','clipId'])&&a.clipId==='$clip';break;
   case 'split':ok=keys(a,['type','clipId','offset'])&&a.clipId==='$clip'&&a.offset==='$clipOffset';break;
   case 'caption':ok=keys(a,['type','startFrame','frames','text'])&&a.startFrame==='$frame'&&integer(a.frames,1,3600)&&typeof a.text==='string'&&!!a.text.trim()&&a.text.length<=240;break;
   case 'layout':ok=keys(a,['type','layout'])&&['fit','stacked'].includes(a.layout);break;
  }
  if(!ok)throw Error('Unsupported preset action');
 }
 return p;
}
/** Resolve context placeholders and validate the entire batch against the current project. */
export function instantiatePreset(preset,project,{clipId=null,frame=0}={}){
 validatePreset(preset);
 if(!Number.isInteger(frame)||frame<0)throw Error('Invalid playhead');
 let cursor=0,clipOffset=null;
 for(const c of project.clips){if(c.id===clipId)clipOffset=frame-cursor;cursor+=c.frames;}
 const actions=preset.actions.map(a=>{
  if(a.clipId==='$clip'&&clipOffset===null)throw Error('Select a clip first');
  return {...a,...(a.clipId==='$clip'?{clipId}:{}),...(a.offset==='$clipOffset'?{offset:clipOffset}:{}),...(a.startFrame==='$frame'?{startFrame:frame}:{})};
 });
 const batch={type:'batch',actions};
 apply(project,batch);
 return batch;
}
