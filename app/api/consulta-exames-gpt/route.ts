import {createHash} from 'node:crypto'
import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {acessoPremiumAtual} from '@/lib/premium-auth'
import {assinarAcesso,lerAcesso} from '@/lib/acesso-assinado'
import {supabaseServer} from '@/lib/supabase-server'
import {setorSolicitado} from '@/lib/setor-api'
import {identidadePortal,pacienteValido,type UnidadeImagem,type PacientePortal} from '@/lib/portal-imagem'
import {contaDoPortal} from '@/lib/sessao-portal-server'
import {apiAgentes,ErroConsultaGpt,avisosConsultaGpt,modeloConsultaGpt,limiteConsultaGpt} from '@/lib/consulta-gpt-openai'
import {esquemaConsultaGpt,instrucoesConsultaGpt,tarefaConsultaGpt,origemConsultaGpt,validarDocumentosGpt,resultadosDocumentosGpt} from '@/lib/consulta-gpt-documentos'
import {autorizacaoPortalGpt,respostaAutenticacaoGpt,type AcaoNavegador} from '@/lib/consulta-gpt-autorizacoes'
import type {TipoConsultaGpt,RespostaConsultaGpt} from '@/lib/consulta-gpt-contrato'

export const runtime='nodejs'
export const preferredRegion='gru1'
export const maxDuration=60
type Trabalho={sessao:string;consulta:string;autor:string;setor:string;numero:number;cnes:UnidadeImagem;paciente:string;tipo:TipoConsultaGpt;prazo:number;exp:number}
const resp=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s)
const tipoValido=(s:unknown):s is TipoConsultaGpt=>s==='laboratorio'||s==='culturas'||s==='imagem'
const idSessao=(s:unknown):s is string=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,200}$/.test(s)
function autorizado(req:NextRequest){const c=contextoAutorAtual();return c?.modo==='profissional'&&!!c.autor?.id&&c.administrador===true&&acessoPremiumAtual(req.cookies.get('p6_premium')?.value)}
function falha(e:unknown){
 const codigo=e instanceof ErroConsultaGpt?e.codigo:'servico'
 const mensagens:Record<string,string>={identidade:'Nome ou nascimento divergente no documento. Nenhum exame foi disponibilizado.',unidade:'A unidade do portal não pôde ser confirmada. Nenhum exame foi disponibilizado.',data:'A data de coleta ou do exame não pôde ser confirmada no documento.',leito:'O paciente do leito mudou ou ainda não foi salvo. Atualize antes de consultar.',token:'A consulta não pertence a este acesso ou expirou.'}
 return resp({estado:'falha',codigo,aviso:mensagens[codigo]||avisosConsultaGpt[codigo]||avisosConsultaGpt.servico},e instanceof ErroConsultaGpt?e.status:502)
}
async function paciente(setor:string,numero:number,identidade:string){
 const db=supabaseServer()
 let query=db.from(setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados').eq('numero',numero)
 if(setor!=='UTI')query=query.eq('setor',setor)
 const {data,error}=await query.maybeSingle()
 if(error)throw new ErroConsultaGpt('servico',503)
 const p=data?.dados as PacientePortal|undefined
 if(!p||!pacienteValido(p)||identidadePortal(p)!==identidade)throw new ErroConsultaGpt('leito',409)
 return p
}
async function encerrar(sessao:string){
 // Cancelar antes de excluir: fechar a conexão não interrompe a tarefa hospedada.
 try{await apiAgentes('/'+sessao+'/events','POST',{events:[{type:'agent.session.input.cancel'}]},undefined,5000)}catch(e){if(!(e instanceof ErroConsultaGpt)||!['conflito','indisponivel'].includes(e.codigo))throw e}
 for(let i=0;i<3;i++)try{await apiAgentes('/'+sessao,'DELETE',undefined,undefined,5000);return}catch(e){
  if(e instanceof ErroConsultaGpt&&e.codigo==='indisponivel')return
  if(!(e instanceof ErroConsultaGpt)||e.codigo!=='conflito'||i===2)throw e
  await new Promise(resolve=>setTimeout(resolve,600))
 }
}
async function GETAutenticado(req:NextRequest){
 if(!autorizado(req))return resp({aviso:'Consulta com GPT disponível para o administrador na área Premium.'},403)
 try{
  // Verificar permissões não inicia inferência nem envia dados de pacientes.
  await apiAgentes('?limit=1')
  return resp({estado:'pronto',aviso:'Consulta com GPT disponível.',limiteCentavos:limiteConsultaGpt()})
 }catch(e){return falha(e)}
}
async function POSTAutenticado(req:NextRequest){
 if(!autorizado(req)||req.headers.get('origin')!==req.nextUrl.origin)return resp({aviso:'Acesso restrito à área Premium.'},403)
 let b:Record<string,any>
 try{const raw=await req.text();if(raw.length>12000)throw Error();b=JSON.parse(raw);if(!b||Array.isArray(b))throw Error()}catch{return resp({aviso:'Solicitação inválida.'},400)}
 try{
  const autor=contextoAutorAtual()!.autor!.id,setor=setorSolicitado(req)
  if(!setor||!Number.isInteger(b.numero)||b.numero<1||b.numero>10||!['2694778','2337339'].includes(b.cnes)||!tipoValido(b.tipo))return resp({aviso:'Confira leito, unidade e tipo de consulta.'},400)
  let trabalho:Trabalho|null=null
  if(b.token){
   trabalho=await lerAcesso<Trabalho>(b.token,'consulta-exames-gpt')
   if(!trabalho||trabalho.autor!==autor||trabalho.setor!==setor||trabalho.numero!==b.numero||trabalho.cnes!==b.cnes||trabalho.tipo!==b.tipo||!idSessao(trabalho.sessao))throw new ErroConsultaGpt('token',403)
  }
  if(b.acao==='cancelar'||b.acao==='encerrar'){
   if(!trabalho)throw new ErroConsultaGpt('token',403)
   await encerrar(trabalho.sessao)
   return resp({estado:'cancelado',aviso:b.acao==='encerrar'?'Consulta encerrada.':'Consulta cancelada.'})
  }
  if(typeof b.identidade!=='string'||b.identidade.length>1000)return resp({aviso:'Identificação inválida.'},400)
  const p=await paciente(setor,b.numero,b.identidade)
  const hash=digest(b.identidade)
  if(trabalho&&trabalho.paciente!==hash)throw new ErroConsultaGpt('leito',409)
  const meta={aplicativo:'eclinic-portais',autor:digest(autor),consulta:b.consulta||trabalho?.consulta}
  if(b.acao==='iniciar'||b.acao==='recuperar'){
   if(trabalho||!uuid(b.consulta))return resp({aviso:'Consulta inválida.'},400)
   // Reencontros usam o UUID original. Nunca criar outra tarefa após resposta incerta.
   const params=new URLSearchParams({limit:'10','metadata[aplicativo]':meta.aplicativo,'metadata[autor]':meta.autor,'metadata[consulta]':b.consulta})
   const anteriores=await apiAgentes<{data:Record<string,any>[]}>('?'+params)
   let s=anteriores.data?.find(s=>s.metadata?.paciente===hash&&s.metadata?.setor===setor&&s.metadata?.numero===String(b.numero)&&s.metadata?.cnes===b.cnes&&s.metadata?.tipo===b.tipo)
   if(anteriores.data?.length&&!s)throw new ErroConsultaGpt('token',403)
   if(!s&&b.acao==='recuperar')return resp({estado:'falha',consulta:b.consulta,aviso:'O início ainda não foi confirmado. Nenhuma nova tarefa foi criada. Confira novamente em instantes.'},409)
   if(!s){
    if(!contaDoPortal(b.tipo==='imagem'?'IMAGEM':'LAB',b.cnes))return resp({estado:'falha',aviso:'A conta deste portal não está configurada para a unidade selecionada.'},503)
    const origem=origemConsultaGpt(b.tipo)
    try{s=await apiAgentes('','POST',{
     agent:{model:modeloConsultaGpt(),multi_agent:{enabled:false},reasoning:{effort:'low'},instructions:instrucoesConsultaGpt(b.tipo),text:{format:{type:'json_schema',schema:esquemaConsultaGpt}},tools:[{type:'computer_use',include_screenshots:false}]},
     environment:{type:'openai_hosted',desktop:{enabled:true},network:{access:'restricted',allowed_domains:[new URL(origem).hostname]}},
     spend_control:{limit:limiteConsultaGpt()},expires_after:{anchor:'last_active_at',minutes:10},
     metadata:{...meta,paciente:hash,setor,numero:String(b.numero),cnes:b.cnes,tipo:b.tipo},input:tarefaConsultaGpt(b.tipo,p,b.cnes)
    })}catch(e){
     if(e instanceof ErroConsultaGpt&&['chave','permissao','indisponivel','limite','configuracao'].includes(e.codigo))return resp({estado:'falha',inicioNaoAceito:true,aviso:avisosConsultaGpt[e.codigo]},e.status)
     throw e
    }
   }
   if(!s||!idSessao(s.id))throw new ErroConsultaGpt('formato')
   const criada=Number(s.created_at)*1000
   if(!Number.isFinite(criada)||criada<=0)throw new ErroConsultaGpt('formato')
   trabalho={sessao:s.id,consulta:b.consulta,autor,setor,numero:b.numero,cnes:b.cnes,paciente:hash,tipo:b.tipo,prazo:criada+8*60000,exp:Date.now()+3600000}
   return resp({estado:'consultando',aviso:'Consultando o portal com GPT…',token:await assinarAcesso(trabalho,'consulta-exames-gpt'),consulta:b.consulta,limiteCentavos:limiteConsultaGpt()} satisfies RespostaConsultaGpt)
  }
  if(!trabalho)throw new ErroConsultaGpt('token',403)
  if(Date.now()>trabalho.prazo){await encerrar(trabalho.sessao);return resp({estado:'cancelado',aviso:'Terminou o tempo desta busca. Nenhuma nova tarefa foi iniciada.'})}
  const base='/'+trabalho.sessao
  let s=await apiAgentes(base)
  if(s.metadata?.paciente!==hash||s.metadata?.autor!==digest(autor))throw new ErroConsultaGpt('token',403)
  const uso=s.usage?{entrada:s.usage.input_tokens,saida:s.usage.output_tokens,total:s.usage.total_tokens}:undefined
  if(b.acao==='autorizar'){
   const a=(s.required_actions as AcaoNavegador[]|undefined)?.find(a=>a.request_id===b.autorizacao)
   if(!a||!autorizacaoPortalGpt(a,b.tipo))throw new ErroConsultaGpt('token',403)
   let resposta:Record<string,unknown>|undefined
   if(a.request?.type==='browser_origin_access')resposta={type:'browser_origin_access',decision:'approve'}
   else{
    const conta=contaDoPortal(b.tipo==='imagem'?'IMAGEM':'LAB',b.cnes)
    if(conta)resposta=respostaAutenticacaoGpt(a,b.tipo,conta)
   }
   if(!resposta)return resp({estado:'autorizacao',aviso:'O portal solicitou um método de entrada que a conta configurada não pode preencher. Cancele esta busca.'})
   await apiAgentes(base+'/events','POST',{events:[{type:'agent.session.input.computer_use_approval_request_result',request_id:a.request_id,response:resposta}]},digest(trabalho.sessao+':'+a.request_id))
   return resp({estado:'consultando',aviso:'Autorização enviada. Aguardando o portal…',uso})
  }
  if(b.acao!=='consultar')return resp({aviso:'Ação inválida.'},400)
  if(s.status==='budget_reached'||s.status==='failed'){
   await encerrar(trabalho.sessao)
   return resp({estado:'cancelado',aviso:s.status==='budget_reached'?'A consulta atingiu o limite de gasto configurado. Nenhuma nova tarefa foi iniciada.':'O agente não concluiu a consulta. Nenhum exame foi adicionado.',uso})
  }
  const acoes=(s.required_actions||[]) as AcaoNavegador[]
  if(acoes.length){
   const autorizacoes=acoes.map(a=>autorizacaoPortalGpt(a,b.tipo)).filter(a=>!!a)
   if(autorizacoes.length!==acoes.length){await encerrar(trabalho.sessao);return resp({estado:'cancelado',aviso:'O portal solicitou acesso fora do endereço autorizado. A busca foi interrompida.',uso})}
   return resp({estado:'autorizacao',aviso:'Autorize o acesso ao portal para continuar.',autorizacoes,uso})
  }
  if(s.status!=='idle')return resp({estado:'consultando',aviso:'O GPT está consultando o portal…',uso})
  const items=await apiAgentes<{data:Record<string,any>[]}>(base+'/items?order=desc&limit=100')
  const final=items.data?.find(i=>i.type==='message'&&i.role==='assistant'&&i.phase==='final_answer'&&i.status==='completed')
  if(!final)return resp({estado:'consultando',aviso:'Aguardando a conclusão da leitura…',uso})
  const texto=final.content?.filter((c:any)=>c.type==='output_text').map((c:any)=>c.text).join('')
  let json:unknown
  try{json=JSON.parse(texto)}catch{throw new ErroConsultaGpt('formato')}
  const {documentos,completa,motivo}=validarDocumentosGpt(json,p,b.cnes,undefined,b.tipo)
  // O paciente deve continuar no mesmo leito após a leitura remota.
  await paciente(setor,b.numero,b.identidade)
  return resp({estado:'concluido',aviso:completa?'Leitura concluída. Confira os documentos antes de adicionar.':'Leitura parcial. Confira os documentos recebidos.',dados:resultadosDocumentosGpt(b.tipo,documentos,p,b.cnes,completa),documentos,uso,...(motivo?{motivo}:{})})
 }catch(e){return falha(e)}
}
export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
