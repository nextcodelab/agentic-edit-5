import {clipSourcePosition,clipTimelinePosition} from './clip-time.mjs';
import {normalizeSpeaker} from './caption-speaker.mjs';

const msStamp=s=>{
 if(typeof s!=='string')return null;
 const m=s.match(/^(\d+):(\d\d):(\d\d)[,.](\d{3})$/);
 return m?((+m[1]*3600+ +m[2]*60+ +m[3])*1000+ +m[4]):null;
};
function times(item){
 const a=item?.offsets?.from??msStamp(item?.timestamps?.from),b=item?.offsets?.to??msStamp(item?.timestamps?.to);
 return Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>a?[a,b]:null;
}

/** Parse whisper.cpp -ojf output. Frame ranges are half-open on the timeline. */
export function parseWhisperWords(json,{fps=30,offsetFrame=0,maxFrames=Infinity}={}){
 if(!Number.isInteger(fps)||fps<1||fps>120||!Number.isInteger(offsetFrame)||offsetFrame<0||
   !(maxFrames>0)||!Array.isArray(json?.transcription))throw Error('Invalid transcript');
 const result=[];
 const emit=(text,from,to,estimated)=>{
  const start=Math.max(0,Math.floor(from*fps/1000)),end=Math.min(maxFrames,Math.ceil(to*fps/1000));
  if(text.trim()&&end>start)result.push({text:text.trim(),startFrame:offsetFrame+start,endFrame:offsetFrame+end,estimated});
 };
 for(const seg of json.transcription){
  const tokens=Array.isArray(seg.tokens)?seg.tokens.filter(t=>typeof t.text==='string'&&!/^\[_.*_\]$/.test(t.text)&&!/^<\|.*\|>$/.test(t.text)):[];
  if(tokens.length&&tokens.every(t=>times(t))){
   let word=null;
   const flush=()=>{if(word){emit(word.text,word.from,word.to,false);word=null;}};
   for(const token of tokens){
    const [from,to]=times(token),parts=token.text.match(/\s+|\S+/g)??[];
    for(const part of parts){
     if(/^\s+$/.test(part)){flush();continue;}
     if(!word)word={text:'',from,to};
     word.text+=part;word.to=Math.max(word.to,to);
    }
   }
   flush();
  }else{
   const range=times(seg),words=String(seg.text??'').trim().split(/\s+/).filter(Boolean);
   if(!range||!words.length)continue;
   const [from,to]=range;
   words.forEach((w,i)=>emit(w,from+(to-from)*i/words.length,from+(to-from)*(i+1)/words.length,true));
  }
 }
 return result.sort((a,b)=>a.startFrame-b.startFrame);
}

/** Find case-insensitive word sequences, returning word indices and frame ranges. */
export function searchWords(words,query){
 const normalize=s=>s.toLocaleLowerCase().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu,'');
 const terms=String(query).trim().split(/\s+/).map(normalize).filter(Boolean),hits=[];
 if(!terms.length)return hits;
 for(let i=0;i+terms.length<=words.length;i++){
  if(terms.every((term,j)=>normalize(words[i+j].text)===term))hits.push({index:i,count:terms.length,startFrame:words[i].startFrame,endFrame:words[i+terms.length-1].endFrame});
 }
 return hits;
}

/** Only propose cuts between measured words, preserving padding on both sides. */
export function findPauses(words,{minFrames=15,paddingFrames=3}={}){
 if(!Number.isInteger(minFrames)||minFrames<1||!Number.isInteger(paddingFrames)||paddingFrames<0)throw Error('Invalid pause bounds');
 const pauses=[];
 for(let i=1;i<words.length;i++){
  const a=words[i-1],b=words[i];if(a.estimated||b.estimated)continue;
  const startFrame=a.endFrame+paddingFrames,endFrame=b.startFrame-paddingFrames;
  if(endFrame-startFrame>=minFrames)pauses.push({startFrame,endFrame,frames:endFrame-startFrame});
 }
 return pauses;
}

/** Transcripts live in source seconds, so clip moves, trims, cuts and retiming
 * preserve the original words without a new transcription job. */
export function normalizeSourceTranscript(words,duration){
 if(!Array.isArray(words)||words.length>100000)throw Error('Invalid source transcript');
 let previous=-Infinity;
 return words.map(w=>{
  if(!w||typeof w.text!=='string'||!w.text.trim()||w.text.length>240||typeof w.estimated!=='boolean'||
   !Number.isFinite(w.startSeconds)||!Number.isFinite(w.endSeconds)||w.startSeconds<0||w.endSeconds<=w.startSeconds||
   w.endSeconds>duration+1e-6||w.startSeconds<previous)throw Error('Invalid source transcript word');
  previous=w.startSeconds;
  const speaker=normalizeSpeaker(w.speaker);
  return {text:w.text.trim(),startSeconds:w.startSeconds,endSeconds:w.endSeconds,estimated:w.estimated,...(speaker?{speaker}:{})};
 });
}

