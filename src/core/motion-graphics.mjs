const hex=/^#[0-9a-f]{6}$/i;
/** A portable declarative design. All coordinates are fractions of the canvas. */
export function validateDesign(d,frames){
 if(!d||!Array.isArray(d.elements)||!d.elements.length||d.elements.length>16||
  !Number.isInteger(d.fadeIn)||!Number.isInteger(d.fadeOut)||d.fadeIn<0||d.fadeOut<0||d.fadeIn+d.fadeOut>frames)
  throw Error('Invalid graphic design');
 const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 for(const e of d.elements){
  if(!e||!['rect','text'].includes(e.type)||!unit(e.x)||!unit(e.y)||!unit(e.width)||!unit(e.height)||
   e.width<=0||e.height<=0||e.x+e.width>1.000001||e.y+e.height>1.000001||
   !(hex.test(e.color)||['background','accent','text'].includes(e.color)))throw Error('Invalid graphic element');
  if(e.type==='text'&&(typeof e.text!=='string'||e.text.length>160||!Number.isFinite(e.fontSize)||e.fontSize<.005||e.fontSize>.2||
   !['left','center','right'].includes(e.align)))throw Error('Invalid graphic text');
 }
 return d;
}
export function defaultDesign(fps=30){
 return {fadeIn:Math.round(fps*.25),fadeOut:Math.round(fps*.25),elements:[
  {type:'rect',x:.06,y:.75,width:.72,height:.13,color:'background'},
  {type:'rect',x:.06,y:.75,width:.004,height:.13,color:'accent'},
  {type:'text',x:.085,y:.75,width:.65,height:.13,color:'text',text:'{text}',fontSize:.038,align:'left'}
 ]};
}
export function fitDesignFades(design,frames){
 const fadeIn=Math.min(frames,Math.max(0,Math.round(design.fadeIn)));
 const fadeOut=Math.min(frames-fadeIn,Math.max(0,Math.round(design.fadeOut)));
 return {...design,fadeIn,fadeOut};
}
export function graphicElementColor(color,g){
 return color==='background'?g.color:color==='accent'?g.accent:color==='text'?'#ffffff':color;
}
export function graphicElementText(element,g){return element.text.replaceAll('{text}',g.text).slice(0,1000);}
/** Shared geometry for the editor preview and local FFmpeg export. */
export function graphicGeometry(g,w,h){
 if(!g||!['lowerThird','title','progress','custom'].includes(g.template)||typeof g.text!=='string'||g.text.length>160||
  !/^#[0-9a-f]{6}$/i.test(g.color)||!/^#[0-9a-f]{6}$/i.test(g.accent)||
  !Number.isFinite(g.opacity)||g.opacity<0||g.opacity>1||!Number.isInteger(g.startFrame)||g.startFrame<0||
  !Number.isInteger(g.frames)||g.frames<1)throw Error('Invalid motion graphic');
 if(g.template==='custom')validateDesign(g.design,g.frames);
 const size=Math.max(12,Math.round(w*(g.template==='title'?.065:.038)));
 const pad=Math.round(w*.025), x=Math.round(w*.06);
 if(g.template==='title')return {x,y:Math.round(h*.40),width:Math.round(w*.88),height:Math.max(size*2,Math.round(h*.14)),size,pad};
 if(g.template==='progress')return {x,y:Math.round(h*.88),width:Math.round(w*.88),height:Math.max(size*2,Math.round(h*.08)),size,pad};
 return {x,y:Math.round(h*.75),width:Math.round(w*.72),height:Math.max(size*2,Math.round(h*.13)),size,pad};
}
export function graphicAlpha(g,frame,fps){
 const local=frame-g.startFrame;
 if(local<0||local>=g.frames)return 0;
 const fade=Math.max(1,Math.min(Math.round(fps*.25),Math.floor(g.frames/2)));
 const fi=g.template==='custom'?g.design.fadeIn:fade,fo=g.template==='custom'?g.design.fadeOut:fade;
 return g.opacity*Math.min(1,fi?(local+1)/fi:1,fo?(g.frames-local)/fo:1);
}
