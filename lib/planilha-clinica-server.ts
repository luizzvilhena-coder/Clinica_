import {createClient} from '@supabase/supabase-js'
import {createHash,randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {PLANILHA_CLINICA_ID,PLANILHA_CLINICA_GID,lerCsvPlanilha,lerFontePlanilha,planejarSincronizacaoPlanilha,localizarPacientePlanilha,complementarPacientePlanilha,type OperacaoPlanilha,type LeitoPlanilha,type PacienteFonte} from './planilha-clinica'
import {guardarHistoricoUnico} from './historico-unico'

function cliente(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY
 if(!url||!key)throw Error('Banco do aplicativo indisponível.')
 const autor=JSON.stringify({id:null,nome:'Sincronização Google Planilhas',modo:'sistema'}).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{'x-clinica-autor':autor}}})
}
export async function buscarFontePlanilha(){
 if(!/^[a-zA-Z0-9_-]{20,150}$/.test(PLANILHA_CLINICA_ID)||!/^\d{1,20}$/.test(PLANILHA_CLINICA_GID))throw Error('A planilha ainda não está configurada no servidor.')
 const url=`https://docs.google.com/spreadsheets/d/${PLANILHA_CLINICA_ID}/export?format=csv&gid=${PLANILHA_CLINICA_GID}`
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Accept:'text/csv'}})
 if(!r.ok||!r.headers.get('content-type')?.includes('text/csv'))throw Error('A planilha não pôde ser lida. Nenhum dado foi alterado.')
 const reader=r.body?.getReader();if(!reader)throw Error('A planilha retornou vazia.')
 const chunks:Uint8Array[]=[];let tamanho=0
 try{for(;;){const {done,value}=await reader.read();if(done)break;tamanho+=value.length;if(tamanho>2500000)throw Error('A planilha excedeu o limite de leitura.');chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
 const texto=Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/,'')
 return {pacientes:lerFontePlanilha(lerCsvPlanilha(texto)),hash:createHash('sha256').update(texto).digest('hex')}
}
export async function sincronizarPlanilhaClinica(aplicar=false,hashEsperado?:string){
 const fonte=await buscarFontePlanilha()
 if(hashEsperado&&hashEsperado!==fonte.hash)throw Error('A planilha mudou desde a conferência. Compare novamente antes de importar.')
 const db=cliente()
 const [uti,estado,meta]=await Promise.all([
  db.from('uti_leitos').select('numero,dados,versao,saved_at'),
  db.from('uti_painel_estado').select('geracao').eq('id',1).single(),
  db.from('uti_painel_metadados').select('dados').eq('id',1).maybeSingle(),
 ])
 for(const [tabela,r]of [['uti_leitos',uti],['uti_painel_estado',estado]] as const){
  if(r.error)throw Error('Não foi possível conferir '+tabela+': '+(r.error.code||'rede')+' · '+r.error.message)
 }
 const leitos:LeitoPlanilha[]=(uti.data||[]).map(r=>({...r,setor:'UTI'}))
 const geracao=Number(estado.data?.geracao)
 const hospital=meta.data?.dados?.hospital||''
 const plano=planejarSincronizacaoPlanilha(fonte.pacientes,leitos)
 const resultado=aplicar?await executarPlanoPlanilha(db,plano,geracao,hospital,fonte.pacientes):{gravados:0,substituidos:0,transferidos:0}
 return {ok:true,modo:aplicar?'aplicar':'comparar',fonteHash:fonte.hash,pacientesNaPlanilha:fonte.pacientes.length,leitosAtuais:leitos.filter(l=>l.dados?.nomeCompleto).length,...resultado,semAlteracao:plano.detalhes.filter(d=>d.situacao==='sem_alteracao').length,detalhes:plano.detalhes}
}

const conteudo=(d:any)=>Object.fromEntries(Object.entries(d||{}).filter(([k])=>k!=='_edicaoCondutasP6'&&k!=='_historicoCondutasP6'))

