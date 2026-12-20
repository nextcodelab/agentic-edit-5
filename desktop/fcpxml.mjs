import {pathToFileURL} from 'node:url';
import {validate} from '../src/core/project.mjs';
import {captionText} from '../src/core/caption-speaker.mjs';

const xml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const gcd=(a,b)=>b?gcd(b,a%b):a;
function time(frames,fps){
 const divisor=gcd(frames,fps);
 return frames===0?'0s':(frames/divisor)+'/'+(fps/divisor)+'s';
}

/** Serialize editable source references, timing and video transforms. Clip effects and audio gain are not transferred. */
export function projectToFcpxml(project){
 validate(project);
 if(!project.clips.length)throw Error('Add clips before exporting FCPXML');
 const {fps,width,height}=project;
 const total=project.clips.reduce((n,c)=>n+c.frames,0);
 const t=n=>time(n,fps);
 const ids=new Map(project.assets.map((a,i)=>[a.id,'a'+(i+1)]));
 const resources=project.assets.map(a=>{
  const video=a.kind!=='audio'&&a.width>0&&a.height>0;
  const duration=Math.max(1,Math.floor(a.duration*fps+0.001));
  return '    <asset id="'+ids.get(a.id)+'" name="'+xml(a.name)+'" start="0s" duration="'+t(duration)+'" hasVideo="'+(video?1:0)+'" hasAudio="'+(a.hasAudio?1:0)+'"'+(video?' format="fmt1"':'')+'>'+
   '<media-rep kind="original-media" src="'+xml(pathToFileURL(a.path).href)+'"/></asset>';
 }).join('\n');
 const items=[];
 let offset=0;
 const clip=(assetId,startFrame,sourceIn,frames,lane,muted,transform)=>{
  const a=project.assets.find(x=>x.id===assetId);
  const head='        <asset-clip ref="'+ids.get(assetId)+'" name="'+xml(a.name)+'" offset="'+t(startFrame)+'" start="'+t(sourceIn)+'" duration="'+t(frames)+'" lane="'+lane+'"'+(muted?' srcEnable="video"':lane<0?' srcEnable="audio"':'');
  if(!transform)return head+'/>';
  const x=(transform.x-0.5)*width/height*100,y=(0.5-transform.y)*100;
  const number=n=>String(Number(n.toFixed(6)));
  return head+'><adjust-transform position="'+number(x)+' '+number(y)+'" scale="'+number(transform.scale)+' '+number(transform.scale)+'"/>'+
   '<adjust-blend amount="'+number(transform.opacity)+'" mode="normal"/></asset-clip>';
 };
 // A full-length primary gap anchors connected clips at absolute timeline positions.
 for(const c of project.clips){
  if(!c.gap)items.push(clip(c.assetId,offset,c.inFrame,c.frames,1,c.muted));offset+=c.frames;
 }
 for(const o of project.overlays??[])items.push(clip(o.assetId,o.startFrame,o.inFrame,o.frames,2,true));
 for(const l of project.videoLayers??[])items.push(clip(l.assetId,l.startFrame,l.inFrame,l.frames,l.track+2,true,l));
 for(const [i,a] of (project.audio??[]).entries())items.push(clip(a.assetId,a.startFrame,a.inFrame,a.frames,-i-1,false));
 for(const c of project.captions??[]){
   items.push('        <caption lane="19" offset="'+t(c.startFrame)+'" start="0s" duration="'+t(c.frames)+'"><text><text-style>'+xml(captionText(c))+'</text-style></text></caption>');
 }
 return [
  '<?xml version="1.0" encoding="UTF-8"?>','<!DOCTYPE fcpxml>','<fcpxml version="1.10">','  <resources>',
  '    <format id="fmt1" name="Custom" frameDuration="'+t(1)+'" width="'+width+'" height="'+height+'"/>',
  resources,'  </resources>','  <library><event name="Agentic Editor Pro"><project name="'+xml(project.name)+'">',
  '    <sequence format="fmt1" duration="'+t(total)+'" tcStart="0s" tcFormat="NDF"><spine>',
  '      <gap name="Timeline" offset="0s" start="0s" duration="'+t(total)+'">',
  ...items,'      </gap>','    </spine></sequence>','  </project></event></library>','</fcpxml>',''
 ].join('\n');
}
