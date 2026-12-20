/** Parse SubRip cues into non-overlapping, half-open project frame ranges. */
export function parseSrt(text,{fps,totalFrames}={}){
 if(typeof text!=='string'||!Number.isInteger(fps)||fps<1||fps>120||!Number.isInteger(totalFrames)||totalFrames<1)throw Error('Invalid project timing');
 const clean=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 if(!clean)return [];
 const stamp=s=>{
  const m=s.match(/^(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if(!m||+m[2]>59||+m[3]>59)throw Error('Invalid SRT timestamp');
  return ((+m[1]*3600+ +m[2]*60+ +m[3])*1000+ +m[4]);
 };
 const cues=clean.split(/\n[ \t]*\n+/).map((block,index)=>{
  const lines=block.split('\n');if(/^\d+$/.test(lines[0].trim()))lines.shift();
  const timing=lines.shift()?.trim().match(/^(\d{2,}:\d\d:\d\d[,.]\d{3})\s*-->\s*(\d{2,}:\d\d:\d\d[,.]\d{3})(?:\s+.*)?$/);
  if(!timing)throw Error('Invalid SRT timing at cue '+(index+1));
  const from=stamp(timing[1]),to=stamp(timing[2]),startFrame=Math.round(from*fps/1000),endFrame=Math.round(to*fps/1000);
  const content=lines.join('\n').trim();
  if(to<=from||endFrame<=startFrame||endFrame>totalFrames)throw Error('SRT cue outside project bounds at cue '+(index+1));
  if(!content||content.length>240)throw Error('Invalid caption text at cue '+(index+1));
  return {startFrame,frames:endFrame-startFrame,text:content};
 }).sort((a,b)=>a.startFrame-b.startFrame);
 for(let i=1;i<cues.length;i++)if(cues[i].startFrame<cues[i-1].startFrame+cues[i-1].frames)throw Error('Overlapping SRT cues');
 return cues;
}
