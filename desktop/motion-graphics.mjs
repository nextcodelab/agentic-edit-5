import {writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {graphicGeometry,graphicElementColor,graphicElementText} from '../src/core/motion-graphics.mjs';
/** Append returned filters to filter_complex. Input/output labels omit brackets.
 * Call once per graphic, passing a unique numeric index and the previous output label. */
export async function motionGraphicFilter(g,{width,height,fps,workDir,input='base',index=0}){
 const box=graphicGeometry(g,width,height);
 const {x,y,width:bw,height:bh,pad}=box;
 const size=Math.max(8,Math.min(box.size,Math.floor((bw-pad*2)/Math.max(1,g.text.length*.62))));
 const font='motion-font.ttf',text='motion-'+index+'.txt';
 const fonts=process.platform==='win32'?[join(process.env.WINDIR||'C:/Windows','Fonts','arialbd.ttf')]:
 ['/System/Library/Fonts/Supplemental/Arial Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
 let copied=false;
 for(const f of fonts){try{await copyFile(f,join(workDir,font));copied=true;break;}catch{}}
 if(!copied)throw Error('A system bold font is required for motion graphics');
 if(g.template==='custom'){
  const color=c=>graphicElementColor(c,g).replace('#','0x')+'@'+g.opacity;
  const duration=g.frames/fps,start=g.startFrame/fps;
  let chain='color=c=black@0.0:s='+width+'x'+height+':r='+fps+',format=rgba,trim=duration='+duration;
  for(const [i,e] of g.design.elements.entries()){
   const x=Math.round(e.x*width),y=Math.round(e.y*height),w=Math.max(1,Math.round(e.width*width)),h=Math.max(1,Math.round(e.height*height));
   if(e.type==='rect')chain+=',drawbox=x='+x+':y='+y+':w='+w+':h='+h+':color='+color(e.color)+':t=fill:replace=1';
   else{
    const text=graphicElementText(e,g);if(!text)continue;
    const file='motion-'+index+'-element-'+i+'.txt';await writeFile(join(workDir,file),text,'utf8');
    const tx=e.align==='center'?x+'+('+w+'-text_w)/2':e.align==='right'?x+'+'+w+'-text_w':String(x);
    chain+=',drawtext=fontfile=motion-font.ttf:textfile='+file+':expansion=none:fontsize='+Math.max(8,Math.round((e.fontSize??.038)*width))+
     ':fontcolor='+color(e.color)+":x='"+tx+"':y='"+y+'+('+h+'-text_h)/2'+"'";
   }
  }
  if(g.design.fadeIn)chain+=',fade=t=in:st=0:d='+g.design.fadeIn/fps+':alpha=1';
  if(g.design.fadeOut)chain+=',fade=t=out:st='+Math.max(0,duration-g.design.fadeOut/fps)+':d='+g.design.fadeOut/fps+':alpha=1';
  const layer='mg'+index,output='mgout'+index;
  chain+=',setpts=PTS-STARTPTS+'+start+'/TB['+layer+']';
  return {filters:[chain,'['+input+']['+layer+']overlay=0:0:eof_action=pass:format=auto:enable=\'gte(t,'+start+')*lt(t,'+(start+duration)+')\'['+output+']'],output};
 }
 await writeFile(join(workDir,text),g.text,'utf8');
 const duration=g.frames/fps,start=g.startFrame/fps,fade=Math.max(1,Math.min(Math.round(fps*.25),Math.floor(g.frames/2)))/fps;
 const color=c=>c.replace('#','0x');
 const layer='mg'+index,output='mgout'+index;
 const stripe=Math.max(3,Math.round(width*.004));
 const tx=x+pad,ty=y+Math.round((bh-size)/2);
 let chain='color=c=black@0.0:s='+width+'x'+height+':r='+fps+',format=rgba,trim=duration='+duration+
  ',drawbox=x='+x+':y='+y+':w='+bw+':h='+bh+':color='+color(g.color)+'@'+g.opacity+':t=fill:replace=1'+
  ',drawbox=x='+x+':y='+y+':w='+stripe+':h='+bh+':color='+color(g.accent)+'@'+g.opacity+':t=fill:replace=1';
 if(g.template==='progress'){
  for(let i=0;i<20;i++){
   const w=Math.round((bw-stripe)*(i+1)/20);
   chain+=',drawbox=x='+(x+stripe)+':y='+(y+bh-Math.max(2,stripe))+':w='+w+':h='+Math.max(2,stripe)+':color='+color(g.accent)+'@'+g.opacity+":t=fill:replace=1:enable='gte(t,"+duration*i/20+")'";
  }
 }
 chain+=',drawtext=fontfile='+font+':textfile='+text+':expansion=none:fontsize='+size+':fontcolor=white@'+g.opacity+':x='+tx+':y='+ty+
  ',fade=t=in:st=0:d='+fade+':alpha=1,fade=t=out:st='+Math.max(0,duration-fade)+':d='+fade+':alpha=1,setpts=PTS-STARTPTS+'+start+'/TB['+layer+']';
 return {filters:[chain,'['+input+']['+layer+']overlay=0:0:eof_action=pass:format=auto:enable=\'gte(t,'+start+')*lt(t,'+(start+duration)+')\'['+output+']'],output};
}
