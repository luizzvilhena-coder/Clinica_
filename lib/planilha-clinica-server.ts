import {createClient} from '@supabase/supabase-js'
import {createHash} from 'node:crypto'
import {PLANILHA_CLINICA_ID,PLANILHA_CLINICA_GID,lerCsvPlanilha,lerFontePlanilha,localizarPacientePlanilha,complementarPacientePlanilha,normalPlanilha,type LeitoPlanilha} from './planilha-clinica'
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
 const [uti,extras,estado,meta]=await Promise.all([
  db.from('uti_leitos').select('numero,dados,versao,saved_at'),
  db.from('p6_setor_leitos').select('setor,numero,dados,versao,saved_at'),
  db.from('uti_painel_estado').select('geracao').eq('id',1).single(),
  db.from('uti_painel_metadados').select('dados').eq('id',1).maybeSingle(),
 ])
 for(const [tabela,r]of [['uti_leitos',uti],['p6_setor_leitos',extras],['uti_painel_estado',estado]] as const){
  if(r.error)throw Error('Não foi possível conferir '+tabela+': '+(r.error.code||'rede')+' · '+r.error.message)
 }
 const leitos:LeitoPlanilha[]=[...(uti.data||[]).map(r=>({...r,setor:'UTI'})),...(extras.data||[])].filter(r=>r.dados?.nomeCompleto)
 const geracao=Number(estado.data?.geracao)
 const hospital=meta.data?.dados?.hospital||''
 const detalhes=[]
 let gravados=0,semAlteracao=0
 for(const p of fonte.pacientes){
  if(fonte.pacientes.filter(x=>normalPlanilha(x.nome)===normalPlanilha(p.nome)&&x.nascimento===p.nascimento).length>1){detalhes.push({nome:p.nome,origem:p.leito,linha:p.linha,situacao:'nao_vinculado',motivo:'Paciente repetido na planilha.'});continue}
  const match=localizarPacientePlanilha(p,leitos)
  if(!match.leito){detalhes.push({nome:p.nome,origem:p.leito,linha:p.linha,situacao:'nao_vinculado',motivo:match.motivo});continue}
  const l=match.leito,plano=complementarPacientePlanilha(l.dados,p)
  const detalhe={nome:p.nome,origem:p.leito,destino:l.setor+' '+l.numero,linha:p.linha,situacao:plano.alterado?'pronto':'sem_alteracao',adicionados:plano.adicionados,divergencias:plano.divergencias}
  if(!plano.alterado){semAlteracao++;detalhes.push(detalhe);continue}
  if(aplicar){
   // Uma gravação concorrente ou troca de paciente interrompe este leito.
   // O próximo ciclo fará uma comparação nova, sem substituir a versão atual.
   let salvo=false
   if(l.setor==='UTI'){
    const r=await db.rpc('p6_salvar_leito',{p_numero:l.numero,p_dados:plano.dados,p_saved_at:Date.now(),p_versao:Number(l.versao),p_geracao:geracao})
    if(r.error)throw Error('Falha ao gravar um leito. A rotina preservou os demais registros.')
    salvo=!!r.data&&!r.data.error
   }else{
    const atual=await db.from('uti_painel_estado').select('geracao').eq('id',1).single()
    if(atual.error||Number(atual.data?.geracao)!==geracao)throw Error('O painel mudou durante a sincronização.')
    const r=await db.from('p6_setor_leitos').update({dados:plano.dados,versao:Number(l.versao)+1,saved_at:Date.now(),updated_at:new Date().toISOString()}).eq('setor',l.setor).eq('numero',l.numero).eq('versao',l.versao).select('versao').maybeSingle()
    if(r.error)throw Error('Falha ao gravar um leito do setor.')
    salvo=!!r.data
   }
   detalhe.situacao=salvo?'gravado':'alteracao_concorrente'
   if(salvo){
    gravados++
    if(l.setor==='UTI')await guardarHistoricoUnico(db,l.numero,plano.dados,hospital,new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'}),'').catch(()=>{detalhe.divergencias.push('Histórico aguardando sincronização')})
   }
  }
  detalhes.push(detalhe)
 }
 return {ok:true,modo:aplicar?'aplicar':'comparar',fonteHash:fonte.hash,pacientesNaPlanilha:fonte.pacientes.length,leitosAtuais:leitos.length,gravados,semAlteracao,detalhes}
}
