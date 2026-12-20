import {validateSpeed} from '../src/core/speed.mjs';

/** FFmpeg atempo chain, with each factor in the portable 0.5–2 range. */
export function audioSpeedFilter(speed=1){
 let remaining=validateSpeed(speed);
 const factors=[];
 while(remaining<0.5){factors.push(0.5);remaining/=0.5;}
 while(remaining>2){factors.push(2);remaining/=2;}
 if(Math.abs(remaining-1)>1e-9||!factors.length)factors.push(remaining);
 return factors.map(v=>'atempo='+Number(v.toFixed(8))).join(',');
}
/** Apply after source trim. FPS is the output project frame rate. */
export function videoSpeedFilter(speed=1,fps=30){
 validateSpeed(speed);
 if(!Number.isInteger(fps)||fps<1||fps>120)throw Error('Invalid frame rate');
 return 'setpts=PTS/'+Number(speed.toFixed(8))+',fps='+fps;
}
