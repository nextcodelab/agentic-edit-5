// Track settings belong to the active sequence and never modify the source clips.
export function trackCapabilities(id){
 if(id==='main'||/^video:(?:[1-9]|1[0-6])$/.test(id))return {hidden:true,muted:true,locked:true};
 if(['support','caption','graphics'].includes(id))return {hidden:true,muted:false,locked:true};
 if(id==='audio')return {hidden:false,muted:true,locked:true};
 return null;
}
export function validateTrackStates(states){
 if(states===undefined)return;
 if(!states||typeof states!=='object'||Array.isArray(states))throw Error('Invalid track states');
 for(const [id,state] of Object.entries(states)){
  const caps=trackCapabilities(id);
  if(!caps||!state||typeof state!=='object'||Array.isArray(state))throw Error('Invalid track state');
  for(const [key,value] of Object.entries(state)){
   if(key==='audioRole'&&caps.muted&&['none','anchor','follower'].includes(value))continue;
   if(key==='duckDepthDb'&&caps.muted&&Number.isFinite(value)&&value>=-60&&value<=0)continue;
   if(!Object.hasOwn(caps,key)||!caps[key]||typeof value!=='boolean')throw Error('Invalid track state');
  }
 }
}
export function updateTrackState(states,id,patch){
 const next={...(states??{}),[id]:{...states?.[id],...patch}};
 validateTrackStates(next);
 return next;
}
export function trackHidden(project,id){return project.trackStates?.[id]?.hidden===true;}
export function trackMuted(project,id){return project.trackStates?.[id]?.muted===true;}
function trackContents(project,id){
 const collections={main:'clips',support:'overlays',caption:'captions',graphics:'graphics',audio:'audio'};
 if(Object.hasOwn(collections,id))return project[collections[id]]??[];
 const number=Number(id.slice('video:'.length));
 return (project.videoLayers??[]).filter(l=>l.track===number);
}
/** Compare complete track contents so remote edits, ripple operations and moves
 * into or out of locked tracks share the same protection. */
export function assertUnlockedTrackChanges(project,next){
 for(const [id,state] of Object.entries(project.trackStates??{})){
  if(state.locked&&JSON.stringify(trackContents(project,id))!==JSON.stringify(trackContents(next,id)))throw Error('Track is locked: '+id);
 }
}
