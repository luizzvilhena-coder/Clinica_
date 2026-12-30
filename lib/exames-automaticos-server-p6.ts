import {manterConsultaAtivaP6,PAUSA_CONTINUACAO_P6,compararFilaExamesP6} from './continuidade-exames-p6'
import {estadoFinalLaboratorioP6} from './situacao-historico-laboratorio-p6'
import {resultadosDisponiveisLaboratorioP6} from './datas-disponiveis-laboratorio-p6'
import {VERSAO_LEITOR_LAB_P6,proximaUnidadeLaboratorioP6,rotuloUnidadeLaboratorioP6} from './unidade-consulta-laboratorio-p6'
import {createHash,randomUUID} from 'node:crypto'
import {AsyncLocalStorage} from 'node:async_hooks'
import type {BlocoLabGasoP6} from './laboratorio-gasometria-p6'
import {bancoPortaisP6,mudarMetadadosP6,CHAVE_PORTAIS,guardarSessaoPortalP6,abrirSessaoPortalP6} from './metadados-portais-server-p6'
import type {abrirPortal} from './mobilemed-server'
import type {RevisaoPortal} from './diagnogest-server'
import {CNES_MACEDO_P6,LOCAIS_PLANTAO_P6} from './hospitais-documentos-p6'
import {identidadePortal,pacienteValido,unidadePlantao,type PacientePortal,type UnidadeImagem,type Estudo} from './portal-imagem'
import type {TipoPortalP6,DadosExamesP6,ConsultaAutomaticaP6} from './exames-automaticos-p6'

const RESERVA_MS=270000
// A versão anterior da Sala Vermelha herdava a conta do DGS do plantão passado.
const VERSAO_SALA=5
const versaoLeitor=(setor:string)=>setor==='Sala Vermelha'?VERSAO_SALA:VERSAO_LEITOR_LAB_P6
const SEM_CONTA='A conta deste hospital ainda não está configurada.'
type ResumoFila=Partial<Pick<ConsultaAutomaticaP6,'estado'|'unidade'|'solicitadoEm'|'prioridade'|'terminadoEm'|'tentarEm'|'unidadeConsultada'|'versaoLeitor'>>
type LinhaFila=Pick<AlvoExamesP6,'setor'|'numero'>&ResumoFila&{
 tipo:TipoPortalP6;reconciliar?:boolean;semConta?:boolean
}
type Triagem={hospital:string|null;bloqueios:Record<string,number>;fila:LinhaFila[]}
type Metricas={laboratorio:number;imagem:number;leiturasCompletas:number;reconciliacoes:number;falhas:number;comSessao:number;adiadas:number}
const execucao=new AsyncLocalStorage<Metricas>()

