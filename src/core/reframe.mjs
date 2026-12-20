import {normalizeTransformKeys,sampleTransform,transformExpressions} from './transform-keyframes.mjs';
const clamp=n=>Math.max(0,Math.min(1,n));
export function validateReframe(points,frames){
 if(!Array.isArray(points)||!points.length||points.length>256||points.some(p=>!p||!Number.isInteger(p.frame)||p.frame<0||p.frame>=frames||!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('Invalid reframe points');
 normalizeTransformKeys({},points);return points;
}
/** Convert a normalized source center to CSS object-position for a cover crop. */
export function reframePosition(sw,sh,tw,th,points,frame){
 const c=sampleTransform({},points,frame),s=Math.max(tw/sw,th/sh),w=sw*s,h=sh*s;
 return {x:w-tw>0.01?clamp((c.x*w-tw/2)/(w-tw)):0.5,y:h-th>0.01?clamp((c.y*h-th/2)/(h-th)):0.5};
}
export function sliceReframe(points,start,frames){
 const first=sampleTransform({},points,start),last=sampleTransform({},points,start+frames-1);
 const out=[{frame:0,x:first.x,y:first.y},...points.filter(p=>p.frame>start&&p.frame<start+frames-1).map(p=>({...p,frame:p.frame-start}))];
 if(frames>1)out.push({frame:frames-1,x:last.x,y:last.y});
 return out;
}
export function reframeCrop(width,height,points){
 const e=transformExpressions({},points);
 return 'scale='+width+':'+height+':force_original_aspect_ratio=increase:force_divisible_by=2,'+
  "crop="+width+':'+height+":x='clip(("+e.x+")*iw-ow/2,0,iw-ow)':y='clip(("+e.y+")*ih-oh/2,0,ih-oh)'";
}
