import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,rm,stat} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

// Local NDJSON adapter. Prompts seed procedural artwork and music.
const here=dirname(fileURLToPath(import.meta.url));
const send=message=>process.stdout.write(JSON.stringify(message)+'\n');
const progress=percent=>send({type:'progress',percent});
const ffmpeg=process.env.AEP_FFMPEG||'ffmpeg';
function run(command,args,input,onProgress=()=>{}){
 return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']});
  let err='',buffer='';
  child.stdout.on('data',chunk=>{
   buffer+=chunk;const lines=buffer.split('\n');buffer=lines.pop();
   for(const line of lines)if(line.startsWith('out_time_us=')){
    const seconds=Number(line.slice(12));if(Number.isFinite(seconds))onProgress(seconds/1e6);
   }
  });
  child.stderr.on('data',chunk=>{err=(err+chunk).slice(-4000);});
  child.stdin.on('error',()=>{});child.on('error',reject);
  child.on('close',code=>code===0?resolve():reject(Error(err||command+' exited '+code)));
  child.stdin.end(input??'');
 });
}
function palette(hash){
 const hue=hash[0]/255*360;
 const rgb=(h,s,l)=>{
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const p=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return p.map(v=>Math.round((v+m)*255));
 };
 return [rgb(hue,.7,.12),rgb((hue+35)%360,.85,.56),rgb((hue+155)%360,.8,.7)];
}
function artwork(hash,animated){
 const colors=palette(hash),phase=(hash[1]/255*6.28).toFixed(4);
 const t=animated?'T*0.8':'0';
 const setup='st(0,X/W-0.5);st(1,(Y/H-0.5)*H/W);st(2,'+t+'+'+phase+');'+
  'st(3,ld(0)*cos(ld(2)*0.35)-ld(1)*sin(ld(2)*0.35));'+
  'st(4,ld(0)*sin(ld(2)*0.35)+ld(1)*cos(ld(2)*0.35));'+
  'st(5,max(abs(ld(3)),abs(ld(4))));'+
  'st(6,exp(-abs(ld(5)-0.22)*75)+0.65*exp(-abs(ld(5)-0.32)*90));'+
  'st(7,sqrt(pow(ld(0)-0.18*cos(ld(2)*0.6),2)+pow(ld(1)-0.13*sin(ld(2)*0.6),2)));';
 const channels=['r','g','b'].map((channel,i)=>{
  const [base,bright,accent]=colors.map(c=>c[i]);
  const expression=setup+
   'clip('+base+'+('+bright+'-'+base+')*(0.35*exp(-ld(5)*3)+0.75*ld(6))+('+accent+'-'+base+')*(0.9*exp(-abs(ld(7)-0.12)*100)+0.08*pow(max(0,cos((ld(3)+ld(4))*100)),20)),0,255)';
  return channel+"='"+expression+"'";
 });
 return 'nullsrc=s=960x540:r=24,format=gbrp,geq='+channels.join(':')+',format=yuv420p';
}
async function main(request){
 if(!request||!['image','video','music','sfx','speech'].includes(request.kind)||typeof request.prompt!=='string'||
  !request.prompt.trim()||request.prompt.length>10000||typeof request.outputDir!=='string')throw Error('Invalid request');
 const dir=resolve(request.outputDir);await mkdir(dir,{recursive:true});
 const hash=createHash('sha256').update(request.prompt).digest();
 const kind=request.kind;
 const name={image:'artwork.png',video:'animation.mp4',music:'music.wav',sfx:'sound.wav',speech:'speech.wav'}[kind];
 const output=join(dir,name);
 progress(3);
 if(kind==='image'||kind==='video'){
  const animated=kind==='video',seconds=5;
  const args=['-v','error','-y','-filter_threads','1','-f','lavfi','-i',artwork(hash,false)];
  if(animated)args.push('-vf',"trim=end_frame=1,zoompan=z='1.05+0.035*sin(on/120*2*PI)':x='iw/2-iw/zoom/2+iw*0.008*sin(on/120*2*PI)':y='ih/2-ih/zoom/2':d=120:s=960x540:fps=24",
   '-frames:v','120','-t',String(seconds),'-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart');
  else args.push('-frames:v','1','-threads','1');
  args.push('-progress','pipe:1',output);
  await run(ffmpeg,args,'',s=>progress(Math.min(95,Math.max(3,s/seconds*90))));
 }else if(kind==='music'||kind==='sfx'){
  const seconds=kind==='music'?8:1.8;
  let expr;
  if(kind==='music'){
   const root=110*Math.pow(2,(hash[2]%12)/12),beat=0.4+(hash[3]%8)/100;
   const notes=[0,3,7,10,7,3,12,7].map(n=>Number((root*Math.pow(2,n/12)).toFixed(4)));
   const freq=notes.reduceRight((rest,n,i)=>'if(eq(mod(floor(t/'+beat+'),8),'+i+'),'+n+','+rest+')',String(notes[0]));
   expr='0.25*(sin(2*PI*('+freq+')*t)+0.3*sin(4*PI*('+freq+')*t))*exp(-3*mod(t,'+beat+'))*min(1,t*20)*min(1,('+seconds+'-t)*4)';
  }else{
   const f=280+hash[4]*3;
   expr='0.35*sin(2*PI*('+f+'*t+170*t*t))*exp(-2.5*t)*min(1,t*50)+0.04*(random(0)*2-1)*exp(-5*t)';
  }
  const source="aevalsrc='"+expr+"':s=48000:d="+seconds;
  await run(ffmpeg,['-v','error','-y','-f','lavfi','-i',source,'-ac','2','-c:a','pcm_s16le','-progress','pipe:1',output],'',
   s=>progress(Math.min(95,Math.max(3,s/seconds*90))));
 }else{
  if(process.platform==='win32'){
   await run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',join(here,'local-speech.ps1')],
    JSON.stringify({text:request.prompt,path:output}));
  }else{
   const temp=join(dir,'speech-source.aiff');
   try{
    if(process.platform==='darwin'){
     await run('/usr/bin/say',['-o',temp,'-f','-'],request.prompt);
     await run(ffmpeg,['-v','error','-y','-i',temp,'-ar','48000','-c:a','pcm_s16le',output]);
    }else await run('espeak',['-w',output,'--stdin'],request.prompt);
   }finally{await rm(temp,{force:true}).catch(()=>{});}
  }
 }
 if(!(await stat(output)).size)throw Error('Empty generated output');
 progress(100);send({type:'result',path:name});
}
let input='';
try{
 for await(const chunk of process.stdin){input+=chunk;if(input.length>100000)throw Error('Request too large');}
 await main(JSON.parse(input));
}catch(e){send({type:'error',message:String(e.message||e).slice(0,1000)});process.exitCode=1;}
