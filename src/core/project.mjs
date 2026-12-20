import {graphicGeometry,fitDesignFades} from './motion-graphics.mjs';
import {validateSpeed,sourceFrameAt,timelineFramesForSource} from './speed.mjs';
import {normalizeSpeedRamp,rampDuration,splitSpeedRamp} from './speed-ramp.mjs';
import {normalizeTransformKeys,sampleTransform} from './transform-keyframes.mjs';
import {mediaFrameLimit} from './media-bounds.mjs';
import {validateReframe,sliceReframe} from './reframe.mjs';
import {normalizeLooks} from './visual-looks.mjs';
import {normalizeGainKeys,sliceGainKeys} from './audio-envelope.mjs';
import {normalizeSpeaker} from './caption-speaker.mjs';
import {normalizeSourceTranscript} from './transcript.mjs';
import {captionStyleFor} from './caption-styles.mjs';
import {transitionTypes} from './transitions.mjs';
import {removeUnusedProjectMedia} from './project-media.mjs';
import {validateTrackStates,updateTrackState,assertUnlockedTrackChanges} from './track-state.mjs';
const randomUUID = () => globalThis.crypto.randomUUID();
const FORMAT = 1;
function createProject(name = 'Untitled project') {
  return { format: FORMAT, id: randomUUID(), name, fps: 30, width: 1920, height: 1080, assets: [], clips: [], overlays: [], captions: [], audio: [], videoLayers: [], layout: 'fit', updatedAt: new Date().toISOString() };
}
function validate(p) {
  if (!p || p.format !== FORMAT || typeof p.id !== 'string' || typeof p.name !== 'string' ||
      !Number.isInteger(p.fps) || p.fps < 1 || p.fps > 120 ||
      !Number.isInteger(p.width) || !Number.isInteger(p.height) ||
      p.width < 2 || p.height < 2 || p.width > 7680 || p.height > 4320 ||
      !Array.isArray(p.assets) || !Array.isArray(p.clips)) throw Error('Invalid project');
  validateTrackStates(p.trackStates);
  const ids = new Set();
  for (const a of p.assets) {
    if (!a || typeof a.id !== 'string' || ids.has(a.id) || typeof a.path !== 'string' ||
        !Number.isFinite(a.duration) || a.duration <= 0) throw Error('Invalid asset');
    ids.add(a.id);
  }
  const clipIds = new Set();
  for (const c of p.clips) {
    if(c?.gap===true){
      if(typeof c.id!=='string'||clipIds.has(c.id)||c.assetId!==''||c.inFrame!==0||c.muted!==true||
        !Number.isInteger(c.frames)||c.frames<1||c.effects!==undefined||c.speed!==undefined||
          c.speedRamp!==undefined||c.reframe!==undefined||c.transition!==undefined||c.looks!==undefined||c.volume!==undefined||c.gainKeys!==undefined||c.transcript!==undefined)throw Error('Invalid gap');
      clipIds.add(c.id);continue;
    }
    const a = p.assets.find(x => x.id === c.assetId);
    const speed=validateSpeed(c.speed??1);
    const ramp=c.speedRamp===undefined?null:rampDuration(c.speedRamp);
    if(ramp&&(speed!==1||ramp.timelineFrames!==c.frames))throw Error('Invalid clip speed ramp');
    if (!a || typeof c.id !== 'string' || clipIds.has(c.id) ||
        !Number.isInteger(c.inFrame) || !Number.isInteger(c.frames) || c.inFrame < 0 || c.frames < 1 ||
        c.inFrame + Math.ceil((ramp?ramp.sourceFrames:c.frames*speed)-1e-9) > mediaFrameLimit(a,p.fps)) throw Error('Invalid clip bounds');
    if(c.effects){
      const e=c.effects;
      if(!Number.isFinite(e.zoomStart)||!Number.isFinite(e.zoomEnd)||e.zoomStart<1||e.zoomStart>4||e.zoomEnd<1||e.zoomEnd>4||
        !Number.isFinite(e.brightness)||e.brightness<0||e.brightness>2||!Number.isFinite(e.contrast)||e.contrast<0||e.contrast>2||
        !Number.isFinite(e.saturation)||e.saturation<0||e.saturation>3||!Number.isInteger(e.fadeIn)||!Number.isInteger(e.fadeOut)||
        e.fadeIn<0||e.fadeOut<0||e.fadeIn+e.fadeOut>c.frames)throw Error('Invalid clip effects');
    }
    if(c.transition&&(!['fade',...transitionTypes].includes(c.transition.type)||!Number.isInteger(c.transition.frames)||c.transition.frames<1||c.transition.frames>c.frames||p.clips[0]===c||p.clips[p.clips.indexOf(c)-1]?.gap))throw Error('Invalid clip transition');
    if(c.reframe)validateReframe(c.reframe,c.frames);
    if(c.looks)normalizeLooks(c.looks);
    if(c.volume!==undefined&&(!Number.isFinite(c.volume)||c.volume<0||c.volume>1))throw Error("Invalid clip volume");
    if(c.gainKeys!==undefined&&normalizeGainKeys(c.gainKeys,c.frames).some(k=>k.gain>1))throw Error("Invalid clip gain");
    if(c.transcript!==undefined){if(!a.hasAudio)throw Error('Clip has no audio');normalizeSourceTranscript(c.transcript,a.duration);}
    clipIds.add(c.id);
  }
  const total=p.clips.reduce((n,c)=>n+c.frames,0);
  if(!Array.isArray(p.graphics??[]))throw Error('Invalid graphics');
  for(const g of p.graphics??[]){
    if(typeof g.id!=='string'||g.startFrame+g.frames>total)throw Error('Invalid graphic bounds');
    graphicGeometry(g,p.width,p.height);
  }
  if(!Array.isArray(p.markers??[])||(p.markers??[]).some(m=>typeof m.id!=='string'||typeof m.label!=='string'||m.label.length>80||!Number.isInteger(m.frame)||m.frame<0||m.frame>=total))throw Error('Invalid markers');
  const videoLayers=p.videoLayers??[];
  if(!Array.isArray(videoLayers))throw Error('Invalid video layers');
  const videoIds=new Set(),trackEnds=new Map();
  for(const l of [...videoLayers].sort((a,b)=>a.track-b.track||a.startFrame-b.startFrame)){
    const a=p.assets.find(x=>x.id===l.assetId);
    if(!a||a.kind==='audio'||typeof l.id!=='string'||videoIds.has(l.id)||!Number.isInteger(l.track)||l.track<1||l.track>16||
      !Number.isInteger(l.startFrame)||!Number.isInteger(l.inFrame)||!Number.isInteger(l.frames)||l.startFrame<0||l.inFrame<0||l.frames<1||
      l.startFrame+l.frames>total||l.inFrame+l.frames>mediaFrameLimit(a,p.fps)||l.startFrame<(trackEnds.get(l.track)??0)||
      !Number.isFinite(l.x)||l.x<0||l.x>1||!Number.isFinite(l.y)||l.y<0||l.y>1||
      !Number.isFinite(l.scale)||l.scale<0.05||l.scale>4||!Number.isFinite(l.opacity)||l.opacity<0||l.opacity>1)throw Error('Invalid or overlapping video layer');
    videoIds.add(l.id);trackEnds.set(l.track,l.startFrame+l.frames);
    if(l.keyframes){normalizeTransformKeys(l,l.keyframes);if(l.keyframes.some(k=>k.frame>=l.frames))throw Error('Keyframe outside layer');}
    if(l.audioVolume!==undefined&&(!Number.isFinite(l.audioVolume)||l.audioVolume<0||l.audioVolume>2||l.audioVolume>0&&!a.hasAudio))throw Error('Invalid video audio volume');
    if(l.audioGainKeys!==undefined)normalizeGainKeys(l.audioGainKeys,l.frames);
    if(l.visual){const {chroma,lut}=l.visual;
      if(l.visual.looks)normalizeLooks(l.visual.looks);
      if(chroma&&(!/^#[0-9a-f]{6}$/i.test(chroma.color)||!Number.isFinite(chroma.similarity)||chroma.similarity<.01||chroma.similarity>1||
        !Number.isFinite(chroma.blend)||chroma.blend<0||chroma.blend>1))throw Error('Invalid chroma key');
      if(lut!==undefined&&typeof lut!=='string'||typeof lut==='string'&&!/\.cube$/i.test(lut))throw Error('Invalid LUT');
    }
  }
  const overlays=p.overlays??[], captions=p.captions??[];
  if(!Array.isArray(overlays)||!Array.isArray(captions)||!['fit','stacked'].includes(p.layout??'fit')) throw Error('Invalid layers');
  if(overlays.length && p.layout!=='stacked') throw Error('Supporting footage requires the vertical stack layout');
  let previousEnd=0;
  for(const o of [...overlays].sort((a,b)=>a.startFrame-b.startFrame)){
    const asset=p.assets.find(a=>a.id===o.assetId);
    if(!asset||typeof o.id!=='string'||!Number.isInteger(o.startFrame)||!Number.isInteger(o.inFrame)||!Number.isInteger(o.frames)||
      o.startFrame<previousEnd||o.inFrame<0||o.frames<1||o.startFrame+o.frames>total||o.inFrame+o.frames>mediaFrameLimit(asset,p.fps)) throw Error('Invalid or overlapping supporting footage');
    previousEnd=o.startFrame+o.frames;
  }
  if(!Array.isArray(p.audio??[]))throw Error('Invalid audio layers');
  for(const layer of p.audio??[]){
    const a=p.assets.find(x=>x.id===layer.assetId);
    if(!a?.hasAudio||typeof layer.id!=='string'||!Number.isInteger(layer.startFrame)||!Number.isInteger(layer.inFrame)||
      !Number.isInteger(layer.frames)||layer.startFrame<0||layer.inFrame<0||layer.frames<1||layer.startFrame+layer.frames>total||
      layer.inFrame+layer.frames>Math.floor(a.duration*p.fps+0.001)||!Number.isFinite(layer.volume)||layer.volume<0||layer.volume>2)throw Error('Invalid audio layer');
    if(layer.gainKeys!==undefined)normalizeGainKeys(layer.gainKeys,layer.frames);
    if(layer.audioRole!==undefined&&!['none','anchor','follower','inherit'].includes(layer.audioRole))throw Error('Invalid audio role');
    if(layer.duckDepthDb!==undefined&&(!Number.isFinite(layer.duckDepthDb)||layer.duckDepthDb< -60||layer.duckDepthDb>0))throw Error('Invalid duck depth');
  }
  for(const c of captions){
    if(typeof c.id!=='string'||typeof c.text!=='string'||!c.text.trim()||c.text.length>240||!Number.isInteger(c.startFrame)||!Number.isInteger(c.frames)||c.startFrame<0||c.frames<1||c.startFrame+c.frames>total) throw Error('Invalid caption');
    if(c.style){const s=c.style;
      if(!Number.isFinite(s.fontSize)||s.fontSize<0.02||s.fontSize>0.15||!/^#[0-9a-f]{6}$/i.test(s.color)||!/^#[0-9a-f]{6}$/i.test(s.outline)||
        !Number.isFinite(s.x)||s.x<0||s.x>1||!Number.isFinite(s.y)||s.y<0||s.y>1||!['left','center','right'].includes(s.align)||
        !Number.isInteger(s.fadeIn)||!Number.isInteger(s.fadeOut)||s.fadeIn<0||s.fadeOut<0||s.fadeIn+s.fadeOut>c.frames)throw Error('Invalid caption style');
      const animation=s.hyperframes;
      if(animation!==undefined&&(!animation||animation.preset!=='rise'||
        !Number.isInteger(animation.entranceFrames)||animation.entranceFrames<1||animation.entranceFrames>7200||
        !Number.isFinite(animation.distance)||animation.distance<0||animation.distance>1||
        !/^#[0-9a-f]{6}$/i.test(animation.background)))throw Error('Invalid HyperFrames caption animation');
    }
    if(c.speaker!==undefined)normalizeSpeaker(c.speaker);
  }
  let captionEnd=0;
  for(const c of [...captions].sort((a,b)=>a.startFrame-b.startFrame)){
    if(c.startFrame<captionEnd)throw Error('Caption ranges cannot overlap');
    captionEnd=c.startFrame+c.frames;
  }
  if(p.sequences!==undefined){
    if(!Array.isArray(p.sequences)||!p.sequences.length||p.sequences.length>100||
      !p.sequences.some(s=>s.id===p.activeSequenceId))throw Error('Invalid sequences');
    const seen=new Set();
    for(const s of p.sequences){
      if(!s||typeof s.id!=='string'||seen.has(s.id)||typeof s.name!=='string'||!s.name.trim()||s.name.length>120)throw Error('Invalid sequence');
      seen.add(s.id);validate({...p,...s,trackStates:s.trackStates,id:p.id,name:p.name,sequences:undefined,activeSequenceId:undefined});
    }
  }
  return p;
}
function addAsset(p, asset) {
  if (p.assets.some(a => a.path === asset.path)) return p;
  return validate({ ...p, assets: [...p.assets, { ...asset, id: randomUUID() }] });
}
function apply(p, action) {
  validate(p);
  if(action?.type==='removeAsset'){
    if(typeof action.assetId!=='string')throw Error('Media item not found.');
    return validate(removeUnusedProjectMedia(p,action.assetId));
  }
  if(action?.type==='removeUnusedAssets')return validate(removeUnusedProjectMedia(p));
  if(action?.type==='batch'){
    if(!Array.isArray(action.actions)||!action.actions.length||action.actions.length>100||action.actions.some(a=>!a||a.type==='batch'))throw Error('Invalid action batch');
    return action.actions.reduce((next,a)=>apply(next,a),p);
  }
  const clips = p.clips.map(c => ({ ...c }));
  let overlays=[...(p.overlays??[])], captions=[...(p.captions??[])], audio=[...(p.audio??[])], videoLayers=[...(p.videoLayers??[])], markers=[...(p.markers??[])], graphics=[...(p.graphics??[])], extra={};
  const index = clips.findIndex(c => c.id === action.clipId);
  const requireClip = () => { if (index < 0) throw Error('Clip not found'); return clips[index]; };
  const requireMediaClip=()=>{const c=requireClip();if(c.gap)throw Error('This action requires a media clip');return c;};
  switch (action.type) {
    case 'trackState': {
      if(typeof action.trackId!=='string'||!action.trackState||typeof action.trackState!=='object'||Array.isArray(action.trackState)||!Object.keys(action.trackState).length)throw Error('Invalid track state action');
      extra.trackStates=updateTrackState(p.trackStates,action.trackId,action.trackState);break;
    }
    case 'settings': {
      const s=action.settings;
      if(!s||typeof s.name!=='string'||!s.name.trim()||s.name.length>120||!Number.isInteger(s.fps)||s.fps<1||s.fps>120||
        !Number.isInteger(s.width)||!Number.isInteger(s.height)||s.width<4||s.height<4||s.width>7680||s.height>4320||s.width%2||s.height%2)throw Error('Invalid project settings');
      if(s.fps!==p.fps){
        if(p.sequences){
          const sequenceKeys=['clips','overlays','captions','audio','videoLayers','markers','graphics','layout','trackStates'];
          extra.sequences=p.sequences.map(seq=>{
            const source=seq.id===p.activeSequenceId?p:seq;
            const converted=apply({...p,...source,trackStates:source.trackStates,id:p.id,name:p.name,sequences:undefined,activeSequenceId:undefined},action);
            return {...seq,...Object.fromEntries(sequenceKeys.map(k=>[k,converted[k]]))};
          });
        }
        const convert=n=>Math.round(n*s.fps/p.fps);
        markers=markers.map(m=>({...m,frame:convert(m.frame)}));
        graphics=graphics.map(g=>{
          const startFrame=convert(g.startFrame),frames=convert(g.startFrame+g.frames)-startFrame;
          return {...g,startFrame,frames,...(g.design?{design:fitDesignFades({...g.design,fadeIn:convert(g.design.fadeIn),fadeOut:convert(g.design.fadeOut)},frames)}:{})};
        });
        let oldEnd=0,newEnd=0;
        for(const c of clips){
          oldEnd+=c.frames;const end=convert(oldEnd),frames=end-newEnd;newEnd=end;
          if(frames<1)throw Error('Frame rate is too low for a clip');
          c.inFrame=convert(c.inFrame);c.frames=frames;
          if(c.speedRamp){
            let old=0,converted=0;
            c.speedRamp=c.speedRamp.map(segment=>{
              old+=segment.frames;const end=convert(old),count=end-converted;converted=end;
              if(count<1)throw Error('Frame rate is too low for a speed segment');
              return {...segment,frames:count};
            });
            if(converted!==frames)throw Error('Speed ramp frame rate conversion failed');
          }
          if(c.effects){const e=c.effects,fi=Math.min(frames,convert(e.fadeIn));c.effects={...e,fadeIn:fi,fadeOut:Math.min(frames-fi,convert(e.fadeOut))};}
          if(c.transition)c.transition={...c.transition,frames:Math.max(1,Math.min(frames,convert(c.transition.frames)))};
          if(c.gainKeys)c.gainKeys=[...new Map(c.gainKeys.map(k=>{const frame=Math.min(frames-1,convert(k.frame));return [frame,{...k,frame}];})).values()];
          if(c.reframe)c.reframe=[...new Map(c.reframe.map(k=>[Math.min(frames-1,convert(k.frame)),{...k,frame:Math.min(frames-1,convert(k.frame))}])).values()];
        }
        const convertLayer=l=>{
          const startFrame=convert(l.startFrame),frames=convert(l.startFrame+l.frames)-startFrame;
          if(frames<1)throw Error('Frame rate is too low for a layer');
          const keys=l.keyframes?.map(k=>({...k,frame:Math.min(frames-1,convert(k.frame))}));
          return {...l,startFrame,frames,...('inFrame' in l?{inFrame:convert(l.inFrame)}:{}),
            ...(keys?{keyframes:[...new Map(keys.map(k=>[k.frame,k])).values()]}:{})};
        };
        overlays=overlays.map(convertLayer);captions=captions.map(c=>{const next=convertLayer(c);return c.style?{...next,style:{...c.style,fadeIn:Math.min(next.frames,convert(c.style.fadeIn)),fadeOut:Math.min(Math.max(0,next.frames-convert(c.style.fadeIn)),convert(c.style.fadeOut)),...(c.style.hyperframes?{hyperframes:{...c.style.hyperframes,entranceFrames:Math.max(1,Math.min(7200,convert(c.style.hyperframes.entranceFrames)))}}:{})}}:next;});audio=audio.map(l=>{
          const next=convertLayer(l);
          if(l.gainKeys)next.gainKeys=[...new Map(l.gainKeys.map(k=>{const frame=Math.min(next.frames-1,convert(k.frame));return [frame,{...k,frame}];})).values()];
          return next;
        });videoLayers=videoLayers.map(l=>{
          const next=convertLayer(l);
          if(l.audioGainKeys)next.audioGainKeys=[...new Map(l.audioGainKeys.map(k=>{const frame=Math.min(next.frames-1,convert(k.frame));return [frame,{...k,frame}];})).values()];
          return next;
        });
      }
      extra={...extra,name:s.name.trim(),fps:s.fps,width:s.width,height:s.height};break;
    }
    case 'layout': {
      if(!['fit','stacked'].includes(action.layout)) throw Error('Invalid layout');
      extra=action.layout==='stacked'?{layout:'stacked',width:1080,height:1920}:{layout:'fit',width:1920,height:1080};break;
    }
    case 'audio': {
      const a=p.assets.find(x=>x.id===action.assetId);
      if(!a?.hasAudio)throw Error('Asset has no audio');
      audio.push({id:randomUUID(),assetId:a.id,startFrame:action.startFrame,inFrame:action.inFrame??0,frames:action.frames,volume:action.volume??0.6,...(action.gainKeys?{gainKeys:normalizeGainKeys(action.gainKeys,action.frames)}:{}),...(action.audioRole!==undefined?{audioRole:action.audioRole}:{}),...(action.duckDepthDb!==undefined?{duckDepthDb:action.duckDepthDb}:{})});break;
    }
    case 'markers': {if(!Array.isArray(action.markers))throw Error('Invalid markers');markers=action.markers;break;}
    case 'graphic': {if(!action.graphic)throw Error('Graphic required');graphics.push({...action.graphic,id:randomUUID()});break;}
    case 'updateGraphic': {
      if(!graphics.some(g=>g.id===action.layerId)||!action.graphic)throw Error('Graphic not found');
      graphics=graphics.map(g=>g.id===action.layerId?{...g,...action.graphic,id:g.id}:g);break;
    }
    case 'removeGraphic': {
      if(!graphics.some(g=>g.id===action.layerId))throw Error('Graphic not found');
      graphics=graphics.filter(g=>g.id!==action.layerId);break;
    }
    case 'videoLayer': {
      const a=p.assets.find(x=>x.id===action.assetId);
      if(!a||a.kind==='audio')throw Error('Video asset required');
      videoLayers.push({id:randomUUID(),assetId:a.id,track:action.track??1,startFrame:action.startFrame,inFrame:action.inFrame??0,
          frames:action.frames,x:action.x??0.5,y:action.y??0.5,scale:action.scale??1,opacity:action.opacity??1,...(action.visual?{visual:action.visual}:{}),...(action.keyframes?{keyframes:action.keyframes}:{}),
          ...(action.audioVolume!==undefined?{audioVolume:action.audioVolume}:{}),...(action.audioGainKeys?{audioGainKeys:action.audioGainKeys}:{})});break;
    }
    case 'updateVideoLayer': {
      if(!videoLayers.some(l=>l.id===action.layerId))throw Error('Video layer not found');
        videoLayers=videoLayers.map(l=>{
          if(l.id!==action.layerId)return l;
          const next={...l,...Object.fromEntries(['track','startFrame','inFrame','frames','x','y','scale','opacity','visual','keyframes','audioVolume','audioGainKeys'].filter(k=>action[k]!==undefined).map(k=>[k,action[k]]))};
          if(l.audioGainKeys&&action.audioGainKeys===undefined&&(next.frames!==l.frames||next.inFrame!==l.inFrame))
            next.audioGainKeys=sliceGainKeys(l.audioGainKeys,next.inFrame-l.inFrame,next.frames);
          if(l.keyframes?.length&&!action.keyframes&&(next.frames!==l.frames||next.inFrame!==l.inFrame)){
            const offset=next.inFrame-l.inFrame;
            next.keyframes=[{frame:0,...sampleTransform(l,l.keyframes,Math.max(0,offset))},...l.keyframes.filter(k=>k.frame-offset>0&&k.frame-offset<next.frames).map(k=>({...k,frame:k.frame-offset}))];
          }
          return next;
        });break;
    }
    case 'removeVideoLayer': {
      if(!videoLayers.some(l=>l.id===action.layerId))throw Error('Video layer not found');
      videoLayers=videoLayers.filter(l=>l.id!==action.layerId);break;
    }
    case 'updateLayer': {
      if((action.audioRole!==undefined||action.duckDepthDb!==undefined)&&!audio.some(layer=>layer.id===action.layerId))throw Error('Audio layer required');
      const update=x=>{
        if(x.id!==action.layerId)return x;
        const next={...x,...Object.fromEntries(['startFrame','inFrame','frames','volume','text','style','gainKeys','speaker','audioRole','duckDepthDb'].filter(k=>action[k]!==undefined).map(k=>[k,action[k]]))};
        if('speaker' in next)next.speaker=normalizeSpeaker(next.speaker);
        if(x.gainKeys&&action.gainKeys===undefined&&(next.frames!==x.frames||next.inFrame!==x.inFrame))
          next.gainKeys=sliceGainKeys(x.gainKeys,(next.inFrame??0)-(x.inFrame??0),next.frames);
        return next;
      };
      if(![...overlays,...captions,...audio].some(x=>x.id===action.layerId))throw Error('Layer not found');
      overlays=overlays.map(update);captions=captions.map(update);audio=audio.map(update);break;
    }
    case 'overlay': {
      const a=p.assets.find(x=>x.id===action.assetId);
      if(!a||a.kind==='audio')throw Error('Video asset required');
      overlays.push({id:randomUUID(),assetId:a.id,startFrame:action.startFrame,inFrame:action.inFrame??0,frames:action.frames,muted:true});
      extra={layout:'stacked',width:1080,height:1920};break;
    }
    case 'caption': captions.push({id:randomUUID(),startFrame:action.startFrame,frames:action.frames,text:action.text,...(action.style?{style:action.style}:{}),...(action.speaker?{speaker:normalizeSpeaker(action.speaker)}:{})});break;
    case 'transcriptCaptions': {
      if(!Array.isArray(action.transcriptCues)||!action.transcriptCues.length||action.transcriptCues.length>10000)throw Error('Invalid transcript captions');
      for(const cue of action.transcriptCues)captions.push({id:randomUUID(),startFrame:cue.startFrame,frames:cue.frames,text:cue.text,...(cue.speaker?{speaker:normalizeSpeaker(cue.speaker)}:{})});
      break;
    }
    case 'captionTexts': {
      if(!Array.isArray(action.captionTexts)||!action.captionTexts.length||action.captionTexts.length>10000)throw Error('Invalid caption changes');
      const changes=new Map(),byId=new Map(captions.map(c=>[c.id,c]));
      for(const change of action.captionTexts){
        const caption=byId.get(change?.id);
        if(!caption||changes.has(change.id)||caption.text!==change.originalText||typeof change.text!=='string'||
          !change.text.trim()||change.text.length>240)throw Error('Caption changed or invalid translation');
        changes.set(change.id,change.text.trim());
      }
      captions=captions.map(c=>changes.has(c.id)?{...c,text:changes.get(c.id)}:c);break;
    }
    case 'captionStyles': {
      if(!Array.isArray(action.captionIds)||!action.captionIds.length||action.captionIds.length>10000)throw Error('Invalid caption selection');
      const ids=new Set(action.captionIds),known=new Set(captions.map(c=>c.id));
      if(ids.size!==action.captionIds.length||[...ids].some(id=>!known.has(id)))throw Error('Caption not found');
      captions=captions.map(c=>ids.has(c.id)?{...c,style:captionStyleFor(action.captionStyleId,c.frames)}:c);break;
    }
    case 'captionSpeakers': {
      if(!Array.isArray(action.captionIds)||!action.captionIds.length||action.captionIds.length>10000)throw Error('Invalid caption selection');
      const ids=new Set(action.captionIds),known=new Set(captions.map(c=>c.id)),speaker=normalizeSpeaker(action.speaker);
      if(ids.size!==action.captionIds.length||[...ids].some(id=>!known.has(id)))throw Error('Caption not found');
      captions=captions.map(c=>ids.has(c.id)?{...c,speaker}:c);break;
    }
    case 'extractAudio': {
      const clip = requireMediaClip();
      const asset = p.assets.find(item => item.id === clip.assetId);
      if (!asset?.hasAudio) throw Error('Clip has no audio');
      if ((clip.speed ?? 1) !== 1 || clip.speedRamp?.length)
        throw Error('Extract audio requires original clip speed');
      const startFrame = clips.slice(0, index).reduce((sum, item) => sum + item.frames, 0);
      if (clip.muted && audio.some(layer => layer.assetId === clip.assetId &&
          layer.startFrame === startFrame && layer.inFrame === clip.inFrame && layer.frames === clip.frames))
        throw Error('Audio is already on the timeline');
      audio.push({
        id: randomUUID(),
        assetId: clip.assetId,
        startFrame,
        inFrame: clip.inFrame,
        frames: clip.frames,
        volume: clip.volume ?? 1,
        ...(clip.gainKeys ? {gainKeys: clip.gainKeys} : {}),
      });
      clip.muted = true;
      break;
    }
    case 'splitAudio': {
      const index = audio.findIndex(layer => layer.id === action.layerId);
      if (index < 0) throw Error('Audio layer not found');
      const layer = audio[index];
      const offset = action.startFrame - layer.startFrame;
      if (!Number.isInteger(offset) || offset <= 0 || offset >= layer.frames)
        throw Error('Playhead must be inside the audio clip');
      const left = {...layer, frames: offset};
      const right = {
        ...layer,
        id: randomUUID(),
        startFrame: action.startFrame,
        inFrame: layer.inFrame + offset,
        frames: layer.frames - offset,
      };
      if (layer.gainKeys) {
        left.gainKeys = sliceGainKeys(layer.gainKeys, 0, left.frames);
        right.gainKeys = sliceGainKeys(layer.gainKeys, offset, right.frames);
      }
      audio.splice(index, 1, left, right);
      break;
    }
    case 'removeLayer': {
      if(!overlays.some(x=>x.id===action.layerId)&&!captions.some(x=>x.id===action.layerId)&&!audio.some(x=>x.id===action.layerId))throw Error('Layer not found');
      audio=audio.filter(x=>x.id!==action.layerId);overlays=overlays.filter(x=>x.id!==action.layerId);captions=captions.filter(x=>x.id!==action.layerId);break;
    }
    case 'add': {
      const a = p.assets.find(x => x.id === action.assetId);
      if (!a||a.kind==='audio') throw Error('Video asset required');
      const start = action.inFrame ?? 0;
      const c = { id: randomUUID(), assetId: a.id, inFrame: start, frames: action.frames ?? Math.floor(a.duration*p.fps)-start, muted: false };
      clips.splice(Math.max(0, Math.min(clips.length, action.index ?? clips.length)), 0, c);
      break;
    }
    case 'addGap': {
      if(!Number.isInteger(action.frames)||action.frames<1||
        (action.index!==undefined&&(!Number.isInteger(action.index)||action.index<0||action.index>clips.length)))throw Error('Invalid gap');
      clips.splice(action.index??clips.length,0,{id:randomUUID(),assetId:'',gap:true,inFrame:0,frames:action.frames,muted:true});break;
    }
    case 'fillGap': {
      const gap=requireClip();
      if(!gap.gap)throw Error('Select a timeline gap.');
      const asset=p.assets.find(a=>a.id===action.assetId);
      if(!asset||asset.kind==='audio')throw Error('Video asset required');
      const start=action.inFrame??0;
      if(!Number.isInteger(start)||start<0)throw Error('Invalid source frame');
      const frames=Math.min(gap.frames,mediaFrameLimit(asset,p.fps)-start);
      if(frames<1)throw Error('Source does not contain usable frames');
      const replacement={id:gap.id,assetId:asset.id,inFrame:start,frames,muted:false};
      const remainder=gap.frames-frames;
      clips.splice(index,1,replacement,...(remainder?[{...gap,id:randomUUID(),frames:remainder}]:[]));
      break;
    }
    case 'duplicateClip': {
      const c=requireClip();
      const copy={...c,id:randomUUID()};
      delete copy.transition;
      clips.splice(index+1,0,copy);break;
    }
    case 'effects': {const c=requireMediaClip();if(!action.effects)throw Error('Effects required');c.effects={...action.effects};break;}
    case 'transition': {const c=requireMediaClip();if(action.transition){if(index===0||clips[index-1]?.gap)throw Error('Select a clip after a media clip');c.transition={...action.transition};}else delete c.transition;break;}
    case 'reframe': {const c=requireMediaClip();if(action.reframe?.length)c.reframe=validateReframe(action.reframe,c.frames);else delete c.reframe;break;}
    case 'clipAudio': {
      const c=requireMediaClip(),asset=p.assets.find(a=>a.id===c.assetId);
      if(!asset?.hasAudio)throw Error('Clip has no audio');
      if(action.volume!==undefined)c.volume=action.volume;
      if(action.gainKeys!==undefined)c.gainKeys=normalizeGainKeys(action.gainKeys,c.frames);
      break;
    }
    case 'clipTranscript': {
      const c=requireMediaClip(),asset=p.assets.find(a=>a.id===c.assetId);
      if(!asset?.hasAudio)throw Error('Clip has no audio');
      c.transcript=normalizeSourceTranscript(action.transcript,asset.duration);break;
    }
    case 'looks': {const c=requireMediaClip();c.looks=normalizeLooks(action.looks??[]);break;}
    case 'speed': {
      const c=requireMediaClip();if(c.speedRamp)throw Error('Clear the speed ramp before setting constant speed');
      const speed=validateSpeed(action.speed),sourceFrames=Math.max(1,Math.ceil(c.frames*(c.speed??1)-1e-9));
      c.speed=speed;c.frames=timelineFramesForSource(sourceFrames,speed);
        const a=p.assets.find(x=>x.id===c.assetId);c.frames=Math.min(c.frames,Math.floor((mediaFrameLimit(a,p.fps)-c.inFrame)/speed+1e-9));
      if(c.frames<1)throw Error('Invalid speed range');
      if(c.effects){const fi=Math.min(c.frames,c.effects.fadeIn);c.effects={...c.effects,fadeIn:fi,fadeOut:Math.min(c.frames-fi,c.effects.fadeOut)};}
        if(c.transition)c.transition={...c.transition,frames:Math.min(c.transition.frames,c.frames)};
        if(c.gainKeys)c.gainKeys=sliceGainKeys(c.gainKeys,0,c.frames);
      if(c.reframe)c.reframe=c.reframe.filter(k=>k.frame<c.frames);if(c.reframe&&!c.reframe.length)delete c.reframe;
      break;
    }
    case 'speedRamp': {
      const c=requireMediaClip();
      if(action.speedRamp!==undefined){
        const segments=normalizeSpeedRamp(action.speedRamp);
        c.speedRamp=segments;c.speed=1;c.frames=rampDuration(segments).timelineFrames;
      }else if(c.speedRamp){
        c.frames=Math.max(1,Math.ceil(rampDuration(c.speedRamp).sourceFrames-1e-9));c.speed=1;delete c.speedRamp;
      }
      if(c.effects){const fi=Math.min(c.frames,c.effects.fadeIn);c.effects={...c.effects,fadeIn:fi,fadeOut:Math.min(c.frames-fi,c.effects.fadeOut)};}
      if(c.transition)c.transition={...c.transition,frames:Math.min(c.transition.frames,c.frames)};
      if(c.gainKeys)c.gainKeys=sliceGainKeys(c.gainKeys,0,c.frames);
      if(c.reframe)c.reframe=c.reframe.filter(k=>k.frame<c.frames);if(c.reframe&&!c.reframe.length)delete c.reframe;
      break;
    }
    case 'trim': { const c = requireClip(); if(c.speedRamp&&action.frames!==undefined&&action.frames!==c.frames)throw Error('Clear the speed ramp before trimming duration');
      if(c.gap&&action.inFrame!==undefined&&action.inFrame!==0)throw Error('Gap source in must be zero');
      if (action.inFrame !== undefined) c.inFrame = action.inFrame; if (action.frames !== undefined) c.frames = action.frames;
      if(c.gainKeys)c.gainKeys=sliceGainKeys(c.gainKeys,0,c.frames);
      if(c.transition)c.transition={...c.transition,frames:Math.min(c.transition.frames,c.frames)};
      if(c.gainKeys)c.gainKeys=sliceGainKeys(c.gainKeys,0,c.frames);
      if(c.reframe)c.reframe=c.reframe.filter(k=>k.frame<c.frames);if(c.reframe&&!c.reframe.length)delete c.reframe;
      if(c.effects){c.effects={...c.effects,fadeIn:Math.min(c.effects.fadeIn,c.frames),fadeOut:Math.min(c.effects.fadeOut,Math.max(0,c.frames-c.effects.fadeIn))};}break; }
    case 'split': {
      const c = requireClip(), offset = action.offset;
      if (!Number.isInteger(offset) || offset <= 0 || offset >= c.frames) throw Error('Split outside clip');
      const left={...c,frames:offset},right={...c,id:randomUUID(),inFrame:sourceFrameAt(c.inFrame,offset,c.speed??1),frames:c.frames-offset};
      if(c.gap)right.inFrame=0;
      if(c.speedRamp){
        const split=splitSpeedRamp(c.speedRamp,offset);
        if(Math.abs(split.sourceOffset-Math.round(split.sourceOffset))>1e-8)throw Error('Split falls between source frames');
        left.speedRamp=split.left;right.speedRamp=split.right;right.inFrame=c.inFrame+Math.round(split.sourceOffset);
      }
      if(c.gainKeys){left.gainKeys=sliceGainKeys(c.gainKeys,0,offset);right.gainKeys=sliceGainKeys(c.gainKeys,offset,c.frames-offset);}
      delete right.transition;
      if(c.reframe){
        left.reframe=sliceReframe(c.reframe,0,offset);right.reframe=sliceReframe(c.reframe,offset,c.frames-offset);
      }
      if(left.transition)left.transition={...left.transition,frames:Math.min(left.transition.frames,offset)};
      if(c.effects){
        const e=c.effects,mid=e.zoomStart+(e.zoomEnd-e.zoomStart)*offset/c.frames;
        left.effects={...e,zoomEnd:mid,fadeIn:Math.min(e.fadeIn,offset),fadeOut:Math.max(0,e.fadeOut-(c.frames-offset))};
        right.effects={...e,zoomStart:mid,fadeIn:Math.max(0,e.fadeIn-offset),fadeOut:Math.min(e.fadeOut,c.frames-offset)};
      }
      clips.splice(index,1,left,right);
      break;
    }
    case 'remove': requireClip(); clips.splice(index, 1); break;
    case 'move': { const c = requireClip(); clips.splice(index, 1); clips.splice(Math.max(0, Math.min(clips.length, action.index)), 0, c); break; }
    case 'mute': { const c = requireMediaClip(); c.muted = !c.muted; break; }
    default: throw Error('Unknown action');
  }
  if(clips[0]?.transition)delete clips[0].transition;
  const total=clips.reduce((n,c)=>n+c.frames,0);
  markers=markers.filter(m=>m.frame<total);
  const next={ ...p, ...extra, clips, overlays, captions, audio, videoLayers, markers, graphics, updatedAt: new Date().toISOString() };
  assertUnlockedTrackChanges(p,next);
  return validate(next);
}
export { createProject, validate, addAsset, apply };
