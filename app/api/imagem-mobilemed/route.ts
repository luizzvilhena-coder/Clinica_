import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {setorSolicitado} from '@/lib/setor-api'
import {identidadePortal,pacienteValido} from '@/lib/portal-imagem'
import {abrirPortal,lerMobilemed} from '@/lib/mobilemed-server'
import {abrir,selar,duracao} from '@/lib/sessao-portal-server'

export const runtime='nodejs'
export const maxDuration=60
const resposta=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const ocupados=new Map<string,number>()
async function consultar(req:NextRequest){
 const autor=contextoAutorAtual()
 const setor=setorSolicitado(req)
 if(!setor||autor?.modo!=='profissional'||!autor.autor?.id||req.headers.get('origin')!==req.nextUrl.origin)return resposta({erro:'acesso'},403)
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return resposta({erro:'dados'},400)
 const {numero,cnes,identidade,usuario,senha,sair}=await req.json().catch(()=>null)||{}
 if(!Number.isInteger(numero)||numero<1||numero>10||(cnes!=='2694778'&&cnes!=='2337339'))return resposta({erro:'dados'},400)
 const cookie='ec_imagem_'+cnes,vinculo=cookie+':'+autor.autor.id
 const opcoes={httpOnly:true,secure:true,sameSite:'strict' as const,path:'/api/imagem-mobilemed'}
 const limpar=(r:NextResponse)=>{r.cookies.set(cookie,'',{...opcoes,maxAge:0});return r}
 if(sair)return limpar(resposta({erro:'conectar'}))
 const novo=typeof usuario==='string'&&typeof senha==='string'
 if(novo&&(!usuario.trim()||usuario.length>180||!senha||senha.length>240))return resposta({erro:'dados'},400)
 const acesso=novo?{usuario:usuario.trim(),senha}:abrir(req.cookies.get(cookie)?.value,vinculo)
 if(!acesso)return resposta({erro:'conectar'})
 const agora=Date.now()
 for(const [k,t] of ocupados)if(t<=agora)ocupados.delete(k)
 if(ocupados.has(vinculo))return resposta({erro:'ocupado'},429)
 ocupados.set(vinculo,agora+60000)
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
  const {browser,page}=await abrirPortal('laudos.mobilemed.com.br')
  const fechar=()=>{void browser.close().catch(()=>{})}
  const timer=setTimeout(fechar,41500)
  req.signal.addEventListener('abort',fechar,{once:true})
  try{
   const resultado=await lerMobilemed(page,acesso,p,cnes)
   if(!await paciente())return resposta({erro:'leito'},409)
   const r=resposta(resultado)
   if(novo&&resultado.validouUnidade)r.cookies.set(cookie,selar(acesso,vinculo),{...opcoes,maxAge:duracao})
   return r
  }finally{
   clearTimeout(timer)
   req.signal.removeEventListener('abort',fechar)
   await browser.close().catch(()=>{})
  }
 }catch{return resposta({erro:'portal'},502)}
 finally{ocupados.set(vinculo,Date.now()+4000)}
}
export const POST=comAutorRota(consultar)
