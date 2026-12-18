import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {setorSolicitado} from '@/lib/setor-api'
import {identidadePortal,pacienteValido} from '@/lib/portal-imagem'
import {BuscaCulturas} from '@/lib/culturas-diagnogest'
import {lerDiagnogest} from '@/lib/diagnogest-server'
import {falhaPortal,abrirPortal} from '@/lib/mobilemed-server'
import {contaDoPortal} from '@/lib/sessao-portal-server'

export const runtime='nodejs'
export const preferredRegion='gru1'
export const maxDuration=90
const resposta=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const ocupados=new Map<string,number>()
async function consultar(req:NextRequest){
 const autor=contextoAutorAtual()
 const setor=setorSolicitado(req)
 if(!setor||autor?.modo!=='profissional'||!autor.autor?.id||req.headers.get('origin')!==req.nextUrl.origin)return resposta({erro:'acesso'},403)
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return resposta({erro:'dados'},400)
 const {numero,cnes,identidade}=await req.json().catch(()=>null)||{}
 if(!Number.isInteger(numero)||numero<1||numero>10||(cnes!=='2694778'&&cnes!=='2337339'))return resposta({erro:'dados'},400)
 if(!autor.administrador)return resposta({erro:'acesso'},403)
 const vinculo=cnes+':'+autor.autor.id
 const acesso=contaDoPortal('LAB',cnes)
 if(!acesso)return resposta({erro:'configuracao'},503)
 const agora=Date.now()
 for(const [k,t] of ocupados)if(t<=agora)ocupados.delete(k)
 if(ocupados.has(vinculo))return resposta({erro:'ocupado'},429)
 ocupados.set(vinculo,agora+60000)
 let etapa='leito'
 const passo=(nome:string)=>{etapa=nome}
 try{
  const db=supabaseServer()
  async function paciente(){
   let consulta=db.from(setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados').eq('numero',numero)
   if(setor!=='UTI')consulta=consulta.eq('setor',setor)
   const {data,error}=await consulta.maybeSingle()
   const p=data?.dados
   return !error&&p&&pacienteValido(p)&&identidadePortal(p)===identidade?p:null
  }
  const p=await paciente()
  if(!p)return resposta({erro:'leito'},409)
  const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br',passo)
  const fechar=()=>{void browser.close().catch(()=>{})}
  const timer=setTimeout(fechar,70000)
  req.signal.addEventListener('abort',fechar,{once:true})
  try{
   const culturas=req.nextUrl.searchParams.get('culturas')==='1'?new BuscaCulturas():undefined
   const falhas=new Set<string>()
   const resultado=await lerDiagnogest(page,acesso,p,cnes,passo,{culturas,falhas})
   if(!await paciente())return resposta({erro:'leito'},409)
   const parcial=!!('historicoParcial' in resultado&&resultado.historicoParcial)
   if(culturas){
    const blocos=[...culturas.amostras.values()].sort((a,b)=>(b.data+b.hora).localeCompare(a.data+a.hora))
    return resposta({blocos,estado:resultado.estado,pedidos:culturas.pedidos.size,filtro:culturas.filtro,listaVisivel:culturas.listaVisivel,historicoParcial:parcial||culturas.parcial,falhas:[...falhas]})
   }
   return resposta({...resultado,falhas:[...falhas]})
  }finally{
   clearTimeout(timer)
   req.signal.removeEventListener('abort',fechar)
   await browser.close().catch(()=>{})
  }
 }catch(erro){return resposta(falhaPortal(erro,etapa),502)}
 finally{ocupados.delete(vinculo)}
}
export const POST=comAutorRota(consultar)
