import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,writeFile,rm,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {probe} from './media.mjs';
const run=promisify(execFile);

/** Save microphone data to a new local WAV. Never overwrite existing media. */
export async function saveVoiceRecording(bytes,mime,directory,tools={}){
 const data=bytes instanceof ArrayBuffer?Buffer.from(bytes):bytes instanceof Uint8Array?Buffer.from(bytes):null;
 if(!data?.length||data.length>200*1024*1024)throw Error('Invalid recording size');
 const type=String(mime).split(';')[0].trim().toLowerCase();
 const ext={'audio/webm':'webm','video/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','video/mp4':'mp4','audio/wav':'wav','audio/x-wav':'wav'}[type];
 if(!ext||typeof directory!=='string'||!directory)throw Error('Unsupported recording format');
 await mkdir(directory,{recursive:true});
 const id=randomUUID(),input=join(directory,'.recording-'+id+'.'+ext),temp=join(directory,'.recording-'+id+'.wav'),output=join(directory,'Voice-over '+id+'.wav');
 try{
  await writeFile(input,data,{flag:'wx'});
  await run(tools.ffmpeg||'ffmpeg',['-v','error','-nostdin','-n','-i',input,'-map','0:a:0','-vn','-c:a','pcm_s16le','-ar','48000','-ac','1',temp],{windowsHide:true,maxBuffer:1024*1024});
  await rename(temp,output);return await probe(output,tools);
 }finally{await rm(input,{force:true}).catch(()=>{});await rm(temp,{force:true}).catch(()=>{});}
}
