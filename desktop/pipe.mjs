import { createServer, connect } from 'node:net';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const key=createHash('sha256').update(homedir()+(process.env.AEP_PIPE_NAMESPACE?'\0'+process.env.AEP_PIPE_NAMESPACE:'')).digest('hex').slice(0,16);
export const address=process.platform==='win32' ? '\\\\.\\pipe\\agentic-editor-pro-'+key : join(homedir(),'.agentic-editor-pro-'+key+'.sock');
export function serve(handler) {
 const server=createServer(socket=>{
  let data='';
  socket.setEncoding('utf8');
  socket.on('data',async chunk=>{
   data+=chunk;
   if(data.length>65536){socket.destroy();return;}
   if(!data.includes('\n')) return;
   socket.removeAllListeners('data');
   try {const result=await handler(JSON.parse(data.split('\n')[0]));socket.end(JSON.stringify(result)+'\n');}
   catch(e){socket.end(JSON.stringify({ok:false,error:String(e.message||e)})+'\n');}
  });
  socket.on('error',()=>{});
 });
 server.listen(address);
 return server;
}
export function request(command) {
 return new Promise((resolve,reject)=>{
  const socket=connect(address);let data='';
  socket.setEncoding('utf8');
  socket.setTimeout(15000,()=>socket.destroy(Error('Local editor timed out')));
  socket.on('connect',()=>socket.write(JSON.stringify(command)+'\n'));
  socket.on('data',chunk=>data+=chunk);
  socket.on('error',reject);
  socket.on('end',()=>{try{const r=JSON.parse(data);r.ok?resolve(r.value):reject(Error(r.error));}catch(e){reject(e);}});
 });
}
