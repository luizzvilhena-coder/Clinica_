'use client'
import {useState} from 'react'
import {createPortal} from 'react-dom'
import {copiarCondutasPorColunas,semHifensExportacaoP6} from '@/lib/copiar-condutas-colunas'
export function ExportarExcelModal({inicial='',fonte='10px',onClose}:{inicial?:string;fonte?:string;onClose:()=>void}){
 const [texto,setTexto]=useState(()=>semHifensExportacaoP6(inicial)),[aviso,setAviso]=useState('')
 return createPortal(<div className="p6-exportar-excel-modal fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Exportar para Excel" onClick={onClose} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')onClose()}}>
  <section className="flex h-[88dvh] w-full min-h-0 md:h-[50dvh] md:w-[40vw] flex-col gap-2 rounded-lg border bg-card p-3 text-foreground shadow-2xl" style={{fontSize:fonte}} onClick={e=>e.stopPropagation()}>
   <header className="flex shrink-0 items-center justify-between gap-2">
    <strong>Exportar para Excel</strong>
    <button data-p6-x type="button" aria-label="Fechar exportação para Excel" onClick={onClose} className="flex size-7 shrink-0 items-center justify-center rounded border font-bold" title="Fechar (Esc)" data-p6-acao="fechar">×</button>
   </header>
   <textarea autoFocus aria-label="Texto para copiar como colunas" className="min-h-0 w-full flex-1 resize-none rounded border bg-background p-2" placeholder="Cole aqui o texto que deseja copiar como colunas" value={texto} onChange={e=>{setTexto(semHifensExportacaoP6(e.target.value));setAviso('')}}/>
   <button type="button" disabled={!texto.trim()} className="min-h-7 shrink-0 rounded border bg-primary px-3 py-1.5 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void copiarCondutasPorColunas(texto).then(()=>setAviso('Copiado como colunas.')).catch(()=>setAviso('Não foi possível copiar. Tente novamente.'))} data-p6-acao="secundaria">Copiar como colunas</button>
   {aviso&&<p role="status">{aviso}</p>}
  </section>
 </div>,document.body)
}
