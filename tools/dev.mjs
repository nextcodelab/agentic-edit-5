import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import electron from 'electron';
const server=await createServer({server:{host:'127.0.0.1',port:5178,strictPort:true}});
await server.listen();
const child=spawn(electron,['desktop/main.mjs'],{stdio:'inherit',env:{...process.env,STUDIO_DEV_URL:'http://127.0.0.1:5178'}});
child.on('exit',async code=>{await server.close();process.exitCode=code??0;});
