// Run with Electron after building and with AEP_TEST_FFMPEG set.
const {app,BrowserWindow}=require('electron');
const {mkdtempSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {execFileSync}=require('node:child_process');
const dir=mkdtempSync(join(tmpdir(),'aep-electron-smoke-'));
process.env.AEP_USER_DATA_DIR=dir;
process.env.AEP_PIPE_NAMESPACE='smoke-'+process.pid;
process.env.AEP_SMOKE_TEST='1';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const ffmpeg=process.env.AEP_TEST_FFMPEG||'ffmpeg',media=join(dir,'test.mp4');
 execFileSync(ffmpeg,['-v','error','-y','-f','lavfi','-i','testsrc2=s=160x90:r=30:d=3',
  '-f','lavfi','-i','sine=frequency=440:duration=3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',media],{windowsHide:true});
 await import('../desktop/main.mjs');
 let win;
 for(let i=0;i<100;i++){win=BrowserWindow.getAllWindows()[0];if(win&&!win.webContents.isLoading())break;await wait(100);}
 if(!win)throw Error('Editor window did not start');
 const {request}=await import('../desktop/pipe.mjs');
 let state;
 for(let i=0;i<20;i++){try{state=await request({command:'status'});break;}catch{await wait(200);}}
 if(!state)throw Error('Editor command channel unavailable');
 await request({command:'import',args:{path:media}});
 state=await request({command:'status'});
 const asset=state.project.assets[0];
 await request({command:'edit',args:{action:{type:'add',assetId:asset.id,frames:60}}});
 state=await request({command:'status'});
 await request({command:'edit',args:{action:{type:'looks',clipId:state.project.clips[0].id,looks:[{type:'custom',amount:1,shader:{r:'b',g:'r',b:'g'}},{type:'grain',amount:.2}]}}});
 await request({command:'edit',args:{action:{type:'clipAudio',clipId:state.project.clips[0].id,volume:.5,gainKeys:[{frame:0,gain:0},{frame:29,gain:1}]}}});
 await request({command:'edit',args:{action:{type:'videoLayer',assetId:asset.id,track:1,startFrame:0,frames:60,scale:.4,audioVolume:.2}}});
 await wait(1200);
 const result=await win.webContents.executeJavaScript(`(()=>{
  const canvas=[...document.querySelectorAll('canvas')].find(c=>c.style.visibility==='visible');
  let readable=false;if(canvas){try{canvas.getContext('2d').getImageData(0,0,1,1);readable=true;}catch{}}
  const audio=document.querySelector('audio');
  return {canvas:!!canvas,readable,audio:!!audio,audioReady:audio?.readyState,videoReady:document.querySelector('video')?.readyState};
 })()`);
 console.log('Editor smoke:',JSON.stringify(result));
 if(!result.canvas||!result.readable||!result.audio||result.audioReady<2)throw Error('Media preview smoke failed');
 win.destroy();
}
run().then(()=>app.exit(0)).catch(e=>{console.error(e);for(const win of BrowserWindow.getAllWindows())win.destroy();app.exit(1);});
