'use client'

// Uma consulta por setor atende todos os leitos; gravações usam leitura própria.
type LinhaLeito = {numero:number;dados:any;versao:number;geracao?:number;saved_at?:number|null;updated_at?:string|null}
type Lote = {leitos:LinhaLeito[];geracao:number}
type Consulta = {em:number;pendente:boolean;retomada:boolean;bloqueada?:boolean;pedido:Promise<Lote>;cancelar:()=>void}
const limiteLeituraMs=12000
let ultimoInput=Number.NEGATIVE_INFINITY,instalado=false
const lotes=new Map<string,Consulta>()

function observar(){
  if(instalado||typeof document==='undefined')return
  instalado=true
  document.addEventListener('input',()=>{ultimoInput=Date.now()},true)
}

export function sincronizacaoEmPausaP6(){
  observar()
  return typeof document!=='undefined'&&(document.visibilityState==='hidden'||Date.now()-ultimoInput<1500)
}

function urlLote(url:string){
  const u=new URL(url,'https://local.invalid')
  u.searchParams.delete('numero')
  u.searchParams.delete('todos')
  u.searchParams.set('todos','1')
  return u.pathname+u.search
}

const observadores=new Set<(chave:string,aviso:string)=>void>()
export function observarLeituraLeitosP6(url:string,mostrar:(aviso:string)=>void){
  const chave=urlLote(url)
  const observar=(alvo:string,aviso:string)=>{if(alvo===chave)mostrar(aviso)}
  observadores.add(observar)
  return ()=>{observadores.delete(observar)}
}
function informar(chave:string,aviso:string){
  for(const receber of observadores)receber(chave,aviso)
}

export function invalidarLeitosEmLoteP6(){lotes.clear()}

// O prazo cobre a conexão e a leitura do corpo. Ao voltar do segundo plano
// o navegador pode manter uma consulta suspensa, até mesmo após abortar o fetch.
function iniciarConsulta(chave:string,retomada:boolean):Consulta{
  const controle=new AbortController()
  const interrupcao=new Promise<never>((_,rejeitar)=>{
    controle.signal.addEventListener('abort',()=>rejeitar(controle.signal.reason),{once:true})
  })
  const timer=setTimeout(()=>{
    controle.abort(new DOMException('Tempo esgotado ao consultar os leitos.','TimeoutError'))
  },limiteLeituraMs)
  const leitura=fetch(chave,{cache:'no-store',signal:controle.signal}).then(async r=>{
    if(!r.ok){
      const mensagem=r.status===401?'Sessão não reconhecida. Entre com a mesma conta em outra aba e mantenha esta aberta.'
        :r.status===403?'Acesso recusado. Confira a conta e o setor em outra aba.'
        :'Falha ao consultar o banco ('+r.status+')'
      throw Object.assign(Error(mensagem),{status:r.status})
    }
    const d=await r.json()
    if(!Array.isArray(d.leitos)||!Number.isSafeInteger(d.geracao))throw Error('Resposta incompleta ao sincronizar os leitos')
    return d as Lote
  })
  const pedido=Promise.race([leitura,interrupcao]).finally(()=>clearTimeout(timer))
  const atual:Consulta={em:Date.now(),pendente:true,retomada,pedido,cancelar:()=>controle.abort()}
  lotes.set(chave,atual)
  void pedido.then(()=>{
    atual.pendente=false
    atual.em=Date.now()
    if(lotes.get(chave)===atual)informar(chave,'')
  },erro=>{
    if(lotes.get(chave)!==atual)return
    atual.pendente=false
    atual.em=Date.now()
    // Uma sessão recusada vale para o setor inteiro. Evitar dez tentativas a cada ciclo.
    atual.bloqueada=erro?.status===401||erro?.status===403
    if(!atual.bloqueada)lotes.delete(chave)
    if(erro?.name!=='AbortError')informar(chave,atual.bloqueada?erro.message:'Falha na leitura dos leitos. A atualização será tentada novamente.')
  })
  return atual
}

export function consultarLeitosP6(url:string,retomada=false){
  observar()
  const chave=urlLote(url)
  const lote=lotes.get(chave)
  if(lote){
    const idade=Date.now()-lote.em
    // Todos os cards recebem os mesmos eventos de foco, rede e visibilidade.
    // Compartilhar a nova leitura do setor, sem reutilizar a anterior à retomada.
    if(lote.bloqueada&&!retomada&&idade<15000)return lote.pedido
    const compartilhar=retomada
      ? lote.retomada&&lote.pendente&&idade<1000
      : lote.pendente?idade<limiteLeituraMs:idade<=2000
    if(compartilhar)return lote.pedido
    if(lote.pendente)lote.cancelar()
  }
  return iniciarConsulta(chave,retomada).pedido
}

export async function lerLeitoEmLoteP6(url:string,numero:number,retomada=false){
  const d=await consultarLeitosP6(url,retomada),row=d.leitos.find(r=>r.numero===numero)
  return row
    ? {...row,dados:row.dados&&Object.keys(row.dados).length?row.dados:null,geracao:row.geracao??d.geracao}
    : {numero,dados:null,versao:0,geracao:d.geracao}
}
