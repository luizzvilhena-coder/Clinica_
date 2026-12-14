import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {assinarAcesso} from '@/lib/acesso-assinado'
import {NextRequest,NextResponse} from 'next/server'
import {createHash,timingSafeEqual} from 'crypto'
import {GET,PUT,DELETE} from '../leito/route'
export const runtime='nodejs'
async function POSTAutenticado(req:NextRequest){
 const apagados:number[]=[]
 try{
  const b=await req.json(),expected=process.env.APP_PASSWORD||''
  if(!expected||typeof b.senha!=='string'||!timingSafeEqual(createHash('sha256').update(b.senha).digest(),createHash('sha256').update(expected).digest()))return NextResponse.json({error:'Senha incorreta.'},{status:401})
  if((req.headers.get('cookie')||'').includes('clinica_mode=visualizacao'))return NextResponse.json({error:'Acesso somente leitura.'},{status:403})
  if(typeof b.justificativa!=='string'||b.justificativa.trim().length<10||b.confirmacao!=='APAGAR')return NextResponse.json({error:'Informe a justificativa (mínimo 10 caracteres) e confirme APAGAR.'},{status:400})
  const autor=contextoAutorAtual()
  if(!autor)return NextResponse.json({error:'Entre novamente para continuar.'},{status:401})
  // A autorização de entrada está vinculada ao POST /api/apagar-leitos.
  // Cada chamada interna recebe seu próprio vínculo, mantendo o mesmo autor.
  const requisicao=async(alvo:URL,metodo:'GET'|'PUT'|'DELETE',corpo?:unknown)=>{
   const headers=new Headers(req.headers)
   headers.delete('content-length');headers.delete('x-clinica-autor')
   headers.set('x-clinica-contexto',await assinarAcesso({...autor,metodo,caminho:alvo.pathname,exp:Math.min(autor.exp,Date.now()+60000)},'contexto-rota'))
   return new NextRequest(alvo,{method:metodo,headers,...(corpo===undefined?{}:{body:JSON.stringify(corpo)})})
  }
  const url=new URL('/api/leito',req.url)
  url.searchParams.set('setor',String(b.setor||'UTI'));url.searchParams.set('todos','1')
  const resposta=await GET(await requisicao(url,'GET')),snapshot=await resposta.json()
  if(!resposta.ok)throw Error(snapshot.error||'Não foi possível carregar os leitos.')
  const leitos=(snapshot.leitos||[]).filter((r:any)=>r.dados&&Object.keys(r.dados).length)
  // Cada leito conserva sua versão e o histórico antes da liberação sincronizada.
  for(const r of leitos){
   const alvo=new URL(url);alvo.searchParams.delete('todos');alvo.searchParams.set('numero',String(r.numero))
   const dados={...r.dados,limpezaPainelP6:{justificativa:b.justificativa.trim(),profissional:String(b.profissional||''),solicitadoEm:new Date().toISOString()}}
   const salvo=await PUT(await requisicao(alvo,'PUT',{numero:r.numero,dados,savedAt:Date.now(),versao:r.versao,geracao:snapshot.geracao,hospital:b.hospital,data:b.data,turno:b.turno})),versao=await salvo.json()
   if(!salvo.ok)throw Error('Leito '+r.numero+': '+(versao.error||'alterado durante a operação.'))
   for(const [k,v] of Object.entries({geracao:snapshot.geracao,versao:versao.versao,hospital:b.hospital||'',data:b.data||'',turno:b.turno||''}))alvo.searchParams.set(k,String(v))
   const removido=await DELETE(await requisicao(alvo,'DELETE')),resultado=await removido.json()
   if(!removido.ok||resultado.ok===false||resultado.error)throw Error('Leito '+r.numero+': '+(resultado.error||'liberação não confirmada.'))
   apagados.push(r.numero)
  }
  return NextResponse.json({ok:true,apagados},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha na limpeza.',apagados},{status:409})}
}

export const POST=comAutorRota(POSTAutenticado)
