import {spawn,execFile} from 'node:child_process';
import {mkdtemp,rm,stat,writeFile} from 'node:fs/promises';
import {homedir,tmpdir} from 'node:os';
import {delimiter,isAbsolute,join} from 'node:path';
import {promisify} from 'node:util';

const providers = new Map([['codex','Codex'],['claude','Claude Code']]);
const windows = process.platform==='win32';
const maxCommands=64;
function record(properties) {
 return {type:'object',properties,required:Object.keys(properties),additionalProperties:false};
}
const planFormat=JSON.stringify(record({
 message:{type:'string',description:'Summary for the editor user in their language.'},
 commands:{type:'array',description:'Up to 64 proposed editor changes in order. Empty for questions.',
  items:record({command:{type:'string'},args:{type:'string',description:'Serialize the command arguments as one JSON object string.'}})}
}));

class PlannerError extends Error {}
const invalid=()=>new PlannerError('The assistant returned an invalid command plan.');
export function decodePlan(provider,output){
 // Codex emits JSONL events. Never expose logs, prompt echoes or reasoning to the renderer.
 try{
  let plan;
  if(provider==='codex'){
   for(const line of output.split('\n')){
    if(!line.trim())continue;
    const event=JSON.parse(line);
    if(event.type==='turn.failed'||event.type==='error')throw invalid();
    if(event.type==='item.completed'&&event.item?.type==='agent_message'&&event.item.phase!=='commentary'){
     plan=JSON.parse(event.item.text);
    }
   }
  }else if(provider==='claude'){
   const reply=JSON.parse(output);
   if(!reply.is_error)plan=reply.structured_output;
  }
  if(typeof plan?.message!=='string'||!Array.isArray(plan.commands)||plan.commands.length>maxCommands)throw invalid();
  const commands=plan.commands.map(({command,args})=>{
   if(typeof command!=='string'||!/^[a-zA-Z][a-zA-Z0-9_:-]{0,63}$/.test(command)||typeof args!=='string')throw invalid();
   const params=JSON.parse(args,(key,value)=>{
    if(['__proto__','prototype','constructor'].includes(key)||typeof value==='number'&&!Number.isFinite(value))throw invalid();
    return value;
   });
   if(!params||typeof params!=='object'||Array.isArray(params))throw invalid();
   return {command,args};
  });
  return {message:plan.message,commands};
 }catch{throw invalid();}
}

async function executable(provider,signal){
 const key=provider==='codex'?'AEP_CODEX_PATH':'AEP_CLAUDE_PATH';
 const file=windows?provider+'.exe':provider;
 const override=process.env[key];
 const search=[join(homedir(),'.local','bin'),...(process.env.PATH||'').split(delimiter)];
 if(process.platform==='darwin')search.push('/Applications/Codex.app/Contents/Resources','/opt/homebrew/bin','/usr/local/bin');
 const paths=override?[override]:search.filter(isAbsolute).map(folder=>join(folder,file));
 for(const candidate of paths){
  signal.throwIfAborted();
  if(!isAbsolute(candidate)||windows&&!candidate.toLowerCase().endsWith('.exe'))continue;
  if(await stat(candidate).then(s=>s.isFile(),()=>false))return candidate;
 }
 // The Microsoft Store desktop app does not always register its bundled CLI on PATH.
 if(!override&&windows&&provider==='codex'){
  const ps=join(process.env.SystemRoot||'C:/Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const installed=await promisify(execFile)(ps,['-NoProfile','-NonInteractive','-Command',
   'Get-AppxPackage OpenAI.Codex | Select-Object -First 1 -ExpandProperty InstallLocation'],
   {windowsHide:true,signal,timeout:10000}).then(r=>r.stdout.trim(),()=>'');
  if(isAbsolute(installed)){
   const packaged=join(installed,'app','resources','codex.exe');
   if(await stat(packaged).then(s=>s.isFile(),()=>false))return packaged;
  }
 }
 throw new PlannerError(providers.get(provider)+' CLI unavailable. Install and sign in, or set '+key+' to the native executable and relaunch.');
}

