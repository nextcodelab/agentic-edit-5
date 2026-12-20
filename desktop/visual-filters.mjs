import {copyFile,stat} from 'node:fs/promises';
import {extname,join,resolve} from 'node:path';
import {createHash} from 'node:crypto';

/** Validate optional visual effects. LUT paths refer to local .cube files. */
export function validateVisualFilters(config={}){
 if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Invalid visual filters');
 const {chroma,lut}=config;
 if(chroma!==undefined&&chroma!==null){
  if(typeof chroma!=='object'||!/^#[0-9a-f]{6}$/i.test(chroma.color)||
   !Number.isFinite(chroma.similarity)||chroma.similarity<0.01||chroma.similarity>1||
   !Number.isFinite(chroma.blend)||chroma.blend<0||chroma.blend>1)throw Error('Invalid chroma key');
 }
 if(lut!==undefined&&lut!==null){
  if(typeof lut!=='string'||extname(lut).toLowerCase()!=='.cube')throw Error('Invalid LUT path');
 }
 return config;
}

/**
 * Build FFmpeg filters for a clip. The caller sets FFmpeg cwd to workDir.
 * A LUT is copied to a generated safe filename, avoiding filter path escaping.
 * Chroma produces alpha and must be composited over a background by the caller.
 */
export async function prepareVisualFilters(config={},workDir){
 validateVisualFilters(config);
 const filters=[];
 if(config.lut){
  if(!workDir)throw Error('LUT work directory required');
  const path=resolve(config.lut),info=await stat(path);
  if(!info.isFile()||info.size>64*1024*1024)throw Error('Invalid LUT file');
  const name='lut-'+createHash('sha256').update(path).digest('hex').slice(0,24)+'.cube';
  await copyFile(path,join(workDir,name));
  filters.push('lut3d=file='+name);
 }
 if(config.chroma){
  const {color,similarity,blend}=config.chroma;
  filters.push('format=rgba','colorkey=0x'+color.slice(1)+':'+similarity+':'+blend);
 }
 return filters.join(',');
}
