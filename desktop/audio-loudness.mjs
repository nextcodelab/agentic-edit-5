import {spawn} from 'node:child_process';

/** Measure an audio file or a source range without changing the source. */
export async function analyzeLoudness(path,tools={},options={}) {
 const target=options.target??-16;
 if(!Number.isFinite(target)||target < -36||target > -5)throw Error('Invalid loudness target');
 const args=['-hide_banner','-nostats'];
 for(const [key,flag] of [['start','-ss'],['duration','-t']]){
  const value=options[key];if(value!==undefined){
   if(!Number.isFinite(value)||value<0||(key==='duration'&&value===0))throw Error('Invalid audio range');
   args.push(flag,String(value));
  }
 }
 args.push('-i',path,'-map','0:a:0','-af','ebur128=peak=true','-f','null','-');
 return new Promise((resolve,reject)=>{
  const child=spawn(tools.ffmpeg||'ffmpeg',args,{windowsHide:true});
  let stderr='';child.stderr.on('data',c=>{stderr=(stderr+c).slice(-32000);});
  child.on('error',reject);
  child.on('close',code=>{
   if(code!==0)return reject(Error(stderr||'FFmpeg failed'));
   const summary=stderr.slice(stderr.lastIndexOf('Summary:'));
   const integrated=summary.match(/\bI:\s*(-?\d+(?:\.\d+)?|-inf)\s*LUFS/i);
   const peak=summary.match(/\bPeak:\s*(-?\d+(?:\.\d+)?|-inf)\s*dBFS/i);
   if(!integrated)return reject(Error('Unable to measure loudness'));
   const value=Number(integrated[1]),truePeak=peak?Number(peak[1]):-Infinity;
   // EBU R128 reports -70 LUFS for gated silence.
   const silent=!Number.isFinite(value)||value<=-70||!Number.isFinite(truePeak);
   const gainDb=silent?0:Math.max(-24,Math.min(24,target-value,-1-truePeak));
   resolve({integratedLufs:silent?null:value,truePeakDbfs:Number.isFinite(truePeak)?truePeak:null,gainDb,silent,target});
  });
 });
}