function invoke(binary,flags,cwd,prompt,signal){
 // Forward only host, network and login location settings. In particular, no API keys
 // or project-specific environment variables should override the existing CLI login.
 const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>
  /^(path|pathext|home|userprofile|homedrive|homepath|appdata|localappdata|systemroot|windir|programfiles|programdata|temp|tmp|tmpdir|username|user|lang|lc_all|shell|comspec|codex_home|claude_config_dir|https?_proxy|no_proxy|ssl_cert_file|node_extra_ca_certs|xdg_config_home|xdg_runtime_dir|dbus_session_bus_address)$/i.test(name)));
 signal.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const child=spawn(binary,flags,{cwd,env,windowsHide:true,shell:false,signal,stdio:['pipe','pipe','ignore']});
  let size=0;
  const output=[];
  child.stdout.on('data',chunk=>{
   size+=chunk.length;
   if(size>2*1024*1024){child.kill();return;}
   output.push(chunk);
  });
  child.once('error',reject);
  child.once('close',code=>{
   if(size>2*1024*1024)reject(new PlannerError('The plan is too large. Request a shorter edit.'));
   else if(code!==0)reject(Error('CLI failed'));
   else resolve(Buffer.concat(output).toString('utf8'));
  });
  child.stdin.on('error',()=>{/* Early exits are handled by close. */});
  child.stdin.end('Produce an Agentic Editor Pro plan without using external tools. Return editor commands as data only.\n'+prompt);
 });
}

// Planning is deliberately separate from execution. The renderer validates each
// requested operation against the current project and its reversible edit path.
export function createAgentPlanner(){
 let current;
 return {
  cancel(){
   if(!current||current.signal.aborted)return false;
   current.abort();
   return true;
  },
  async plan(request){
   const {provider,prompt}=request??{};
   if(!providers.has(provider)||typeof prompt!=='string'||!prompt.trim())throw Error('Invalid assistant request.');
   if(Buffer.byteLength(prompt)>524288)throw Error('The project context exceeds 512 KiB. Narrow the selection.');
   if(current)throw Error('An assistant request is already running.');
   current=new AbortController();
   const timer=setTimeout(()=>current.abort(),180000);
   const {signal}=current;
   let cwd;
   try{
    const binary=await executable(provider,signal);
    cwd=await mkdtemp(join(tmpdir(),'aep-plan-'));
    let flags;
    if(provider==='codex'){
     const schemaFile=join(cwd,'plan.schema.json');
     await writeFile(schemaFile,planFormat,{flag:'wx'});
     flags=['exec','--json','--output-schema',schemaFile,'--skip-git-repo-check','--ephemeral',
      '--sandbox','read-only','--ignore-user-config','--no-read-memories','--web-search','disabled',
      '--no-subagents',...['shell_tool','unified_exec','plugins','apps'].flatMap(feature=>['--disable',feature]),'-'];
    }else{
     flags=['--print','--tools','','--disallowedTools','mcp__*','--setting-sources','','--strict-mcp-config',
      '--no-session-persistence','--json-schema',planFormat,'--output-format','json'];
    }
    const output=await invoke(binary,flags,cwd,prompt,signal);
    signal.throwIfAborted();
    return decodePlan(provider,output);
   }catch(error){
    if(signal.aborted)throw Error('Planning stopped or timed out.');
    if(error instanceof PlannerError)throw error;
    throw Error(providers.get(provider)+' could not plan this edit. Check the CLI version, sign-in and connection.');
   }finally{
    clearTimeout(timer);
    if(cwd)await rm(cwd,{recursive:true,force:true,maxRetries:4}).catch(()=>{});
    current=undefined;
   }
  }
 };
}
