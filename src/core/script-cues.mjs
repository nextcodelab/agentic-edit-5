/** Distribute a script over a frame range using word counts. */
export function createScriptCues(text,{startFrame=0,frames,maxChars=42,splitLines=true}={}){
 if(typeof text!=='string'||text.length>100000||!Number.isInteger(startFrame)||startFrame<0||
  !Number.isInteger(frames)||frames<1||!Number.isInteger(maxChars)||maxChars<10||maxChars>240)throw Error('Invalid script timing');
 const lines=splitLines?text.split(/\r?\n/):[text.replace(/\s+/g,' ')];
 const chunks=[];
 for(const line of lines){
  let current='';
  for(const word of line.trim().split(/\s+/).filter(Boolean)){
   if(word.length>maxChars)throw Error('A script word exceeds the caption length');
   if(current&&current.length+1+word.length>maxChars){chunks.push(current);current='';}
   current+=(current?' ':'')+word;
  }
  if(current)chunks.push(current);
 }
 if(!chunks.length)return [];
 if(chunks.length>100||chunks.length>frames)throw Error('Not enough frames for the script captions');
 const weights=chunks.map(c=>c.split(/\s+/).length),total=weights.reduce((a,b)=>a+b,0);
 let used=0,previous=0;
 return chunks.map((text,i)=>{
  used+=weights[i];
  const end=i===chunks.length-1?frames:Math.max(previous+1,Math.min(frames-(chunks.length-i-1),Math.round(frames*used/total)));
  const cue={startFrame:startFrame+previous,frames:end-previous,text};previous=end;return cue;
 });
}
export function scriptCueBatch(cues){
 if(!Array.isArray(cues)||!cues.length||cues.length>100)throw Error('Invalid script captions');
 let end=0;
 for(const c of cues){
  if(!Number.isInteger(c.startFrame)||c.startFrame<end||!Number.isInteger(c.frames)||c.frames<1||
   typeof c.text!=='string'||!c.text.trim()||c.text.length>240)throw Error('Invalid script caption');
  end=c.startFrame+c.frames;
 }
 return {type:'batch',actions:cues.map(c=>({type:'caption',startFrame:c.startFrame,frames:c.frames,text:c.text.trim()}))};
}
