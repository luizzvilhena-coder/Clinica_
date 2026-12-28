/** Compara o conteúdo após a gravação em jsonb, que pode reordenar as chaves. */
export function mesmoConteudo(a:unknown,b:unknown):boolean {
  if(a===b)return true
  const ordenar=(valor:unknown):unknown=>{
    if(Array.isArray(valor))return valor.map(ordenar)
    if(valor&&typeof valor==='object')return Object.fromEntries(
      Object.entries(valor as Record<string,unknown>)
        .filter(([,item])=>item!==undefined)
        .sort(([esquerda],[direita])=>esquerda.localeCompare(direita))
        .map(([chave,item])=>[chave,ordenar(item)])
    )
    return valor
  }
  return JSON.stringify(ordenar(a))===JSON.stringify(ordenar(b))
}


/** Transport nonces may change during PUT; every clinical value must still match. */
export function mesmoConteudoClinico(a:unknown,b:unknown):boolean{
 const clinico=(v:unknown)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v as Record<string,unknown>).filter(([k])=>k!=='_edicaoCondutasP6')):v
 return mesmoConteudo(clinico(a),clinico(b))
}

/** Limita também a leitura do corpo quando a aba volta do segundo plano. */
export async function respostaLeitoComPrazoP6(solicitar:(signal:AbortSignal)=>Promise<Response>,prazo=12000){
 const controle=new AbortController()
 let timer:ReturnType<typeof setTimeout>|undefined
 const limite=new Promise<never>((_,recusar)=>{
  timer=setTimeout(()=>{
   recusar(Error('Sem confirmação do banco a tempo. Mantenha a aba aberta.'))
   controle.abort()
  },prazo)
 })
 const ler=async()=>{
  const r=await solicitar(controle.signal)
  const dados=r.ok?await r.json():await r.json().catch(()=>null)
  return {ok:r.ok,status:r.status,dados}
 }
 try{return await Promise.race([ler(),limite])}
 finally{clearTimeout(timer)}
}
