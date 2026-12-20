/** Small, parsed pixel expressions for portable custom visual effects. */
const variables=new Set(['r','g','b','x','y','t','pi']);
const arities={sin:1,cos:1,abs:1,sqrt:1,floor:1,fract:1,min:2,max:2,pow:2,mod:2,clamp:3,mix:3,sampleR:2,sampleG:2,sampleB:2};
export function parsePixelExpression(input){
 if(typeof input!=='string'||!input.trim()||input.length>256)throw Error('Invalid pixel expression');
 const tokens=input.match(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z][A-Za-z0-9]*|[^\s]/g)??[];
 let pos=0,nodes=0;
 const node=(kind,more)=>{if(++nodes>64)throw Error('Pixel expression is too complex');return {kind,...more};};
 const primary=depth=>{
  if(depth>16)throw Error('Pixel expression is too deep');
  const token=tokens[pos++];
  if(token==='+'||token==='-')return node('unary',{op:token,value:primary(depth+1)});
  if(token==='('){const value=expression(0,depth+1);if(tokens[pos++]!==')')throw Error('Missing closing parenthesis');return value;}
  if(token!==undefined&&/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)){
   const value=Number(token);if(!Number.isFinite(value)||value>10000)throw Error('Invalid number');return node('number',{value});
  }
  if(token&&variables.has(token))return node('variable',{name:token});
  if(token&&Object.hasOwn(arities,token)&&tokens[pos++]==='('){
   const args=[];for(let i=0;i<arities[token];i++){
    if(i&&tokens[pos++]!==',')throw Error('Invalid function arguments');
    args.push(expression(0,depth+1));
   }
   if(tokens[pos++]!==')')throw Error('Missing closing parenthesis');
   return node('call',{name:token,args});
  }
  throw Error('Unknown pixel expression token');
 };
 const precedence={'+':1,'-':1,'*':2,'/':2,'%':2,'^':3};
 const expression=(min,depth)=>{
  let left=primary(depth);
  while((precedence[tokens[pos]]??-1)>=min){
   const op=tokens[pos++],p=precedence[op],right=expression(p+(op==='^'?0:1),depth+1);
   left=node('binary',{op,left,right});
  }
  return left;
 };
 const result=expression(0,0);if(pos!==tokens.length)throw Error('Unexpected pixel expression token');return result;
}
export function evaluatePixelExpression(ast,env,sample){
 const ev=n=>evaluatePixelExpression(n,env,sample);
 if(ast.kind==='number')return ast.value;
 if(ast.kind==='variable')return ast.name==='pi'?Math.PI:env[ast.name];
 if(ast.kind==='unary')return ast.op==='-'?-ev(ast.value):ev(ast.value);
 if(ast.kind==='binary'){
  const a=ev(ast.left),b=ev(ast.right);
  switch(ast.op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return b?a/b:0;case '%':return b?a-b*Math.floor(a/b):0;case '^':return Math.pow(a,b);}
 }
 const a=ast.args.map(ev),[x,y,z]=a;
 switch(ast.name){
  case 'sin':return Math.sin(x);case 'cos':return Math.cos(x);case 'abs':return Math.abs(x);
  case 'sqrt':return Math.sqrt(Math.max(0,x));case 'floor':return Math.floor(x);case 'fract':return x-Math.floor(x);
  case 'min':return Math.min(x,y);case 'max':return Math.max(x,y);case 'pow':return Math.pow(x,y);
  case 'mod':return y?x-y*Math.floor(x/y):0;case 'clamp':return Math.max(y,Math.min(z,x));case 'mix':return x*(1-z)+y*z;
  case 'sampleR':return sample(0,x,y);case 'sampleG':return sample(1,x,y);case 'sampleB':return sample(2,x,y);
 }
 return 0;
}
/** Compile only parsed nodes to FFmpeg geq expressions. */
export function ffmpegPixelExpression(ast){
 const f=ffmpegPixelExpression;
 let result;
 if(ast.kind==='number')result=String(ast.value);
 else if(ast.kind==='variable')result=({r:'(r(X,Y)/255)',g:'(g(X,Y)/255)',b:'(b(X,Y)/255)',x:'(X/max(1,W-1))',y:'(Y/max(1,H-1))',t:'T',pi:String(Math.PI)})[ast.name];
 else if(ast.kind==='unary')result='('+ast.op+f(ast.value)+')';
 else if(ast.kind==='binary'){
  const a=f(ast.left),b=f(ast.right);
  result=ast.op==='^'?'pow('+a+','+b+')':ast.op==='%'?'if(eq('+b+',0),0,mod('+a+','+b+'))':
   ast.op==='/'?'if(eq('+b+',0),0,('+a+'/'+b+'))':'('+a+ast.op+b+')';
 }else{
  const a=ast.args.map(f);
  if(ast.name.startsWith('sample'))result=ast.name.at(-1).toLowerCase()+'(clip('+a[0]+',0,1)*(W-1),clip('+a[1]+',0,1)*(H-1))/255';
  else if(ast.name==='clamp')result='clip('+a.join(',')+')';
  else if(ast.name==='mix')result='('+a[0]+'*(1-'+a[2]+')+'+a[1]+'*'+a[2]+')';
  else if(ast.name==='fract')result='('+a[0]+'-floor('+a[0]+'))';
  else if(ast.name==='sqrt')result='sqrt(max(0,'+a[0]+'))';
  else if(ast.name==='mod')result='if(eq('+a[1]+',0),0,mod('+a.join(',')+'))';
  else result=ast.name+'('+a.join(',')+')';
 }
 if(!result||result.length>16000)throw Error('Pixel expression is too complex');
 return result;
}
