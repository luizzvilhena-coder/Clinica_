'use client'

import { FileDown } from 'lucide-react'
import { prescricaoAuto } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'

const esc=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))

export function PrescricoesPlantaoButton({plantao}:{plantao:Plantao}){
 const gerar=()=>{
  const blocos=Array.from({length:10},(_,i)=>{
   const st=loadLeito(i+1);if(!st)return ''
   const s=st.data;const itens=[...prescricaoAuto(s),...(s.prescManual||[]).filter(Boolean)]
   if(!itens.length)return ''
   return '<section><h2>Leito '+String(i+1).padStart(2,'0')+(s.iniciais?' — '+esc(s.iniciais):'')+'</h2><ol>'+itens.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></section>'
  }).join('')
  const w=window.open('','_blank');if(!w)return alert('Permita pop-ups para gerar o PDF.')
  w.document.write('<!doctype html><html><head><title>Prescrições UTI</title><style>@page{size:A4;margin:12mm}body{font-family:Arial;color:#172033}h1{font-size:20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}section{border:2px solid #334155;border-radius:8px;padding:10px;break-inside:avoid}h2{font-size:16px;margin:0 0 8px;border-bottom:1px solid #cbd5e1;padding-bottom:5px}ol{margin:0;padding-left:22px}li{margin:0 0 5px;font-size:11px}</style></head><body><h1>Prescrições do plantão'+(plantao.data?' — '+esc(plantao.data.split('-').reverse().join('/')):'')+'</h1><div class="grid">'+(blocos||'<p>Nenhuma prescrição preenchida.</p>')+'</div><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>');w.document.close()
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary"><FileDown className="size-4"/>PDF de prescrições de todos os leitos</button>
}
