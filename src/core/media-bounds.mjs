/** Still images can be held on the timeline beyond their default insertion duration. */
export function mediaFrameLimit(asset,fps){
 return asset?.kind==='image'?fps*86400:Math.floor((asset?.duration??0)*fps+0.001);
}
