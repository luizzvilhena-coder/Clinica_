import {manterConsultaAtivaP6,PAUSA_CONTINUACAO_P6,compararFilaExamesP6} from './continuidade-exames-p6'
import {estadoFinalLaboratorioP6} from './situacao-historico-laboratorio-p6'
import {resultadosDisponiveisLaboratorioP6} from './datas-disponiveis-laboratorio-p6'
import {VERSAO_LEITOR_LAB_P6,proximaUnidadeLaboratorioP6,rotuloUnidadeLaboratorioP6} from './unidade-consulta-laboratorio-p6'
import {createHash,randomUUID} from 'node:crypto'
import type {BlocoLabGasoP6} from './laboratorio-gasometria-p6'
import {bancoPortaisP6,mudarMetadadosP6,CHAVE_PORTAIS,guardarSessaoPortalP6,abrirSessaoPortalP6} from './metadados-portais-server-p6'
import {abrirPortal,lerMobilemed,entrarMobilemedP6,falhaPortal} from './mobilemed-server'
import {lerDiagnogest,entrarDiagnogestP6,diagnosticoNavegacaoDgsP6,type RevisaoPortal} from './diagnogest-server'
import {identidadePortal,pacienteValido,unidadePlantao,type UnidadeImagem,type Estudo} from './portal-imagem'
import {importarExamesAutomaticosP6,INTERVALO_EXAMES_P6,type TipoPortalP6,type DadosExamesP6,type ConsultaAutomaticaP6} from './exames-automaticos-p6'

