import {NextRequest,NextResponse} from 'next/server'
import {contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {setorSolicitado} from '@/lib/setor-api'
import {identidadePortal,pacienteValido} from '@/lib/portal-imagem'
import {BuscaCulturas} from '@/lib/culturas-diagnogest'
import {lerDiagnogest,lerCulturasDaFicha,limparFiltroCulturas,type RevisaoPortal} from '@/lib/diagnogest-server'
import {controleDeConsultas,falhaPortal,abrirPortal} from '@/lib/mobilemed-server'
import {comAutorConsulta,contaDoPortal} from '@/lib/sessao-portal-server'

export const runtime='nodejs'
export const preferredRegion='gru1'
export const maxDuration=90
const resposta=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const reservar=controleDeConsultas()
async function consultar(req:NextRequest,signal:AbortSignal,emitir?:(item:object)=>void){
 const autor=contextoAutorAtual()
 const setor=setorSolicitado(req)
 if(!setor||autor?.modo!=='profissional'||!autor.autor?.id||req.headers.get('origin')!==req.nextUrl.origin)return resposta({erro:'acesso'},403)
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return resposta({erro:'dados'},400)
 const {numero,cnes,identidade,aba,concluidos,culturasConcluidas}=await req.json().catch(()=>null)||{}
 if(!Number.isInteger(numero)||numero<1||numero>10||(cnes!=='2694778'&&cnes!=='2337339'))return resposta({erro:'dados'},400)
 if(!autor.administrador)return resposta({erro:'acesso'},403)
 const vinculo=cnes+':'+autor.autor.id
 const acesso=contaDoPortal('LAB',cnes)
 if(!acesso)return resposta({erro:'configuracao'},503)
 const fim=Date.now()+68000
 const vaga=reservar(vinculo,aba,signal)
 if(!vaga)return resposta({erro:'ocupado'},429)
 let etapa='leito'
 const passo=(nome:string)=>{etapa=nome}
 try{
  const db=supabaseServer()
  async function paciente(){
   let consulta=db.from(setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados').eq('numero',numero)
   if(setor!=='UTI')consulta=consulta.eq('setor',setor)
   const {data,error}=await consulta.maybeSingle()
   if(error)throw Error('banco')
   const p=data?.dados
   return p&&pacienteValido(p)&&identidadePortal(p)===identidade?p:null
  }
  const p=await paciente()
  if(!p)return resposta({erro:'leito'},409)
  if(vaga.interrompida())return resposta({erro:'tempo'},408)
  const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br',passo)
  const fechar=()=>{void browser.close().catch(()=>{})}
  let progresso:ReturnType<typeof setInterval>|undefined
  vaga.vincular(fechar)
  if(vaga.interrompida())return resposta({erro:'tempo'},408)
  try{
   const culturas=req.nextUrl.searchParams.get('culturas')==='1'?new BuscaCulturas(cnes):undefined
   const junto=!culturas&&req.nextUrl.searchParams.get('comCulturas')==='1'?new BuscaCulturas(cnes):undefined
   const falhas=new Set<string>()
   const validarMarcadores=(ids:unknown)=>new Set<string>(Array.isArray(ids)?ids.filter(k=>typeof k==='string'&&/^[a-f0-9]{24}$/.test(k)).slice(0,72):[])
   const anteriores=validarMarcadores(concluidos)
   const concluidas=new Set<string>()
   const ctx:RevisaoPortal={culturas,falhas,anteriores,concluidos:new Set()}
   if(emitir){
    let versao='',verificando=false
    ctx.publicar=async()=>{
     if(verificando||vaga.interrompida())return
     const blocos=culturas?culturas.resultados():ctx.conferidos||[]
     const andamentos=Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente')
     const amostras=junto?.resultados()
     const marca=[...blocos,...andamentos,...(amostras||[])].map(b=>b.id+('estado' in b?b.estado:'')).join('|')
     if(!marca||marca===versao)return
     verificando=true
     try{
      if(!await paciente()){vaga.encerrar();return}
      if(!vaga.interrompida()){
       emitir({parcial:true,blocos,andamentos,amostras,culturasConcluidas:[...concluidas],concluidos:[...ctx.concluidos!]})
       versao=marca
      }
     }catch{/* A resposta final exige nova conferência. */}finally{verificando=false}
    }
    progresso=setInterval(ctx.publicar,3500)
   }
   let culturasDaFicha:object|undefined
   if(junto)ctx.naFicha=async tela=>{
    const erros=new Set<string>()
    const filtro:RevisaoPortal={culturas:junto,anteriores:validarMarcadores(culturasConcluidas),concluidos:concluidas,cnes,falhas:erros,publicar:ctx.publicar}
    let situacao='conferir',incompleta=false
    try{
     const busca=await lerCulturasDaFicha(tela,p,passo,Math.min(fim,Date.now()+23000),filtro,junto)
     situacao=busca.estado
     incompleta=busca.historicoParcial
    }catch(e){
     if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
     erros.add(Date.now()>=fim?'tempo':'retornoProcedimento')
    }
    incompleta||=junto.parcial||erros.size>0
    const amostras=junto.resultados().sort((a,b)=>(b.data+b.hora).localeCompare(a.data+a.hora))
    culturasDaFicha={blocos:amostras,continuarCulturas:filtro.continuarCulturas,concluidos:[...concluidas],retomados:filtro.retomados,estado:amostras.length?'liberado':incompleta?'conferir':situacao,
     historicoParcial:incompleta,filtro:junto.filtro,listaVisivel:junto.listaVisivel,pedidos:junto.pedidos.size,
     falhas:[...erros],retomar:incompleta&&![...erros].some(e=>['nome','nascimento','cabecalho','bloqueado'].includes(e))}
    if(!await paciente()){vaga.encerrar();return false}
    if(vaga.interrompida())return false
    emitir?.({fimCulturas:culturasDaFicha})
    return limparFiltroCulturas(filtro).catch(()=>false)
   }
   const resultado=await lerDiagnogest(page,acesso,p,cnes,passo,ctx).catch(e=>{
    if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
    if(!ctx.conferidos?.length&&!culturas?.amostras.size&&!junto?.amostras.size&&!culturasDaFicha)throw e
    falhas.add('tempo')
    return {blocos:ctx.conferidos||[],estado:ctx.conferidos?.length?'liberado':'conferir',historicoParcial:true}
   })
   if(!await paciente())return resposta({erro:'leito'},409)
   const parcial=!!(falhas.size||culturas?.parcial||'historicoParcial' in resultado&&resultado.historicoParcial||'incompletos' in resultado&&resultado.incompletos)
   const estado=parcial&&['pendente','sem-exames'].includes(resultado.estado)?'conferir':resultado.estado
   const retomar=parcial&&![...falhas].some(k=>['nome','nascimento','cabecalho'].includes(k))&&(
    [...falhas].some(k=>['tempo','lista','abertura','troca','retornoProcedimento','envioProcedimento','campoProcedimento','valorProcedimento','abrirFiltros'].includes(k))||
    !!('historicoParcial' in resultado&&resultado.historicoParcial&&!falhas.size))
   if(culturas){
    const blocos=culturas.resultados().sort((a,b)=>(b.data+b.hora).localeCompare(a.data+a.hora))
    return resposta({blocos,continuarCulturas:ctx.continuarCulturas,concluidos:[...ctx.concluidos!],retomados:ctx.retomados,estado,retomar,pedidos:culturas.pedidos.size,filtro:culturas.filtro,listaVisivel:culturas.listaVisivel,historicoParcial:parcial||culturas.parcial,falhas:[...falhas]})
   }
   const blocos=[...new Map([...(ctx.conferidos||[]),...resultado.blocos].map(b=>[b.id,b])).values()]
   const andamento=Array.from(ctx.andamentos?.values()||[])
   const datas=new Set([...new Set([...blocos,...andamento].map(b=>b.date))].sort().reverse().slice(0,5))
   const andamentos=andamento.filter(a=>datas.has(a.date))
   const visiveis=blocos.filter(b=>datas.has(b.date))
   if(junto&&!culturasDaFicha) culturasDaFicha={blocos:[],estado,historicoParcial:parcial,retomar,falhas:[...falhas]}
   return resposta({...resultado,culturasDaFicha,concluidos:[...ctx.concluidos!],retomados:ctx.retomados,blocos:visiveis,andamentos,estado:visiveis.length?'liberado':estado,retomar,historicoParcial:parcial||andamentos.some(a=>a.situacaoPortal==='incompleto'),falhas:[...falhas]})
  }finally{
   clearInterval(progresso)
   vaga.encerrar()
  }
 }catch(erro){
  if(erro instanceof Error&&erro.message==='banco')return resposta({erro:'banco'},503)
  return resposta(falhaPortal(erro,etapa),502)
 }
 finally{vaga.encerrar()}
}
// Manter o JSON para clientes antigos. Na leitura progressiva, cada linha
// completa é independente e somente o último pacote encerra a consulta.
export const POST=comAutorConsulta(async(req:NextRequest)=>{
 const autor=contextoAutorAtual()?.autor?.id||''
 if(req.headers.get('accept')!=='application/x-ndjson'){
  const res=await consultar(req,req.signal)
  if(res.ok)res.headers.set('x-eclinic-autor',autor)
  return res
 }
 const cancelar=new AbortController()
 const parar=()=>cancelar.abort()
 req.signal.addEventListener('abort',parar,{once:true})
 if(req.signal.aborted)parar()
 const encoder=new TextEncoder()
 const stream=new ReadableStream<Uint8Array>({
  start(controller){
   const emitir=(item:object)=>{
    if(cancelar.signal.aborted)return
    try{controller.enqueue(encoder.encode(JSON.stringify(item)+'\n'))}catch{parar()}
   }
   emitir({ativo:true})
   const sinal=setInterval(()=>emitir({ativo:true}),4500)
   const encerrar=()=>{clearInterval(sinal);try{controller.close()}catch{}}
   cancelar.signal.addEventListener('abort',encerrar,{once:true})
   void consultar(req,cancelar.signal,emitir).then(async res=>{
    emitir({status:res.status,dados:await res.json()})
   }).catch(()=>emitir({status:503,dados:{erro:'servico'}})).finally(()=>{
    req.signal.removeEventListener('abort',parar)
    cancelar.signal.removeEventListener('abort',encerrar)
    encerrar()
   })
  },
  cancel:parar
 })
 return new Response(stream,{headers:{'x-eclinic-autor':autor,'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'private, no-store, no-transform','X-Accel-Buffering':'no'}})
})
