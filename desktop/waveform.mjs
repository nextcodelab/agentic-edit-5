import {spawn} from 'node:child_process';
import {stat} from 'node:fs/promises';
const cache=new Map(),rate=8000;
/** Compute normalized absolute peaks with bounded memory. Duration and start are seconds. */
export async function computeWaveform(path,{start=0,duration,bins=256}={},tools={}){
 if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0||duration>86400||
  !Number.isInteger(bins)||bins<1||bins>4096)throw Error('Invalid waveform range');
 const info=await stat(path);
 const key=JSON.stringify([path,info.size,info.mtimeMs,start,duration,bins,tools.ffmpeg||'ffmpeg']);
 if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit;}
 const task=new Promise((resolve,reject)=>{
  const child=spawn(tools.ffmpeg||'ffmpeg',['-v','error','-nostdin','-ss',String(start),'-t',String(duration),'-i',path,'-map','0:a:0','-vn','-ac','1','-ar',String(rate),'-f','s16le','pipe:1'],{windowsHide:true});
  const peaks=new Float32Array(bins),expected=Math.max(1,Math.round(duration*rate));
  let index=0,carry=null,errors='';
  const consume=value=>{const bin=Math.min(bins-1,Math.floor(index++*bins/expected));const amplitude=Math.abs(value)/32768;if(amplitude>peaks[bin])peaks[bin]=amplitude;};
  child.stdout.on('data',chunk=>{
   let i=0;
   if(carry!==null&&chunk.length){const v=carry|(chunk[0]<<8);consume(v>=32768?v-65536:v);carry=null;i=1;}
   for(;i+1<chunk.length;i+=2)consume(chunk.readInt16LE(i));
   if(i<chunk.length)carry=chunk[i];
  });
  child.stderr.on('data',c=>{errors=(errors+c).slice(-4000);});
  child.on('error',reject);
  child.on('close',code=>code===0?resolve(Array.from(peaks)):reject(Error(errors||'Waveform analysis failed')));
 });
 cache.set(key,task);
 if(cache.size>128)cache.delete(cache.keys().next().value);
 try{return await task;}catch(e){cache.delete(key);throw e;}
}
