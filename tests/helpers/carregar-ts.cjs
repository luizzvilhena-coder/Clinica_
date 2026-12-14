const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
module.exports=function criarCarregador(root=path.resolve(__dirname,'../..')){
 const cache=new Map();
 function load(file){
  const base=path.resolve(root,file),resolved=[base,base+'.ts',base+'.tsx',base+'/index.ts'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
  if(!resolved)throw Error('Módulo não encontrado: '+file);
  if(resolved.endsWith('.css'))return {};
  if(resolved.endsWith('.json'))return require(resolved);
  if(cache.has(resolved))return cache.get(resolved).exports;
  const m={exports:{}};cache.set(resolved,m);
  const req=p=>p.startsWith('.')||p.startsWith('@/')?load(p.startsWith('@/')?p.slice(2):path.resolve(path.dirname(resolved),p)):require(require.resolve(p,{paths:[root]}));
  new Function('module','exports','require',ts.transpileModule(fs.readFileSync(resolved,'utf8'),{fileName:resolved,compilerOptions:{module:1,target:99,jsx:4,esModuleInterop:true}}).outputText)(m,m.exports,req);
  return m.exports;
 }
 return load;
};