export async function executarPlanoPlanilha(db:any,plano:{operacoes:OperacaoPlanilha[];detalhes:any[]},geracao:number,hospital:string,pacientes:PacienteFonte[]=[]){
 // Validate the whole plan before the first archive or write.
 if(plano.operacoes.some(op=>op.destino.setor!=='UTI'||op.tipo==='troca'&&op.origem.setor!=='UTI'))throw Error('A sincronização é exclusiva da UTI principal.')
 let gravados=0,substituidos=0,transferidos=0
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 for(const op of plano.operacoes){
  if(op.tipo==='troca'){
   const {origem:o,destino:d}=op
   const r=await db.rpc('p6_transferir_ou_trocar_leitos',{p_setor_origem:'UTI',p_numero_origem:o.numero,p_setor_destino:'UTI',p_numero_destino:d.numero,p_versao_origem:o.versao,p_versao_destino:d.versao,p_geracao:geracao,p_confirmar_troca:!!d.dados&&Object.keys(d.dados).length>0})
   if(r.error||!r.data?.ok)throw Error('Um leito mudou durante a reorganização. A rotina parou para conferir novamente.')
   transferidos++;continue
  }
  const l=op.destino
  if(op.substituicao){
   // A cópia exata do ocupante anterior precisa estar confirmada no histórico
   // antes de substituir a ficha. Erros ou leituras divergentes impedem a troca.
   const a=await db.rpc('p6_guardar_historico',{p_numero:l.numero,p_dados:l.dados,p_hospital:hospital,p_data:hoje,p_turno:''})
   if(a.error||typeof a.data!=='string')throw Error('Não foi possível arquivar o ocupante anterior. A substituição foi interrompida.')
   const h=await db.from('uti_historico').select('dados').eq('id',a.data).single()
   if(h.error||!isDeepStrictEqual(h.data?.dados,l.dados))throw Error('A cópia do ocupante anterior não foi confirmada. A substituição foi interrompida.')
  }
  const detalhe=plano.detalhes.find(d=>d.destino==='UTI '+l.numero)
  const gravar=(base:LeitoPlanilha,dados:LeitoPlanilha['dados'])=>{
   if(!op.substituicao&&!isDeepStrictEqual(base.dados?.condutas,dados.condutas)){
    const d=dados as any;d._edicaoCondutasP6={nonce:randomUUID(),contexto:{numero:l.numero,setor:'UTI',paciente:[d.nomeCompleto||d.iniciais,d.dataNascimento,d.prontuario,d.admissaoHospital].map(v=>String(v||'').trim().toUpperCase())}}
   }
   return db.rpc('p6_salvar_leito',{p_numero:l.numero,p_dados:dados,p_saved_at:Date.now(),p_versao:Number(base.versao),p_geracao:geracao})
  }
  let dados=op.dados,r=await gravar(l,dados)
  // Somente um conflito explícito garante que a gravação não ocorreu.
  // Nunca repetir trocas, substituições, erros de rede ou uma geração antiga.
  if(!r.error&&r.data?.error==='conflito'&&!op.substituicao&&detalhe?.acao==='complementar'){
   const paciente=pacientes.find(p=>p.linha===detalhe.linha)
   if(paciente&&localizarPacientePlanilha(paciente,[l]).leito){
    const leitura=await db.from('uti_leitos').select('numero,dados,versao,saved_at').eq('numero',l.numero).single()
    if(leitura.error||!leitura.data?.dados||leitura.data.numero!==l.numero)throw Error('Não foi possível conferir a edição concorrente.')
    const recente:LeitoPlanilha={...leitura.data,setor:'UTI'}
    if(!localizarPacientePlanilha(paciente,[recente]).leito){detalhe.situacao='alteracao_concorrente';continue}
    const novo=complementarPacientePlanilha(recente.dados,paciente)
    detalhe.divergencias=novo.divergencias
    detalhe.adicionados=novo.adicionados
    if(!novo.alterado){detalhe.situacao='sem_alteracao';continue}
    dados=novo.dados
    r=await gravar(recente,dados)
    if(!r.error&&r.data?.error==='conflito'){detalhe.situacao='alteracao_concorrente';continue}
   }
  }
  if(r.error||!r.data||r.data.error)throw Error('Um leito mudou durante a sincronização. A rotina parou para preservar a edição mais recente.')
  // Ler a versão gravada também confirma que nenhum dado do antigo paciente
  // foi mantido por engano por um gatilho do banco.
  const atual=await db.from('uti_leitos').select('dados,versao').eq('numero',l.numero).single()
  if(atual.error||Number(atual.data?.versao)!==Number(r.data.versao)||!isDeepStrictEqual(conteudo(atual.data?.dados),conteudo(dados)))throw Error('A confirmação do leito mudou. A rotina parou para conferir novamente.')
  gravados++;if(op.substituicao)substituidos++
  if(detalhe)detalhe.situacao='gravado'
  await guardarHistoricoUnico(db,l.numero,dados,hospital,hoje,'').catch(()=>{detalhe?.divergencias.push('Histórico aguardando sincronização')})
 }
 return {gravados,substituidos,transferidos}
}
