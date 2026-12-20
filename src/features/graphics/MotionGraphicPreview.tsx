import {useState,type PointerEvent} from 'react';
import {graphicGeometry,graphicAlpha,graphicElementColor,graphicElementText,type MotionGraphic,type GraphicDesign,type GraphicElement} from '../../core/motion-graphics.mjs';

type Gesture={index:number;mode:'move'|'resize';startX:number;startY:number;original:GraphicElement;current:GraphicElement};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function MotionGraphicPreview({graphic,frame,fps,width,height,selected=false,onSelect,onDesignChange}:{graphic:MotionGraphic;frame:number;fps:number;width:number;height:number;selected?:boolean;onSelect?:()=>void;onDesignChange?:(design:GraphicDesign)=>void}){
 const [gesture,setGesture]=useState<Gesture|null>(null);
 const alpha=graphicAlpha(graphic,frame,fps);
 if(!alpha)return null;
 if(graphic.template==='custom'&&graphic.design){
  const elements=graphic.design.elements.map((element,index)=>gesture?.index===index?gesture.current:element);
  const start=(event:PointerEvent<SVGElement>,index:number,mode:Gesture['mode'])=>{if(!selected||!onDesignChange)return;event.stopPropagation();event.preventDefault();const element=graphic.design!.elements[index];event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);setGesture({index,mode,startX:event.clientX,startY:event.clientY,original:element,current:element});};
  const move=(event:PointerEvent<SVGSVGElement>)=>{if(!gesture)return;const bounds=event.currentTarget.getBoundingClientRect(),dx=(event.clientX-gesture.startX)/bounds.width,dy=(event.clientY-gesture.startY)/bounds.height,o=gesture.original;
   const current=gesture.mode==='move'?{...o,x:clamp(o.x+dx,0,1-o.width),y:clamp(o.y+dy,0,1-o.height)}:{...o,width:clamp(o.width+dx,.01,1-o.x),height:clamp(o.height+dy,.01,1-o.y)};setGesture({...gesture,current});};
  const end=(event:PointerEvent<SVGSVGElement>)=>{if(!gesture)return;event.currentTarget.releasePointerCapture(event.pointerId);onDesignChange?.({...graphic.design!,elements:graphic.design!.elements.map((element,index)=>index===gesture.index?gesture.current:element)});setGesture(null);};
  return <svg aria-label={selected?'Selected text graphic':''} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>setGesture(null)} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:onSelect?'auto':'none',opacity:alpha,zIndex:25}}>
   {elements.map((element,index)=>{const x=element.x*width,y=element.y*height,w=element.width*width,h=element.height*height,color=graphicElementColor(element.color,graphic),active=selected&&!!onDesignChange;
    return <g key={index}>
     {element.type==='rect'?<rect x={x} y={y} width={w} height={h} fill={color} pointerEvents={onSelect?'all':'none'} style={{cursor:active?'move':undefined}} onPointerDown={event=>start(event,index,'move')} onClick={onSelect}/>:<text x={element.align==='center'?x+w/2:element.align==='right'?x+w:x} y={y+h/2} dominantBaseline="central" textAnchor={element.align==='center'?'middle':element.align==='right'?'end':'start'} fill={color} fontFamily="Arial,sans-serif" fontWeight="bold" fontSize={(element.fontSize??.038)*width} pointerEvents={onSelect?'all':'none'} style={{cursor:active?'move':undefined}} onPointerDown={event=>start(event,index,'move')} onClick={onSelect}>{graphicElementText(element,graphic)}</text>}
     {active&&<><rect x={x} y={y} width={w} height={h} fill="none" stroke="#52d9bc" strokeWidth={Math.max(1,width/900)} strokeDasharray={`${Math.max(3,width/160)} ${Math.max(2,width/240)}`} pointerEvents="none"/><rect x={x+w-Math.max(12,width*.012)} y={y+h-Math.max(12,height*.022)} width={Math.max(12,width*.012)} height={Math.max(12,height*.022)} rx={2} fill="#52d9bc" stroke="#101923" strokeWidth={2} pointerEvents="all" style={{cursor:'nwse-resize'}} onPointerDown={event=>start(event,index,'resize')}/></>}
    </g>;
   })}
  </svg>;
 }
 const b=graphicGeometry(graphic,width,height),size=Math.max(8,Math.min(b.size,Math.floor((b.width-b.pad*2)/Math.max(1,graphic.text.length*.62)))),stripe=Math.max(3,Math.round(width*.004));
 const progress=Math.min(20,Math.floor((frame-graphic.startFrame)*20/graphic.frames)+1);
 return <svg aria-label={selected?'Selected text graphic':''} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',opacity:alpha,zIndex:25}}>
  <rect x={b.x} y={b.y} width={b.width} height={b.height} fill={graphic.color} pointerEvents={onSelect?'visiblePainted':'none'} onClick={onSelect}/><rect x={b.x} y={b.y} width={stripe} height={b.height} fill={graphic.accent}/>
  {graphic.template==='progress'&&<rect x={b.x+stripe} y={b.y+b.height-Math.max(2,stripe)} width={(b.width-stripe)*progress/20} height={Math.max(2,stripe)} fill={graphic.accent}/>}
  <text x={b.x+b.pad} y={b.y+(b.height-size)/2} dominantBaseline="text-before-edge" fill="white" fontFamily="Arial,sans-serif" fontWeight="bold" fontSize={size}>{graphic.text}</text>
  {selected&&<rect x={b.x} y={b.y} width={b.width} height={b.height} fill="none" stroke="#52d9bc" strokeWidth={Math.max(2,width/650)} strokeDasharray={`${Math.max(5,width/120)} ${Math.max(3,width/180)}`} pointerEvents="none"/>}
 </svg>;
}
