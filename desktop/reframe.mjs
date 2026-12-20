import {spawn} from 'node:child_process';
import {resolve} from 'node:path';

const W=64,H=36,FRAME_BYTES=W*H*3;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

/** Estimate a center from local contrast and saturation in an RGB frame. */
export function saliencyCenter(rgb,width=W,height=H){
 if(!(rgb instanceof Uint8Array)||!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||rgb.length!==width*height*3)
  throw Error('Invalid RGB frame');
 const luma=new Float32Array(width*height);
 for(let i=0;i<luma.length;i++)luma[i]=rgb[i*3]*0.2126+rgb[i*3+1]*0.7152+rgb[i*3+2]*0.0722;
 let sum=0,sx=0,sy=0;
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x,r=rgb[i*3],g=rgb[i*3+1],b=rgb[i*3+2];
  const edge=Math.abs(luma[i+1]-luma[i-1])+Math.abs(luma[i+width]-luma[i-width]);
  const saturation=Math.max(r,g,b)-Math.min(r,g,b);
  const center=1-0.45*(Math.abs(x/width-0.5)+Math.abs(y/height-0.5));
  const weight=(Math.max(0,edge-8)+Math.max(0,saturation-25)*0.18)*center;
  sum+=weight;sx+=weight*(x+0.5)/width;sy+=weight*(y+0.5)/height;
 }
 return sum>1?{x:sx/sum,y:sy/sum,strength:sum}:{x:0.5,y:0.5,strength:0};
}

/** Symmetric weighted smoothing, then limit center velocity to 0.20 units/sec. */
export function smoothCenters(samples,radius=2){
 if(!Array.isArray(samples)||!Number.isInteger(radius)||radius<0||radius>20)throw Error('Invalid smoothing settings');
 const out=[];
 for(let i=0;i<samples.length;i++){
  let x=0,y=0,w=0;
  for(let j=Math.max(0,i-radius);j<=Math.min(samples.length-1,i+radius);j++){
   const p=samples[j];if(!Number.isFinite(p.time)||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Invalid center sample');
   const weight=radius+1-Math.abs(i-j);x+=p.x*weight;y+=p.y*weight;w+=weight;
  }
  x=clamp(x/w,0,1);y=clamp(y/w,0,1);
  if(out.length){
   const prev=out.at(-1),dt=samples[i].time-prev.time;
   if(dt<=0)throw Error('Sample times must increase');
   const distance=Math.hypot(x-prev.x,y-prev.y),max=dt*0.2;
   if(distance>max){x=prev.x+(x-prev.x)*max/distance;y=prev.y+(y-prev.y)*max/distance;}
  }
  out.push({time:samples[i].time,x,y});
 }
 return out;
}

/**
 * Analyze a local video range. Times are seconds relative to the requested start.
 * This measures contrast/color salience and does not detect faces or objects.
 */
export async function analyzeReframe(path,{ffmpeg='ffmpeg',start=0,duration,interval=1,radius=2,signal,onProgress=()=>{}}={}){
 if(typeof path!=='string'||!path||!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0||
  duration>3600||!Number.isFinite(interval)||interval<0.25||interval>60||duration/interval>7200||
  !Number.isInteger(radius)||radius<0||radius>20)throw Error('Invalid reframe range');
 if(signal?.aborted)throw Error('Analysis cancelled');
 const samples=[];
 await new Promise((resolvePromise,reject)=>{
  const args=['-v','error','-ss',String(start),'-t',String(duration),'-i',resolve(path),'-an',
   '-vf','fps=1/'+interval+',scale='+W+':'+H,'-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1'];
  const child=spawn(ffmpeg,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});
  let pending=Buffer.alloc(0),errors='',cancelled=false;
  const abort=()=>{cancelled=true;child.kill();};
  signal?.addEventListener('abort',abort,{once:true});
  child.stdout.on('data',chunk=>{
   pending=Buffer.concat([pending,chunk]);
   while(pending.length>=FRAME_BYTES){
    const frame=pending.subarray(0,FRAME_BYTES);pending=pending.subarray(FRAME_BYTES);
    const center=saliencyCenter(frame);const time=samples.length*interval;
    samples.push({time,x:center.x,y:center.y});onProgress(Math.min(99,Math.floor(time/duration*100)));
   }
  });
  child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-4000);});
  child.on('error',reject);
  child.on('close',code=>{
   signal?.removeEventListener('abort',abort);
   if(cancelled)reject(Error('Analysis cancelled'));
   else if(code!==0)reject(Error(errors||'FFmpeg analysis failed'));
   else if(!samples.length)reject(Error('No video frames available'));
   else resolvePromise();
  });
  if(signal?.aborted)abort();
 });
 const centers=smoothCenters(samples,radius);onProgress(100);return centers;
}