export type AlvoExamesP6={setor:string;numero:number;unidade:UnidadeImagem}
const instancias=new Map<string,Promise<void>>()
const key=(a:AlvoExamesP6,t:TipoPortalP6)=>JSON.stringify([a.setor,a.numero,a.unidade,t])
function credencial(tipo:TipoPortalP6,unidade:UnidadeImagem){
 const contas=tipo==='laboratorio'?{
  [CNES_MACEDO_P6]:{usuario:process.env.ECLINIC_LAB_MACEDO_USUARIO,senha:process.env.ECLINIC_LAB_MACEDO_SENHA},
  '2694778':{usuario:process.env.ECLINIC_LAB_GUAMA_USUARIO,senha:process.env.ECLINIC_LAB_GUAMA_SENHA},
  '2337339':{usuario:process.env.ECLINIC_LAB_PINOTTI_USUARIO,senha:process.env.ECLINIC_LAB_PINOTTI_SENHA}
 }:{
  [CNES_MACEDO_P6]:undefined,
  '2694778':{usuario:process.env.ECLINIC_IMAGEM_GUAMA_USUARIO,senha:process.env.ECLINIC_IMAGEM_GUAMA_SENHA},
  '2337339':{usuario:process.env.ECLINIC_IMAGEM_PINOTTI_USUARIO,senha:process.env.ECLINIC_IMAGEM_PINOTTI_SENHA}
 }
 const {usuario,senha}=contas[unidade]||{}
 return usuario&&senha?{usuario,senha}:null
}
function chaveConta(tipo:TipoPortalP6,unidade:UnidadeImagem){
 const acesso=credencial(tipo,unidade)
 return (unidade===CNES_MACEDO_P6?'medmais':tipo)+':'+createHash('sha256').update(acesso?acesso.usuario.trim()+'\0'+acesso.senha:unidade).digest('hex').slice(0,24)
}
function leituraLaboratorioAntiga(c:ResumoFila|undefined,tipo:TipoPortalP6){
 return tipo==='laboratorio'&&c?.versaoLeitor!==VERSAO_LEITOR_LAB_P6&&c?.versaoLeitor!==VERSAO_SALA
}
function unidadeDaConta(c:ResumoFila|undefined,tipo:TipoPortalP6,unidade:UnidadeImagem){
 if(unidade===CNES_MACEDO_P6||c?.unidadeConsultada===CNES_MACEDO_P6)return unidade
 if(tipo==='laboratorio'&&!leituraLaboratorioAntiga(c,tipo)&&c?.unidadeConsultada)return c.unidadeConsultada
 return unidade
}
function emAndamento(c:ResumoFila,agora:number){
 return c.estado==='consultando'&&(c.solicitadoEm||0)>agora-RESERVA_MS
}
function elegivel(c:ResumoFila,tipo:TipoPortalP6,unidade:UnidadeImagem,semConta:boolean,agora:number){
 if(c.unidade!==unidade)return true
 if(emAndamento(c,agora))return false
 if(leituraLaboratorioAntiga(c,tipo)||c.estado==='erro'&&semConta&&credencial(tipo,unidadeDaConta(c,tipo,unidade)))return true
 return c.estado!=='identificacao'&&(!c.tentarEm||c.tentarEm<=agora)
}
async function lerTriagem():Promise<Triagem>{
 const r=await bancoPortaisP6().rpc('p6_triagem_exames').abortSignal(AbortSignal.timeout(10000))
 if(r.error||!Array.isArray(r.data?.fila))throw Error('leitura_fila')
 return r.data
}

