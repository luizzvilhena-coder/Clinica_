import {AsyncLocalStorage} from 'node:async_hooks'
import {NextResponse} from 'next/server'
import {lerAcesso,mesmaOrigem,type ContextoProfissional} from './acesso-assinado'
const armazenamento=new AsyncLocalStorage<ContextoProfissional>()
export const contextoAutorAtual=()=>armazenamento.getStore()
export function cabecalhosAutor():Record<string,string>{const c=contextoAutorAtual();return c?{'x-clinica-autor':JSON.stringify({id:c.autor?.id||null,nome:c.autor?.nomeCompleto||c.nomeLegado||'Visualização',nomeProfissional:c.autor?.nomeProfissional||c.nomeLegado||'',crmNumero:c.autor?.crmNumero||'',crmUf:c.autor?.crmUf||'',modo:c.modo})}:{}}
export function comAutorRota<T extends (...args:any[])=>Promise<Response>>(handler:T):T{
 return (async (...args:Parameters<T>)=>{
  const req=args[0] as Request,grava=!['GET','HEAD','OPTIONS'].includes(req.method)
  const c=await lerAcesso<ContextoProfissional>(req.headers.get('x-clinica-contexto')||undefined,'contexto-rota')
  if(!c||c.metodo!==req.method||c.caminho!==new URL(req.url).pathname)return NextResponse.json({error:'Entre novamente para continuar.'},{status:401})
  if(grava&&(c.modo==='visualizacao'||!mesmaOrigem(req)))return NextResponse.json({error:'Acesso somente para visualização.'},{status:403})
  return armazenamento.run(c,()=>handler(...args))
 }) as T
}
