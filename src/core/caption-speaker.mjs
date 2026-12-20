export function normalizeSpeaker(value){
 if(value===undefined||value===null||value==='')return '';
 if(typeof value!=='string'||value.length>60||/[\r\n\x00-\x1f]/.test(value))throw Error('Invalid speaker name');
 return value.trim();
}
export function captionText(c){
 const speaker=normalizeSpeaker(c.speaker);
 return speaker?speaker+': '+c.text:c.text;
}
