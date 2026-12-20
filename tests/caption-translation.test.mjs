import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTranslation,translateCaptions} from '../desktop/caption-translation.mjs';
import {createProject,addAsset,apply} from '../src/core/project.mjs';
import {captionsToSrt} from '../src/core/srt.mjs';
function fixture(){
 let p=addAsset(createProject(),{path:'video.mp4',name:'Video',kind:'video',duration:10,width:160,height:90,hasAudio:true});
 p=apply(p,{type:'add',assetId:p.assets[0].id,frames:90});
 p=apply(p,{type:'caption',startFrame:0,frames:30,text:'Hello'});
 return apply(p,{type:'caption',startFrame:30,frames:30,text:'Goodbye'});
}
test('translation validates IDs and edits text only after review',async()=>{
 const p=fixture(),progress=[];
 const changes=await translateCaptions(p,'Spanish',{llama:'local',model:'local'},{
  onProgress:n=>progress.push(n),model:async()=>JSON.stringify({captions:p.captions.map((c,i)=>({id:c.id,text:['Hola','Adiós'][i]}))})
 });
 assert.equal(progress.at(-1),100);assert.equal(p.captions[0].text,'Hello');
 const next=apply(p,{type:'captionTexts',captionTexts:changes});
 assert.equal(next.captions[0].text,'Hola');assert.equal(next.captions[1].startFrame,30);
 assert.throws(()=>apply(next,{type:'captionTexts',captionTexts:changes}),/changed/);
 assert.throws(()=>parseTranslation('{"captions":[{"id":"wrong","text":"X"}]}',p.captions));
 await assert.rejects(translateCaptions(p,'Spanish',{}),/local model/);
});
test('speaker assignments survive translation and appear in SRT',()=>{
 let p=fixture();p=apply(p,{type:'captionSpeakers',captionIds:p.captions.map(c=>c.id),speaker:'Host'});
 assert.match(captionsToSrt(p.captions,p.fps),/Host: Hello/);
 assert.throws(()=>apply(p,{type:'captionSpeakers',captionIds:['missing'],speaker:'Host'}));
 assert.throws(()=>apply(p,{type:'captionSpeakers',captionIds:[p.captions[0].id],speaker:'bad\nname'}));
});
