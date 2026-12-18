import {useEffect,useState} from 'react'
import {identidadePortal,pacienteValido,unidadePlantao} from '@/lib/portal-imagem'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'

export type LeitoPortal=Pick<SectionProps,'s'|'numero'|'setor'|'hospital'>
type Resposta<T>={leitura?:string;itens:T[];aviso:string;ocupado?:boolean}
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
 portal:'O portal não concluiu a consulta.',rede:'A conexão com o eClinic falhou.',offline:'Sem internet.',
 formato:'O leitor não conseguiu interpretar a resposta do servidor.'
}
const http:Record<number,string>={
 401:'Consulta pausada. Sessão do eClinic indisponível.',403:'Acesso à consulta negado pelo eClinic.',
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
let renovacao:Promise<boolean>|undefined
let validaAte=0
function renovarSessao(forcar=false){
 if(!forcar&&Date.now()<validaAte)return Promise.resolve(true)
 if(!renovacao){
  renovacao=fetch('/api/auth',{credentials:'same-origin',cache:'no-store',headers:{'x-eclinic-consulta':'1'}})
   .then(async res=>{
    if(!res.ok)return false
    const dados=await res.json()
    const ok=dados?.ok===true&&dados.modo==='profissional'&&dados.administrador===true
    validaAte=ok?Date.now()+120000:0
    return ok
   }).catch(()=>false).finally(()=>{renovacao=undefined})
 }
 return renovacao
}
const filaLaboratorio={atual:Promise.resolve()}
export function criarConsulta<T>(url:string,interpretar:(r:any)=>Resposta<T>){
 // Apenas em memória e durante a visualização deste paciente.
 const ativos=new Map<string,Estado<T>>()
 const lab=url.includes('lab-diagnogest')
 const fila=lab?filaLaboratorio:{atual:Promise.resolve()}
 function iniciar(chave:string,setor:string,numero:number,cnes:string,identidade:string){
  let atual=true,pendente=false
  let conferidos:T[]=[]
  let retomada:number|undefined,jaRetomou=false,retomarAoVoltar=false
  const ctrl=new AbortController()
  const estado:Estado<T>={ouvintes:new Set(),consultar,cancelar}
  ativos.set(chave,estado)
  function exibir(r:Resposta<T>){
   if(!atual)return
   estado.dados=r
   estado.ouvintes.forEach(f=>f())
  }
  function consultar(){
   if(!atual||pendente)return
   if(document.hidden){retomarAoVoltar=true;return}
   retomarAoVoltar=false
   window.clearTimeout(retomada)
   if(!navigator.onLine){exibir({itens:[],aviso:avisoFalha(url,0,'offline')});return}
   pendente=true
   exibir({itens:[],aviso:'Aguardando consulta…',ocupado:true})
   fila.atual=fila.atual.then(async()=>{
    if(!atual)return
    try{
     if(!lab&&estaOculto()){retomarAoVoltar=true;exibir({itens:[],aviso:'Aguardando retorno ao eClinic.'});return}
     exibir({itens:[],aviso:url.includes('culturas=1')?'Buscando culturas no laboratório…':'Consultando exames…',ocupado:true})
     const buscar=async()=>{
      const res=await fetch(rotaSetor(url,setor),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:ctrl.signal,
       body:JSON.stringify({numero,cnes,identidade})})
      const r=await res.json().catch(()=>null)
      return {res,r}
     }
     // Antecipar a renovação no início da fila, antes das consultas longas.
     await renovarSessao()
     if(!atual)return
     let {res,r}=await buscar()
     if(res.status===401){
      validaAte=0
      await new Promise(resolve=>setTimeout(resolve,1200))
      if(!atual)return
     }
     if(res.status===401&&await renovarSessao(true)){
      if(!atual)return
      if(!lab&&estaOculto()){retomarAoVoltar=true;exibir({itens:[],aviso:'Aguardando retorno ao eClinic.'});return}
      const retomada=await buscar()
      res=retomada.res
      r=retomada.r
     }
     // Recuperar uma fila ocupada ou indisponibilidade do eClinic antes de entrar
     // no portal. Nunca repetir quando o portal recusou a autenticação.
     if(r?.erro==='ocupado'||(!r?.erro&&(res.status===503||res.status===504))){
      await new Promise(resolve=>setTimeout(resolve,r?.erro==='ocupado'?5000:1800))
      if(!atual)return
      if(!lab&&estaOculto()){retomarAoVoltar=true;exibir({itens:[],aviso:'Aguardando retorno ao eClinic.'});return}
      const nova=await buscar()
      res=nova.res
      r=nova.r
     }
     if(res.status===403&&r?.erro==='acesso'){exibir({itens:[],aviso:''});return}
     if(res.status===401&&!jaRetomou){
      jaRetomou=true
      retomarAoVoltar=true
      exibir({itens:[],aviso:'Sessão do eClinic indisponível. Nova tentativa automática em 30 segundos.'})
      retomada=window.setTimeout(consultar,30000)
      return
     }
     if(res.status!==401){
      jaRetomou=false
      window.clearTimeout(retomada)
     }
     if(!res.ok||r?.erro||r?.error){
      exibir({itens:[],aviso:avisoFalha(url,res.status,r?.erro,r?.codigo)})
      return
     }
     if(!Array.isArray(url.includes('imagem-mobilemed')?r?.estudos:r?.blocos)){
      exibir({itens:[],aviso:avisoFalha(url,res.status,'formato')})
      return
     }
     const leitura=interpretar(r)
     if(lab&&leitura.itens.length)conferidos=leitura.itens
     if(lab&&conferidos.length&&!leitura.itens.length&&['nomeCadastro','nome','cabecalho'].includes(r.estado)){
      exibir({...leitura,itens:conferidos,aviso:leitura.aviso+' Exibindo a última consulta conferida deste leito.'})
     }else exibir(leitura)
    }catch{exibir({itens:[],aviso:avisoFalha(url,0,'rede')})}
    finally{pendente=false}
   })
  }
  const reabrir=()=>{if(document.visibilityState==='visible'&&(retomarAoVoltar||!estado.dados||estado.dados.aviso.includes('-401)')))consultar()}
  const inicio=setTimeout(consultar,url.includes('culturas=1')?2300:lab?1700:850)
  const hora=setInterval(consultar,3600000)
  window.addEventListener('online',consultar)
  window.addEventListener('pageshow',reabrir)
  document.addEventListener('visibilitychange',reabrir)
  function cancelar(){
   atual=false
   ctrl.abort()
   clearTimeout(inicio)
   window.clearTimeout(retomada)
   clearInterval(hora)
   window.removeEventListener('online',consultar)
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
  useEffect(()=>{
   if(!pronto||!cnes||!setor||!numero)return
   const estado=ativos.get(chave)||iniciar(chave,setor,numero,cnes,identidade)
   const ouvir=()=>definir({chave,dados:estado.dados})
   estado.ouvintes.add(ouvir)
   ouvir()
   return ()=>{
    estado.ouvintes.delete(ouvir)
    // Uma remontagem imediata do mesmo leito reutiliza a consulta em curso.
    if(!estado.ouvintes.size)queueMicrotask(()=>{if(!estado.ouvintes.size&&ativos.get(chave)===estado)estado.cancelar()})
   }
  },[chave,pronto,cnes,setor,numero,identidade])
  const dados=resposta?.chave===chave?resposta.dados:undefined
  return {chave,cnes,pronto,identidade,leitura:dados?.leitura,itens:dados?.itens||[],ocupado:dados?.ocupado,
   atualizar:()=>ativos.get(chave)?.consultar(),aviso:pronto?dados?.aviso:'Informe o nome completo e a data de nascimento para conferir a identidade.'}
 }
}
