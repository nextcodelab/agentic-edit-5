import {forwardRef,useEffect,useImperativeHandle,useRef,useState,type VideoHTMLAttributes} from 'react';

export interface LutData {size:number;data:Uint8Array;domainMin:number[];domainMax:number[]}
export interface VideoFilters {chroma?:{color:string;similarity:number;blend:number};lutData?:LutData}
type Props=VideoHTMLAttributes<HTMLVideoElement>&{filters?:VideoFilters};

const vertex=`#version 300 es
in vec2 pos;
in vec2 uv;
out vec2 tex;
void main(){tex=uv;gl_Position=vec4(pos,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler2D videoTex;
uniform sampler3D lutTex;
uniform bool useLut;
uniform bool useKey;
uniform vec3 keyColor;
uniform float similarity;
uniform float blend;
uniform float lutSize;
uniform vec3 domainMin;
uniform vec3 domainMax;
in vec2 tex;
out vec4 outColor;
void main(){
 vec4 c=texture(videoTex,tex);
 if(useLut){
  vec3 p=clamp((c.rgb-domainMin)/(domainMax-domainMin),0.,1.);
  c.rgb=texture(lutTex,(p*(lutSize-1.)+.5)/lutSize).rgb;
 }
 if(useKey){
  float d=distance(c.rgb,keyColor)/sqrt(3.);
  c.a*=blend>0.?smoothstep(similarity,similarity+blend,d):step(similarity,d);
 }
 outColor=c;
}`;

function shader(gl:WebGL2RenderingContext,type:number,source:string){
 const s=gl.createShader(type);if(!s)throw Error('Shader unavailable');
 gl.shaderSource(s,source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Shader compilation failed');}
 return s;
}

/**
 * A video element with an optional WebGL canvas preview. Mount inside a
 * positioned container. The forwarded ref remains the native video element.
 * Unsupported WebGL, controls, and texture errors fall back to native video.
 */
export const FilteredVideo=forwardRef<HTMLVideoElement,Props>(function FilteredVideo({filters,style,controls,...props},ref){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const latest=useRef(filters);latest.current=filters;
 const redraw=useRef<(()=>void)|null>(null);
 const [ready,setReady]=useState(false);
 useImperativeHandle(ref,()=>video.current!,[]);
 const enabled=!!(filters?.chroma||filters?.lutData)&&!controls;
 useEffect(()=>{
  const v=video.current,c=canvas.current;
  if(!enabled||!v||!c){setReady(false);return;}
  let gl:WebGL2RenderingContext|null=null,program:WebGLProgram|null=null;
  let tex:WebGLTexture|null=null,lut:WebGLTexture|null=null,buffer:WebGLBuffer|null=null,raf=0,alive=true;
  let lastLut:LutData|undefined;
  const fail=()=>{if(alive)setReady(false);};
  try{
   gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
   if(!gl)throw Error('WebGL2 unavailable');
   const vs=shader(gl,gl.VERTEX_SHADER,vertex),fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
   program=gl.createProgram();if(!program)throw Error('Program unavailable');
   gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
   gl.deleteShader(vs);gl.deleteShader(fs);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program link failed');
   gl.useProgram(program);
   buffer=gl.createBuffer();tex=gl.createTexture();lut=gl.createTexture();
   if(!buffer||!tex||!lut)throw Error('Texture unavailable');
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,0, 1,-1,1,0, -1,1,0,1, 1,1,1,1]),gl.STATIC_DRAW);
   for(const [name,offset] of [['pos',0],['uv',8]] as const){
    const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,16,offset);
   }
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,lut);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE);
   gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,2,2,2,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(32));
   gl.uniform1i(gl.getUniformLocation(program,'videoTex'),0);gl.uniform1i(gl.getUniformLocation(program,'lutTex'),1);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
   const draw=()=>{
    if(!alive||!gl||!program||v.readyState<2||!v.videoWidth)return;
    try{
     const f=latest.current;
     if(c.width!==v.videoWidth||c.height!==v.videoHeight){c.width=v.videoWidth;c.height=v.videoHeight;}
     c.style.objectFit=getComputedStyle(v).objectFit;
     gl.viewport(0,0,c.width,c.height);
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);
     gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,lut);
     const data=f?.lutData;
     if(data&&data!==lastLut){
      if(data.size<2||data.size>64||data.data.length!==data.size**3*4)throw Error('Invalid LUT');
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,data.size,data.size,data.size,0,gl.RGBA,gl.UNSIGNED_BYTE,data.data);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);lastLut=data;
     }
     const loc=(name:string)=>gl!.getUniformLocation(program!,name);
     gl.uniform1i(loc('useLut'),data?1:0);gl.uniform1f(loc('lutSize'),data?.size??2);
     gl.uniform3fv(loc('domainMin'),data?.domainMin??[0,0,0]);gl.uniform3fv(loc('domainMax'),data?.domainMax??[1,1,1]);
     const key=f?.chroma,hex=key?.color;
     const valid=!!hex&&/^#[0-9a-f]{6}$/i.test(hex);
     gl.uniform1i(loc('useKey'),valid?1:0);
     const rgb=valid?parseInt(hex!.slice(1),16):0;
     gl.uniform3f(loc('keyColor'),((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255);
     gl.uniform1f(loc('similarity'),key?.similarity??0.1);gl.uniform1f(loc('blend'),key?.blend??0);
     gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
     if(gl.getError()!==gl.NO_ERROR)throw Error('Rendering failed');
     setReady(true);
    }catch{fail();}
   };
   redraw.current=draw;
   const tick=()=>{draw();if(alive&&!v.paused&&!v.ended)raf=requestAnimationFrame(tick);};
   const play=()=>{cancelAnimationFrame(raf);tick();};
   const pause=()=>{cancelAnimationFrame(raf);draw();};
   v.addEventListener('loadeddata',draw);v.addEventListener('seeked',draw);
   v.addEventListener('play',play);v.addEventListener('pause',pause);v.addEventListener('ended',pause);
   c.addEventListener('webglcontextlost',fail);
   if(!v.paused)play();else draw();
   return ()=>{
    alive=false;cancelAnimationFrame(raf);redraw.current=null;
    v.removeEventListener('loadeddata',draw);v.removeEventListener('seeked',draw);
    v.removeEventListener('play',play);v.removeEventListener('pause',pause);v.removeEventListener('ended',pause);
    c.removeEventListener('webglcontextlost',fail);
    if(gl){gl.deleteTexture(tex);gl.deleteTexture(lut);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
   };
  }catch{
   fail();if(gl){gl.deleteTexture(tex);gl.deleteTexture(lut);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
  }
 },[enabled,props.src]);
 useEffect(()=>{redraw.current?.();},[filters]);
 return <>
  <video {...props} ref={video} controls={controls} style={{...style,opacity:enabled&&ready?0:style?.opacity}}/>
  {enabled&&<canvas ref={canvas} className="filtered-video-canvas" aria-hidden="true" style={{...style,visibility:ready?'visible':'hidden',position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}/>}
 </>;
});
