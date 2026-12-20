import {apply,createProject,validate} from '../../core/project.mjs';

export const animationTemplates=[
 {id:'minimalist-line-art',name:'Minimalist Line Art',background:'#dcd5bd',foreground:'#28362f',motion:'fade',description:'Thin outlines, open space, restrained color, and one visual idea at a time.'},
 {id:'action-anime',name:'Action Anime',background:'#162842',foreground:'#ffbf48',motion:'impact',description:'Dramatic poses, speed lines, quick cuts, and a clear impact beat.'},
 {id:'western-tv-cartoon',name:'Western TV Cartoon',background:'#186c75',foreground:'#fff1a4',motion:'bounce',description:'Bold silhouettes, expressive faces, anticipation, and reaction.'},
 {id:'storybook-illustration',name:'Storybook Illustration',background:'#e7d7b4',foreground:'#50432f',motion:'fade',description:'Warm color, soft texture, layered scenery, and gentle camera drift.'},
 {id:'flat-vector',name:'Flat Vector',background:'#20315d',foreground:'#79e4bf',motion:'slide',description:'Clean geometric shapes and staggered entrances.'},
 {id:'whiteboard',name:'Whiteboard',background:'#f1f1e9',foreground:'#20372f',motion:'slide',description:'Stroke-by-stroke reveals with time to read each finished drawing.'},
 {id:'motion-comic',name:'Motion Comic',background:'#1e2736',foreground:'#ffce36',motion:'impact',description:'Comic panels, halftones, pans, punch-ins, and impact beats.'},
 {id:'pixel-art',name:'Pixel Art',background:'#202845',foreground:'#9ae96b',motion:'step',description:'A fixed pixel grid, small palette, crisp edges, and stepped poses.'},
 {id:'retro-cel-cartoon',name:'Retro Cel Cartoon',background:'#244d63',foreground:'#ffdb9e',motion:'bounce',description:'Painted backgrounds, flat cel shading, and readable held poses.'},
 {id:'2d-cutout-rigged',name:'2D Cutout & Rigged',background:'#41645e',foreground:'#ffdea0',motion:'bounce',description:'Layered character parts, joint pivots, poses, and secondary motion.'},
 {id:'rubber-hose',name:'Rubber Hose / 1930s Retro',background:'#292723',foreground:'#f4e5bc',motion:'bounce',description:'Curved limbs, rhythmic bounce, and vintage monochrome staging.'},
 {id:'woodblock-brush',name:'Traditional Woodblock / Brush',background:'#dbc6a0',foreground:'#233d56',motion:'fade',description:'Ink contours, paper texture, limited color, and slow reveals.'},
 {id:'risograph-screenprint',name:'Risograph & Screenprint',background:'#ffc3b8',foreground:'#254199',motion:'slide',description:'Grainy ink, spot colors, offset layers, and color reveals.'},
 {id:'linocut-woodcut',name:'Linocut & Woodcut',background:'#efe0bc',foreground:'#31271a',motion:'impact',description:'High contrast, carved texture, bold figures, and mask wipes.'},
 {id:'rough-pencil-sketch',name:'Rough Pencil & Sketch',background:'#eee5d4',foreground:'#403d39',motion:'fade',description:'Visible construction lines, loose strokes, and held frames.'},
 {id:'psychedelic-pop',name:'1970s Psychedelic Pop',background:'#542b68',foreground:'#ffda4b',motion:'bounce',description:'Saturated colors, looping forms, and changes on visual beats.'},
 {id:'isometric-2d',name:'Isometric 2D',background:'#314e60',foreground:'#a8f3df',motion:'slide',description:'One isometric grid, consistent camera angles, and depth-ordered reveals.'},
 {id:'clay-stop-motion',name:'Clay Stop Motion',background:'#185457',foreground:'#ffb763',motion:'step',description:'Handmade shapes, held poses, and small stepped movements.'},
 {id:'silhouette-animation',name:'Silhouette Animation',background:'#301c47',foreground:'#ffd182',motion:'rise',description:'Opaque silhouettes, lit backgrounds, and layered scenery movement.'},
 {id:'sand-animation',name:'Sand Animation',background:'#472410',foreground:'#ffe1a4',motion:'drift',description:'Warm lightbox color, grainy texture, and morphing reveals.'},
];

export function createAnimationTemplateProject(template,translate=value=>value){
 const fps=30,frames=8*fps;
 let project=validate({...createProject(translate(template.name)),width:1920,height:1080,fps,layout:'fit'});
 const fadeIn=12,fadeOut=18;
 project=apply(project,{type:'batch',actions:[
  {type:'addGap',frames},
  {type:'graphic',graphic:{template:'custom',startFrame:0,frames,text:template.name,color:template.background,accent:template.foreground,opacity:1,
   design:{fadeIn,fadeOut,elements:[
    {type:'rect',x:0,y:0,width:1,height:1,color:'background'},
    {type:'rect',x:.12,y:.3,width:.1,height:.008,color:'accent'},
    {type:'text',x:.12,y:.39,width:.76,height:.18,text:'{text}',fontSize:.075,align:'center',color:template.foreground},
    {type:'text',x:.2,y:.61,width:.6,height:.08,text:translate('Edit this title in the inspector'),fontSize:.022,align:'center',color:'accent'},
   ]}}},
 ]});
 return validate(project);
}