export type AlvoExamesP6={setor:string;numero:number;unidade:UnidadeImagem}
const instancias=new Map<string,Promise<void>>()
const key=(a:AlvoExamesP6,t:TipoPortalP6)=>JSON.stringify([a.setor,a.numero,a.unidade,t])
function credencial(tipo:TipoPortalP6,unidade:UnidadeImagem){
 const contas=tipo==='laboratorio'?{
  '2694778':{usuario:process.env.ECLINIC_LAB_GUAMA_USUARIO,senha:process.env.ECLINIC_LAB_GUAMA_SENHA},
  '2337339':{usuario:process.env.ECLINIC_LAB_PINOTTI_USUARIO,senha:process.env.ECLINIC_LAB_PINOTTI_SENHA}
 }:{
  '2694778':{usuario:process.env.ECLINIC_IMAGEM_GUAMA_USUARIO,senha:process.env.ECLINIC_IMAGEM_GUAMA_SENHA},
  '2337339':{usuario:process.env.ECLINIC_IMAGEM_PINOTTI_USUARIO,senha:process.env.ECLINIC_IMAGEM_PINOTTI_SENHA}
 }
 const {usuario,senha}=contas[unidade]
 return usuario&&senha?{usuario,senha}:null
}
function chaveConta(tipo:TipoPortalP6,unidade:UnidadeImagem){
 const acesso=credencial(tipo,unidade)
 return tipo+':'+createHash('sha256').update(acesso?acesso.usuario.trim()+'\0'+acesso.senha:unidade).digest('hex').slice(0,24)
}
function contaRestaurada(consulta:ConsultaAutomaticaP6|undefined,tipo:TipoPortalP6,unidade:UnidadeImagem){
 return consulta?.estado==='erro'&&consulta.aviso==='A conta deste hospital ainda não está configurada.'&&!!credencial(tipo,unidade)
}
function leituraLaboratorioAntiga(consulta:ConsultaAutomaticaP6|undefined,tipo:TipoPortalP6){return tipo==='laboratorio'&&consulta?.versaoLeitor!==VERSAO_LEITOR_LAB_P6}
async function lerLeito(a:AlvoExamesP6){
 const db=bancoPortaisP6(),q=db.from(a.setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados,versao,numero').eq('numero',a.numero)
 const r=await(a.setor==='UTI'?q:q.eq('setor',a.setor)).maybeSingle()
 if(r.error)throw Error('leitura_leito')
 return r.data as {dados:DadosExamesP6;versao:number;numero:number}|null
}
async function gravarConsulta(a:AlvoExamesP6,tipo:TipoPortalP6,consulta:ConsultaAutomaticaP6){
 for(let i=0;i<5;i++){
  const db=bancoPortaisP6(),geracao=a.setor==='UTI'?await db.from('uti_painel_estado').select('geracao').eq('id',1).single():null
  if(geracao?.error)throw Error('geracao_leito')
  const registro=await lerLeito(a)
  if(!registro||identidadePortal(registro.dados)!==consulta.identidade)return false
  const maisRecente=registro.dados.examesAutomaticosP6?.[tipo]
  if(maisRecente?.identidade===consulta.identidade&&maisRecente.unidade===a.unidade&&maisRecente.solicitadoEm>consulta.solicitadoEm)return false
  const novo=importarExamesAutomaticosP6(registro.dados,tipo,consulta)
  if(a.setor==='UTI'){
   const r=await db.rpc('p6_salvar_leito',{p_numero:a.numero,p_dados:novo,p_saved_at:Date.now(),p_versao:registro.versao,p_geracao:Number(geracao!.data.geracao)})
   if(!r.error&&r.data&&!r.data.error)return true
   if(r.error)throw Error('gravar_leito')
  }else{
   const r=await db.from('p6_setor_leitos').update({dados:novo,versao:registro.versao+1,saved_at:Date.now()}).eq('setor',a.setor).eq('numero',a.numero).eq('versao',registro.versao).eq('dados->>nomeCompleto',registro.dados.nomeCompleto).select('versao')
   if(r.error)throw Error('gravar_leito')
   if(r.data?.length)return true
  }
 }
 throw Error('leito_em_edicao')
}
export async function estadoExamesP6(a:AlvoExamesP6,tipo:TipoPortalP6){
 const r=await lerLeito(a);if(!r)return null
 const atual=r.dados.examesAutomaticosP6?.[tipo]
 return atual?.identidade===identidadePortal(r.dados)&&atual.unidade===a.unidade?atual:null
}
export async function solicitarExamesP6(a:AlvoExamesP6,tipo:TipoPortalP6,forcar=false,identidadeEsperada?:string){
 const r=await lerLeito(a);if(!r)return null
 if(identidadeEsperada&&identidadePortal(r.dados)!==identidadeEsperada)return null
 const identidade=identidadePortal(r.dados),anterior=r.dados.examesAutomaticosP6?.[tipo],mesmo=anterior?.identidade===identidade&&anterior.unidade===a.unidade
 if(mesmo&&!forcar&&!contaRestaurada(anterior,tipo,a.unidade)&&!leituraLaboratorioAntiga(anterior,tipo)&&(anterior.estado==='consultando'&&anterior.solicitadoEm>Date.now()-270000||anterior.estado==='fila'||anterior.tentarEm&&anterior.tentarEm>Date.now()))return anterior
 const retomar=!!(mesmo&&!leituraLaboratorioAntiga(anterior,tipo)&&['parcial','erro','consultando'].includes(anterior.estado))
 const consulta:ConsultaAutomaticaP6={identidade,unidade:a.unidade,estado:pacienteValido(r.dados)?'fila':'identificacao',solicitadoEm:Date.now(),tentativas:mesmo?anterior.tentativas:0,retomar,...(tipo==='laboratorio'?{versaoLeitor:VERSAO_LEITOR_LAB_P6}:{}),...(mesmo?{laboratorio:anterior.laboratorio,imagens:anterior.imagens,concluidos:anterior.concluidos,...(tipo==='laboratorio'?{unidadeConsultada:leituraLaboratorioAntiga(anterior,tipo)?undefined:anterior.unidadeConsultada,unidadesTentadas:retomar?anterior.unidadesTentadas:[]}:{} )}:{})}
 consulta.prioridade=!!(forcar&&!identidadeEsperada||retomar&&anterior?.prioridade)
 if(consulta.estado==='identificacao')consulta.aviso='Confira nome completo e data de nascimento na identificação do paciente.'
 await gravarConsulta(a,tipo,consulta)
 return consulta
}
async function reservarConta(a:AlvoExamesP6,tipo:TipoPortalP6){
 const conta=chaveConta(tipo,a.unidade),token=randomUUID()
 const metadados=await mudarMetadadosP6(meta=>{
  const privados=meta[CHAVE_PORTAIS]||{},contas={...privados.contas},anterior=contas[conta]||{}
  if(anterior.ate>Date.now()||anterior.tentarEm>Date.now())return meta
  contas[conta]={...anterior,token,ate:Date.now()+270000}
  return {...meta,[CHAVE_PORTAIS]:{...privados,contas}}
 })
 const reserva=metadados[CHAVE_PORTAIS]?.contas?.[conta]
 return reserva?.token===token?{conta,token,estado:reserva.sessao}:null
}
async function liberarConta(reserva:{conta:string;token:string},sessao?:unknown,tentarEm=0){
 await mudarMetadadosP6(meta=>{
  const privados=meta[CHAVE_PORTAIS]||{},contas={...privados.contas},anterior=contas[reserva.conta]
  if(anterior?.token!==reserva.token)return meta
  contas[reserva.conta]={ate:0,tentarEm,...(sessao?{sessao:guardarSessaoPortalP6(sessao)}:anterior.sessao?{sessao:anterior.sessao}:{})}
  return {...meta,[CHAVE_PORTAIS]:{...privados,contas}}
 })
}
async function outroLeitoAguardaContaP6(a:AlvoExamesP6,tipo:TipoPortalP6,consulta:{unidade:string;unidadeConsultada?:UnidadeImagem}){
 const db=bancoPortaisP6(),campo='dados->examesAutomaticosP6->'+tipo+'->>estado'
 const [uti,outros]=await Promise.all([
  db.from('uti_leitos').select('numero,dados').eq(campo,'fila'),
  db.from('p6_setor_leitos').select('setor,numero,dados').eq(campo,'fila')
 ])
 if(uti.error||outros.error)return false
 const conta=chaveConta(tipo,tipo==='laboratorio'?consulta.unidadeConsultada||a.unidade:a.unidade)
 return [...(uti.data||[]).map(l=>({...l,setor:'UTI'})),...(outros.data||[])].some(l=>{
  if(l.setor===a.setor&&l.numero===a.numero||!pacienteValido(l.dados))return false
  const c=(l.dados as DadosExamesP6).examesAutomaticosP6?.[tipo]
  if(!c||c.identidade!==identidadePortal(l.dados)||c.tentarEm&&c.tentarEm>Date.now())return false
  const unidade=tipo==='laboratorio'?c.unidadeConsultada||c.unidade:c.unidade
  return chaveConta(tipo,unidade)===conta
 })
}
export async function processarExameP6(a:AlvoExamesP6,tipo:TipoPortalP6,limiteGlobal=Date.now()+260000){
 const k=key(a,tipo),emCurso=instancias.get(k);if(emCurso)return emCurso
 const executar=async()=>{
  const inicio=await lerLeito(a),consulta=await estadoExamesP6(a,tipo)
  if(!inicio||!consulta||consulta.estado==='identificacao'||consulta.estado==='atualizado'&&(consulta.tentarEm||0)>Date.now())return
  if(!pacienteValido(inicio.dados))return
  const unidadeConta=tipo==='laboratorio'?consulta.unidadeConsultada||a.unidade:a.unidade
  const acesso=credencial(tipo,unidadeConta)
  if(!acesso){await gravarConsulta(a,tipo,{...consulta,estado:'erro',aviso:'A conta deste hospital ainda não está configurada.',tentarEm:Date.now()+INTERVALO_EXAMES_P6});return}
  const reserva=await reservarConta({...a,unidade:unidadeConta},tipo);if(!reserva)return
  let contaTentarEm=0,laboratorioParcial:BlocoLabGasoP6[]=[],imagensParciais:Estudo[]=[]
  let ctxBusca:RevisaoPortal|undefined
  let portal:Awaited<ReturnType<typeof abrirPortal>>|undefined,sessaoNova:any,etapa='inicio',watchdog:ReturnType<typeof setTimeout>|undefined
  const fingerprint=createHash('sha256').update(acesso.usuario+'\0'+acesso.senha).digest('hex')
  const salvo=reserva.estado?abrirSessaoPortalP6(reserva.estado):null
  const estado=salvo?.fingerprint===fingerprint?salvo.browser:undefined
  const progresso={...consulta,...(tipo==='laboratorio'?{unidadeConsultada:unidadeConta,versaoLeitor:VERSAO_LEITOR_LAB_P6}:{}),estado:'consultando' as const,solicitadoEm:Date.now(),terminadoEm:undefined,tentarEm:undefined,aviso:tipo==='laboratorio'?'Consultando o laboratório de '+rotuloUnidadeLaboratorioP6(unidadeConta)+'.':'Consultando o portal.',tentativas:consulta.tentativas+1}
  try{
   await gravarConsulta(a,tipo,progresso)
   portal=await abrirPortal(tipo==='laboratorio'?'dgs.shiftcloud.com.br':'laudos.mobilemed.com.br',e=>{etapa=e},estado)
   watchdog=setTimeout(()=>{void portal?.fechar()},Math.max(5000,Math.min(240000,limiteGlobal-Date.now()-5000)))
   const fim=Math.min(Date.now()+210000,limiteGlobal-10000)
   let final:ConsultaAutomaticaP6
   if(tipo==='laboratorio'){
    const ctx:RevisaoPortal={falhas:new Set(),conferidos:consulta.retomar?(consulta.laboratorio||[]).map(b=>({...b,horaColeta:b.horaColeta,rotulos:b.rotulos,pendencias:b.pendencias,gasometrias:b.gasometrias?.map((g,i)=>({...g,id:g.id||b.id+':g:'+i}))})):[],anteriores:new Set(consulta.retomar?consulta.concluidos||[]:[]),concluidos:new Set(consulta.retomar?consulta.concluidos||[]:[]),limite:fim,entrada:estado?.entrada}
    ctxBusca=ctx
    let ultimaPublicacao=0
    ctx.publicar=async()=>{
     laboratorioParcial=resultadosDisponiveisLaboratorioP6(ctx.conferidos||[])
     if(!laboratorioParcial.length||Date.now()-ultimaPublicacao<4000)return
     ultimaPublicacao=Date.now()
     await gravarConsulta(a,tipo,{...progresso,laboratorio:laboratorioParcial,concluidos:[...(ctx.concluidos||[])]}).catch(()=>{})
    }
    const r=await lerDiagnogest(portal.page,acesso,inicio.dados,unidadeConta,e=>{etapa=e},ctx)
    const blocos=resultadosDisponiveisLaboratorioP6([...new Map([...(ctx.conferidos||[]),...(r.blocos||[])].map(b=>[b.id,b])).values()])
    const parcial=!!ctx.falhas.size||('historicoParcial' in r&&!!r.historicoParcial)||('incompletos' in r&&!!r.incompletos)
    const errado=['nome','nascimento','cabecalho','nomeCadastro','nascimentoCadastro','duplicado','unidade'].includes(r.estado)
    if(r.estado==='cadastro-ausente'){
     const tentativa=proximaUnidadeLaboratorioP6(r.estado,unidadeConta,consulta.unidadesTentadas)
     final={...progresso,laboratorio:[],concluidos:[],unidadesTentadas:tentativa.tentadas,unidadeConsultada:tentativa.proxima||unidadeConta,estado:tentativa.proxima?'parcial':'sem-exames',aviso:tentativa.proxima?'Cadastro não localizado em '+rotuloUnidadeLaboratorioP6(unidadeConta)+'. Conferindo '+rotuloUnidadeLaboratorioP6(tentativa.proxima)+'.':'O cadastro não foi localizado nas duas unidades do DGS. Confira nome completo e nascimento.'}
    }else{
     const pendentes='pendentes' in r?Number(r.pendentes)||0:0
     const avisoParcial=blocos.length?'Parte dos resultados foi recebida. Retomando automaticamente os itens restantes.':'O DGS ainda não entregou resultados nesta tentativa. A consulta será repetida automaticamente.'
     final={...progresso,laboratorio:blocos,estado:estadoFinalLaboratorioP6({identificacao:errado,parcial,resultados:blocos.length,pendentes,estado:r.estado}),aviso:errado?'A identificação no portal precisa ser conferida.':parcial?avisoParcial:blocos.length?'Resultados importados de '+rotuloUnidadeLaboratorioP6(unidadeConta)+'. Última coleta: '+blocos[0].date.split('-').reverse().join('/')+'.'+(pendentes?' Ainda há exames aguardando liberação no DGS.':''):'foraPeriodo' in r&&r.foraPeriodo?'Nenhum resultado liberado foi encontrado nesta lista do DGS. Consulte a data do último resultado salvo abaixo.':pendentes?'Os exames consultados ainda aguardam liberação no DGS.':'Nenhum novo resultado liberado foi encontrado. Consulte a data do último resultado salvo abaixo.',concluidos:[...(ctx.concluidos||[])]}
     if(parcial&&!blocos.length&&!ctx.concluidos?.size)final.tentarEm=Date.now()+60000
    }
    if(ctx.pesquisas?.length)console.info(JSON.stringify({evento:'p6-busca-paciente',numero:a.numero,setor:a.setor,unidade:unidadeConta,pesquisas:ctx.pesquisas}))
    console.info(JSON.stringify({evento:'p6-historico-laboratorio',numero:a.numero,setor:a.setor,unidade:unidadeConta,falhas:[...ctx.falhas],estado:r.estado,resultados:blocos.length}))
    if(!blocos.length&&ctx.falhas.size){
     const quadros=await diagnosticoNavegacaoDgsP6(portal.page)
     await mudarMetadadosP6(meta=>({...meta,[CHAVE_PORTAIS]:{...meta[CHAVE_PORTAIS],ultimoDiagnosticoLaboratorio:{numero:a.numero,setor:a.setor,unidade:unidadeConta,em:Date.now(),falhas:[...ctx.falhas],erros:ctx.errosNavegacao||[],quadros}}})).catch(()=>{})
     console.info(JSON.stringify({evento:'p6-dgs-navegacao',numero:a.numero,quadros}))
     console.info(JSON.stringify({evento:'p6-dgs-controles',numero:a.numero,quadros:quadros.map(q=>({pagina:q.pagina,botoes:q.botoes,tabelas:q.tabelas,checkboxes:q.checkboxes}))}))
    }
   }else{
    const itens:Estudo[]=consulta.retomar?(consulta.imagens||[]).filter(e=>e.estado==='liberado'):[];imagensParciais=itens
    const concluidos=new Set(consulta.retomar?consulta.concluidos||[]:[])
    const r=await lerMobilemed(portal.page,acesso,inicio.dados,a.unidade,e=>{etapa=e},itens,concluidos,fim,estado?.entrada)
    const identificacao=!!r.homonimo||!r.validouUnidade&&!r.listaIncompleta
    final={...progresso,imagens:[...new Map(itens.map(e=>[e.id,e])).values()],concluidos:[...new Set([...concluidos,...r.concluidos])],estado:identificacao?'identificacao':r.parcial?'parcial':itens.length?'atualizado':'sem-exames',aviso:identificacao?'A identificação e o hospital no portal precisam ser conferidos.':r.parcial?'Retomando automaticamente os laudos ainda não lidos.':'Consulta de imagem concluída.'}
   }
   final.terminadoEm=Date.now();final.etapa=etapa;final.tentarEm=final.tentarEm??Date.now()+(final.estado==='parcial'?PAUSA_CONTINUACAO_P6:INTERVALO_EXAMES_P6)
   await gravarConsulta(a,tipo,final)
   const storage=await portal.page.context().storageState({indexedDB:true}),session:Record<string,Record<string,string>>={}
   for(const frame of portal.page.frames()){
    try{const url=new URL(frame.url());if(url.protocol==='https:'&&['dgs.shiftcloud.com.br','laudos.mobilemed.com.br'].includes(url.hostname))session[url.origin]=await frame.evaluate(()=>Object.fromEntries(Object.entries(sessionStorage)))}catch{}
   }
   sessaoNova={fingerprint,testadoEm:salvo?.testadoEm||Date.now(),browser:{storage,session,entrada:portal.page.url()}}
   console.info(JSON.stringify({evento:'p6-exames',portal:tipo,estado:final.estado,etapa,quantidade:tipo==='laboratorio'?final.laboratorio?.length:final.imagens?.length,duracaoMs:Date.now()-progresso.solicitadoEm}))
  }catch(e){
   if(etapa==='lista'&&ctxBusca){
    const operacao=e instanceof Error?e.message.match(/^([a-zA-Z_.]+): Timeout \d+ms exceeded/)?.[1]||e.name:'erro'
    console.warn(JSON.stringify({evento:'p6-erro-busca',numero:a.numero,setor:a.setor,unidade:unidadeConta,operacao,pesquisas:ctxBusca.pesquisas||[]}))
   }
   const codigo=falhaPortal(e,etapa).codigo
   if(estado)sessaoNova={fingerprint:'invalidado',browser:{}}
   if(/recusado|verificacao|limite|conta|unidade/.test(codigo))contaTentarEm=Date.now()+INTERVALO_EXAMES_P6
   await gravarConsulta(a,tipo,{...progresso,laboratorio:laboratorioParcial.length?laboratorioParcial:progresso.laboratorio,imagens:imagensParciais.length?imagensParciais:progresso.imagens,estado:laboratorioParcial.length||imagensParciais.some(x=>x.estado==='liberado')?'parcial':'erro',etapa,aviso:'Não foi possível concluir esta etapa do portal. A consulta será retomada.',terminadoEm:Date.now(),tentarEm:Date.now()+Math.min(INTERVALO_EXAMES_P6,30000*2**Math.min(progresso.tentativas,5))}).catch(()=>{})
   console.warn(JSON.stringify({evento:'p6-exames',portal:tipo,estado:'erro',etapa,codigo,duracaoMs:Date.now()-progresso.solicitadoEm}))
  }finally{
   if(watchdog)clearTimeout(watchdog)
   await portal?.fechar()
   await liberarConta(reserva,sessaoNova,contaTentarEm).catch(()=>{})
  }
  return progresso.solicitadoEm
 }
 const continuar=()=>manterConsultaAtivaP6({executar,ler:()=>estadoExamesP6(a,tipo),preparar:async c=>await outroLeitoAguardaContaP6(a,tipo,c)?null:solicitarExamesP6(a,tipo,true,c.identidade),limite:limiteGlobal})
 const p=continuar().finally(()=>instancias.delete(k));instancias.set(k,p);return p
}
async function verificarConexaoP6(unidade:UnidadeImagem,tipo:TipoPortalP6,contas:Record<string,{sessao?:string}>){
 const a={setor:'UTI',numero:0,unidade},acesso=credencial(tipo,unidade);if(!acesso){console.warn(JSON.stringify({evento:'p6-conexao-exames',portal:tipo,unidade,estado:'sem-configuracao'}));return}
 const guardado=contas[chaveConta(tipo,unidade)]?.sessao
 const antes=guardado?abrirSessaoPortalP6(guardado):null
 const fingerprint=createHash('sha256').update(acesso.usuario+'\0'+acesso.senha).digest('hex')
 if(antes?.fingerprint===fingerprint&&antes.testadoEm>Date.now()-3600000)return
 const reserva=await reservarConta(a,tipo);if(!reserva)return
 let portal:Awaited<ReturnType<typeof abrirPortal>>|undefined,salvo:any,etapa='inicio',tentarEm=0
 try{
  portal=await abrirPortal(tipo==='laboratorio'?'dgs.shiftcloud.com.br':'laudos.mobilemed.com.br',e=>{etapa=e},antes?.fingerprint===fingerprint?antes.browser:undefined)
  if(tipo==='laboratorio')await entrarDiagnogestP6(portal.page,acesso,e=>{etapa=e},antes?.browser?.entrada)
  else await entrarMobilemedP6(portal.page,acesso,e=>{etapa=e},antes?.browser?.entrada)
  const storage=await portal.page.context().storageState({indexedDB:true}),session:Record<string,Record<string,string>>={}
  for(const frame of portal.page.frames()){
   try{const u=new URL(frame.url());if(['dgs.shiftcloud.com.br','laudos.mobilemed.com.br'].includes(u.hostname))session[u.origin]=await frame.evaluate(()=>Object.fromEntries(Object.entries(sessionStorage)))}catch{}
  }
  salvo={fingerprint,testadoEm:Date.now(),browser:{storage,session,entrada:portal.page.url()}}
  console.info(JSON.stringify({evento:'p6-conexao-exames',portal:tipo,unidade,estado:'ok'}))
 }catch(e){const codigo=falhaPortal(e,etapa).codigo;tentarEm=Date.now()+(/recusado|verificacao|limite|conta/.test(codigo)?INTERVALO_EXAMES_P6:60000);console.warn(JSON.stringify({evento:'p6-conexao-exames',portal:tipo,unidade,estado:'erro',etapa,codigo}))}
 finally{await portal?.fechar();await liberarConta(reserva,salvo,tentarEm).catch(()=>{})}
}
export async function processarFilaExamesP6(){
 const fim=Date.now()+270000
 // Uma leitura para toda a fila. Se o banco não responder, a próxima execução
 // agendada retoma sem abrir os portais nem acumular novas consultas.
 const db=bancoPortaisP6(),meta=await db.from('uti_painel_metadados').select('dados').eq('id',1).abortSignal(AbortSignal.timeout(10000)).maybeSingle()
 if(meta.error)throw Error('leitura_metadados')
 const contas=meta.data?.dados?.[CHAVE_PORTAIS]?.contas||{}
 await Promise.all((['2694778','2337339'] as const).flatMap(unidade=>(['laboratorio','imagem']as const).map(tipo=>verificarConexaoP6(unidade,tipo,contas).catch((e:unknown)=>{const codigo=e instanceof Error&&/^(?:(?:leitura|gravar|concorrencia)_metadados(?::[A-Z0-9_]{1,12})?|configuracao_banco)$/.test(e.message)?e.message:'preparacao';console.warn(JSON.stringify({evento:'p6-conexao-exames',portal:tipo,unidade,estado:'erro_preparacao',codigo}))}))))
 const unidade=unidadePlantao(meta.data?.dados?.hospital||'')
 const [uti,outros]=await Promise.all([db.from('uti_leitos').select('numero,dados'),db.from('p6_setor_leitos').select('numero,setor,dados')])
 if(uti.error||outros.error)throw Error('leitura_fila')
 const linhas=[...(uti.data||[]).map(x=>({...x,setor:'UTI'})),...(outros.data||[])]
 const jobs:Record<TipoPortalP6,{alvo:AlvoExamesP6;estado?:ConsultaAutomaticaP6}[]>={laboratorio:[],imagem:[]}
 for(const leito of linhas){
  if(!leito.dados?.nomeCompleto?.trim())continue
  for(const tipo of ['laboratorio','imagem'] as const){
   const previa=(leito.dados as DadosExamesP6).examesAutomaticosP6?.[tipo]
   const unidadeAnterior=previa?.identidade===identidadePortal(leito.dados)?previa.unidade:null
   const cnes=leito.setor.startsWith('UTI privada:')?unidadeAnterior:unidade||unidadeAnterior
   if(!cnes)continue
   if(tipo==='laboratorio'&&previa?.identidade===identidadePortal(leito.dados)&&previa.unidade===cnes&&previa.laboratorio?.length){
    const importado=importarExamesAutomaticosP6(leito.dados,tipo,previa)
    if(importado.labHistory!==leito.dados.labHistory||importado.gasometriasP6!==leito.dados.gasometriasP6)await gravarConsulta({setor:leito.setor,numero:leito.numero,unidade:cnes},tipo,previa).catch(()=>{})
   }
   if(previa?.identidade===identidadePortal(leito.dados)&&previa.unidade===cnes&&!contaRestaurada(previa,tipo,cnes)&&!leituraLaboratorioAntiga(previa,tipo)&&(previa.estado==='identificacao'||previa.tentarEm&&previa.tentarEm>Date.now()||previa.estado==='consultando'&&previa.solicitadoEm>Date.now()-270000))continue
   jobs[tipo].push({alvo:{setor:leito.setor,numero:leito.numero,unidade:cnes},estado:previa})
  }
 }
 for(const tipo of ['laboratorio','imagem'] as const)jobs[tipo].sort(compararFilaExamesP6)
 await Promise.all((['laboratorio','imagem']as const).map(async tipo=>{
  for(const job of jobs[tipo]){
   if(Date.now()>fim-65000)break
   try{await solicitarExamesP6(job.alvo,tipo);await processarExameP6(job.alvo,tipo,fim)}catch{console.warn(JSON.stringify({evento:'p6-exames',portal:tipo,estado:'erro_fila'}))}
  }
 }))
 console.info(JSON.stringify({evento:'p6-fila-exames',laboratorio:jobs.laboratorio.length,imagem:jobs.imagem.length}))
}
