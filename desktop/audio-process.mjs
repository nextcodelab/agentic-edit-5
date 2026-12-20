import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {probe} from './media.mjs';
import {analyzeLoudness} from './audio-loudness.mjs';
const run=promisify(execFile);

/** Produce a new WAV from local sources. Original media is never modified. */
export async function processAudio(request,project,outputRoot,tools={}){
 const {kind,assetId,voiceAssetId,target=-16}=request??{};
 if(!['duck','center','normalize'].includes(kind))throw Error('Invalid audio processing mode');
 const source=project.assets.find(a=>a.id===assetId&&a.hasAudio);
 const voice=project.assets.find(a=>a.id===voiceAssetId&&a.hasAudio);
 if(!source||(kind==='duck'&&(!voice||voice.id===source.id)))throw Error('Select valid audio sources');
 await mkdir(outputRoot,{recursive:true});
 const id=randomUUID(),temp=join(outputRoot,'.audio-'+id+'.wav'),out=join(outputRoot,kind+' '+id+'.wav');
 const args=['-v','error','-nostdin','-n','-i',source.path];
 try{
  if(kind==='duck'){
   args.push('-i',voice.path,'-filter_complex','[0:a]aformat=sample_rates=48000:channel_layouts=stereo[m];[1:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[side][v];[m][side]sidechaincompress=threshold=0.035:ratio=8:attack=20:release=300[d];[d][v]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[out]','-map','[out]');
  }else if(kind==='center'){
   args.push('-af','aformat=channel_layouts=stereo,pan=mono|c0=0.5*FL+0.5*FR');
  }else{
   const loud=await analyzeLoudness(source.path,tools,{target});
   args.push('-af','volume='+loud.gainDb+'dB');
  }
  args.push('-vn','-c:a','pcm_s16le','-ar','48000',temp);
  await run(tools.ffmpeg||'ffmpeg',args,{windowsHide:true,maxBuffer:1024*1024});
  await rename(temp,out);return await probe(out,tools);
 }finally{await rm(temp,{force:true}).catch(()=>{});}
}
