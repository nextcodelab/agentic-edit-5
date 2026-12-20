/** Built-in editable caption styles. Positions and sizes are normalized. */
export const captionStyles=[
 {id:'standard',name:'Standard',style:{fontSize:.045,color:'#ffffff',outline:'#000000',x:.5,y:.5,align:'center',fadeIn:0,fadeOut:0}},
 {id:'subtitles',name:'Subtitles',style:{fontSize:.038,color:'#ffffff',outline:'#000000',x:.5,y:.88,align:'center',fadeIn:0,fadeOut:0}},
 {id:'highlight',name:'Highlight',style:{fontSize:.055,color:'#ffe066',outline:'#171717',x:.5,y:.72,align:'center',fadeIn:0,fadeOut:0}},
 {id:'minimal',name:'Minimal',style:{fontSize:.032,color:'#ffffff',outline:'#333333',x:.06,y:.9,align:'left',fadeIn:0,fadeOut:0}},
 {id:'soft',name:'Soft fade',style:{fontSize:.045,color:'#ffffff',outline:'#111111',x:.5,y:.82,align:'center',fadeIn:5,fadeOut:5}}
];
export function captionStyleFor(id,frames){
 const preset=captionStyles.find(s=>s.id===id);
 if(!preset||!Number.isInteger(frames)||frames<1)throw Error('Invalid caption style');
 const fadeIn=Math.min(preset.style.fadeIn,Math.floor(frames/2));
 const fadeOut=Math.min(preset.style.fadeOut,frames-fadeIn);
 return {...preset.style,fadeIn,fadeOut};
}
