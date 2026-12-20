import {rampSourceOffset,rampDuration} from './speed-ramp.mjs';
/** Map timeline offsets to continuous source frames for preview and seeking. */
export function clipSourcePosition(clip,frame){
 const f=Math.max(0,Math.min(clip.frames,frame));
 if(!clip.speedRamp?.length)return clip.inFrame+f*(clip.speed??1);
 const whole=Math.floor(f),fraction=f-whole;
 return clip.inFrame+rampSourceOffset(clip.speedRamp,whole)+fraction*clipRateAt(clip,whole);
}
export function clipRateAt(clip,frame){
 if(!clip.speedRamp?.length)return clip.speed??1;
 let cursor=0;for(const s of clip.speedRamp){cursor+=s.frames;if(frame<cursor)return s.speed;}
 return clip.speedRamp.at(-1).speed;
}
export function clipTimelinePosition(clip,sourceFrame){
 let offset=Math.max(0,sourceFrame-clip.inFrame);
 if(!clip.speedRamp?.length)return offset/(clip.speed??1);
 let timeline=0;for(const s of clip.speedRamp){const span=s.frames*s.speed;if(offset<=span)return timeline+offset/s.speed;offset-=span;timeline+=s.frames;}
 return Math.min(clip.frames,timeline);
}
