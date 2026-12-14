'use client'
import type {LeitoState} from '@/lib/uti'
import type {PedidoPhmPrescricaoP6} from '@/lib/phm-prescricao-p6'
import {PhmDocumento} from './phm-documento'
export function PhmPrescricaoP6({s,numero,hoje,profissional,pedido,update,onClose}:{s:LeitoState;numero?:number;hoje:string;profissional?:string;pedido:PedidoPhmPrescricaoP6;update:(fn:(s:LeitoState)=>LeitoState)=>void;onClose:()=>void}){
 return <div className="p6-clinical-dialog fixed inset-0 z-[14500] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Revisar requisição PHM após prescrição" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}}}>
 <section className="max-h-[94vh] w-full max-w-6xl overflow-auto rounded-lg bg-background p-4">
  <h2 className="font-bold">Requisição PHM — modelo anterior já instalado</h2>
  <p className="text-sm">A prescrição foi gerada normalmente. Este é um rascunho para revisão, sem emissão, envio, assinatura ou marcações clínicas automáticas. O impresso usa unidades (UN); seus volumes aproximados não servem para conversão.</p>
  <div aria-label="Conferência dos hemocomponentes da prescrição" className="my-3 space-y-2 rounded border border-amber-500 p-3">{pedido.conferencia.map((r,i)=><div key={i} className="border-b pb-2 text-sm last:border-0"><b>{r.produto}</b><p>Prescrição revisada: {r.linha}</p><p>{r.aviso}</p></div>)}</div>
  <PhmDocumento key={pedido.identidade} s={s} numero={numero||0} hoje={hoje} profissional={profissional||''} update={update} onClose={onClose} dadosBase={pedido.base} camposIniciais={pedido.campos} exigirRevisao/>
 </section></div>
}
