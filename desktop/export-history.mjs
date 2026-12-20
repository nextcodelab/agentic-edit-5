import {randomUUID} from 'node:crypto';
import {mkdir,readFile,rename,rm,stat,writeFile} from 'node:fs/promises';
import {basename,dirname,extname,isAbsolute,join,resolve} from 'node:path';

const formats=new Set(['MP4','WAV','SRT','FCPXML','Bundle']);
const extensions={MP4:'.mp4',WAV:'.wav',SRT:'.srt',FCPXML:'.fcpxml',Bundle:'.json'};
const maxRecords=100;
const historyPath=root=>join(root,'export-history.json');
const pendingWrites=new Map();

async function readRecords(root){
 let records;
 try{records=JSON.parse(await readFile(historyPath(root),'utf8'));}
 catch(error){if(error.code==='ENOENT')return [];throw error;}
 if(!Array.isArray(records))throw Error('Invalid export history');
 return records.filter(record=>record&&typeof record.id==='string'&&
  typeof record.path==='string'&&isAbsolute(record.path)&&formats.has(record.format)&&
  extname(record.path).toLowerCase()===extensions[record.format]&&
  typeof record.project==='string'&&typeof record.createdAt==='string'&&
  Number.isFinite(Date.parse(record.createdAt))&&Number.isSafeInteger(record.size)&&record.size>=0).slice(0,maxRecords);
}

async function writeRecords(root,records){
 await mkdir(root,{recursive:true});
 const target=historyPath(root);
 const temp=target+'.'+randomUUID()+'.tmp';
 try{
  await writeFile(temp,JSON.stringify(records,null,2),{encoding:'utf8',flag:'wx'});
  await rename(temp,target);
 }finally{await rm(temp,{force:true}).catch(()=>{});}
}

export async function listExportHistory(root){
 const records=await readRecords(root);
 return Promise.all(records.map(async record=>({
  ...record,name:basename(record.path),
  exists:await stat(record.path).then(info=>info.isFile()).catch(()=>false)
 })));
}

export async function rememberExport(root,path,format,project){
 if(typeof path!=='string'||!isAbsolute(path)||!formats.has(format)||
  extname(path).toLowerCase()!==extensions[format])throw Error('Invalid export record');
 path=resolve(path);
 const info=await stat(path);
 if(!info.isFile())throw Error('Export file does not exist');
 const record={id:randomUUID(),path,format,project:String(project).slice(0,120),
  createdAt:new Date().toISOString(),size:info.size};
 const key=resolve(root);
 const previous=pendingWrites.get(key)??Promise.resolve();
 const write=previous.catch(()=>{}).then(async()=>{
  const records=await readRecords(root);
  await writeRecords(root,[record,...records].slice(0,maxRecords));
 });
 pendingWrites.set(key,write);
 try{await write;return record;}
 finally{if(pendingWrites.get(key)===write)pendingWrites.delete(key);}
}

export async function findExport(root,id){
 const record=(await listExportHistory(root)).find(item=>item.id===id);
 if(!record)throw Error('Unknown export');
 return {...record,folder:dirname(record.path)};
}
