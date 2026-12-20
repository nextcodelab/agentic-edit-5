import {addAsset,apply,createProject,validate} from '../../core/project.mjs';

export const filmstripSamples=[
 {id:'motion',name:'Filmstrip Sample 1',poster:'./sample-media/filmstrip-motion.webp',sequence:['motion','shapes']},
 {id:'shapes',name:'Filmstrip Sample 2',poster:'./sample-media/filmstrip-shapes.webp',sequence:['shapes','motion']}
];

export function createFilmstripSample(id,media,translate=value=>value){
 const sample=filmstripSamples.find(item=>item.id===id);
 if(!sample)throw Error('Unknown filmstrip sample');
 if(!Array.isArray(media)||media.length!==2||media.some(asset=>asset.kind!=='video'||!asset.path))throw Error('Filmstrip sample media is missing');
 let project=createProject(translate(sample.name));
 const assets=new Map();
 for(const asset of media){project=addAsset(project,asset);assets.set(asset.name==='filmstrip-motion.mp4'?'motion':'shapes',project.assets.find(item=>item.path===asset.path));}
 for(const source of sample.sequence){const asset=assets.get(source);project=apply(project,{type:'add',assetId:asset.id,inFrame:0,frames:90});}
 return validate(project);
}
