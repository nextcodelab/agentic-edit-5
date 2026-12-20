import {normalizeSpeedRamp,rampDuration,rampSourceOffset} from '../src/core/speed-ramp.mjs';
import {audioSpeedFilter} from './speed-filter.mjs';

/**
 * Build an FFmpeg filter_complex fragment from untrimmed source streams.
 * sourceStart is in project frames. Stream labels omit brackets.
 * Returns output label names and exact timeline duration in frames.
 */
export function buildSpeedRampGraph({segments,fps=30,sourceStart=0,video='0:v',audio=null,prefix='ramp'}={}){
 const list=normalizeSpeedRamp(segments);
 if(!Number.isInteger(fps)||fps<1||fps>120||!Number.isInteger(sourceStart)||sourceStart<0||
  typeof prefix!=='string'||!/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(prefix))throw Error('Invalid ramp graph settings');
 const validLabel=s=>typeof s==='string'&&/^(?:[0-9]+:[va](?::[0-9]+)?|[A-Za-z][A-Za-z0-9_]*)$/.test(s);
 if(!validLabel(video)||(audio!==null&&!validLabel(audio)))throw Error('Invalid stream label');
 const n=list.length,graph=[],vIn=[],aIn=[],vOut=[],aOut=[];
 const num=x=>String(Number(x.toFixed(10)));
 for(let i=0;i<n;i++){vIn.push(prefix+'vi'+i);aIn.push(prefix+'ai'+i);}
 graph.push('['+video+']fps='+fps+',split='+n+vIn.map(s=>'['+s+']').join(''));
 if(audio)graph.push('['+audio+']asplit='+n+aIn.map(s=>'['+s+']').join(''));
 let frame=0;
 for(let i=0;i<n;i++){
  const s=list[i],start=(sourceStart+rampSourceOffset(list,frame))/fps;
  const end=(sourceStart+rampSourceOffset(list,frame+s.frames))/fps,duration=s.frames/fps;
  const vo=prefix+'vs'+i,ao=prefix+'as'+i;
  graph.push('['+vIn[i]+']trim=start_frame='+Math.floor(start*fps+1e-8)+':end_frame='+Math.ceil(end*fps-1e-8)+',setpts=(PTS-STARTPTS)/'+num(s.speed)+
   ',fps='+fps+',tpad=stop_mode=clone:stop_duration='+num(duration)+',trim=end_frame='+s.frames+',setpts=PTS-STARTPTS['+vo+']');
  vOut.push('['+vo+']');
  if(audio){
   graph.push('['+aIn[i]+']atrim=start='+num(start)+':end='+num(end)+',asetpts=PTS-STARTPTS,'+
    audioSpeedFilter(s.speed)+',apad=whole_dur='+num(duration)+',atrim=duration='+num(duration)+',asetpts=PTS-STARTPTS['+ao+']');
   aOut.push('['+ao+']');
  }
  frame+=s.frames;
 }
 const videoLabel=prefix+'video',audioLabel=audio?prefix+'audio':null;
 graph.push(vOut.join('')+'concat=n='+n+':v=1:a=0['+videoLabel+']');
 if(audio)graph.push(aOut.join('')+'concat=n='+n+':v=0:a=1['+audioLabel+']');
 return {graph:graph.join(';'),videoLabel,audioLabel,...rampDuration(list)};
}

/** Audio-only counterpart for WAV export. Input labels omit brackets. */
export function buildAudioRampGraph({segments,fps=30,audio='0:a',prefix='aramp'}={}){
 const list=normalizeSpeedRamp(segments);
 if(!Number.isInteger(fps)||fps<1||fps>120||!/^(?:[0-9]+:a|[A-Za-z][A-Za-z0-9_]*)$/.test(audio)||
  !/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(prefix))throw Error('Invalid audio ramp settings');
 const graph=[],inputs=list.map((_,i)=>prefix+'in'+i),outputs=[];
 const num=x=>String(Number(x.toFixed(10)));
 graph.push('['+audio+']asplit='+list.length+inputs.map(s=>'['+s+']').join(''));
 let frame=0;
 for(const [i,s] of list.entries()){
  const start=rampSourceOffset(list,frame)/fps,end=rampSourceOffset(list,frame+s.frames)/fps,duration=s.frames/fps,out=prefix+'out'+i;
  graph.push('['+inputs[i]+']atrim=start='+num(start)+':end='+num(end)+',asetpts=PTS-STARTPTS,'+audioSpeedFilter(s.speed)+
   ',apad=whole_dur='+num(duration)+',atrim=duration='+num(duration)+',asetpts=PTS-STARTPTS['+out+']');
  outputs.push('['+out+']');frame+=s.frames;
 }
 const audioLabel=prefix+'audio';graph.push(outputs.join('')+'concat=n='+list.length+':v=0:a=1['+audioLabel+']');
 return {graph:graph.join(';'),audioLabel};
}
