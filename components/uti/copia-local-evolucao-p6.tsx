'use client'
import {useEffect,useState} from 'react'

// Um retorno atrasado de outro editor não deve apagar a edição seguinte.
export function removerRascunhoConfirmadoP6(chave:string,texto:string) {
 try {
  if(localStorage.getItem(chave)===texto)localStorage.removeItem(chave)
 }catch{}
}

// O cache antigo não traz a versão do banco em que foi editado.
// Oferecer a cópia para consulta sem jamais enviá-la ao prontuário ao abrir.
export function CopiaLocalEvolucaoP6({chave,atual}:{chave:string;atual:string}){
 const [copia,setCopia]=useState<string|null>(null)
 const [aberto,setAberto]=useState(false)
 const resgate=chave+':resgate'
 useEffect(()=>{
  try{
   const pendente=localStorage.getItem(chave)
   const valor=pendente&&pendente!==atual?pendente:localStorage.getItem(resgate)
   if(!valor||valor===atual)return
   setCopia(valor)
   if(valor===pendente)localStorage.setItem(resgate,valor)
  }catch{}
 },[chave])
 if(!copia||copia===atual)return null
 return <aside className="shrink-0 rounded border border-amber-400 p-2 text-xs">
  <div className="flex items-center justify-between gap-2">
   <span>Há uma cópia diferente neste aparelho.</span>
   <button type="button" className="rounded border px-2 py-1 font-semibold" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>{aberto?'Fechar rascunho local':'Ver rascunho local'}</button>
  </div>
  {aberto&&<>
   <p className="my-1">Confira o texto e copie os trechos que quiser recuperar. Abrir esta cópia não altera a evolução.</p>
   <textarea readOnly aria-label="Rascunho local não enviado" className="w-full rounded border bg-background p-2 text-sm" rows={6} value={copia}/>
   <div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1" onClick={()=>{
    if(!window.confirm('Descartar apenas esta cópia local? A evolução no banco será mantida.'))return
    removerRascunhoConfirmadoP6(chave,copia)
    removerRascunhoConfirmadoP6(resgate,copia)
    setCopia(null)
   }} data-p6-acao="perigo">Descartar cópia local</button></div>
  </>}
 </aside>
}

type Versao={texto:string;data:string;salvoEm:string}
export function VersoesAnterioresP6({versoes}:{versoes?:Versao[]}){
 const [aberto,setAberto]=useState(false)
 const [escolhida,setEscolhida]=useState<Versao|null>(null)
 if(!Array.isArray(versoes)||!versoes.length)return null
 const titulo=(v:Versao)=>{
  const data=v.data.split('-').reverse().join('/')
  const em=new Date(v.salvoEm)
  return Number.isNaN(em.getTime())?data:data+' · salva em '+em.toLocaleString('pt-BR',{timeZone:'America/Belem'})
 }
 // Manter o texto selecionado durante uma atualização recebida de outro aparelho.
 const lista=escolhida&&!versoes.some(v=>v.salvoEm===escolhida.salvoEm&&v.texto===escolhida.texto)?[escolhida,...versoes]:versoes
 const indice=escolhida?lista.findIndex(v=>v.salvoEm===escolhida.salvoEm&&v.texto===escolhida.texto):0
 return <details className="shrink-0 text-xs" onToggle={e=>{
  const abrir=e.currentTarget.open
  setAberto(abrir)
  setEscolhida(abrir?versoes[0]:null)
 }}>
  <summary className="cursor-pointer font-semibold text-primary">Versões anteriores da evolução</summary>
  {aberto&&<div className="mt-1 grid gap-1">
   <select aria-label="Versão anterior da evolução" className="w-full min-w-0 rounded border bg-background p-1" value={indice} onChange={e=>setEscolhida(lista[Number(e.target.value)])}>
    {lista.map((v,i)=><option key={i} value={i}>{titulo(v)}</option>)}
   </select>
   <span>Copie os trechos que quiser recuperar. A evolução atual permanece intacta.</span>
   <textarea aria-label="Texto da versão anterior" readOnly rows={6} className="w-full rounded border bg-background p-2 text-sm" value={lista[indice].texto}/>
  </div>}
 </details>
}
