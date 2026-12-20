import {syncActiveSequence} from './sequences.mjs';

const mediaCollections=['clips','overlays','audio','videoLayers'];

/**
 * Count every use of each asset across the project.
 * Current timeline fields take precedence over the stored active snapshot.
 */
export function projectMediaUsage(project){
 const usage=new Map();
 const sequences=[project,...(project.sequences??[]).filter(sequence=>sequence.id!==project.activeSequenceId)];
 for(const sequence of sequences){
  for(const collection of mediaCollections){
   for(const item of sequence[collection]??[]){
    if(item.gap||!item.assetId)continue;
    usage.set(item.assetId,(usage.get(item.assetId)??0)+1);
   }
  }
 }
 return usage;
}

/** Return an editable project without the requested unused asset(s). */
export function removeUnusedProjectMedia(project,assetId){
 const usage=projectMediaUsage(project);
 if(assetId!==undefined){
  if(typeof assetId!=='string'||!project.assets.some(asset=>asset.id===assetId)){
   throw Error('Media item not found.');
  }
  if(usage.has(assetId))throw Error('Media is used in a project sequence.');
 }
 const assets=project.assets.filter(asset=>assetId===undefined?usage.has(asset.id):asset.id!==assetId);
 if(assets.length===project.assets.length)return project;
 return {...syncActiveSequence(project),assets,updatedAt:new Date().toISOString()};
}
