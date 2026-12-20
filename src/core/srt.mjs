import {captionText} from './caption-speaker.mjs';
/** Convert timeline caption frames to UTF-8 SubRip text. */
export function captionsToSrt(captions, fps) {
  if (!Number.isFinite(fps) || fps <= 0) throw Error('Invalid frame rate');
  if (!Array.isArray(captions)) throw Error('Invalid captions');
  const stamp = frame => {
    const ms = Math.round(frame * 1000 / fps);
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor(ms / 60000) % 60;
    const seconds = Math.floor(ms / 1000) % 60;
    const pad = (v,n=2) => String(v).padStart(n,'0');
    return pad(hours)+':'+pad(minutes)+':'+pad(seconds)+','+pad(ms%1000,3);
  };
  return [...captions].sort((a,b)=>a.startFrame-b.startFrame).map((c,i)=>{
    if(!Number.isInteger(c.startFrame)||c.startFrame<0||!Number.isInteger(c.frames)||c.frames<1||
       typeof c.text!=='string'||!c.text.trim())throw Error('Invalid caption');
    const text=captionText(c).replace(/\r\n?/g,'\n').trim().replace(/\n[ \t]*\n+/g,'\n');
    return (i+1)+'\n'+stamp(c.startFrame)+' --> '+stamp(c.startFrame+c.frames)+'\n'+text+'\n';
  }).join('\n');
}
