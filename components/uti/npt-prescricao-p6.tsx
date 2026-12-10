'use client'
import {AporteParenteralP6} from './aporte-parenteral-p6'
import {CAMPOS_NPT_PRESCRICAO_P6,TIPOS_NPT_PRESCRICAO_P6,lerNptPrescricaoP6,selecionarTipoNptPrescricaoP6,valoresNptPrescricaoP6} from '@/lib/npt-prescricao-p6'
import type {LeitoState} from '@/lib/uti'

const macros=/^np-(?:amino10|glicose5|glicose10|glicose50|lip10|lip20|tcm10|tcm20)-[12]$/
const camposMacros=CAMPOS_NPT_PRESCRICAO_P6.filter(f=>macros.test(f.name))
const campo='min-w-0 w-full rounded border bg-background px-2 py-1 text-xs'

export function NptPrescricaoP6({s,set}:{s:LeitoState;set:(v:Partial<LeitoState>)=>void}){
 const npt=lerNptPrescricaoP6(s)
 const valores=valoresNptPrescricaoP6(s)
 const alterar=(name:string,value:string)=>{
  if(npt)set({dietaNptP6:{...npt,componentes:{...npt.componentes,[name]:value}}})
 }
 const entrada=(name:string,label:string)=><input className={campo} aria-label={label} inputMode="decimal" value={valores[name]||''} onChange={e=>alterar(name,e.target.value)}/>
 return <section className="col-span-2 min-w-0 space-y-2 rounded-md border p-2 text-xs normal-case" aria-label="Composição da NPT">
  <label className="block font-semibold">Tipo de NPT<select className={campo} value={npt?.tipo||''} onChange={e=>{
   const tipo=TIPOS_NPT_PRESCRICAO_P6.find(t=>t.id===e.target.value)?.id
   set({dietaNptP6:tipo?selecionarTipoNptPrescricaoP6(s,tipo):undefined})
  }}><option value="">Selecionar tipo</option>{TIPOS_NPT_PRESCRICAO_P6.map(t=><option value={t.id} key={t.id}>{t.nome}</option>)}</select></label>
  {npt&&<>
   <p>Os volumes do padrão são referências editáveis. Confira a composição, os aditivos e os volumes preparados; a estimativa não ajusta nem valida a prescrição.</p>
   <table className="w-full table-fixed text-left">
    <thead><tr><th scope="col" className="w-1/2">Componente (mL)</th><th scope="col">1ª etapa</th><th scope="col">2ª etapa</th></tr></thead>
    <tbody>{camposMacros.filter(f=>f.name.endsWith('-1')).map(f=>{
     const nome=f.label.replace(/ — 1ª etapa \(mL\)$/,'')
     return <tr key={f.name}><th scope="row" className="font-normal">{nome}</th>
      <td className="p-0.5">{entrada(f.name,nome+' — 1ª etapa (mL)')}</td>
      <td className="p-0.5">{entrada(f.name.replace(/-1$/,'-2'),nome+' — 2ª etapa (mL)')}</td>
     </tr>
    })}</tbody>
   </table>
   <div className="grid grid-cols-2 gap-2">
    {CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('volumeTotal-')||f.name==='bolsasDia').map(f=><label className="font-semibold" key={f.name}>{f.label}{entrada(f.name,f.label)}</label>)}
   </div>
   <details><summary className="cursor-pointer font-semibold">Conferir demais componentes e aditivos</summary><div className="mt-2 grid grid-cols-2 gap-2">
    {CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('np-')&&!macros.test(f.name)).map(f=><label key={f.name}>{f.label}{entrada(f.name,f.label)}</label>)}
   </div></details>
   <AporteParenteralP6 valores={valores} campos={CAMPOS_NPT_PRESCRICAO_P6} alterar={alterar}/>
  </>}
 </section>
}

export function RevisaoNptPrescricaoP6({s}:{s:LeitoState}){
 const npt=lerNptPrescricaoP6(s)
 const tipo=TIPOS_NPT_PRESCRICAO_P6.find(t=>t.id===npt?.tipo)
 if(!npt)return <p className="rounded border p-2 text-xs">Sem composição de NPT confirmada. Revise a dieta na prescrição para calcular o aporte.</p>
 return <div className="space-y-1">
  <p className="text-xs font-semibold">{tipo?.nome}</p>
  <AporteParenteralP6 titulo="Revisão da NPT prescrita" valores={valoresNptPrescricaoP6(s)} campos={CAMPOS_NPT_PRESCRICAO_P6}/>
  <p className="text-xs text-muted-foreground">Estimativa da prescrição, não do aporte recebido. Não foi somada ao total de ofertas do VET, para evitar contar a mesma NPT duas vezes.</p>
 </div>
}
