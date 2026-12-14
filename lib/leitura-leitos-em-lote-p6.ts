'use client'

// Uma consulta por setor atende todos os leitos; gravações usam leitura própria.
type LinhaLeito = {numero:number;dados:any;versao:number;geracao?:number;saved_at?:number|null;updated_at?:string|null}
type Lote = {leitos:LinhaLeito[];geracao:number}
type Consulta = {em:number;pendente:boolean;pedido:Promise<Lote>}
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
  u.searchParams.set('todos','1')
  return u.pathname+u.search
}

export function invalidarLeitosEmLoteP6(){lotes.clear()}

export async function lerLeitoEmLoteP6(url:string,numero:number){
  observar()
  const chave=urlLote(url)
  let lote=lotes.get(chave)
  if(!lote||!lote.pendente&&Date.now()-lote.em>2000){
    const pedido=fetch(chave,{cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error('Falha ao consultar o banco ('+r.status+')')
      const d=await r.json()
      if(!Array.isArray(d.leitos)||!Number.isSafeInteger(d.geracao))throw Error('Resposta incompleta ao sincronizar os leitos')
      return d as Lote
    })
    lote={em:Date.now(),pendente:true,pedido}
    lotes.set(chave,lote)
    const atual=lote
    void pedido.then(()=>{
      atual.pendente=false
      atual.em=Date.now()
    },()=>{
      if(lotes.get(chave)===atual)lotes.delete(chave)
    })
  }
  const d=await lote.pedido,row=d.leitos.find(r=>r.numero===numero)
  return row
    ? {...row,dados:row.dados&&Object.keys(row.dados).length?row.dados:null,geracao:row.geracao??d.geracao}
    : {numero,dados:null,versao:0,geracao:d.geracao}
}
