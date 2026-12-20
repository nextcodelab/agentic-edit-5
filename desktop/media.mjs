import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { basename, resolve, join, dirname } from 'node:path';
import { mkdtemp, writeFile, copyFile, rm, rename, access } from 'node:fs/promises';
import { tmpdir, homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { validate } from '../src/core/project.mjs';
import {isStillImage,probeStillImage,stillImageInputArgs} from './still-image.mjs';
import {motionGraphicFilter} from './motion-graphics.mjs';
import {renderHyperFramesCaption} from './hyperframes-caption.mjs';
import {captionComposition} from '../src/engines/hyperframes/caption-composition.mjs';
import {prepareVisualFilters} from './visual-filters.mjs';
import {audioSpeedFilter,videoSpeedFilter} from './speed-filter.mjs';
import {buildSpeedRampGraph} from './speed-ramp.mjs';
import {rampDuration} from '../src/core/speed-ramp.mjs';
import {transitionFilters} from '../src/core/transitions.mjs';
import {transformExpressions} from '../src/core/transform-keyframes.mjs';
import {reframeCrop} from '../src/core/reframe.mjs';
import {lookFfmpegFilters} from '../src/core/visual-looks.mjs';
import {runExportProcess} from './export-process.mjs';
import {gainFilter,projectAudioLayers} from '../src/core/audio-envelope.mjs';
import {captionText} from '../src/core/caption-speaker.mjs';
import {trackHidden,trackMuted} from '../src/core/track-state.mjs';
import {buildDuckingPlan,duckFilter,layerTrackId} from '../src/core/ducking.mjs';
const run=promisify(execFile);
export async function probe(path,tools={}) {
 if(isStillImage(path))return probeStillImage(path,tools);
 const {stdout}=await run(tools.ffprobe||'ffprobe',['-v','error','-show_format','-show_streams','-of','json',path],{maxBuffer:8*1024*1024,windowsHide:true,timeout:30000});
 const data=JSON.parse(stdout);
 const video=data.streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic);
 const hasAudio=data.streams.some(s=>s.codec_type==='audio');
 if(!video&&!hasAudio)throw Error('No video or audio stream found');
 const duration=Number(data.format.duration||video?.duration||data.streams.find(s=>s.codec_type==='audio')?.duration);
 if(!(duration>0))throw Error('Media duration unavailable');
 return {path,name:basename(path),duration,kind:video?'video':'audio',width:video?.width??0,height:video?.height??0,hasAudio};
}
async function installFont(dir) {
 const candidates=process.platform==='win32'
  ? [join(process.env.WINDIR||'C:/Windows','Fonts','segoeuib.ttf'),join(process.env.WINDIR||'C:/Windows','Fonts','arialbd.ttf')]
  : ['/System/Library/Fonts/Supplemental/Arial Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
 for(const path of candidates){try{await copyFile(path,join(dir,'font.ttf'));return;}catch{}}
 throw Error('A system bold font is required to export captions');
}
export async function exportProject(project,destination,tools,progress=()=>{},signal,options={}) {
 const {shortSide, fps:outputFps, quality='balanced'}=options;
 const qualityCrf=new Map([['compact','25'],['balanced','20'],['high','16']]);
 if((shortSide!==undefined&&!([480,720,1080,2160].includes(shortSide)))||
    (outputFps!==undefined&&(!Number.isInteger(outputFps)||outputFps<1||outputFps>120))||
    !qualityCrf.has(quality))throw Error('Invalid video export settings');
 validate(project);
 if(!project.clips.length)throw Error('Add clips before exporting');
 const {width,height,fps}=project;
 if(width%2||height%2)throw Error('Export dimensions must be even');
 if(project.assets.some(a=>resolve(a.path).toLowerCase()===resolve(destination).toLowerCase()))throw Error('Export would overwrite source media');
 const work=await mkdtemp(join(tmpdir(),'aep-export-'));
 const output=join(dirname(destination),'.aep-'+randomUUID()+'.mp4');
 try{
  const args=['-hide_banner','-y'], filters=[], labels=[];
  const stacked=project.layout==='stacked', half=Math.floor(height/4)*2;
  const ducking=buildDuckingPlan(project);
  let input=0,cursor=0;
  const visualInput=(a,inFrame,seconds)=>{
   if(a.kind==='image')args.push(...stillImageInputArgs(a.path,fps,seconds));
   else args.push('-ss',String(inFrame/fps),'-t',String(seconds),'-i',resolve(a.path));
  };
  for(const c of project.clips){
   if(c.gap){
    const n=labels.length,seconds=c.frames/fps;
    filters.push('color=c=black:s='+width+'x'+height+':r='+fps+':d='+seconds+',format=yuv420p,setsar=1[v'+n+']');
    filters.push('anullsrc=r=48000:cl=stereo,atrim=duration='+seconds+',asetpts=PTS-STARTPTS[a'+n+']');
    labels.push('[v'+n+'][a'+n+']');cursor+=c.frames;continue;
   }
   const a=project.assets.find(x=>x.id===c.assetId), seconds=c.frames/fps, v=input++;
   const speed=c.speed??1,ramp=c.speedRamp?rampDuration(c.speedRamp):null;
   visualInput(a,c.inFrame,ramp?ramp.sourceFrames/fps:seconds*speed);
   let audio;
   if(a.hasAudio&&!c.muted&&!trackMuted(project,'main'))audio=v;
   else{audio=input++;args.push('-f','lavfi','-t',String(seconds),'-i','anullsrc=r=48000:cl=stereo');}
   const n=labels.length;
   const targetHeight=stacked?half:height;
   const sizing=stacked
    ? 'scale='+width+':'+half+':force_original_aspect_ratio=increase,crop='+width+':'+half
    : 'scale='+width+':'+height+':force_original_aspect_ratio=decrease,pad='+width+':'+height+':(ow-iw)/2:(oh-ih)/2';
   let videoStream=v+':v',audioStream=audio+':a';
   if(ramp){
    const graph=buildSpeedRampGraph({segments:c.speedRamp,fps,video:videoStream,audio:audio===v?audioStream:null,prefix:'cr'+n});
    filters.push(graph.graph);videoStream=graph.videoLabel;if(graph.audioLabel)audioStream=graph.audioLabel;
   }
   const rate=speed===1?'fps='+fps:videoSpeedFilter(speed,fps);
   let visual='['+videoStream+']'+(c.reframe?rate+','+reframeCrop(width,targetHeight,c.reframe)+',setsar=1':sizing+',setsar=1,'+rate)+',format=yuv420p,trim=duration='+seconds+',setpts=PTS-STARTPTS';
   const looks=lookFfmpegFilters(c.looks??[],{width,height:targetHeight});if(looks)visual+=','+looks;
   const e=c.effects;
   if(e){
    if(e.zoomStart!==1||e.zoomEnd!==1){
     const z=e.zoomStart+'+('+String(e.zoomEnd-e.zoomStart)+')*on/'+Math.max(1,c.frames-1);
     visual+=",zoompan=z='"+z+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s="+width+'x'+targetHeight+':fps='+fps;
    }
    visual+=',eq=brightness='+((e.brightness-1)*0.5)+':contrast='+e.contrast+':saturation='+e.saturation;
    if(e.fadeIn)visual+=',fade=t=in:st=0:d='+e.fadeIn/fps;
    if(e.fadeOut)visual+=',fade=t=out:st='+((c.frames-e.fadeOut)/fps)+':d='+e.fadeOut/fps;
   }
   if(stacked)visual+=',pad='+width+':'+height+':0:0';
   if(trackHidden(project,'main'))visual+=',drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill';
   filters.push(visual+'[v'+n+']');
   filters.push('['+audioStream+']'+(audio===v&&!ramp&&speed!==1?audioSpeedFilter(speed)+',':'')+'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,'+gainFilter(c.volume??1,c.gainKeys,c.frames,fps)+','+duckFilter(project,ducking,'main',cursor,c.frames)+',apad,atrim=duration='+seconds+',asetpts=PTS-STARTPTS[a'+n+']');
   cursor+=c.frames;
   labels.push('[v'+n+'][a'+n+']');
  }
  if(project.clips.some(c=>c.transition)){
   const transitions=transitionFilters(project.clips,fps,project.clips.map((_,i)=>'v'+i));
   filters.push(...transitions.filters,'['+transitions.output+']null[base]',
    project.clips.map((_,i)=>'[a'+i+']').join('')+'concat=n='+labels.length+':v=0:a=1[outa]');
  }else filters.push(labels.join('')+'concat=n='+labels.length+':v=1:a=1[base][outa]');
  const audioLabels=['[outa]'];
  let audioIndex=0;
  for(const layer of projectAudioLayers(project)){
   const a=project.assets.find(x=>x.id===layer.assetId), v=input++;
   args.push('-ss',String(layer.inFrame/fps),'-t',String(layer.frames/fps),'-i',a.path);
   filters.push('['+v+':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS,'+gainFilter(layer.volume,layer.gainKeys,layer.frames,fps)+','+duckFilter(project,ducking,layerTrackId(project,layer),layer.startFrame,layer.frames,layer)+',adelay='+Math.round(layer.startFrame/fps*1000)+':all=1[extraa'+audioIndex+']');
   audioLabels.push('[extraa'+audioIndex+++']');
  }
  if(audioIndex)filters.push(audioLabels.join('')+'amix=inputs='+audioLabels.length+':duration=first:normalize=0[mixedaudio]');
  let current='base', k=0;
  if(stacked&&!trackHidden(project,'support'))for(const layer of project.overlays??[]){
   const a=project.assets.find(x=>x.id===layer.assetId), v=input++, seconds=layer.frames/fps, start=layer.startFrame/fps;
   visualInput(a,layer.inFrame,seconds);
   filters.push('['+v+':v]scale='+width+':'+(height-half)+':force_original_aspect_ratio=increase,crop='+width+':'+(height-half)+',setsar=1,fps='+fps+',setpts=PTS-STARTPTS+'+start+'/TB[ov'+k+']');
   filters.push('['+current+'][ov'+k+']overlay=0:'+half+":eof_action=pass:enable='gte(t,"+start+")*lt(t,"+(start+seconds)+")'[mix"+k+']');
   current='mix'+k++;
  }
  for(const layer of [...(project.videoLayers??[])].filter(l=>!trackHidden(project,'video:'+l.track)).sort((a,b)=>a.track-b.track||a.startFrame-b.startFrame)){
   const a=project.assets.find(x=>x.id===layer.assetId),v=input++,seconds=layer.frames/fps,start=layer.startFrame/fps;
   visualInput(a,layer.inFrame,seconds);
   const sw=Math.max(2,Math.floor(width*layer.scale/2)*2),sh=Math.max(2,Math.floor(height*layer.scale/2)*2);
   const visual=await prepareVisualFilters(layer.visual??{},work);
   const looks=lookFfmpegFilters(layer.visual?.looks??[],{width:sw,height:sh});
   const animated=!!layer.keyframes?.length,expr=animated?transformExpressions(layer,layer.keyframes):null;
   const scaling=expr?"scale=w='max(2,trunc("+width+'*('+expr.scale+")/2)*2)':h='max(2,trunc("+height+'*('+expr.scale+")/2)*2)':force_original_aspect_ratio=decrease:eval=frame":'scale='+sw+':'+sh+':force_original_aspect_ratio=decrease';
   const alpha=expr?",format=gbrap,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*("+expr.opacity.replace(/\bn\b/g,'N')+")',format=rgba":',format=rgba,colorchannelmixer=aa='+layer.opacity;
   filters.push('['+v+':v]fps='+fps+','+scaling+',setsar=1,'+(looks?looks+',':'')+(visual?visual+',':'')+ 'format=rgba'+alpha+',setpts=PTS-STARTPTS+'+start+'/TB[vl'+k+']');
   const px=expr?"'("+expr.x.replace(/\bt\b/g,'(t-'+start+')').replace(/\bn\b/g,'(t*'+fps+')')+")*W-w/2'":layer.x+'*W-w/2';
   const py=expr?"'("+expr.y.replace(/\bt\b/g,'(t-'+start+')').replace(/\bn\b/g,'(t*'+fps+')')+")*H-h/2'":layer.y+'*H-h/2';
   filters.push('['+current+'][vl'+k+']overlay=x='+px+':y='+py+":eof_action=pass:format=auto:enable='gte(t,"+start+")*lt(t,"+(start+seconds)+")'[vcomp"+k+']');
   current='vcomp'+k++;
  }
  for(const graphic of trackHidden(project,'graphics')?[]:project.graphics??[]){
   const result=await motionGraphicFilter(graphic,{width,height,fps,workDir:work,input:current,index:k++});
   filters.push(...result.filters);current=result.output;
  }
  const captions=trackHidden(project,'caption')?[]:project.captions??[];
  const animatedCount=captions.filter(c=>c.style?.hyperframes).length;
  const captionRenderBudget=animatedCount?30:0;
  let renderedCaptions=0;
  if(captions.some(c=>!c.style?.hyperframes))await installFont(work);
  if(animatedCount)progress(0);
  for(const c of captions){
   if(c.style?.hyperframes){
    const html=captionComposition({caption:{...c,text:captionText(c)},width,height,fps});
    const overlay=await renderHyperFramesCaption(html,{workDir:work,fps,tools,signal});
    args.push('-i',overlay);
    const layer='animatedcaption'+k, output='cap'+k++, overlayInput=input++;
    filters.push('['+overlayInput+':v]format=rgba,setpts=PTS-STARTPTS+'+c.startFrame+'/'+fps+'/TB['+layer+']');
    filters.push('['+current+']['+layer+']overlay=eof_action=pass:repeatlast=0:format=auto['+output+']');
    current=output;
    progress(Math.floor(++renderedCaptions/animatedCount*captionRenderBudget));
    continue;
   }
   const file='caption'+k+'.txt', start=c.startFrame/fps, end=(c.startFrame+c.frames)/fps;
   await writeFile(join(work,file),captionText(c),'utf8');
   const s=c.style??{fontSize:.045,color:'#ffffff',outline:'#000000',x:.5,y:.5,align:'center',fadeIn:0,fadeOut:0};
   const x='w*'+s.x+(s.align==='left'?'':s.align==='right'?'-text_w':'-text_w/2');
   let alpha='1';
   if(s.fadeIn||s.fadeOut){const fi=s.fadeIn/fps,fo=s.fadeOut/fps;
    if(fo)alpha='if(gt(t,'+(end-fo)+'),max(0,('+end+'-t)/'+fo+'),1)';
    if(fi)alpha='if(lt(t,'+(start+fi)+'),max(0,(t-'+start+')/'+fi+'),'+alpha+')';
   }
   filters.push('['+current+']drawtext=fontfile=font.ttf:textfile='+file+':expansion=none:fontcolor=0x'+s.color.slice(1)+':fontsize='+Math.round(width*s.fontSize)+':borderw=3:bordercolor=0x'+s.outline.slice(1)+":x='"+x+"':y='h*"+s.y+"-text_h/2':alpha='"+alpha+"':enable='gte(t,"+start+")*lt(t,"+end+")'[cap"+k+']');
   current='cap'+k++;
  }
  if(shortSide!==undefined||outputFps!==undefined){
   const outputFilters=[];
   if(shortSide!==undefined){
    const ratio=shortSide/Math.min(width,height);
    const even=value=>Math.max(2,Math.round(value*ratio/2)*2);
    outputFilters.push('scale='+even(width)+':'+even(height)+':flags=lanczos');
   }
   if(outputFps!==undefined)outputFilters.push('fps='+outputFps);
   filters.push('['+current+']'+outputFilters.join(',')+'[exportvideo]');
   current='exportvideo';
  }
  args.push('-filter_complex',filters.join(';'),'-map','['+current+']','-map',audioIndex?'[mixedaudio]':'[outa]','-c:v','libx264','-preset','medium','-crf',qualityCrf.get(quality),'-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-progress','pipe:1','-nostats',output);
  const total=project.clips.reduce((n,c)=>n+c.frames,0)/fps;
  await runExportProcess(tools.ffmpeg||'ffmpeg',args,{cwd:work},{signal,onProgress:us=>{
   if(Number.isFinite(us))progress(Math.min(99,Math.max(0,Math.floor(captionRenderBudget+us/1e6/total*(100-captionRenderBudget)))));
  }});
  if(signal?.aborted)throw Error('Export cancelled');
  await rename(output,destination);progress(100);return destination;
 }finally{await rm(work,{recursive:true,force:true}).catch(()=>{});await rm(output,{force:true}).catch(()=>{});}
}
