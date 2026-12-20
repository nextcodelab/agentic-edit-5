import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {extname,basename,resolve} from 'node:path';

const run=promisify(execFile);
const extensions=new Set(['.png','.jpg','.jpeg','.webp','.bmp','.tif','.tiff']);
export function isStillImage(path){
 return typeof path==='string'&&extensions.has(extname(path).toLowerCase());
}

/** Probe a local still image; image streams have no useful duration of their own. */
export async function probeStillImage(path,tools={},duration=5){
 if(!isStillImage(path))throw Error('Unsupported still image');
 if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid image duration');
 const absolute=resolve(path);
 const {stdout}=await run(tools.ffprobe||'ffprobe',[
  '-v','error','-f','image2','-pattern_type','none','-select_streams','v:0','-show_entries','stream=codec_type,width,height',
  '-of','json',absolute
 ],{windowsHide:true,maxBuffer:1024*1024,timeout:30000});
 const stream=JSON.parse(stdout).streams?.[0];
 if(stream?.codec_type!=='video'||!Number.isInteger(stream.width)||!Number.isInteger(stream.height)||stream.width<1||stream.height<1)
  throw Error('Image dimensions unavailable');
 return {path:absolute,name:basename(absolute),kind:'image',duration,width:stream.width,height:stream.height,hasAudio:false};
}

/** Input arguments for a still image. Pass the requested clip duration in seconds. */
export function stillImageInputArgs(path,fps,seconds){
 if(!isStillImage(path)||!Number.isInteger(fps)||fps<1||fps>120||!Number.isFinite(seconds)||seconds<=0)
  throw Error('Invalid still image input');
 return ['-f','image2','-pattern_type','none','-loop','1','-framerate',String(fps),'-t',String(seconds),'-i',resolve(path)];
}
