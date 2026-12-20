/** The same seekable document drives the editor preview and HyperFrames capture. */
export function captionComposition({ caption, width, height, fps, frame = 0 }) {
  const data = JSON.stringify({
    caption,
    width,
    height,
    fps,
    frame,
  }).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<style>
html,body,main{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}
main,.clip{position:absolute;inset:0}
#anchor{position:absolute;max-width:90vw}
#caption{font-family:Arial,sans-serif;font-weight:700;line-height:1.15;white-space:pre-wrap;overflow-wrap:anywhere;padding:.16em .38em;border-radius:.22em}
</style></head><body>
<main id="composition" data-composition-id="caption" data-width="${width}" data-height="${height}" data-start="0" data-duration="${caption.frames / fps}">
  <div id="layer" class="clip" data-start="0" data-duration="${caption.frames / fps}" data-track-index="0">
    <div id="anchor"><div id="caption"></div></div>
  </div>
</main>
<script>
const {caption,fps,frame}= ${data};
const style=caption.style??{};
const animation=style.hyperframes??{};
const anchor=document.getElementById('anchor');
const label=document.getElementById('caption');
const align=style.align??'center';
const offset=align==='left'?0:align==='right'?-100:-50;
const clamp=value=>Math.min(1,Math.max(0,value));
anchor.style.left=(style.x??.5)*100+'vw';
anchor.style.top=(style.y??.5)*100+'vh';
anchor.style.transform='translate('+offset+'%,-50%)';
label.style.textAlign=align;
label.style.fontSize=(style.fontSize??.045)*100+'vw';
label.style.color=style.color??'#ffffff';
label.style.background=animation.background??'#151d32';
label.style.textShadow='0 .04em .08em '+(style.outline??'#000000');
label.textContent=caption.text;

let seconds=0;
const timeline={
  duration:()=>caption.frames/fps,
  totalDuration:()=>caption.frames/fps,
  pause(){return this;},
  seek(time){
    seconds=time;
    const index=Math.max(0,Math.min(caption.frames-1,Math.round(time*fps)));
    const progress=clamp(index/Math.max(1,animation.entranceFrames??10));
    const rise=1-(1-progress)**3;
    const fadeIn=style.fadeIn?clamp(index/style.fadeIn):1;
    const fadeOut=style.fadeOut?clamp((caption.frames-index-1)/style.fadeOut):1;
    label.style.opacity=String(Math.min(rise,fadeIn,fadeOut));
    label.style.transform='translateY('+((1-rise)*(animation.distance??.05)*100)+'vh)';
    return this;
  },
  time(value){return value===undefined?seconds:this.seek(value);},
  totalTime(value){return this.time(value);}
};
window.__timelines={caption:timeline};
timeline.seek(frame/fps);
window.addEventListener('message',event=>{
  if(event.source===window.parent&&event.data?.type==='aep-caption-frame'&&Number.isFinite(event.data.frame))
    timeline.seek(event.data.frame/fps);
});
</script></body></html>`;
}
