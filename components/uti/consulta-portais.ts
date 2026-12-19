import {createContext,useContext,useEffect,useState,useSyncExternalStore} from 'react'
import {identidadePortal,pacienteValido,unidadePlantao} from '@/lib/portal-imagem'
import {comRenovacaoExclusiva,profissionalDaSessao} from '@/lib/profissional-cliente'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'

export type LeitoPortal=Pick<SectionProps,'s'|'numero'|'setor'|'hospital'>
export const ConsultaAtiva=createContext(true)
type Resposta<T>={login?:boolean;incompleta?:boolean;leitura?:string;itens:T[];aviso:string;ocupado?:boolean}
type Estado<T>={dados?:Resposta<T>;ouvintes:Set<()=>void>;cancelar:()=>void;consultar:()=>void}
const etapas:Record<string,string>={
 leito:'Conferência do leito',modulos:'Carregamento do leitor',playwright:'Carregamento do navegador',
 chromium:'Carregamento do Chromium',arquivos:'Preparação do navegador',navegador:'Abertura do navegador',
 sessao:'Início da sessão',site:'Acesso ao site',entrada:'Formulário de entrada',email:'E-mail da unidade',
 usuario:'Usuário da unidade',senha:'Abertura do campo de senha',preenchimento:'Preenchimento da senha',
 proximo:'Avanço do formulário',entrar:'Envio do login',autenticacao:'Confirmação do login',
 unidade:'Conferência do hospital',filtro:'Pesquisa pelo nome',lista:'Lista de pacientes',
 culturas:'Filtro de culturas',historico:'Histórico de coletas',cadastro:'Abertura do cadastro',resultado:'Visualização do resultado',resumo:'Leitura dos valores',
 estudos:'Busca dos exames de imagem',formulario:'O formulário não avançou',servico:'A resposta do login não chegou',
 verificacao:'O portal solicitou uma verificação',pagina:'Falha de script no formulário',
 retorno:'O portal respondeu sem abrir o campo de senha',conta:'O portal não reconheceu a conta'
}
const causas:Record<string,string>={
 loginaberto:'o portal permaneceu na tela de entrada após o envio',painel:'o painel abriu, mas a pesquisa de pacientes não apareceu',
 semretorno:'o portal não exibiu o painel nem uma mensagem de login',limite:'o portal informou excesso de tentativas',
 
 ambiguo:'o portal mostra duas unidades',divergente:'a unidade exibida difere do local do plantão',
 rotulo:'o nome exibido não corresponde à unidade ou à conta cadastrada',ausente:'o cabeçalho não identificou a unidade',
 vazio:'o portal esvaziou o e-mail',invalido:'o formulário não aceitou o formato do e-mail',
 semacao:'o portal não enviou a solicitação de acesso',
 tempo:'tempo de espera esgotado',expirou:'a conexão com o site expirou',rede:'falha de conexão',
 encerrada:'o servidor encerrou a conexão',recusada:'o servidor recusou a conexão',externa:'recurso externo bloqueado',
 interrompida:'conexão interrompida',certificado:'erro de certificado',dns:'endereço do portal não localizado',
 multiplo:'mais de um elemento corresponde ao campo',navegacao:'a página mudou durante a leitura',
 endereco:'endereço inválido',modulo:'módulo ausente',biblioteca:'biblioteca ausente',arquivo:'arquivo ausente',
 versao:'versão incompatível',permissao:'permissão negada',fechado:'o navegador encerrou a sessão',
 script:'erro de script',unidade:'o hospital não pôde ser confirmado',origem:'endereço do portal diferente do esperado',
 tipo:'o portal não exibiu um campo seguro de senha',campo:'o campo não manteve o valor preenchido',conta:'formato da conta inválido',recusado:'o portal recusou o login',
 verificacao:'o portal solicitou verificação adicional',erro:'falha não identificada nesta etapa'
}
const mensagens:Record<string,string>={
 configuracao:'Falta configurar a conta desta unidade.',leito:'O leito mudou ou os dados salvos não conferem.',
 ocupado:'Já existe uma consulta em andamento nesta unidade.',dados:'Dados do leito ou da unidade inválidos.',
 portal:'Portal indisponível.',rede:'O servidor não respondeu ao pedido.',offline:'Sem internet.',
 interrompida:'A transmissão foi interrompida antes do fim da consulta.',tempo:'O portal excedeu o tempo de espera.',
 banco:'O banco não respondeu à conferência do leito.',servico:'O serviço de consulta está indisponível.',
 formato:'O leitor não conseguiu interpretar a resposta do servidor.'
}
const http:Record<number,string>={
 401:'Não foi possível validar a consulta com o eClinic.',403:'Acesso à consulta negado pelo eClinic.',
 404:'Rota de consulta não encontrada.',408:'A requisição excedeu o tempo de espera.',
 429:'Limite de consultas atingido.',500:'Erro interno do eClinic.',502:'Resposta inválida do servidor.',
 503:'Serviço do eClinic temporariamente indisponível.',504:'O servidor excedeu o tempo de resposta.'
}
function avisoFalha(url:string,status:number,erro?:string,codigo?:string){
 // Apenas motivos conhecidos, sem texto bruto dos portais.
 const imagem=url.includes('imagem-mobilemed')
 const portal=imagem?'Mobilemed':'Diagnogest'
 const prefixo=imagem?'IMG':'LAB'
 if(typeof codigo==='string'&&/^[a-z0-9]+-(?:(?:sp|va)-)?[a-z]+$/.test(codigo)){
  const [etapa,local,classe]=codigo.split('-')
  const causa=causas[classe||local]
  const titulo=etapas[etapa]||(/^http[45]\d{2}$/.test(etapa)?'Resposta HTTP '+etapa.slice(4):'')
  if(titulo&&causa)return portal+' · '+titulo+' — '+causa+'. ('+prefixo+'-'+codigo.toUpperCase()+')'
 }
 const tipo=erro&&Object.prototype.hasOwnProperty.call(mensagens,erro)?erro:''
 const motivo=mensagens[tipo]||http[status]||'A consulta não foi concluída.'
 return portal+' · '+motivo+' ('+[prefixo,tipo.toUpperCase(),status||''].filter(Boolean).join('-')+')'
}
function estaOculto(){return document.hidden}
// Compartilhar uma única renovação entre laboratório, imagem e os leitos da fila.
// O eClinic revalida os cookies protegidos; não armazenar a senha no navegador.
type AcessoConsulta={estado:'ok'|'expirada'|'temporaria'|'restrita';autor?:string;motivo?:string}
let renovacao:Promise<AcessoConsulta>|undefined
let ultima:AcessoConsulta|undefined
let validaAte=0
// Só em memória, vinculado ao usuário que o servidor confirmou nesta aba.
let contaAtual:{autor:string;email:string}|undefined
export function emailDaConsulta(autor:string){
 return contaAtual?.autor===autor&&profissionalDaSessao()?.perfil?.id===autor?contaAtual.email:''
}
async function validar(aguardarLogin=false):Promise<AcessoConsulta>{
 const res=await fetch('/api/auth',{signal:AbortSignal.timeout(8500),credentials:'same-origin',cache:'no-store',headers:{'x-eclinic-consulta':'1',...(aguardarLogin?{'x-eclinic-aguardar':'1'}:{})}})
 if(res.status===401){
  const dados=await res.json().catch(()=>null)
  if(dados?.ok!==false)return {estado:'temporaria'}
  return {estado:'expirada',motivo:dados.motivo}
 }
 if(res.status===403)return {estado:'restrita',motivo:(await res.json().catch(()=>null))?.motivo}
 if(!res.ok)return {estado:'temporaria'}
 const dados=await res.json()
 if(dados?.ok!==true)return {estado:'temporaria'}
 if(dados.modo!=='profissional'||dados.administrador!==true||!dados.autor){
  contaAtual=undefined
  return {estado:'restrita'}
 }
 contaAtual=typeof dados.email==='string'?{autor:dados.autor,email:dados.email}:undefined
 return {estado:'ok',autor:dados.autor}
}
function renovarSessao(forcar=false):Promise<AcessoConsulta>{
 if(renovacao)return renovacao
 if(!forcar&&ultima&&Date.now()<validaAte)return Promise.resolve(ultima)
 // Serializar também entre abas. O segundo leitor já recebe os cookies atualizados.
 const tarefa=async()=>{
  let acesso=await validar().catch(():AcessoConsulta=>({estado:'temporaria'}))
  if(acesso.estado==='expirada'||acesso.estado==='temporaria'){
   const primeira=acesso.estado,motivo=acesso.motivo
   await new Promise(resolve=>setTimeout(resolve,1200))
   acesso=await validar(primeira==='expirada').catch(():AcessoConsulta=>({estado:'temporaria'}))
   if(motivo&&acesso.estado==='expirada')acesso.motivo=motivo
   if(primeira==='temporaria'&&acesso.estado==='expirada')return {estado:'temporaria'} as AcessoConsulta
  }
  return acesso
 }
 renovacao=comRenovacaoExclusiva(tarefa)
  .catch(():AcessoConsulta=>({estado:'temporaria'}))
  .then(r=>{ultima=r;validaAte=Date.now()+(r.estado==='ok'?90000:8000);return r})
  .finally(()=>{renovacao=undefined})
 return renovacao
}
let aba=''
const filaLaboratorio={atual:Promise.resolve()}
type EnvioDgs=()=>Promise<Response>
type PedidoDgs={culturas:boolean;signal:AbortSignal;concluidos:()=>string[];enviar:(signal:AbortSignal,culturas:string[])=>Promise<Response>;executar:(enviar?:EnvioDgs)=>Promise<void>}
const aguardandoDgs=new Map<string,PedidoDgs>()
// Somente pedidos simultâneos da mesma internação compartilham a sessão.
// Cada leitor consome seu canal e pode ser interrompido independentemente.
function agendarDgs(chave:string,pedido:PedidoDgs){
 const anterior=aguardandoDgs.get(chave)
 const enfileirar=(fn:()=>Promise<void>)=>{
  filaLaboratorio.atual=filaLaboratorio.atual.then(fn,fn).catch(()=>{})
 }
 if(!anterior||anterior.signal.aborted||anterior.culturas===pedido.culturas){
  aguardandoDgs.set(chave,pedido)
  window.setTimeout(()=>{
   if(aguardandoDgs.get(chave)!==pedido)return
   aguardandoDgs.delete(chave)
   enfileirar(()=>pedido.executar())
  },160)
  return
 }
 aguardandoDgs.delete(chave)
 const [lab,cult]=pedido.culturas?[anterior,pedido]:[pedido,anterior]
 enfileirar(async()=>{
  if(lab.signal.aborted)return cult.executar()
  if(cult.signal.aborted)return lab.executar()
  const ctrl=new AbortController()
  const parar=()=>{if(lab.signal.aborted&&cult.signal.aborted)ctrl.abort()}
  for(const p of [lab,cult])p.signal.addEventListener('abort',parar,{once:true})
  const respostas=new Map<number,Promise<[Response,Response]>>()
  const canal=(i:0|1)=>{
   let n=0
   return async()=>{
    const numero=n++
    let par=respostas.get(numero)
    if(!par){
     par=lab.enviar(ctrl.signal,cult.concluidos()).then((r):[Response,Response]=>[r,r.clone()])
     respostas.set(numero,par)
    }
    return (await par)[i]
   }
  }
  try{await Promise.all([lab.executar(canal(0)),cult.executar(canal(1))])}
  finally{
   for(const p of [lab,cult])p.signal.removeEventListener('abort',parar)
   ctrl.abort()
  }
 })
}
const pendenciasLogin=new Set<()=>void>()
function expirada(motivo?:string){
 if(motivo==='semCookie')return 'O navegador não enviou o login do eClinic.'
 if(motivo==='semRenovacao')return 'O acesso venceu e o navegador não enviou a credencial de renovação.'
 if(motivo==='refresh_token_already_used')return 'O navegador enviou uma credencial de renovação já utilizada.'
 if(motivo==='refresh_token_not_found')return 'A credencial de renovação do eClinic não é mais válida.'
 if(motivo==='session_expired'||motivo==='session_not_found')return 'A sessão do eClinic foi encerrada.'
 return 'O eClinic não pôde confirmar o acesso desta conta.'
}
export function retomarConsultas(){
 validaAte=0
 ultima=undefined
 for(const retomar of [...pendenciasLogin])retomar()
}
let verificandoLogin=false
async function verificarNovoLogin(){
 if(verificandoLogin||!pendenciasLogin.size||document.hidden||!navigator.onLine)return
 verificandoLogin=true
 try{
  const acesso=await comRenovacaoExclusiva(()=>validar(true))
  if(acesso.estado==='ok')retomarConsultas()
 }catch{/* Manter as edições e aguardar a conexão. */}
 finally{verificandoLogin=false}
}
// Só a preferência é local. O servidor continua escolhendo a conta pelo CNES.
const alterou='p6:consulta-automatica'
function observarPreferencia(fn:()=>void){
 window.addEventListener(alterou,fn);window.addEventListener('storage',fn)
 return ()=>{window.removeEventListener(alterou,fn);window.removeEventListener('storage',fn)}
}
function opcao(chave:string){
 try{return localStorage.getItem(chave)!=='0'}catch{return true}
}
let leitores=0,manutencao:number|undefined
function manterSessao(){
 if(++leitores===1)manutencao=window.setInterval(()=>{
  if(document.hidden||!navigator.onLine)return
  if(pendenciasLogin.size)void verificarNovoLogin()
  else if(leitores>0)void renovarSessao()
 },60000)
 return ()=>{if(--leitores===0){window.clearInterval(manutencao);validaAte=0;ultima=undefined}}
}
// Após o login, só reabrir pedidos desta aba, mesmos leito, internação e unidade.
// Os resultados ficam apenas em memória. Nenhum nome ou laudo vai para o storage.
async function referencia(chave:string){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(chave))
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
function lerPendente(slot:string):{hash:string;autor:string;ate:number}|undefined{
 try{
  const valor=JSON.parse(sessionStorage.getItem(slot)||'null')
  if(valor?.ate>Date.now()&&typeof valor.hash==='string')return valor
  if(valor)sessionStorage.removeItem(slot)
 }catch{}
}
function aguardar<T>(tarefa:Promise<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  const cortar=()=>reject(new Error('interrompida'))
  if(signal.aborted){cortar();return}
  signal.addEventListener('abort',cortar,{once:true})
  tarefa.then(resolve,reject).finally(()=>signal.removeEventListener('abort',cortar))
 })
}
export function criarConsulta<T extends {id:string;estado?:string;leitura?:string}>(url:string,interpretar:(r:any)=>Resposta<T>){
 const ativos=new Map<string,Estado<T>>()
 const memoria=new Map<string,{autor:string;dados:Resposta<T>;ate:number}>()
 const lab=url.includes('lab-diagnogest')
 const culturas=url.includes('culturas=1')
 const fila=lab?filaLaboratorio:{atual:Promise.resolve()}
 const preferencia=(cnes:string)=>'p6:consultar-ao-abrir:'+(lab?'lab:':'imagem:')+cnes
 function iniciar(chave:string,setor:string,numero:number,cnes:string,identidade:string,slot:string,hash:string,aberto:boolean){
  let atual=true,pendente=false,esperandoLogin=false,retomarAoVoltar=false,tentativas=0,renovacoes=0
  let retomada:number|undefined,controle:AbortController|undefined
  let convencional=false,recuperando=false,aguardandoCookieCultura=false
  const automatico=()=>aberto&&opcao(preferencia(cnes))
  // Duas tentativas rápidas. Depois, aguardar fora da fila entre consultas.
  const intervalos=[2200,6500,30000,60000,120000]
  const concluidos=new Set<string>()
  const parar=culturas?()=>{}:manterSessao()
  const salvo=memoria.get(chave)
  const anterior=lerPendente(slot)
  const restaurar=anterior?.hash===hash
  let autor=restaurar?anterior.autor:salvo?.autor||''
  let conferidos:T[]=[],original:string|undefined
  const estado:Estado<T>={ouvintes:new Set(),consultar,cancelar}
  ativos.set(chave,estado)
  function marcarLogin(esperar:boolean){
   esperandoLogin=esperar
   if(esperar)pendenciasLogin.add(aposLogin)
   else pendenciasLogin.delete(aposLogin)
   try{
    if(esperar)sessionStorage.setItem(slot,JSON.stringify({hash,autor,ate:Date.now()+3600000}))
    else if(lerPendente(slot)?.hash===hash)sessionStorage.removeItem(slot)
   }catch{}
  }
  function guardar(dados:Resposta<T>){
   if(esperandoLogin)return
   for(const [k,v] of memoria)if(v.ate<=Date.now()||autor&&v.autor&&v.autor!==autor)memoria.delete(k)
   memoria.set(chave,{autor,dados,ate:Date.now()+3600000})
  }
  function limpar(){concluidos.clear();memoria.delete(chave);conferidos=[];original=undefined;autor=''}
  function exibir(r:Resposta<T>){
   if(!atual)return
   estado.dados=r
   estado.ouvintes.forEach(f=>f())
  }
  function falha(aviso:string,repetir:boolean){
   if(!atual)return
   recuperando=repetir
   const atraso=intervalos[Math.min(tentativas,intervalos.length-1)]
   const rapida=tentativas<2
   const programada=repetir&&(rapida||automatico())
   if(programada){
    tentativas++
    window.clearTimeout(retomada)
    retomada=window.setTimeout(()=>{
     retomada=undefined
     if(!atual||!recuperando||!rapida&&!automatico())return
     if(document.hidden||!navigator.onLine){retomarAoVoltar=true;return}
     consultar(true)
    },atraso)
   }
   const proxima=!programada?'':rapida?'Retomando automaticamente…':atraso<60000?'Nova consulta automática em 30 segundos.':
    atraso===60000?'Nova consulta automática em 1 minuto.':'Nova consulta automática em 2 minutos.'
   const dados={itens:esperandoLogin?[]:conferidos,leitura:esperandoLogin?undefined:original,incompleta:true,aviso:[aviso,proxima,conferidos.length&&!esperandoLogin?'Resultados conferidos preservados.':''].filter(Boolean).join(' ')}
   guardar(dados);exibir(dados)
  }
  function aposLogin(){
   if(!atual||!esperandoLogin||pendente||document.hidden||!navigator.onLine)return
   window.clearTimeout(retomada);retomada=undefined
   consultar(true)
  }
  async function autorizar(forcar=false,signal?:AbortSignal,validado?:AcessoConsulta,comCulturas=culturas){
   // Uma credencial já usada não deve ser reenviada. Aguardar fora da fila
   // e conferir apenas se o navegador já recebeu o acesso atualizado.
   const acesso=validado||(aguardandoCookieCultura?
    await comRenovacaoExclusiva(()=>validar(true)).catch(():AcessoConsulta=>({estado:'temporaria'})):
    await renovarSessao(forcar))
   if(!atual||signal?.aborted)return false
   if(acesso.estado==='temporaria'){falha('Não foi possível conferir a sessão do eClinic agora.',true);return false}
   if(acesso.estado==='expirada'){
    marcarLogin(true)
    if(comCulturas&&acesso.motivo==='refresh_token_already_used')aguardandoCookieCultura=true
    if(!aguardandoCookieCultura&&['session_expired','session_not_found','refresh_token_not_found','refresh_token_already_used'].includes(acesso.motivo||''))renovacoes=2
    if(renovacoes<2){
     const espera=[2000,5000][renovacoes++]
     exibir({itens:[],ocupado:true,aviso:'Renovando a sessão do eClinic…'})
     retomada=window.setTimeout(aposLogin,espera)
    }else{
     exibir({itens:[],incompleta:true,login:true,aviso:aguardandoCookieCultura?'O eClinic não confirmou a sessão. Entre novamente para retomar as culturas.':expirada(acesso.motivo)})
     // Aguardar a sessão sem ocupar a fila de exames.
     retomada=window.setTimeout(verificarNovoLogin,15000)
    }
    return false
   }
   if(acesso.estado!=='ok'||!acesso.autor||autor&&autor!==acesso.autor){
    marcarLogin(false);limpar()
    exibir({itens:[],aviso:acesso.estado==='ok'?'Conta alterada. Confira o leito.':acesso.motivo==='perfil'?'O cadastro profissional precisa ser confirmado no eClinic.':''})
    return false
   }
   autor=acesso.autor
   aguardandoCookieCultura=false
   renovacoes=0
   marcarLogin(false)
   return true
  }
  function consultar(automatica=false){
   if(!atual||pendente)return
   recuperando=false
   if(!automatica){tentativas=0;renovacoes=0;concluidos.clear();convencional=false}
   window.clearTimeout(retomada);retomada=undefined
   if(estaOculto()){retomarAoVoltar=true;return}
   retomarAoVoltar=false
   if(!navigator.onLine){retomarAoVoltar=true;falha(avisoFalha(url,0,'offline')+' A consulta será retomada quando a conexão voltar.',false);return}
   pendente=true
   const ctrl=new AbortController()
   controle=ctrl
   exibir({itens:esperandoLogin?[]:conferidos,leitura:esperandoLogin?undefined:original,aviso:'Aguardando consulta…',ocupado:true})
   let fase='sessao'
   const inicioLote=concluidos.size
   const anteriores=()=>automatica?[...concluidos].slice(0,72):[]
   const enviar=(signal:AbortSignal,culturasConcluidas?:string[])=>fetch(rotaSetor(culturasConcluidas?'/api/lab-diagnogest?comCulturas=1':url,setor),{
    method:'POST',headers:{'Content-Type':'application/json',Accept:lab&&!convencional?'application/x-ndjson':'application/json'},
    cache:'no-store',credentials:'same-origin',signal,
    body:JSON.stringify({numero,cnes,identidade,aba:aba||=crypto.randomUUID(),concluidos:lab?anteriores():anteriores().slice(0,48),culturasConcluidas})
   })
   async function executar(compartilhado?:EnvioDgs){
    const canalCultura=!!compartilhado&&culturas
    const separar=(dados:any)=>canalCultura&&dados?.blocos&&!dados.erro?
     dados.culturasDaFicha||{blocos:[],estado:'conferir',historicoParcial:true,retomar:true,falhas:['retornoProcedimento']}:dados
    // Renovar uma vez antes dos POSTs simultâneos após inatividade.
    // Uma indisponibilidade do GET não impede a validação no próprio POST.
    const sessaoDoAplicativo=culturas||!!compartilhado
    if(sessaoDoAplicativo){
     // A mesma autenticação das outras ações do app acompanha o POST.
     marcarLogin(false)
    }else if(esperandoLogin){
     if(!await autorizar(true,ctrl.signal))return
    }else if(renovacao||Date.now()>=validaAte){
     const acesso=await renovarSessao()
     if(!atual||ctrl.signal.aborted||controle!==ctrl)return
     // O GET pode ter chegado antes da atualização dos cookies em outra aba.
     // O POST da consulta valida os cookies atuais, autor, unidade e leito.
     if(acesso.estado==='restrita'){
      await autorizar(false,ctrl.signal,acesso)
      return
     }
     if(acesso.estado==='ok'&&autor&&acesso.autor!==autor){
      limpar();exibir({itens:[],aviso:'Conta alterada. Confira o leito.'});return
     }
     if(acesso.estado==='ok'&&acesso.autor)autor=acesso.autor
    }
    if(!atual||ctrl.signal.aborted||controle!==ctrl)return
    if(!autor)autor=profissionalDaSessao()?.perfil?.id||''
    const validada=ultima?.estado==='ok'&&ultima.autor===autor
    exibir({itens:validada?conferidos:[],leitura:validada?original:undefined,aviso:url.includes('culturas=1')?'Buscando culturas no laboratório…':'Consultando exames…',ocupado:true})
    const buscar=async()=>{
     fase='envio'
     const res=await (compartilhado?compartilhado():enviar(ctrl.signal))
     fase='recebimento'
     const responsavel=res.headers.get('x-eclinic-autor')
     if(!atual||ctrl.signal.aborted||controle!==ctrl)throw Error('interrompida')
     if(res.ok&&responsavel){
      if(autor&&autor!==responsavel)return {res:{status:403,ok:false},r:{erro:'acesso'}}
      autor=responsavel
      ultima={estado:'ok',autor:responsavel}
      validaAte=Date.now()+90000
     }
     if(lab&&res.ok&&res.body&&res.headers.get('content-type')?.includes('application/x-ndjson')){
      const leitor=res.body.getReader(),decoder=new TextDecoder()
      let buffer=''
      try{
       while(!ctrl.signal.aborted&&atual){
        const {value,done}=await leitor.read()
        if(done)break
        buffer+=decoder.decode(value,{stream:true})
        const linhas=buffer.split('\n')
        buffer=linhas.pop()||''
        for(const linha of linhas){
         if(!linha.trim())continue
         const pacote=JSON.parse(linha)
         if(canalCultura&&pacote.fimCulturas)return {res:{status:200,ok:true},r:pacote.fimCulturas}
         if(pacote.status&&pacote.dados)return {res:{status:Number(pacote.status),ok:pacote.status===200},r:separar(pacote.dados)}
         if(canalCultura&&pacote.parcial){
          if(!pacote.amostras?.length)continue
          pacote.blocos=pacote.amostras
          pacote.andamentos=[]
          pacote.concluidos=pacote.culturasConcluidas||[]
         }
         if(pacote.parcial&&Array.isArray(pacote.blocos)&&atual&&controle===ctrl&&!ctrl.signal.aborted){
          for(const id of pacote.concluidos||[])concluidos.add(id)
          const itens=new Map(conferidos.map(item=>[item.id,item]))
          for(const b of [...pacote.blocos,...(pacote.andamentos||[])])if(b?.id)itens.set(b.id,b)
          conferidos=[...itens.values()]
          exibir({itens:conferidos,leitura:original,ocupado:true,aviso:'Resultados conferidos. Consultando os outros pedidos…'})
         }
        }
       }
       throw Error('interrompida')
      }finally{leitor.releaseLock()}
     }
     const r=await res.json().catch(()=>null)
     return {res,r:separar(r)}
    }
    let {res,r}=await buscar()
    if(ctrl.signal.aborted||!atual)return
    if(res.status===401){
     validaAte=0
     if(!sessaoDoAplicativo&&!await autorizar(true,ctrl.signal))return
     if(sessaoDoAplicativo)await new Promise(resolve=>window.setTimeout(resolve,400))
     if(ctrl.signal.aborted||!atual)return
     const nova=await buscar()
     res=nova.res;r=nova.r
    }
    if(!atual||ctrl.signal.aborted||controle!==ctrl)return
    if(res.status===401){
     validaAte=0
     if(sessaoDoAplicativo){
      falha('A sessão atual do aplicativo não foi aceita pelo servidor.',true)
      return
     }
     const servico=lab?'DGS':'Mobilemed'
     const motivo=r?.erro!=='sessao'?'A recusa ocorreu antes da validação de sessão dos exames.':
      r.motivo==='semCookie'?'A chamada dos exames chegou sem os cookies do eClinic.':
      r.motivo==='semRenovacao'?'A chamada dos exames chegou sem a credencial de renovação.':
      'A sessão enviada aos exames não pôde ser renovada.'
     falha(servico+' · '+motivo+' (401)',true)
     return
    }
    if(res.status===403||res.status===409||r?.erro==='leito'){
     limpar()
     exibir({itens:[],aviso:res.status===403&&r?.erro==='acesso'?'':avisoFalha(url,res.status,r?.erro)})
     return
    }
    if(!res.ok||r?.erro||r?.error){
     const codigo=String(r?.codigo||'')
     const temporaria=['ocupado','tempo','servico','banco','rede'].includes(r?.erro)||(!r?.erro&&[408,429,500,502,503,504].includes(res.status))||
       r?.erro==='portal'&&(/-(?:tempo|expirou|interrompida|rede|navegacao|encerrada|dns|fechado|recusada|semretorno|painel)$/.test(codigo)||/^http(?:408|50[0234])-/.test(codigo))
     if(/-(?:unidade|divergente|ambiguo|origem|conta|recusado|verificacao)$/.test(codigo))limpar()
     const aviso=codigo.startsWith('lista-')&&temporaria?'A lista de exames não carregou.':avisoFalha(url,res.status,r?.erro,r?.codigo)
     falha(r?.erro==='portal'&&temporaria&&!codigo.startsWith('lista-')?'Portal indisponível. '+aviso:aviso,temporaria)
     return
    }
    if(!Array.isArray(lab?r?.blocos:r?.estudos)){falha(avisoFalha(url,0,'formato'),true);return}
    fase='leitura'
    const leitura=interpretar(r)
    for(const id of r.concluidos||[])concluidos.add(id)
    const parcial=!!(r.historicoParcial||r.parcial||r.incompletos||r.falhas?.length||r.estado==='conferir')
    if((r.validouUnidade===false&&!r.listaIncompleta)||r.homonimo||['duplicado','nomeCadastro','nascimentoCadastro'].includes(r.estado)){
     limpar();exibir({...leitura,itens:[],leitura:undefined});return
    }
    if(parcial||r.retomados||automatica&&conferidos.length&&leitura.itens.length){
     const conjunto=new Map(leitura.itens.map(x=>[x.id,x]))
     for(const item of conferidos){
      if(item.id.startsWith('dg-s-')&&r.andamentos?.length!==undefined)continue
      const novo=conjunto.get(item.id)
      if(!novo||item.leitura&&!novo.leitura||item.estado==='liberado'&&novo.estado!=='liberado'||item.estado==='Resultado disponível'&&novo.estado!=='Resultado disponível')conjunto.set(item.id,item)
     }
     leitura.itens=[...conjunto.values()]
     leitura.leitura=leitura.leitura||original
    }
    conferidos=leitura.itens;original=leitura.leitura
    if(culturas&&r.retomados)leitura.aviso=interpretar({...r,blocos:conferidos}).aviso
    if(culturas&&r.continuarCulturas&&concluidos.size>inicioLote&&concluidos.size<=72&&!r.falhas?.length){
     const dados={...leitura,incompleta:true,ocupado:true,aviso:'Consultando as demais culturas…'}
     guardar(dados);exibir(dados)
     retomada=window.setTimeout(()=>{
      retomada=undefined
      if(atual&&controle===ctrl&&!esperandoLogin)consultar(true)
     },0)
     return
    }
    if(parcial){
     leitura.incompleta=true
     if(r.retomar===true||lab&&r.andamentos?.some((a:{situacaoPortal:string})=>a.situacaoPortal==='incompleto')&&!r.falhas?.some((k:string)=>['nome','nascimento','cabecalho','bloqueado'].includes(k))){
      falha(leitura.aviso||'Ainda há pedidos em consulta.',true);return
     }
     if(!leitura.aviso.includes('Consulta parcial'))leitura.aviso=(conferidos.length?'Consulta parcial. ':'Consulta incompleta. ')+leitura.aviso
    }
    tentativas=0;recuperando=false
    // Uma resposta sem resultados ou ainda pendente pede uma busca nova,
    // sem reutilizar os marcadores de pedidos de uma leitura interrompida.
    const aguarda=r.estado==='pendente'||r.estado==='sem-exames'||r.pendentes>0||
     r.andamentos?.some((a:{situacaoPortal:string})=>a.situacaoPortal==='pendente')||
     leitura.itens.some(item=>item.estado==='Pendente'||item.estado==='pendente')||!lab&&!leitura.itens.length
    if(!parcial&&aguarda&&automatico()){
     retomada=window.setTimeout(()=>{
      retomada=undefined
      if(atual&&automatico()&&!esperandoLogin)consultar()
     },300000)
    }
    guardar(leitura);exibir(leitura)
   }
   const processar=async(compartilhado?:EnvioDgs)=>{
    if(!atual)return
    if(ctrl.signal.aborted){
     pendente=false
     if(retomarAoVoltar&&navigator.onLine)consultar(true)
     else falha(avisoFalha(url,0,'offline')+' Retomada automática ao reconectar.',false)
     return
    }
    const limite=window.setTimeout(()=>ctrl.abort(),105000)
    try{await aguardar(executar(compartilhado),ctrl.signal)}
    catch(erro){
     if(!atual||controle!==ctrl)return
     const motivo=!navigator.onLine?'offline':ctrl.signal.aborted?'tempo':fase==='envio'?'rede':
      fase==='sessao'?'servico':fase==='leitura'||erro instanceof SyntaxError?'formato':'interrompida'
     if(lab&&motivo==='formato')convencional=true
     if(motivo==='offline')retomarAoVoltar=true
     falha(avisoFalha(url,0,motivo)+(motivo==='offline'?' Retomada automática ao reconectar.':''),motivo!=='offline'&&(lab||motivo!=='formato'))
    }
    finally{window.clearTimeout(limite);pendente=false;ctrl.abort()}
   }
   if(lab)agendarDgs(JSON.stringify([chave,autor,esperandoLogin,convencional]),{
    culturas,signal:ctrl.signal,concluidos:anteriores,enviar,executar:processar
   })
   else fila.atual=fila.atual.then(()=>processar(),()=>processar()).catch(()=>{})
  }
  const reabrir=()=>{
   if(!atual||document.hidden||!navigator.onLine||pendente)return
   if(esperandoLogin&&estado.dados?.login){void verificarNovoLogin();return}
   if(esperandoLogin||retomarAoVoltar||recuperando&&automatico()){
    validaAte=0
    consultar(true)
   }else if(automatico()&&retomada===undefined)consultar()
  }
  const desconectou=()=>{
   if(!atual||!pendente&&!recuperando)return
   retomarAoVoltar=true
   window.clearTimeout(retomada);retomada=undefined
   controle?.abort()
  }
  const inicio=window.setTimeout(async()=>{
   if(!atual)return
   if(restaurar){marcarLogin(true);consultar(true);return}
   if(!aberto||!opcao(preferencia(cnes)))return
   if(salvo&&salvo.ate>Date.now()&&salvo.autor&&salvo.autor===profissionalDaSessao()?.perfil?.id){
    conferidos=salvo.dados.itens;original=salvo.dados.leitura
   }
   consultar()
  },restaurar?0:lab?450:300)
  const hora=window.setInterval(()=>{
   if(automatico()&&!document.hidden&&!esperandoLogin&&retomada===undefined)consultar()
  },3600000)
  window.addEventListener('offline',desconectou)
  window.addEventListener('online',reabrir)
  window.addEventListener('pageshow',reabrir)
  document.addEventListener('visibilitychange',reabrir)
  function cancelar(){
   if(!atual)return
   atual=false
   parar()
   if(!esperandoLogin&&conferidos.length&&(pendente||retomada!==undefined||retomarAoVoltar)){
    guardar({itens:conferidos,leitura:original,aviso:'Consulta interrompida ao trocar de leito.',incompleta:true})
   }
   pendenciasLogin.delete(aposLogin)
   controle?.abort()
   window.clearInterval(hora);window.clearTimeout(inicio);window.clearTimeout(retomada)
   window.removeEventListener('offline',desconectou)
   window.removeEventListener('online',reabrir)
   window.removeEventListener('pageshow',reabrir)
   document.removeEventListener('visibilitychange',reabrir)
   ativos.delete(chave)
  }
  return estado
 }
 return function useConsulta({s,setor,numero,hospital}:LeitoPortal){
  const cnes=unidadePlantao(hospital||''),identidade=identidadePortal(s)
  const chave=JSON.stringify([setor,numero,cnes,identidade])
  const [resposta,definir]=useState<{chave:string;dados?:Resposta<T>}>()
  const pronto=pacienteValido(s)
  const aberto=useContext(ConsultaAtiva)
  useEffect(()=>{
   if(!pronto||!cnes||!setor||!numero)return
   const slot='p6:retomar:'+url+':'+setor+':'+cnes+':'+numero
   const pedido=lerPendente(slot)
   if(!aberto&&!pedido)return
   let vivo=true,estado:Estado<T>|undefined
   const ouvir=()=>{if(vivo)definir({chave,dados:estado?.dados})}
   void referencia(chave).then(hash=>{
    if(!vivo||!aberto&&pedido?.hash!==hash)return
    estado=ativos.get(chave)||iniciar(chave,setor,numero,cnes,identidade,slot,hash,aberto)
    estado.ouvintes.add(ouvir);ouvir()
   }).catch(()=>{if(vivo)definir({chave,dados:{itens:[],aviso:'Não foi possível validar o leito para a consulta.'}})})
   return ()=>{
    vivo=false
    estado?.ouvintes.delete(ouvir)
    if(estado&&!estado.ouvintes.size)estado.cancelar()
   }
  },[chave,pronto,cnes,setor,numero,identidade,aberto])
  const dados=resposta?.chave===chave?resposta.dados:undefined
  const chaveOpcao=preferencia(cnes||'')
  const automatico=useSyncExternalStore(observarPreferencia,()=>opcao(chaveOpcao),()=>true)
  const alterarAutomatico=(ligar:boolean)=>{
   try{localStorage.setItem(chaveOpcao,ligar?'1':'0')}catch{return}
   window.dispatchEvent(new Event(alterou))
   if(ligar)ativos.get(chave)?.consultar()
  }
  const podeConsultar=!!profissionalDaSessao()?.administrador||!!(dados?.itens.length||dados?.aviso&&ultima?.estado==='ok')

  return {chave,cnes,pronto,identidade,automatico,alterarAutomatico,podeConsultar,leitura:dados?.leitura,itens:dados?.itens||[],ocupado:dados?.ocupado,incompleta:dados?.incompleta,login:dados?.login,
   atualizar:()=>ativos.get(chave)?.consultar(),aviso:pronto?dados?.aviso:'Informe o nome completo e a data de nascimento para conferir a identidade.'}
 }
}
