import {spawn} from 'node:child_process';
import {validate,apply} from '../src/core/project.mjs';
export async function askAssistant(project,message,tools,skills=[]){
 validate(project);
 if(typeof message!=='string'||!message.trim()||message.length>4000)throw Error('Invalid message');
 if(!tools.llama||!tools.model)throw Error('Configure the local model in Tools first');
 const context={fps:project.fps,layout:project.layout,assets:project.assets.map(({id,name,duration})=>({id,name,duration})),
 clips:project.clips,overlays:project.overlays,captions:project.captions,audio:project.audio,videoLayers:project.videoLayers,markers:project.markers};
 const prompt='You assist with video editing. Return one JSON object with message and optional action or actions array. '+
 'Allowed action types: add, trim, split, remove, move, mute, layout, overlay, caption, audio, videoLayer, updateVideoLayer, removeVideoLayer, effects, speed, updateLayer, removeLayer, markers, graphic, updateGraphic, removeGraphic. '+
 'For multiple requested edits, return actions in execution order. '+
 'Use exact IDs and frame counts. Do not invent IDs. Only propose an action when requested. '+
 'Selected local skill instructions: '+JSON.stringify(skills.map(s=>({name:s.name,text:s.text})))+'\n'+
 'Project data: '+JSON.stringify(context)+'\nUser request: '+message+'\nJSON:';
 const output=await new Promise((resolve,reject)=>{
  const child=spawn(tools.llama,['-m',tools.model,'-p',prompt,'-n','256','--no-display-prompt'],{windowsHide:true});
  let out='',err='';
  const timer=setTimeout(()=>{child.kill();reject(Error('Local model timed out'));},120000);
  child.stdout.on('data',b=>{out+=b;if(out.length>100000){child.kill();reject(Error('Model response too large'));}});
  child.stderr.on('data',b=>{err=(err+b).slice(-2000);});
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('close',code=>{clearTimeout(timer);code===0?resolve(out):reject(Error(err||'Local model failed'));});
 });
 const start=output.indexOf('{'),end=output.lastIndexOf('}');
 if(start<0||end<start)throw Error('Local model did not return a JSON response');
 const result=JSON.parse(output.slice(start,end+1));
 if(typeof result.message!=='string')throw Error('Invalid model response');
 if(result.actions){const action={type:'batch',actions:result.actions};apply(project,action);return {message:result.message,action};}
 if(result.action){apply(project,result.action);return {message:result.message,action:result.action};}
 return {message:result.message};
}
