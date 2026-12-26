#!/usr/bin/env node
import { request } from '../desktop/pipe.mjs';
const [command='status', json='{}']=process.argv.slice(2);
try {
 const args=JSON.parse(json.startsWith('base64:')?Buffer.from(json.slice(7),'base64').toString('utf8'):json);
 const result=command==='agent'
   ? await (await import('./agent.mjs')).runAgent(args)
   : await request({command,args});
 console.log(JSON.stringify(result,null,2));
} catch(e){console.error(e.message+(e.code==='ENOENT'?' (Open Agentic Editor Pro first)':''));process.exitCode=1;}
