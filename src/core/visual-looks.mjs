import {parsePixelExpression,evaluatePixelExpression,ffmpegPixelExpression} from './pixel-expression.mjs';
export const lookTypes=['grayscale','sepia','invert','warm','cool','vignette','pixelate','blur','posterize','duotone','grain','mirror','fisheye','kaleidoscope','rgbSplit','custom'];
const colorPattern=/^#[0-9a-f]{6}$/i;
const defaultLow='#14243d',defaultHigh='#ffcf85';
const shaderCache=new Map();
function compileShader(shader){
 if(!shader||['r','g','b'].some(k=>typeof shader[k]!=='string'))throw Error('Invalid custom pixel effect');
 const key=JSON.stringify([shader.r,shader.g,shader.b]);
 if(shaderCache.has(key))return shaderCache.get(key);
 const ast=['r','g','b'].map(k=>parsePixelExpression(shader[k]));
 const filters=ast.map(ffmpegPixelExpression);
 if(shaderCache.size>=128)shaderCache.clear();
 const result={ast,filters};shaderCache.set(key,result);return result;
}
export function normalizeLooks(looks=[]){
 if(!Array.isArray(looks)||looks.length>12)throw Error('Invalid visual looks');
 return looks.map(l=>{
  if(!l||!lookTypes.includes(l.type)||!Number.isFinite(l.amount)||l.amount<0||l.amount>1)throw Error('Invalid visual look');
  if(l.type==='duotone'){
   const low=l.low??defaultLow,high=l.high??defaultHigh;
   if(!colorPattern.test(low)||!colorPattern.test(high))throw Error('Invalid duotone colors');
   return {type:l.type,amount:l.amount,low,high};
  }
  if(l.type==='custom'){
   compileShader(l.shader);
   return {type:l.type,amount:l.amount,shader:{r:l.shader.r,g:l.shader.g,b:l.shader.b}};
  }
  return {type:l.type,amount:l.amount};
 });
}
function cssOne({type,amount:a},width){
 switch(type){
  case 'grayscale':return 'grayscale('+a+')';
  case 'sepia':return 'sepia('+a+')';
  case 'invert':return 'invert('+a+')';
  case 'warm':return 'sepia('+(a*.35)+') saturate('+(1+a*.25)+')';
  case 'cool':return 'sepia('+(a*.3)+') hue-rotate('+(a*170)+'deg) saturate('+(1+a*.15)+')';
  case 'blur':return 'blur('+(a*6*width/1920)+'px)';
  default:return '';
 }
}
/** CSS-compatible effects only. Use renderLookCanvas for the remaining looks. */
export function lookCssFilter(looks,width=1920){
 return normalizeLooks(looks).map(l=>cssOne(l,width)).filter(Boolean).join(' ')||'none';
}
export function lookRequiresCanvas(looks){
 return normalizeLooks(looks).some(l=>l.amount>0&&['vignette','pixelate','posterize','duotone','grain','mirror','fisheye','kaleidoscope','rgbSplit','custom'].includes(l.type));
}
export function lookFfmpegFilters(looks,{width=1920,height=1080}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2)throw Error('Invalid frame size');
 const filters=[],I=[1,0,0,0,1,0,0,0,1],gray=[.2126,.7152,.0722,.2126,.7152,.0722,.2126,.7152,.0722];
 const sepia=[.393,.769,.189,.349,.686,.168,.272,.534,.131];
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const mul=(a,b)=>Array.from({length:9},(_,i)=>{const r=Math.floor(i/3),c=i%3;return a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6];});
 const sat=s=>[.213+.787*s,.715-.715*s,.072-.072*s,.213-.213*s,.715+.285*s,.072-.072*s,.213-.213*s,.715-.715*s,.072+.928*s];
 const hue=deg=>{const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
  return [.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928,
   .213-c*.213+s*.143,.715+c*.285+s*.140,.072-c*.072-s*.283,
   .213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072];};
 const matrix=m=>{const names=['rr','rg','rb','gr','gg','gb','br','bg','bb'];
  return 'format=rgb24,colorchannelmixer='+m.map((v,i)=>names[i]+'='+Number(v.toFixed(6))).join(':');};
 for(const {type,amount:a,low,high,shader} of normalizeLooks(looks)){
  if(!a)continue;
  if(type==='grayscale')filters.push(matrix(mix(I,gray,a)));
  if(type==='sepia')filters.push(matrix(mix(I,sepia,a)));
  if(type==='warm')filters.push(matrix(mul(sat(1+a*.25),mix(I,sepia,a*.35))));
  if(type==='cool')filters.push(matrix(mul(sat(1+a*.15),mul(hue(a*170),mix(I,sepia,a*.3)))));
  if(type==='invert'){const v='val*(1-2*'+a+')+255*'+a;filters.push("format=rgb24,lutrgb=r='"+v+"':g='"+v+"':b='"+v+"'");}
  if(type==='blur')filters.push('gblur=sigma='+Math.max(.01,a*6*width/1920));
  if(type==='vignette')filters.push('vignette=angle='+Number((a*Math.PI/5).toFixed(8)));
  if(type==='pixelate'){const n=Math.round(1+a*31);filters.push('scale='+Math.max(2,Math.floor(width/n))+':'+Math.max(2,Math.floor(height/n))+':flags=area,scale='+width+':'+height+':flags=neighbor');}
  if(type==='posterize'){const n=Math.max(1,Math.round(1+a*31)),v='floor(val/'+n+')*'+n;
   filters.push("format=rgb24,lutrgb=r='"+v+"':g='"+v+"':b='"+v+"'");}
  if(type==='duotone'){
   const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
   const lo=rgb(low),hi=rgb(high),lum='(0.2126*r(X,Y)+0.7152*g(X,Y)+0.0722*b(X,Y))';
   const expr=['r','g','b'].map((c,i)=>c+"='"+c+"(X,Y)*"+(1-a)+"+"+a+"*("+lo[i]+"+("+hi[i]+'-'+lo[i]+')*'+lum+"/255)'");
   filters.push('format=gbrp,geq='+expr.join(':'));
  }
  if(type==='grain')filters.push('noise=alls='+Math.max(1,Math.round(a*65))+':allf=t+u');
  if(type==='custom'){
   const {filters:expressions}=compileShader(shader);
   const channels=['r','g','b'].map((c,i)=>c+"='255*clip(("+c+"(X,Y)/255)*"+(1-a)+"+("+expressions[i]+")*"+a+",0,1)'");
   filters.push('format=gbrp,geq='+channels.join(':'));
  }
  if(type==='mirror'){
   const expr=['r','g','b'].map(c=>c+"='"+c+"(X,Y)*"+(1-a)+"+"+a+"*"+c+"(W-1-X,Y)'");
   filters.push('format=gbrp,geq='+expr.join(':'));
  }
  if(['fisheye','kaleidoscope','rgbSplit'].includes(type)){
   const nx='((X-(W-1)/2)/((W-1)/2))',ny='((Y-(H-1)/2)/((H-1)/2))';
   const factor='(1+'+a+'*0.7*(1-min(1,('+nx+'*'+nx+'+'+ny+'*'+ny+')/2)))';
   const expr=['r','g','b'].map((c,i)=>{
    let x='X',y='Y';
    if(type==='fisheye'){x='(X-(W-1)/2)*'+factor+'+(W-1)/2';y='(Y-(H-1)/2)*'+factor+'+(H-1)/2';}
    if(type==='kaleidoscope'){x='X*'+(1-a)+'+abs(2*X-W+1)*'+a;y='Y*'+(1-a)+'+abs(2*Y-H+1)*'+a;}
    if(type==='rgbSplit'&&i!==1)x='X'+(i===0?'+':'-')+'(W*'+a+'*0.035)';
    return c+"='"+c+"(clip("+x+",0,W-1),clip("+y+",0,H-1))'";
   });
   filters.push('format=gbrp,geq='+expr.join(':'));
  }
 }
 return filters.join(',');
}
/** Canvas 2D preview including pixelation, posterization and vignette. */
export function renderLookCanvas(canvas,source,looks,time=0){
 const list=normalizeLooks(looks),ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw Error('Canvas unavailable');
 const scratch=canvas.ownerDocument.createElement('canvas'),tmp=scratch.getContext('2d',{willReadFrequently:true});
 if(!tmp)throw Error('Canvas unavailable');
 const {width:w,height:h}=canvas;scratch.width=w;scratch.height=h;
 ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);
 for(const look of list){
  const {type,amount:a}=look;if(!a)continue;
  const filter=cssOne(look,w);
  if(filter){tmp.clearRect(0,0,w,h);tmp.filter=filter;tmp.drawImage(canvas,0,0);tmp.filter='none';ctx.clearRect(0,0,w,h);ctx.drawImage(scratch,0,0);}
  else if(type==='pixelate'){
   const n=Math.round(1+a*31),small=canvas.ownerDocument.createElement('canvas');
   small.width=Math.max(2,Math.floor(w/n));small.height=Math.max(2,Math.floor(h/n));
   const sc=small.getContext('2d');if(!sc)continue;sc.drawImage(canvas,0,0,small.width,small.height);
   ctx.imageSmoothingEnabled=false;ctx.drawImage(small,0,0,w,h);ctx.imageSmoothingEnabled=true;
  }else if(type==='posterize'){
   const n=Math.round(1+a*31),data=ctx.getImageData(0,0,w,h);
   for(let i=0;i<data.data.length;i+=4)for(let c=0;c<3;c++)data.data[i+c]=Math.floor(data.data[i+c]/n)*n;
   ctx.putImageData(data,0,0);
  }else if(type==='custom'){
   const {ast}=compileShader(look.shader),data=ctx.getImageData(0,0,w,h),p=data.data,original=new Uint8ClampedArray(p);
   const sample=(c,x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))return 0;
    const xx=Math.max(0,Math.min(w-1,Math.round(x*(w-1)))),yy=Math.max(0,Math.min(h-1,Math.round(y*(h-1))));
    return original[(yy*w+xx)*4+c]/255;
   };
   const env={r:0,g:0,b:0,x:0,y:0,t:Number.isFinite(time)?time:0};
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;env.r=original[i]/255;env.g=original[i+1]/255;env.b=original[i+2]/255;
    env.x=x/Math.max(1,w-1);env.y=y/Math.max(1,h-1);
    for(let c=0;c<3;c++){
     const v=evaluatePixelExpression(ast[c],env,sample);
     p[i+c]=original[i+c]*(1-a)+(Number.isFinite(v)?Math.max(0,Math.min(1,v)):0)*255*a;
    }
   }
   ctx.putImageData(data,0,0);
  }else if(['fisheye','kaleidoscope','rgbSplit'].includes(type)){
   const data=ctx.getImageData(0,0,w,h),p=data.data,original=new Uint8ClampedArray(p);
   const read=(x,y,c)=>{
    x=Math.max(0,Math.min(w-1,x));y=Math.max(0,Math.min(h-1,y));
    const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=x-x0,v=y-y0;
    const at=(xx,yy)=>original[(yy*w+xx)*4+c];
    return (at(x0,y0)*(1-u)+at(x1,y0)*u)*(1-v)+(at(x0,y1)*(1-u)+at(x1,y1)*u)*v;
   };
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,nx=(x-(w-1)/2)/Math.max(.5,(w-1)/2),ny=(y-(h-1)/2)/Math.max(.5,(h-1)/2);
    const factor=1+a*.7*(1-Math.min(1,(nx*nx+ny*ny)/2));
    for(let c=0;c<3;c++){
     let xx=x,yy=y;
     if(type==='fisheye'){xx=(x-(w-1)/2)*factor+(w-1)/2;yy=(y-(h-1)/2)*factor+(h-1)/2;}
     if(type==='kaleidoscope'){xx=x*(1-a)+Math.abs(2*x-w+1)*a;yy=y*(1-a)+Math.abs(2*y-h+1)*a;}
     if(type==='rgbSplit'&&c!==1)xx=x+(c===0?1:-1)*w*a*.035;
     p[i+c]=read(xx,yy,c);
    }
   }
   ctx.putImageData(data,0,0);
  }else if(type==='duotone'||type==='grain'||type==='mirror'){
   const data=ctx.getImageData(0,0,w,h),pixels=data.data;
   if(type==='duotone'){
    const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    const lo=rgb(look.low),hi=rgb(look.high);
    for(let i=0;i<pixels.length;i+=4){
     const lum=(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2])/255;
     for(let c=0;c<3;c++)pixels[i+c]=pixels[i+c]*(1-a)+(lo[c]+(hi[c]-lo[c])*lum)*a;
    }
   }else if(type==='mirror'){
    const original=new Uint8ClampedArray(pixels);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(y*w+x)*4,j=(y*w+w-1-x)*4;
     for(let c=0;c<4;c++)pixels[i+c]=original[i+c]*(1-a)+original[j+c]*a;
    }
   }else{
    let seed=0x12345678 ^ Math.floor(time*30);
    for(let i=0;i<pixels.length;i+=4){
     seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
     const noise=((seed>>>0)/4294967295-.5)*a*100;
     for(let c=0;c<3;c++)pixels[i+c]+=noise;
    }
   }
   ctx.putImageData(data,0,0);
  }else if(type==='vignette'){
   const gradient=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.2,w/2,h/2,Math.hypot(w,h)/2);
   gradient.addColorStop(0,'rgba(0,0,0,0)');gradient.addColorStop(1,'rgba(0,0,0,'+(a*.8)+')');
   ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.restore();
  }
 }
}
