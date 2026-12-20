export const transitionTypes=['crossfade','wipeleft','wiperight','wipeup','wipedown','slideleft','slideright','slideup','slidedown','fadeblack','fadewhite','circleopen'];
/** Fixed-duration transitions at the beginning of an incoming clip.
 * The outgoing clip's last frame is held during the transition.
 */
export function transitionAt(transition,localFrame){
 if(!transition||!['fade',...transitionTypes].includes(transition.type)||!Number.isInteger(transition.frames)||transition.frames<1||localFrame<0||localFrame>=transition.frames)return null;
 const progress=Math.min(1,(localFrame+1)/transition.frames);
 if(transition.type==='wipeleft')return {progress,incoming:{clipPath:'inset(0 0 0 '+(100*(1-progress))+'%)'},outgoing:{}};
 if(transition.type==='wiperight')return {progress,incoming:{clipPath:'inset(0 '+100*(1-progress)+'% 0 0)'},outgoing:{}};
 if(transition.type==='wipeup')return {progress,incoming:{clipPath:'inset('+100*(1-progress)+'% 0 0 0)'},outgoing:{}};
 if(transition.type==='wipedown')return {progress,incoming:{clipPath:'inset(0 0 '+100*(1-progress)+'% 0)'},outgoing:{}};
 if(transition.type==='slideleft')return {progress,incoming:{transform:'translateX('+100*(1-progress)+'%)'},outgoing:{transform:'translateX('+(-100*progress)+'%)'}};
 if(transition.type==='slideright')return {progress,incoming:{transform:'translateX('+(-100*(1-progress))+'%)'},outgoing:{transform:'translateX('+100*progress+'%)'}};
 if(transition.type==='slideup')return {progress,incoming:{transform:'translateY('+100*(1-progress)+'%)'},outgoing:{transform:'translateY('+(-100*progress)+'%)'}};
 if(transition.type==='slidedown')return {progress,incoming:{transform:'translateY('+(-100*(1-progress))+'%)'},outgoing:{transform:'translateY('+100*progress+'%)'}};
 if(transition.type==='circleopen')return {progress,incoming:{clipPath:'circle('+75*progress+'% at center)'},outgoing:{}};
 if(transition.type==='fadeblack'||transition.type==='fadewhite')return {progress,incoming:{opacity:progress},outgoing:{},
  wash:{color:transition.type==='fadeblack'?'black':'white',opacity:1-Math.abs(2*progress-1)}};
 return {progress,incoming:{opacity:progress},outgoing:{}};
}
/** Inputs are normalized video stream labels without brackets. Each clip's transition
 * applies at its beginning. Output duration equals the sum of clip frame counts. */
export function transitionFilters(clips,fps,labels){
 if(!Number.isFinite(fps)||fps<=0||!Array.isArray(clips)||!clips.length||labels.length!==clips.length)throw Error('Invalid transition inputs');
 if(labels.some(l=>!/^[a-zA-Z0-9_]+$/.test(l)))throw Error('Invalid stream label');
 const filters=[];let current=labels[0],total=clips[0].frames;
 for(let i=1;i<clips.length;i++){
  const clip=clips[i],t=clip.transition;
  if(t){
   if(!['fade',...transitionTypes].includes(t.type)||!Number.isInteger(t.frames)||t.frames<1||t.frames>clip.frames)throw Error('Invalid transition');
   const duration=t.frames/fps,offset=total/fps;
   const held='transitionhold'+i,out='transitionout'+i;
   filters.push('['+current+']fps='+fps+',settb=AVTB,tpad=stop_mode=clone:stop_duration='+duration+'['+held+']');
   filters.push('['+labels[i]+']fps='+fps+',settb=AVTB[transitionin'+i+']');
   filters.push('['+held+'][transitionin'+i+']xfade=transition='+(t.type==='crossfade'?'fade':t.type)+':duration='+duration+':offset='+offset+'['+out+']');
   current=out;
  }else{
   const out='transitionout'+i;
   filters.push('['+current+']['+labels[i]+']concat=n=2:v=1:a=0['+out+']');current=out;
  }
  total+=clip.frames;
 }
 return {filters,output:current};
}
