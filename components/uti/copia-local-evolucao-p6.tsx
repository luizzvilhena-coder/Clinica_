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
   <div className="flex justify-end"><button type="button" className="rounded border px-2 py-1" onClick={()=>{
    if(!window.confirm('Descartar apenas esta cópia local? A evolução no banco será mantida.'))return
    removerRascunhoConfirmadoP6(chave,copia)
    removerRascunhoConfirmadoP6(resgate,copia)
    setCopia(null)
   }}>Descartar cópia local</button></div>
  </>}
 </aside>
}
