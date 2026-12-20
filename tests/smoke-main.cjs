const {app,BrowserWindow}=require('electron'); console.log('SMOKE MAIN'); app.whenReady().then(()=>{console.log('READY');new BrowserWindow({show:false});setTimeout(()=>app.quit(),1000)});
