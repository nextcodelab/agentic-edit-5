import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {validate} from '../src/core/project.mjs';
import {parseWhisperWords,assignSpeakerTurns} from '../src/core/transcript.mjs';
import {audioSpeedFilter} from './speed-filter.mjs';
import {buildAudioRampGraph} from './speed-ramp.mjs';
import {rampDuration} from '../src/core/speed-ramp.mjs';
const run=promisify(execFile);
async function whisperJson(project,clipId,tools,{diarize=false}={}){
 validate(project);
 if(!tools.whisper||!tools.whisperModel)throw Error('Configure Whisper executable and model paths in Tools');
 if(diarize&&!tools.diarizer)throw Error('Configure a local diarization adapter in Tools');
 const index=project.clips.findIndex(c=>c.id===clipId),clip=project.clips[index];
 const asset=project.assets.find(a=>a.id===clip?.assetId);
 if(!clip||!asset?.hasAudio)throw Error('Select a clip with audio');
 const dir=await mkdtemp(join(tmpdir(),'aep-whisper-'));
 try{
  const wav=join(dir,'audio.wav'),out=join(dir,'transcript');
  const speed=clip.speed??1;
  const ramp=clip.speedRamp?buildAudioRampGraph({segments:clip.speedRamp,fps:project.fps,audio:'0:a'}):null;
  const sourceDuration=ramp?rampDuration(clip.speedRamp).sourceFrames:clip.frames*speed;
  await run(tools.ffmpeg||'ffmpeg',['-v','error','-y','-ss',String(clip.inFrame/project.fps),'-t',String(sourceDuration/project.fps),'-i',asset.path,'-vn',
   ...(ramp?['-filter_complex',ramp.graph,'-map','['+ramp.audioLabel+']']:speed!==1?['-af',audioSpeedFilter(speed)]:[]),
   '-ar','16000','-ac','1','-c:a','pcm_s16le',wav],{windowsHide:true,maxBuffer:8*1024*1024});
  await run(tools.whisper,['-m',tools.whisperModel,'-f',wav,'-ojf','-of',out],{windowsHide:true,maxBuffer:16*1024*1024,timeout:3600000});
  const json=JSON.parse(await readFile(out+'.json','utf8'));
  if(!Array.isArray(json.transcription))throw Error('Unsupported Whisper JSON output');
  let turns;
  if(diarize){
   const speakerFile=join(dir,'speakers.json');
   const args=['--input',wav,'--output',speakerFile];
   if(tools.diarizerModel)args.push('--model',tools.diarizerModel);
   await run(tools.diarizer,args,{windowsHide:true,maxBuffer:16*1024*1024,timeout:3600000});
   turns=JSON.parse(await readFile(speakerFile,'utf8')).turns;
   if(!Array.isArray(turns))throw Error('Invalid diarization output');
  }
  const start=project.clips.slice(0,index).reduce((n,c)=>n+c.frames,0);
  return {json,start,clip,turns};
 }finally{await rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
export async function transcribeClip(project,clipId,tools){
 const {json,start,clip}=await whisperJson(project,clipId,tools);
 return json.transcription.flatMap(seg=>{
   const from=Math.max(0,Math.round(Number(seg.offsets?.from)*project.fps/1000));
   const to=Math.min(clip.frames,Math.round(Number(seg.offsets?.to)*project.fps/1000));
   const text=String(seg.text??'').trim().slice(0,240);
   return Number.isFinite(from)&&Number.isFinite(to)&&to>from&&text?[{startFrame:start+from,frames:to-from,text}]:[];
 });
}
export async function transcribeWords(project,clipId,tools,diarize=false){
 const {json,start,clip,turns}=await whisperJson(project,clipId,tools,{diarize});
 const words=parseWhisperWords(json,{fps:project.fps,maxFrames:clip.frames});
 return (turns?assignSpeakerTurns(words,turns,project.fps,clip.frames):words).map(w=>({...w,startFrame:w.startFrame+start,endFrame:w.endFrame+start}));
}
