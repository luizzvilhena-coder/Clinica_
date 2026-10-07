'use client'

import { FileDown } from 'lucide-react'
import { prescricaoAuto } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadTextPdf } from '@/lib/pdf-download'
import { downloadTextPdf } from '@/lib/pdf-download'
import { downloadTextPdf } from '@/lib/pdf-download'

const esc=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))

export function PrescricoesPlantaoButton({plantao}:{plantao:Plantao}){
 const gerar=()=>{
  const sections=Array.from({length:10},(_,i)=>{const st=loadLeito(i+1);if(!st)return null;const s=st.data;const itens=[...prescricaoAuto(s),...(s.prescManual||[]).filter(Boolean)];if(!itens.length)return null;return {heading:'LEITO '+String(i+1).padStart(2,'0')+(s.iniciais?' - '+s.iniciais:''),lines:itens}}).filter(Boolean) as {heading:string;lines:string[]}[]
  if(!sections.length)return alert('Nenhuma prescrição preenchida.')
  downloadTextPdf('prescricoes-'+(plantao.data||'plantao')+'.pdf','Prescricoes do plantao',sections)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary"><FileDown className="size-4"/>PDF de prescrições de todos os leitos</button>
}