// Consultas de estado e de retomada não precisam de evolução, prescrição ou fotos.
type ParteLeito=PacientePortal&Pick<DadosExamesP6,'labHistory'|'gasometriasP6'>&{consulta?:ConsultaAutomaticaP6}
async function lerParte(a:AlvoExamesP6,tipo:TipoPortalP6,reconciliar=false){
 const colunas='nomeCompleto:dados->nomeCompleto,dataNascimento:dados->dataNascimento,prontuario:dados->prontuario,admissaoHospital:dados->admissaoHospital,consulta:dados->examesAutomaticosP6->'+tipo+
  (reconciliar?',labHistory:dados->labHistory,gasometriasP6:dados->gasometriasP6':'')
 const q=bancoPortaisP6().from(a.setor==='UTI'?'uti_leitos':'p6_setor_leitos').select(colunas).eq('numero',a.numero)
 const r=await(a.setor==='UTI'?q:q.eq('setor',a.setor)).maybeSingle()
 if(r.error)throw Error('leitura_consulta')
 return r.data as unknown as ParteLeito|null
}
function mesmaEtapa(x?:ConsultaAutomaticaP6,y?:ConsultaAutomaticaP6){
 return x?.identidade===y?.identidade&&x?.unidade===y?.unidade&&x?.estado===y?.estado&&x?.solicitadoEm===y?.solicitadoEm
}
async function lerLeito(a:AlvoExamesP6){
 const metrica=execucao.getStore()
 if(metrica)metrica.leiturasCompletas++
 const db=bancoPortaisP6(),q=db.from(a.setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados,versao,numero').eq('numero',a.numero)
 const r=await(a.setor==='UTI'?q:q.eq('setor',a.setor)).maybeSingle()
 if(r.error)throw Error('leitura_leito')
 return r.data as {dados:DadosExamesP6;versao:number;numero:number}|null
}
async function gravarConsulta(a:AlvoExamesP6,tipo:TipoPortalP6,consulta:ConsultaAutomaticaP6,esperada:ConsultaAutomaticaP6|undefined,reconciliar=false){
 const {importarExamesAutomaticosP6}=await import('./exames-automaticos-p6')
 for(let i=0;i<5;i++){
  const db=bancoPortaisP6(),geracao=a.setor==='UTI'?await db.from('uti_painel_estado').select('geracao').eq('id',1).single():null
  if(geracao?.error)throw Error('geracao_leito')
  const registro=await lerLeito(a)
  if(!registro||identidadePortal(registro.dados)!==consulta.identidade)return false
  const maisRecente=registro.dados.examesAutomaticosP6?.[tipo]
  // A versão protege a gravação. A etapa esperada impede que outra instância
  // reabra um pedido concluído ou sobrescreva uma solicitação mais recente.
  if(!mesmaEtapa(maisRecente,esperada))return false
  const novo=importarExamesAutomaticosP6(registro.dados,tipo,reconciliar?maisRecente!:consulta)
  if(reconciliar&&novo.labHistory===registro.dados.labHistory&&novo.gasometriasP6===registro.dados.gasometriasP6)return false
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
 const r=await lerParte(a,tipo)
 return r?.consulta&&r.consulta.identidade===identidadePortal(r)&&r.consulta.unidade===a.unidade?r.consulta:null
}
export async function solicitarExamesP6(a:AlvoExamesP6,tipo:TipoPortalP6,forcar=false,identidadeEsperada?:string,triagem?:LinhaFila,retomadaEm?:number){
 const r=await lerParte(a,tipo);if(!r)return null
 const identidade=identidadePortal(r),anterior=r.consulta,mesmo=anterior?.identidade===identidade&&anterior.unidade===a.unidade
 if(identidadeEsperada&&(!mesmo||identidade!==identidadeEsperada||anterior.solicitadoEm!==retomadaEm||anterior.estado!=='parcial'))return null
 if(triagem){
  // Um trabalho levantado antes de uma edição precisa continuar válido.
  const atual=anterior?.identidade===identidade?anterior:undefined
  if(!r.nomeCompleto?.trim()||atual?.unidade!==triagem.unidade||atual?.solicitadoEm!==triagem.solicitadoEm)return null
 }
 if(mesmo&&(a.setor!=='Sala Vermelha'||anterior.versaoLeitor===VERSAO_SALA)){
  if(emAndamento(anterior,Date.now()))return anterior
  if(!forcar&&!elegivel(anterior,tipo,a.unidade,anterior.aviso===SEM_CONTA,Date.now()))return anterior
  if(anterior.estado==='fila'&&!leituraLaboratorioAntiga(anterior,tipo)){
   if(!forcar||anterior.prioridade)return anterior
   const manual={...anterior,prioridade:true,tentarEm:undefined}
   return await gravarConsulta(a,tipo,manual,anterior)?manual:estadoExamesP6(a,tipo)
  }
 }
 const retomar=!!(mesmo&&!leituraLaboratorioAntiga(anterior,tipo)&&['parcial','erro','consultando'].includes(anterior.estado))
 const consulta:ConsultaAutomaticaP6={identidade,unidade:a.unidade,estado:pacienteValido(r)?'fila':'identificacao',solicitadoEm:Date.now(),tentativas:mesmo?anterior.tentativas:0,retomar,...(tipo==='laboratorio'||a.setor==='Sala Vermelha'?{versaoLeitor:versaoLeitor(a.setor)}:{}),...(mesmo?{laboratorio:anterior.laboratorio,imagens:anterior.imagens,concluidos:anterior.concluidos,...(tipo==='laboratorio'?{unidadeConsultada:leituraLaboratorioAntiga(anterior,tipo)?undefined:anterior.unidadeConsultada,unidadesTentadas:retomar?anterior.unidadesTentadas:[]}:{} )}:{})}
 if(mesmo&&tipo==='laboratorio'&&consulta.unidadeConsultada==='2694778')consulta.culturasDgs=anterior.culturasDgs
 consulta.prioridade=!!(forcar&&!identidadeEsperada||retomar&&anterior?.prioridade)
 if(consulta.estado==='identificacao')consulta.aviso='Confira nome completo e data de nascimento na identificação do paciente.'
 return await gravarConsulta(a,tipo,consulta,anterior)?consulta:estadoExamesP6(a,tipo)
}
async function reservarConta(a:AlvoExamesP6,tipo:TipoPortalP6,unidadeConta=a.unidade){
 const conta=chaveConta(tipo,unidadeConta),token=randomUUID()
 const pedido=createHash('sha256').update(key(a,tipo)).digest('hex')
 const metadados=await mudarMetadadosP6(meta=>{
  const privados=meta[CHAVE_PORTAIS]||{},contas={...privados.contas},anterior=contas[conta]||{}
  if(anterior.ate>Date.now()||anterior.tentarEm>Date.now())return meta
  // A mesma consulta também fica reservada se mudar a conta de busca
  // durante uma retomada. A reserva expira se a função for interrompida.
  if(Object.values<{pedido?:string;ate:number}>(contas).some(x=>x.pedido===pedido&&x.ate>Date.now()))return meta
  contas[conta]={...anterior,token,pedido,ate:Date.now()+RESERVA_MS}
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
 const conta=chaveConta(tipo,unidadeDaConta({unidadeConsultada:consulta.unidadeConsultada,versaoLeitor:versaoLeitor(a.setor)},tipo,a.unidade))
 const {fila}=await lerTriagem()
 return fila.some(c=>c.tipo===tipo&&c.estado==='fila'&&c.unidade&&
  !(c.setor===a.setor&&c.numero===a.numero)&&(!c.tentarEm||c.tentarEm<=Date.now())&&
  chaveConta(tipo,unidadeDaConta(c,tipo,c.setor==='Sala Vermelha'&&c.versaoLeitor!==VERSAO_SALA?CNES_MACEDO_P6:c.unidade))===conta)
}
type ReservaInicial={unidade:UnidadeImagem;reserva:Awaited<ReturnType<typeof reservarConta>>}
export async function processarExameP6(a:AlvoExamesP6,tipo:TipoPortalP6,limiteGlobal=Date.now()+260000,inicial?:ReservaInicial){
 const k=key(a,tipo),emCurso=instancias.get(k);if(emCurso)return emCurso
 // A leitura imediatamente anterior à tentativa já traz os campos do portal.
 let ultima:ParteLeito|null=null
 const ler=async()=>{
  ultima=await lerParte(a,tipo)
  return ultima?.consulta&&ultima.consulta.identidade===identidadePortal(ultima)&&ultima.consulta.unidade===a.unidade?ultima.consulta:null
 }
 const executar=async()=>{
  const inicio=ultima,consulta=inicio?.consulta
  if(!inicio||!consulta||consulta.identidade!==identidadePortal(inicio)||consulta.unidade!==a.unidade||
   consulta.estado!=='fila'||(consulta.tentarEm||0)>Date.now()||!pacienteValido(inicio))return
  const unidadeConta=unidadeDaConta(consulta,tipo,a.unidade)
  const medmais=unidadeConta===CNES_MACEDO_P6
  if(medmais&&tipo==='imagem'||a.setor==='Sala Vermelha'&&consulta.versaoLeitor!==VERSAO_SALA)return
  const acesso=credencial(tipo,unidadeConta)
  const {INTERVALO_EXAMES_P6}=await import('./exames-automaticos-p6')
  if(!acesso){await gravarConsulta(a,tipo,{...consulta,estado:'erro',aviso:SEM_CONTA,tentarEm:Date.now()+INTERVALO_EXAMES_P6},consulta);return}
  // Só a primeira tentativa do cron pode consumir a reserva antecipada.
  // O botão Atualizar e cada retomada reservam a conta corrente normalmente.
  if(inicial?.reserva&&inicial.unidade!==unidadeConta)return
  const reserva=inicial?.reserva??await reservarConta(a,tipo,unidadeConta)
  if(!reserva)return
  if(inicial)inicial.reserva=null
  let contaTentarEm=0,laboratorioParcial:BlocoLabGasoP6[]=[],imagensParciais:Estudo[]=[]
  const metrica=execucao.getStore()
  let portal:Awaited<ReturnType<typeof abrirPortal>>|undefined,sessaoNova:any,etapa='inicio',watchdog:ReturnType<typeof setTimeout>|undefined
  const fingerprint=createHash('sha256').update(acesso.usuario+'\0'+acesso.senha).digest('hex')
  const salvo=reserva.estado?abrirSessaoPortalP6(reserva.estado):null
  const estado=salvo?.fingerprint===fingerprint?salvo.browser:undefined
  const progresso={...consulta,...(tipo==='laboratorio'?{unidadeConsultada:unidadeConta,versaoLeitor:versaoLeitor(a.setor)}:{}),estado:'consultando' as const,solicitadoEm:Date.now(),terminadoEm:undefined,tentarEm:undefined,aviso:tipo==='laboratorio'?'Consultando o laboratório de '+rotuloUnidadeLaboratorioP6(unidadeConta)+'.':'Consultando o portal.',tentativas:consulta.tentativas+1}
  try{
   // Revalidar a fila após a reserva compartilhada e antes de abrir o navegador.
   if(!await gravarConsulta(a,tipo,progresso,consulta))return
   const {abrirPortal}=await import('./mobilemed-server')
   portal=await abrirPortal(medmais?'medmaispara.uniexames.com.br':tipo==='laboratorio'?'dgs.shiftcloud.com.br':'laudos.mobilemed.com.br',e=>{etapa=e},estado)
   watchdog=setTimeout(()=>{void portal?.fechar()},Math.max(5000,Math.min(240000,limiteGlobal-Date.now()-5000)))
   const fim=Math.min(Date.now()+210000,limiteGlobal-10000)
   let final:ConsultaAutomaticaP6
   if(tipo==='laboratorio'){
    const ctx:RevisaoPortal={falhas:new Set(),conferidos:consulta.retomar?(consulta.laboratorio||[]).map(b=>({...b,horaColeta:b.horaColeta,rotulos:b.rotulos,pendencias:b.pendencias,gasometrias:b.gasometrias?.map((g,i)=>({...g,id:g.id||b.id+':g:'+i}))})):[],anteriores:new Set(consulta.retomar?consulta.concluidos||[]:[]),concluidos:new Set(consulta.retomar?consulta.concluidos||[]:[]),limite:fim,entrada:estado?.entrada}
    let lerCulturas:(()=>Promise<void>)|undefined
    if(unidadeConta==='2694778'){
     const anterior=consulta.culturasDgs
     // Reusar a sessão e a reserva. Retomadas imediatas do laboratório não
     // precisam refazer a busca de culturas que acabou de terminar.
     const intervalo=anterior?.parcial||anterior?.itens.length?INTERVALO_EXAMES_P6:2*INTERVALO_EXAMES_P6
     const manual=consulta.prioridade&&(!consulta.retomar||!anterior||Date.now()-anterior.consultadoEm>=60000)
     if(!anterior||Date.now()-anterior.consultadoEm>=intervalo||manual){
      const {BuscaCulturas}=await import('./culturas-diagnogest')
      const rotina=ctx.culturasRotina=new BuscaCulturas(unidadeConta)
      ctx.naFicha=async tela=>{
       // Primeiro o laboratório habitual, sem filtro. Só então usar o tempo
       // restante para conferir as outras ordens desta mesma ficha.
       lerCulturas=async()=>{
        const limite=Math.min(fim-12000,Date.now()+26000)
        if(limite<Date.now()+8500&&!rotina.amostras.size)return
        const {consultarCulturasGuamaP6}=await import('./diagnogest-server')
        const r=await consultarCulturasGuamaP6(tela,inicio,limite,anterior,rotina)
        progresso.culturasDgs=r.culturas
       }
       return true
      }
     }
    }else delete progresso.culturasDgs
    let ultimaPublicacao=0
    ctx.publicar=async()=>{
     laboratorioParcial=resultadosDisponiveisLaboratorioP6(ctx.conferidos||[])
     if(!laboratorioParcial.length||Date.now()-ultimaPublicacao<4000)return
     ultimaPublicacao=Date.now()
     await gravarConsulta(a,tipo,{...progresso,laboratorio:laboratorioParcial,concluidos:[...(ctx.concluidos||[])]},progresso).catch(()=>{})
    }
    if(metrica){metrica.laboratorio++;if(estado)metrica.comSessao++}
    const r=medmais
     ?await (await import('./medmais-server-p6')).lerMedmaisP6(portal.page,acesso,inicio,e=>{etapa=e},ctx)
     :await (await import('./diagnogest-server')).lerDiagnogest(portal.page,acesso,inicio,unidadeConta,e=>{etapa=e},ctx)
    const blocos=resultadosDisponiveisLaboratorioP6([...new Map([...(ctx.conferidos||[]),...(r.blocos||[])].map(b=>[b.id,b])).values()])
    const parcial=!!ctx.falhas.size||('historicoParcial' in r&&!!r.historicoParcial)||('incompletos' in r&&!!r.incompletos)
    const errado=['nome','nascimento','cabecalho','nomeCadastro','nascimentoCadastro','duplicado','unidade'].includes(r.estado)
    if(errado||r.estado==='cadastro-ausente')delete progresso.culturasDgs
    else if(lerCulturas)await lerCulturas().catch(()=>{
     // Uma falha na etapa opcional nunca reabre nem descarta o laboratório.
     progresso.culturasDgs={consultadoEm:Date.now(),parcial:true,itens:consulta.culturasDgs?.itens||[]}
    })
    if(medmais){
     const pendentes='pendentes' in r&&!!r.pendentes
     const revisar='revisar' in r&&r.revisar||blocos.some(b=>b.pendencias?.some(x=>!x.endsWith(' (contagem absoluta)')))
     const aviso=errado?'Confira nome, nascimento e pedido no MED+.':parcial?'O MED+ ainda tem laudos para ler. A consulta será retomada.':
      revisar?'Há resultados para conferir no MED+.':blocos.length?'Resultados recebidos do MED+ · HPS Roberto Macedo.':
      pendentes?'Aguardando liberação no MED+.':'Nenhum resultado liberado encontrado no MED+ para esta internação.'
     final={...progresso,laboratorio:blocos,concluidos:[...(ctx.concluidos||[])],
      estado:estadoFinalLaboratorioP6({identificacao:errado,parcial,resultados:blocos.length,pendentes:Number(pendentes),estado:r.estado}),
      aviso:aviso+(pendentes&&blocos.length?' Há exames aguardando liberação.':'')}
     if(parcial)final.tentarEm=Date.now()+60000
    }else if(r.estado==='cadastro-ausente'){
     const tentativa=proximaUnidadeLaboratorioP6(r.estado,unidadeConta,consulta.unidadesTentadas)
     final={...progresso,laboratorio:[],concluidos:[],unidadesTentadas:tentativa.tentadas,unidadeConsultada:tentativa.proxima||unidadeConta,estado:tentativa.proxima?'parcial':'sem-exames',aviso:tentativa.proxima?'Cadastro não localizado em '+rotuloUnidadeLaboratorioP6(unidadeConta)+'. Conferindo '+rotuloUnidadeLaboratorioP6(tentativa.proxima)+'.':'O cadastro não foi localizado nas duas unidades do DGS. Confira nome completo e nascimento.'}
    }else{
     const pendentes='pendentes' in r?Number(r.pendentes)||0:0
     const avisoParcial=blocos.length?'Parte dos resultados foi recebida. Retomando automaticamente os itens restantes.':'O DGS ainda não entregou resultados nesta tentativa. A consulta será repetida automaticamente.'
     final={...progresso,laboratorio:blocos,estado:estadoFinalLaboratorioP6({identificacao:errado,parcial,resultados:blocos.length,pendentes,estado:r.estado}),aviso:errado?'A identificação no portal precisa ser conferida.':parcial?avisoParcial:blocos.length?'Resultados importados de '+rotuloUnidadeLaboratorioP6(unidadeConta)+'. Última coleta: '+blocos[0].date.split('-').reverse().join('/')+'.'+(pendentes?' Ainda há exames aguardando liberação no DGS.':''):'foraPeriodo' in r&&r.foraPeriodo?'Nenhum resultado liberado foi encontrado nesta lista do DGS. Consulte a data do último resultado salvo abaixo.':pendentes?'Os exames consultados ainda aguardam liberação no DGS.':'Nenhum novo resultado liberado foi encontrado. Consulte a data do último resultado salvo abaixo.',concluidos:[...(ctx.concluidos||[])]}
     if(parcial&&!blocos.length&&!ctx.concluidos?.size)final.tentarEm=Date.now()+60000
    }
   }else{
    const {lerMobilemed}=await import('./mobilemed-server')
    const itens:Estudo[]=consulta.retomar?(consulta.imagens||[]).filter(e=>e.estado==='liberado'):[];imagensParciais=itens
    const concluidos=new Set(consulta.retomar?consulta.concluidos||[]:[])
    if(metrica){metrica.imagem++;if(estado)metrica.comSessao++}
    const r=await lerMobilemed(portal.page,acesso,inicio,a.unidade,e=>{etapa=e},itens,concluidos,fim,estado?.entrada)
    const identificacao=!!r.homonimo||!r.validouUnidade&&!r.listaIncompleta
    final={...progresso,imagens:[...new Map(itens.map(e=>[e.id,e])).values()],concluidos:[...new Set([...concluidos,...r.concluidos])],estado:identificacao?'identificacao':r.parcial?'parcial':itens.length?'atualizado':'sem-exames',aviso:identificacao?'A identificação e o hospital no portal precisam ser conferidos.':r.parcial?'Retomando automaticamente os laudos ainda não lidos.':'Consulta de imagem concluída.'}
   }
   final.terminadoEm=Date.now();final.etapa=etapa;final.tentarEm=final.tentarEm??Date.now()+(final.estado==='parcial'?PAUSA_CONTINUACAO_P6:INTERVALO_EXAMES_P6)
   await gravarConsulta(a,tipo,final,progresso)
   const storage=await portal.page.context().storageState({indexedDB:true}),session:Record<string,Record<string,string>>={}
   for(const frame of portal.page.frames()){
    try{const url=new URL(frame.url());if(url.protocol==='https:'&&['dgs.shiftcloud.com.br','laudos.mobilemed.com.br','medmaispara.uniexames.com.br'].includes(url.hostname))session[url.origin]=await frame.evaluate(()=>Object.fromEntries(Object.entries(sessionStorage)))}catch{}
   }
   sessaoNova={fingerprint,testadoEm:salvo?.testadoEm||Date.now(),browser:{storage,session,entrada:medmais?'https://medmaispara.uniexames.com.br/pedidos':portal.page.url()}}
  }catch(e){
   if(metrica)metrica.falhas++
   const {falhaPortal}=await import('./mobilemed-server')
   const codigo=falhaPortal(e,etapa).codigo
   // Falhas de leitura ou de rede não invalidam uma sessão autenticada.
   const voltouAoLogin=['email','usuario','proximo','senha','preenchimento','entrar','autenticacao'].includes(etapa)
   if(estado&&(voltouAoLogin||/loginaberto|recusado|verificacao|conta|unidade|divergente/.test(codigo)))sessaoNova={fingerprint:'invalidado',browser:{}}
   if(/recusado|verificacao|limite|conta|unidade/.test(codigo))contaTentarEm=Date.now()+INTERVALO_EXAMES_P6
   await gravarConsulta(a,tipo,{...progresso,laboratorio:laboratorioParcial.length?laboratorioParcial:progresso.laboratorio,imagens:imagensParciais.length?imagensParciais:progresso.imagens,estado:laboratorioParcial.length||imagensParciais.some(x=>x.estado==='liberado')?'parcial':'erro',etapa,aviso:'Não foi possível concluir esta etapa do portal. A consulta será retomada.',terminadoEm:Date.now(),tentarEm:Date.now()+Math.min(INTERVALO_EXAMES_P6,30000*2**Math.min(progresso.tentativas,5))},progresso).catch(()=>{})
   if(!metrica)console.warn(JSON.stringify({evento:'p6-exames',portal:tipo,estado:'erro',duracaoMs:Date.now()-progresso.solicitadoEm}))
  }finally{
   if(watchdog)clearTimeout(watchdog)
   await portal?.fechar()
   await liberarConta(reserva,sessaoNova,contaTentarEm).catch(()=>{})
  }
  return progresso.solicitadoEm
 }
 const continuar=()=>manterConsultaAtivaP6({executar,ler,preparar:async c=>await outroLeitoAguardaContaP6(a,tipo,c)?null:solicitarExamesP6(a,tipo,true,c.identidade,undefined,c.solicitadoEm),limite:limiteGlobal})
 const p=continuar().finally(()=>instancias.delete(k));instancias.set(k,p);return p
}

type Trabalho={alvo:AlvoExamesP6;linha:LinhaFila;estado?:Pick<ConsultaAutomaticaP6,'estado'|'prioridade'|'terminadoEm'>}
function planejarFila(triagem:Triagem,agora:number){
 const unidade=unidadePlantao(triagem.hospital||'')
 const jobs:Record<TipoPortalP6,Trabalho[]>={laboratorio:[],imagem:[]}
 const conferir:Trabalho[]=[]
 const locaisSala=new Map(triagem.fila.filter(l=>l.setor==='Sala Vermelha'&&l.tipo==='laboratorio'&&l.versaoLeitor===VERSAO_SALA).map(l=>[l.numero,l.unidade]))
 for(const linha of triagem.fila){
  const {tipo,setor,numero}=linha
  // A triagem só retorna a unidade anterior se ainda for o mesmo paciente.
  const cnes=setor==='Sala Vermelha'?locaisSala.get(numero)||CNES_MACEDO_P6:
   setor.startsWith('UTI privada:')||linha.unidade===CNES_MACEDO_P6?linha.unidade:unidade||linha.unidade
  if(cnes===CNES_MACEDO_P6&&tipo==='imagem')continue
  if(!cnes||!LOCAIS_PLANTAO_P6.some(h=>h.cnes===cnes))continue
  const mesmo=cnes===linha.unidade
  const estado=mesmo&&linha.estado?{estado:linha.estado,prioridade:linha.prioridade,terminadoEm:linha.terminadoEm}:undefined
  const job={alvo:{setor,numero,unidade:cnes},linha,estado}
  if(mesmo&&tipo==='laboratorio'&&linha.reconciliar)conferir.push(job)
  if(!elegivel(linha,tipo,cnes,!!linha.semConta,agora))continue
  const conta=chaveConta(tipo,unidadeDaConta(mesmo?linha:undefined,tipo,cnes))
  if(triagem.bloqueios[conta]>agora)continue
  jobs[tipo].push(job)
 }
 jobs.laboratorio.sort(compararFilaExamesP6)
 jobs.imagem.sort(compararFilaExamesP6)
 return {jobs,conferir}
}
async function reconciliarLaboratorio({alvo,linha}:Trabalho){
 const dados=await lerParte(alvo,'laboratorio',true),c=dados?.consulta
 if(!dados||!c?.laboratorio?.length||c.identidade!==identidadePortal(dados)||
   c.unidade!==alvo.unidade||c.solicitadoEm!==linha.solicitadoEm)return false
 const {resultadosPorSalvarP6}=await import('./exames-automaticos-p6')
 if(!resultadosPorSalvarP6(dados,c).length)return false
 return gravarConsulta(alvo,'laboratorio',c,c,true)
}
export async function processarFilaExamesP6(){
 const inicio=Date.now(),fim=inicio+270000,cpu=process.cpuUsage()
 const m:Metricas={laboratorio:0,imagem:0,leiturasCompletas:0,reconciliacoes:0,falhas:0,comSessao:0,adiadas:0}
 let elegiveis=0,conferencias=0,bytesTriagem=0,triada=false
 try{
  const triagem=await lerTriagem()
  bytesTriagem=Buffer.byteLength(JSON.stringify(triagem))
  const {jobs,conferir}=planejarFila(triagem,Date.now())
  elegiveis=jobs.laboratorio.length+jobs.imagem.length
  conferencias=conferir.length
  triada=true
  if(!elegiveis&&!conferencias)return

  await execucao.run(m,async()=>{
   // A reconciliação usa os resultados locais mesmo durante a espera do portal.
   for(const job of conferir){
    try{if(await reconciliarLaboratorio(job))m.reconciliacoes++}catch{m.falhas++}
   }
   await Promise.all((['laboratorio','imagem']as const).map(async tipo=>{
    const ocupadas=new Set<string>()
    for(const {alvo,linha} of jobs[tipo]){
     if(Date.now()>fim-65000)break
     const unidade=unidadeDaConta(linha.unidade===alvo.unidade?linha:undefined,tipo,alvo.unidade)
     const conta=chaveConta(tipo,unidade)
     if(ocupadas.has(conta)||instancias.has(key(alvo,tipo))){m.adiadas++;continue}
     const inicial:ReservaInicial={unidade,reserva:null}
     try{
      // Outra instância pode ter ocupado a conta desde a triagem. Reservar
      // antes de materializar o pedido evita ler ou regravar esses leitos.
      if(credencial(tipo,unidade)){
       inicial.reserva=await reservarConta(alvo,tipo,unidade)
       if(!inicial.reserva){ocupadas.add(conta);m.adiadas++;continue}
      }
      const c=await solicitarExamesP6(alvo,tipo,false,undefined,linha)
      if(c?.estado==='fila'&&(!c.tentarEm||c.tentarEm<=Date.now()))await processarExameP6(alvo,tipo,fim,inicial)
     }catch{m.falhas++}
     finally{
      // Se o paciente ou pedido mudou, a tentativa nem chegou a assumir a reserva.
      if(inicial.reserva)await liberarConta(inicial.reserva).catch(()=>{m.falhas++})
     }
    }
   }))
  })
 }finally{
  const uso=process.cpuUsage(cpu)
  console.info(JSON.stringify({evento:'p6-fila-exames',triada,semPendencias:triada&&!elegiveis&&!conferencias,
   elegiveis,conferencias,consultas:m.laboratorio+m.imagem,...m,bytesTriagem,
   duracaoMs:Date.now()-inicio,cpuMs:Math.round((uso.user+uso.system)/1000),rssBytes:process.memoryUsage.rss()}))
 }
}
