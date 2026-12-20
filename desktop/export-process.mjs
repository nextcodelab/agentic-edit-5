import {spawn} from 'node:child_process';

/** Wait for the process to close before the caller removes temporary files. */
export function runExportProcess(command,args,options,{signal,onProgress}={}){
 if(signal?.aborted)return Promise.reject(Error('Export cancelled'));
 return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{...options,windowsHide:true});
  let buffer='',errors='',failure=null,cancelled=false;
  const abort=()=>{cancelled=true;child.kill();};
  signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)abort();
  child.stdout.on('data',chunk=>{
   buffer+=chunk;const lines=buffer.split('\n');buffer=lines.pop();
   for(const line of lines)if(line.startsWith('out_time_us='))onProgress?.(Number(line.slice(12)));
  });
  child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-8000);});
  child.on('error',error=>{failure=error;});
  child.on('close',code=>{
   signal?.removeEventListener('abort',abort);
   if(cancelled)reject(Error('Export cancelled'));
   else if(failure)reject(failure);
   else if(code!==0)reject(Error(errors||'FFmpeg exited '+code));
   else resolve();
  });
 });
}
