import {apply,createProject,validate} from '../../core/project.mjs';

export const projectTemplates=[
 {id:'title-intro',name:'Animated title intro',width:1920,height:1080,fps:30,layout:'fit',duration:4},
 {id:'vertical-short',name:'Vertical short starter',width:1080,height:1920,fps:30,layout:'fit',duration:8},
 {id:'interview',name:'Interview lower third',width:1920,height:1080,fps:30,layout:'fit',duration:6},
 {id:'landscape',name:'Landscape video',width:1920,height:1080,fps:30,layout:'fit'},
 {id:'vertical',name:'Vertical video',width:1080,height:1920,fps:30,layout:'fit'},
 {id:'square',name:'Square video',width:1080,height:1080,fps:30,layout:'fit'},
 {id:'portrait',name:'Portrait video',width:1080,height:1350,fps:30,layout:'fit'},
 {id:'stacked',name:'Stacked video',width:1080,height:1920,fps:30,layout:'stacked'},
 {id:'uhd',name:'4K video',width:3840,height:2160,fps:30,layout:'fit'},
];

const rectangle=(x,y,width,height,color)=>({type:'rect',x,y,width,height,color});
const text=(x,y,width,height,value,fontSize,align='left',color='text')=>({type:'text',x,y,width,height,text:value,fontSize,align,color});
function graphic(startFrame,frames,content,elements,fadeIn=8,fadeOut=8,color='#192435',accent='#64e0cd'){
 return {type:'graphic',graphic:{template:'custom',startFrame,frames,text:content,color,accent,opacity:1,design:{fadeIn,fadeOut,elements}}};
}

export function createProjectFromTemplate(templateId,translate=value=>value){
 const template=projectTemplates.find(item=>item.id===templateId);
 if(!template)throw Error('Unknown project template');
 const {width,height,fps,layout,duration}=template;
 let project=validate({...createProject(translate(template.name)),width,height,fps,layout});
 if(!duration)return project;
 const actions=[{type:'addGap',frames:duration*fps}];
 if(templateId==='title-intro'){
  actions.push(graphic(0,120,translate('Your title'),[
   rectangle(.05,.1,.9,.8,'background'),rectangle(.12,.28,.1,.008,'accent'),
   text(.12,.34,.76,.2,'{text}',.078),text(.12,.56,.76,.12,translate('Your subtitle'),.025,'left','accent')
  ],18,18));
 }else if(templateId==='vertical-short'){
  actions.push(graphic(0,240,translate('Your opening hook'),[
   rectangle(.07,.08,.86,.12,'background'),rectangle(.07,.08,.014,.12,'accent'),
   text(.11,.09,.78,.1,'{text}',.044,'center')
  ],10,10));
  actions.push(graphic(150,90,translate('Your call to action'),[
   rectangle(.1,.75,.8,.095,'background'),text(.12,.76,.76,.07,'{text}',.03,'center','accent')
  ],12,12));
  actions.push({type:'caption',startFrame:45,frames:90,text:translate('Your caption')});
 }else if(templateId==='interview'){
  actions.push(graphic(30,120,translate('Guest name'),[
   rectangle(.06,.73,.66,.16,'background'),rectangle(.06,.73,.009,.16,'accent'),
   text(.09,.745,.59,.065,'{text}',.039),text(.09,.81,.59,.055,translate('Guest role'),.022,'left','accent')
  ],12,12,'#12243b','#70d9ef'));
 }
 project=apply(project,{type:'batch',actions});
 return validate(project);
}
