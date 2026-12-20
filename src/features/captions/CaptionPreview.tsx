import { Button } from '../../components/ui';
import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {captionComposition} from '../../engines/hyperframes/caption-composition.mjs';
import type {Caption} from '../../shared/types';
import {captionText} from '../../core/caption-speaker.mjs';
function AnimatedCaptionFrame({caption,local,width,height,fps}:{caption:Caption;local:number;width:number;height:number;fps:number}) {
 const iframe=useRef<HTMLIFrameElement>(null);
 const html=useMemo(()=>captionComposition({caption,width,height,fps}),[caption,width,height,fps]);
 const seek=()=>iframe.current?.contentWindow?.postMessage({type:'aep-caption-frame',frame:local},'*');
 useEffect(()=>{seek();},[local,html]);
 return <iframe ref={iframe} srcDoc={html} sandbox="allow-scripts" aria-hidden="true" tabIndex={-1}
  onLoad={seek} style={{position:'absolute',inset:0,width:'100%',height:'100%',border:0,pointerEvents:'none',zIndex:29}}/>;
}
export function CaptionPreview({caption,frame,width=1920,height=1080,fps=30,selected=false,styleOverride,textOverride,speakerOverride,onSelect,onStyleChange}:{caption:Caption;frame:number;width?:number;height?:number;fps?:number;textOverride?:string;speakerOverride?:string;selected?:boolean;styleOverride?:Caption['style'];onSelect?:()=>void;onStyleChange?:(style:NonNullable<Caption['style']>)=>void}){
 const drag=useRef<{x:number;y:number;style:NonNullable<Caption['style']>;mode:'move'|'resize';rect:DOMRect}|null>(null);
 const [draft,setDraft]=useState<NonNullable<Caption['style']>|null>(null);
 const s=styleOverride??caption.style??{fontSize:.045,color:'#ffffff',outline:'#000000',x:.5,y:.5,align:'center',fadeIn:0,fadeOut:0};
 const visibleStyle=draft??s;
 const text=textOverride===undefined&&speakerOverride===undefined?captionText(caption):captionText({...caption,text:textOverride??caption.text,speaker:speakerOverride??caption.speaker});
 const animation=visibleStyle.hyperframes;
 const composed=useMemo(()=>({...caption,text,style:visibleStyle}),[caption,text,visibleStyle]);
 const local=frame-caption.startFrame;
 const opacity=Math.max(0,Math.min(1,s.fadeIn?local/s.fadeIn:1,s.fadeOut?(caption.frames-local-1)/s.fadeOut:1));
 const entrance=animation?Math.min(1,Math.max(0,local/animation.entranceFrames)):1;
 const riseOffset=animation?(1-entrance)**3*animation.distance:0;
 const style:CSSProperties={left:visibleStyle.x*100+'%',top:(visibleStyle.y+riseOffset)*100+'%',fontSize:visibleStyle.fontSize*100+'cqw',color:animation?'transparent':visibleStyle.color,opacity:animation?1:opacity,
  ...(animation?{fontFamily:'Arial,sans-serif',fontWeight:700,padding:'.16em .38em',borderRadius:'.22em',maxWidth:'90%',overflowWrap:'anywhere'}:{}),
  textAlign:visibleStyle.align,transform:'translate('+ (visibleStyle.align==='left'?'0':visibleStyle.align==='right'?'-100%':'-50%')+',-50%)',
  outline:selected?'2px solid var(--focus)':undefined,outlineOffset:'4px',cursor:onSelect?'move':undefined,
  textShadow:animation?'none':'0 2px 3px '+s.outline+',1px 1px 2px '+s.outline+',-1px -1px 2px '+s.outline,zIndex:30};
 return <>{animation&&<AnimatedCaptionFrame caption={composed} local={local} width={width} height={height} fps={fps}/>}<div className={'styled-caption'+(selected?' selected-caption-preview':'')} style={style}
  role={onSelect?'button':undefined} tabIndex={onSelect?0:undefined} aria-pressed={onSelect?selected:undefined}
  aria-label={onSelect?text:undefined} onPointerDown={e=>{
   if(!onStyleChange||e.button!==0)return;e.stopPropagation();onSelect?.();
   drag.current={x:e.clientX,y:e.clientY,style:visibleStyle,mode:(e.target as HTMLElement).closest('[data-caption-resize]')?'resize':'move',rect:e.currentTarget.parentElement!.getBoundingClientRect()};
   e.currentTarget.setPointerCapture(e.pointerId);
  }} onPointerMove={e=>{const d=drag.current;if(!d||!onStyleChange)return;e.preventDefault();e.stopPropagation();
   const dx=(e.clientX-d.x)/Math.max(1,d.rect.width),dy=(e.clientY-d.y)/Math.max(1,d.rect.height);
   setDraft(d.mode==='move'?{...d.style,x:Math.max(.02,Math.min(.98,d.style.x+dx)),y:Math.max(.02,Math.min(.98,d.style.y+dy))}:{...d.style,fontSize:Math.max(.012,Math.min(.2,d.style.fontSize+Math.max(dx,dy)*.12))});
  }} onPointerUp={e=>{const d=drag.current;if(!d)return;drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);if(draft)onStyleChange?.(draft);setDraft(null);}}
  onPointerCancel={()=>{drag.current=null;setDraft(null);}} onKeyDown={event=>{
   if(onSelect&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onSelect();}
  }}>{text}{selected&&onStyleChange&&<Button type="button" aria-label="Resize caption" title="Drag to resize" data-caption-resize="true" className="caption-resize-handle" onClick={e=>e.stopPropagation()}/>}</div></>;
}
