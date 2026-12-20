const limits={x:[0,1],y:[0,1],scale:[0.05,4],opacity:[0,1]};
const names=Object.keys(limits);
const easings=new Set(['linear','easeIn','easeOut','easeInOut']);
function checked(value,name){
 const [min,max]=limits[name];
 if(!Number.isFinite(value)||value<min||value>max)throw Error('Invalid transform '+name);
 return value;
}
/**
 * Frames are local to the layer. Each keyframe may override a subset of
 * properties. Its easing controls the segment from that keyframe to the next.
 */
export function normalizeTransformKeys(base={},keys=[]){
 if(!Array.isArray(keys)||keys.length>256)throw Error('Invalid transform keyframes');
 let state={x:checked(base.x??0.5,'x'),y:checked(base.y??0.5,'y'),
  scale:checked(base.scale??1,'scale'),opacity:checked(base.opacity??1,'opacity')};
 const sorted=[...keys].sort((a,b)=>a.frame-b.frame);
 const out=[{frame:0,...state,easing:'linear'}];
 let previous=-1;
 for(const k of sorted){
  if(!k||!Number.isInteger(k.frame)||k.frame<0||k.frame===previous||
    (k.easing!==undefined&&!easings.has(k.easing)))throw Error('Invalid transform keyframe');
  previous=k.frame;state={...state};
  for(const name of names)if(k[name]!==undefined)state[name]=checked(k[name],name);
  const next={frame:k.frame,...state,easing:k.easing??'linear'};
  if(k.frame===0)out[0]=next;else out.push(next);
 }
 return out;
}
function ease(u,mode){
 if(mode==='easeIn')return u*u;
 if(mode==='easeOut')return 1-(1-u)**2;
 if(mode==='easeInOut')return u*u*(3-2*u);
 return u;
}
export function sampleTransform(base,keys,frame){
 if(!Number.isFinite(frame))throw Error('Invalid frame');
 const list=normalizeTransformKeys(base,keys);
 const f=Math.max(0,frame);
 let i=0;while(i+1<list.length&&f>=list[i+1].frame)i++;
 const a=list[i],b=list[i+1],result={};
 const u=b?ease((f-a.frame)/(b.frame-a.frame),a.easing):0;
 for(const name of names)result[name]=b?a[name]+(b[name]-a[name])*u:a[name];
 return result;
}
/**
 * Return FFmpeg expression strings for x/y/scale/opacity. Use a quoted
 * expression in the relevant filter. n is a zero-based frame counter; t*fps
 * is suitable when the filter exposes time in seconds instead.
 */
export function transformExpressions(base,keys,frameExpr='n'){
 if(!/^(?:n|t(?:\*[1-9][0-9]{0,2})?)$/.test(frameExpr))throw Error('Invalid frame expression');
 const list=normalizeTransformKeys(base,keys);
 const num=n=>String(Number(n.toFixed(10)));
 const eased=(u,mode)=>{
  if(mode==='easeIn')return '(('+u+')*('+u+'))';
  if(mode==='easeOut')return '(1-(1-('+u+'))*(1-('+u+')))';
  if(mode==='easeInOut')return '(('+u+')*('+u+')*(3-2*('+u+')))';
  return '('+u+')';
 };
 const result={};
 for(const name of names){
  let expr=num(list.at(-1)[name]);
  for(let i=list.length-2;i>=0;i--){
   const a=list[i],b=list[i+1],u='('+frameExpr+'-'+a.frame+')/'+(b.frame-a.frame);
   const value='('+num(a[name])+'+('+num(b[name]-a[name])+')*'+eased(u,a.easing)+')';
   expr='if(lt('+frameExpr+','+b.frame+'),'+value+','+expr+')';
  }
  result[name]=expr;
 }
 return result;
}