export function clipSourceTranscript(project,clipId,words){
 const index=project.clips.findIndex(c=>c.id===clipId),clip=project.clips[index];
 const asset=project.assets.find(a=>a.id===clip?.assetId);
 if(!asset?.hasAudio||!Array.isArray(words))throw Error('Select a clip with audio');
 const offset=project.clips.slice(0,index).reduce((n,c)=>n+c.frames,0);
 const fps=project.fps, start=clip.inFrame/fps,end=clipSourcePosition(clip,clip.frames)/fps;
 const projected=words.map(w=>({text:w.text,estimated:w.estimated,speaker:w.speaker,
  startSeconds:clipSourcePosition(clip,w.startFrame-offset)/fps,endSeconds:clipSourcePosition(clip,w.endFrame-offset)/fps}));
 const retained=(clip.transcript??[]).filter(w=>w.endSeconds<=start||w.startSeconds>=end);
 return normalizeSourceTranscript([...retained,...projected].sort((a,b)=>a.startSeconds-b.startSeconds),asset.duration);
}

export function timelineTranscript(project,clipId){
 const index=project.clips.findIndex(c=>c.id===clipId),clip=project.clips[index];
 if(!clip||clip.gap)return [];
 const fps=project.fps,offset=project.clips.slice(0,index).reduce((n,c)=>n+c.frames,0);
 const sourceStart=clip.inFrame,sourceEnd=clipSourcePosition(clip,clip.frames);
 return (clip.transcript??[]).flatMap((w,sourceIndex)=>{
  const start=Math.max(sourceStart,w.startSeconds*fps),end=Math.min(sourceEnd,w.endSeconds*fps);
  if(end<=start+1e-7)return [];
  const startFrame=offset+Math.max(0,Math.floor(clipTimelinePosition(clip,start)+1e-7));
  const endFrame=offset+Math.min(clip.frames,Math.ceil(clipTimelinePosition(clip,end)-1e-7));
  return endFrame>startFrame?[{text:w.text,estimated:w.estimated,speaker:w.speaker,sourceIndex,startFrame,endFrame}]:[];
 });
}

/** Group words into independently editable caption cues. */
export function transcriptCaptions(words,fps,{maxWords=9,maxSeconds=3,maxCharacters=84}={}){
 if(!Number.isInteger(fps)||fps<1||!Number.isInteger(maxWords)||maxWords<1)throw Error('Invalid caption settings');
 const cues=[];let current=null,count=0;
 const flush=()=>{if(current)cues.push(current);current=null;count=0;};
 for(const w of words){
  const speaker=normalizeSpeaker(w.speaker),text=w.text.trim();
  if(!text)continue;
  if(current&&(speaker!==(current.speaker??'')||count>=maxWords||w.endFrame-current.startFrame>maxSeconds*fps||
   w.startFrame-(current.startFrame+current.frames)>fps/2||current.text.length+text.length+1>maxCharacters))flush();
  if(!current){
   const prev=cues.at(-1),startFrame=Math.max(w.startFrame,prev?prev.startFrame+prev.frames:0);
   if(w.endFrame<=startFrame)continue;
   current={startFrame,frames:w.endFrame-startFrame,text,...(speaker?{speaker}:{})};count=1;
  }else{current={...current,text:current.text+' '+text,frames:Math.max(current.frames,w.endFrame-current.startFrame)};count++;}
 }
 flush();return cues;
}

/** Assign each ASR word the turn with the greatest audible overlap. */
export function assignSpeakerTurns(words,turns,fps,maxFrames){
 if(!Array.isArray(turns)||turns.length>100000)throw Error('Invalid diarization output');
 const normalized=turns.map(t=>{
  const speaker=normalizeSpeaker(t?.speaker);
  if(!speaker||!Number.isFinite(t?.startSeconds)||!Number.isFinite(t?.endSeconds)||t.startSeconds<0||
   t.endSeconds<=t.startSeconds||t.endSeconds>maxFrames/fps+1)throw Error('Invalid speaker turn');
  return {speaker,start:t.startSeconds*fps,end:t.endSeconds*fps};
 }).sort((a,b)=>a.start-b.start);
 let index=0;const active=[];
 return words.map(w=>{
  while(index<normalized.length&&normalized[index].start<w.endFrame)active.push(normalized[index++]);
  for(let i=active.length-1;i>=0;i--)if(active[i].end<=w.startFrame)active.splice(i,1);
  let speaker,best=0;
  for(const turn of active){const overlap=Math.min(w.endFrame,turn.end)-Math.max(w.startFrame,turn.start);
   if(overlap>best){best=overlap;speaker=turn.speaker;}}
  return speaker?{...w,speaker}:w;
 });
}
