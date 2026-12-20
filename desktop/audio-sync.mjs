import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile), rate=1000;

// In-place radix-2 FFT for bounded linear cross-correlation.
function fft(re,im,inverse=false){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){
  let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
  if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}
 }
 for(let len=2;len<=n;len*=2){
  const angle=(inverse?2:-2)*Math.PI/len,wr0=Math.cos(angle),wi0=Math.sin(angle);
  for(let i=0;i<n;i+=len){let wr=1,wi=0;
   for(let j=0;j<len/2;j++){
    const a=i+j,b=a+len/2,tr=wr*re[b]-wi*im[b],ti=wr*im[b]+wi*re[b];
    re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;
    const next=wr*wr0-wi*wi0;wi=wr*wi0+wi*wr0;wr=next;
   }
  }
 }
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}

export function correlateAudio(a,b,{maxOffsetSeconds=15,minOverlapSeconds=0.5}={}){
 if(!Number.isFinite(maxOffsetSeconds)||maxOffsetSeconds<0||maxOffsetSeconds>60||
    !Number.isFinite(minOverlapSeconds)||minOverlapSeconds<0.1||minOverlapSeconds>60||a.length>60000||b.length>60000)throw Error('Invalid sync bounds');
 const min=Math.ceil(minOverlapSeconds*rate);
 if(a.length<min||b.length<min)return {offsetSeconds:null,confidence:0,ambiguous:true};
 let n=1;while(n<a.length+b.length-1)n*=2;
 const ar=new Float64Array(n),ai=new Float64Array(n),br=new Float64Array(n),bi=new Float64Array(n);
 ar.set(a);for(let i=0;i<b.length;i++)br[i]=b[b.length-1-i];
 fft(ar,ai);fft(br,bi);
 for(let i=0;i<n;i++){const r=ar[i]*br[i]-ai[i]*bi[i];ai[i]=ar[i]*bi[i]+ai[i]*br[i];ar[i]=r;}
 fft(ar,ai,true);
 const sums=x=>{const s=new Float64Array(x.length+1),q=new Float64Array(x.length+1);for(let i=0;i<x.length;i++){s[i+1]=s[i]+x[i];q[i+1]=q[i]+x[i]*x[i];}return [s,q];};
 const [as,aq]=sums(a),[bs,bq]=sums(b),limit=Math.floor(maxOffsetSeconds*rate);
 let best=-1,bestOffset=0;const scores=[];
 for(let offset=-limit;offset<=limit;offset++){
  const start=Math.max(0,offset),end=Math.min(a.length,b.length+offset),count=end-start;
  if(count<min)continue;
  const bstart=start-offset,bend=end-offset,sa=as[end]-as[start],sb=bs[bend]-bs[bstart];
  const va=aq[end]-aq[start]-sa*sa/count,vb=bq[bend]-bq[bstart]-sb*sb/count;
  if(va/count<1e-10||vb/count<1e-10)continue;
  const score=Math.min(1,Math.abs((ar[offset+b.length-1]-sa*sb/count)/Math.sqrt(va*vb)));
  scores.push([offset,score]);if(score>best){best=score;bestOffset=offset;}
 }
 if(best<0)return {offsetSeconds:null,confidence:0,ambiguous:true};
 const runner=scores.reduce((v,[o,s])=>Math.abs(o-bestOffset)>100?Math.max(v,s):v,0);
 return {offsetSeconds:bestOffset/rate,confidence:best,ambiguous:best<0.35||best-runner<0.08};
}

/** Offset is the placement of B's analyzed start relative to A's analyzed start. */
export async function analyzeAudioSync(pathA,pathB,tools={},options={}){
 const duration=options.durationSeconds??30;
 if(!Number.isFinite(duration)||duration<0.5||duration>60)throw Error('Invalid analysis duration');
 const read=async(path,start=0)=>{
  if(!Number.isFinite(start)||start<0)throw Error('Invalid audio start');
  const {stdout}=await run(tools.ffmpeg||'ffmpeg',['-v','error','-ss',String(start),'-t',String(duration),'-i',path,'-map','0:a:0','-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{encoding:'buffer',maxBuffer:1024*1024,windowsHide:true});
  const samples=new Float32Array(Math.floor(stdout.length/4));for(let i=0;i<samples.length;i++)samples[i]=stdout.readFloatLE(i*4);return samples;
 };
 const [a,b]=await Promise.all([read(pathA,options.startA),read(pathB,options.startB)]);
 return correlateAudio(a,b,options);
}
