import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,realpath,stat,rm} from 'node:fs/promises';
import {resolve,join,relative,isAbsolute} from 'node:path';
const kinds=new Set(['image','video','speech','music','sfx']);
/**
 * Adapter protocol: one JSON request line on stdin, followed by EOF.
 * stdout contains NDJSON {"type":"progress","percent":0..100} and one
 * {"type":"result","path":"relative-file"} record. Output must be inside outputDir.
 * executable may be a path or {path,args} for an installed local adapter.
 */
export async function runGeneration(executable,request,outputRoot,onProgress=()=>{},signal){
 if(!request||!kinds.has(request.kind)||typeof request.prompt!=='string'||!request.prompt.trim()||request.prompt.length>10000)throw Error('Invalid generation request');
 const command=typeof executable==='string'?executable:executable?.path;
 const args=typeof executable==='string'?[]:executable?.args??[];
 if(!command||!Array.isArray(args)||args.some(a=>typeof a!=='string'))throw Error('Invalid generation executable');
 if(signal?.aborted)throw Error('Generation cancelled');
 await mkdir(outputRoot,{recursive:true});
 const dir=await mkdtemp(join(resolve(outputRoot),'generation-'));
 let child,timer,killTimer,abort;
 try{
  const result=await new Promise((resolveResult,reject)=>{
   let buffer='',stderr='',resultPath=null,failure=null;
   const stop=message=>{
    if(failure)return;failure=Error(message);
    if(child){child.kill();killTimer=setTimeout(()=>child.kill('SIGKILL'),2000);killTimer.unref?.();}
   };
   child=spawn(command,args,{shell:false,windowsHide:true,stdio:['pipe','pipe','pipe'],cwd:dir,
    env:typeof executable==='object'&&executable.env?{...process.env,...executable.env}:process.env});
   abort=()=>stop('Generation cancelled');
   signal?.addEventListener('abort',abort,{once:true});
   if(signal?.aborted)abort();
   timer=setTimeout(()=>stop('Generation timed out'),30*60*1000);timer.unref?.();
   const line=value=>{
    if(!value.trim())return;
    let message;try{message=JSON.parse(value);}catch{stop('Invalid generation output');return;}
    if(message.type==='progress'&&Number.isFinite(message.percent)){
     try{onProgress(Math.max(0,Math.min(100,message.percent)));}catch{stop('Progress callback failed');}
    }else if(message.type==='result'&&typeof message.path==='string'&&!resultPath)resultPath=message.path;
    else if(message.type==='error')stop('Generation failed: '+String(message.message||'adapter error').slice(0,1000));
    else stop('Invalid generation output');
   };
   child.stdout.on('data',chunk=>{
    buffer+=chunk.toString('utf8');
    if(buffer.length>1024*1024){stop('Generation output too large');return;}
    const lines=buffer.split('\n');buffer=lines.pop();for(const l of lines)line(l);
   });
   child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-4000);});
   child.stdin.on('error',()=>{});
   child.on('error',e=>{failure=e;});
   child.on('close',code=>{
    if(buffer.trim()&&!failure)line(buffer);
    if(failure)reject(failure);
    else if(code!==0)reject(Error('Generation exited '+code+': '+stderr));
    else if(!resultPath)reject(Error('Generation produced no result'));
    else resolveResult(resultPath);
   });
   child.stdin.end(JSON.stringify({...request,outputDir:dir})+'\n');
  });
  if(isAbsolute(result))throw Error('Generation result must be relative');
  const candidate=resolve(dir,result),actual=await realpath(candidate),base=await realpath(dir);
  const rel=relative(base,actual);
  if(!rel||rel.startsWith('..')||isAbsolute(rel)||!(await stat(actual)).isFile())throw Error('Invalid generation result path');
  return actual;
 }catch(e){await rm(dir,{recursive:true,force:true}).catch(()=>{});throw e;}
 finally{clearTimeout(timer);clearTimeout(killTimer);if(abort)signal?.removeEventListener('abort',abort);}
}
