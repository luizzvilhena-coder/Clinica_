'use client'
import { FileDown } from 'lucide-react'
import { prescricaoAuto, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { imprimirPrescricoes } from '@/lib/print-documentos'
export function PrescricoesPlantaoButton({plantao}:{plantao:Plantao}){
 const gerar=()=>{const rows=Array.from({length:10},(_,i)=>{const st=loadLeito(i+1);if(!st)return null;const s=st.data;const itens=[...prescricaoAuto(s),...(s.prescManual||[]).filter(Boolean)];if(!itens.length)return null;return {n:i+1,s,itens}}).filter(Boolean) as {n:number;s:LeitoState;itens:string[]}[];if(!rows.length)return alert('Nenhuma prescrição preenchida.');imprimirPrescricoes(rows,plantao,localStorage.getItem('uti-painel:hospital')||'')}
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary"><FileDown className="size-4"/>Baixar PDF de prescrições de todos os leitos</button>
}
