const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
function carregar(path,imports={}){
 const out=ts.transpileModule(fs.readFileSync(path,'utf8'),{fileName:path,reportDiagnostics:true,compilerOptions:{module:1,target:9}})
 assert.equal(out.diagnostics.length,0)
 const m={}
 new Function('exports','require',out.outputText)(m,id=>imports[id]||{})
 return m
}
const modo=process.argv[2]||'renovar'
const rota=process.argv[3]||'/api/lab-diagnogest?culturas=1'
const eventos=new EventTarget(),pausa=setTimeout
global.window=Object.assign(eventos,{setInterval,clearInterval,clearTimeout,setTimeout:(cb,ms)=>setTimeout(cb,ms>=10000?ms:10)})
global.document=Object.assign(new EventTarget(),{hidden:false})
Object.defineProperty(global,'navigator',{value:{onLine:true}})
global.localStorage=global.sessionStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}}
const perfil={id:'ficticio'}
let renovacoes=0,pedidos=0,encerrar,ultimo
const profissional=carregar('lib/profissional-cliente.ts')
profissional.prepararProfissionalDaSessao({modo:'profissional',perfil,profissional:'Fictício',administrador:true})
global.fetch=async(url,op)=>{
 if(url==='/api/auth'){
  renovacoes++
  assert.equal(op.credentials,'same-origin')
  assert.equal(op.headers,undefined)
  if(modo==='servico')return Response.json({}, {status:503})
  return Response.json({ok:true,modo:'profissional',administrador:true,perfil:modo==='outra'?{id:'outro'}:perfil})
 }
 pedidos++
 if(pedidos===1)return Response.json({erro:'sessao'},{status:401})
 return Response.json({blocos:[{id:'cultura-ficticia'}],estudos:[{id:'cultura-ficticia'}],estado:'liberado'})
}
const modulo=carregar('components/uti/consulta-portais.ts',{
 react:{createContext:()=>true,useContext:()=>true,useState:()=>[null,s=>ultimo=s.dados],useEffect:f=>encerrar=f(),useSyncExternalStore:()=>true},
 '@/lib/portal-imagem':{identidadePortal:()=>1,unidadePlantao:()=>2,pacienteValido:()=>true},
 '@/lib/profissional-cliente':profissional,
 '@/lib/setores-p6':{rotaSetor:x=>x}
})
async function testar(){
 if(modo==='servico'){
  await profissional.atualizarProfissionalDaSessao()
  assert.equal(profissional.profissionalDaSessao().perfil.id,'ficticio')
  console.log('OK · falha temporária mantém a identidade do aplicativo')
  return
 }
 const consulta=modulo.criarConsulta(rota,r=>({itens:r.blocos||r.estudos,aviso:'ok'}))
 consulta({s:{},hospital:'teste',setor:'UTI',numero:3})
 try{
  for(let i=0;i<90&&ultimo?.aviso!=='ok'&&!ultimo?.aviso?.startsWith('Conta alterada');i++)await new Promise(r=>pausa(r,25))
  assert.equal(renovacoes,1)
  if(modo==='outra'){
   assert.equal(pedidos,1)
   assert.equal(ultimo.aviso,'Conta alterada. Confira o leito.')
  }else{
   assert.equal(pedidos,2)
   assert.equal(ultimo.aviso,'ok')
   assert.equal(ultimo.itens[0].id,'cultura-ficticia')
   assert(!ultimo.login)
  }
  console.log('OK · '+(modo==='outra'?'troca de conta bloqueia a repetição':'401 renova a sessão normal e retoma a cultura sem formulário de login'))
 }finally{encerrar()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
