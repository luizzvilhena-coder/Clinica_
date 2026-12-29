import {NextRequest,NextResponse,after} from 'next/server'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {setorSolicitado} from '@/lib/setor-api'
import {estadoExamesP6,solicitarExamesP6,processarExameP6,type AlvoExamesP6} from '@/lib/exames-automaticos-server-p6'
import {CNES_MACEDO_P6} from '@/lib/hospitais-documentos-p6'
import {unidadeValidaP6} from '@/lib/portal-imagem'
import type {TipoPortalP6} from '@/lib/exames-automaticos-p6'
export const runtime='nodejs'
export const maxDuration=300
export const preferredRegion='gru1'
const resposta=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
function alvo(req:NextRequest,body?:any):{alvo:AlvoExamesP6;tipo:TipoPortalP6}|null{
 const q=req.nextUrl.searchParams,setor=setorSolicitado(req),numero=Number(body?.numero??q.get('numero')),unidade=body?.unidade??q.get('unidade'),tipo=body?.tipo??q.get('tipo')
 if(tipo==='imagem'&&unidade===CNES_MACEDO_P6)return null
 // Abas abertas antes da inclusão do Roberto Macedo ainda enviam a conta antiga.
 if(body&&setor==='Sala Vermelha'&&unidade!==CNES_MACEDO_P6&&body.localPlantao!==true)return null
 return setor&&Number.isInteger(numero)&&numero>0&&numero<=1000&&unidadeValidaP6(unidade)&&['laboratorio','imagem'].includes(tipo)?{alvo:{setor,numero,unidade},tipo}:null
}
export const GET=comAutorRota(async(req:NextRequest)=>{
 const a=alvo(req);if(!a)return resposta({erro:'dados'},400)
 try{return resposta({consulta:await estadoExamesP6(a.alvo,a.tipo)})}catch{return resposta({erro:'leitura'},503)}
})
export const POST=comAutorRota(async(req:NextRequest)=>{
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>3000)return resposta({erro:'dados'},400)
 const body=await req.json().catch(()=>null),a=alvo(req,body);if(!a)return resposta({erro:'dados'},400)
 try{
  const consulta=await solicitarExamesP6(a.alvo,a.tipo,body?.forcar===true)
  if(!consulta)return resposta({erro:'leito_inexistente'},404)
  if(consulta.estado==='fila')after(async()=>{try{await processarExameP6(a.alvo,a.tipo)}catch{console.warn(JSON.stringify({evento:'p6-exames-disparo',estado:'retomar'}))}})
  return resposta({consulta},202)
 }catch{return resposta({erro:'fila_indisponivel'},503)}
})
