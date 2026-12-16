'use client'
import {useState} from 'react'
import {AporteParenteralP6} from './aporte-parenteral-p6'
import {KABIVEN_1026} from '@/lib/kabiven-1026-p6'
import {volumesEtapasParenteralP6} from '@/lib/aporte-parenteral-p6'
import {CAMPOS_NPT_PRESCRICAO_P6,TIPOS_NPT_PRESCRICAO_P6,lerNptPrescricaoP6,selecionarTipoNptPrescricaoP6,valoresNptPrescricaoP6,alterarComponenteNptP6,viaCentralNptP6,type NptPrescricaoP6 as ComposicaoNpt} from '@/lib/npt-prescricao-p6'
import type {LeitoState} from '@/lib/uti'

const macros=/^np-(?:amino10|glicose5|glicose10|glicose50|lip10|lip20|tcm10|tcm20)-[12]$/
const outros=/^np-(?:oligo4|oligo5|oligo5ml|vitamina-c|complexo-b|outros)-[12]$/
const legado=/^np-oligo5-[12]$/
const nomeComponente=(label:string)=>label.replace(/ — [12]ª etapa \((?:mL|amp|UI)\)$/,'')
 .replace('Oligoelementos (Zn, Cu, Mn, Cr)','Oligoelementos sem selênio (Zn, Cu, Mn, Cr)')
const campo='min-w-0 w-full rounded border bg-background px-2 py-1 text-xs'
const formato=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6})

export function NptPrescricaoP6({s,set}:{s:LeitoState;set:(v:Partial<LeitoState>)=>void}){
 const npt=lerNptPrescricaoP6(s)
 const kabiven=npt?.tipo===KABIVEN_1026.id
 const opcoes=TIPOS_NPT_PRESCRICAO_P6.filter(t=>t.id!==KABIVEN_1026.id||viaCentralNptP6(s.dietaVia)||kabiven)
 return <section className="p6-npt-composicao col-span-2 min-w-0 space-y-2 rounded-md border p-2 text-xs normal-case" aria-label="Composição da NPT">
  <label className="block font-semibold">Tipo de NPT<select className={campo} value={npt?.tipo||''} onChange={e=>{
   const tipo=opcoes.find(t=>t.id===e.target.value)?.id
   const trocarBolsa=kabiven||!!npt&&tipo===KABIVEN_1026.id
   set({dietaNptP6:tipo?selecionarTipoNptPrescricaoP6(s,tipo):undefined,...(trocarBolsa?{dietaVazao:''}:{})})
  }}><option value="">Selecionar tipo</option>{opcoes.map(t=><option value={t.id} key={t.id}>{t.nome}</option>)}</select></label>
  {kabiven?<AporteParenteralP6 valores={valoresNptPrescricaoP6(s)} campos={CAMPOS_NPT_PRESCRICAO_P6}/>:npt&&<ComposicaoNptP6 key={npt.pacienteChave+':'+npt.tipo} npt={npt} s={s} set={set}/>}
 </section>
}

function ComposicaoNptP6({s,set,npt}:{s:LeitoState;set:(v:Partial<LeitoState>)=>void;npt:ComposicaoNpt}){
 const valores=valoresNptPrescricaoP6(s)
 const volumes=volumesEtapasParenteralP6(valores,CAMPOS_NPT_PRESCRICAO_P6)
 // Os componentes preenchidos ao abrir o padrão ficam visíveis. Um campo em edição
 // em "Conferir demais" permanece no lugar até reabrir, preservando o foco ao digitar.
 const [visiveis]=useState(()=>new Set(CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('np-')&&f.name.endsWith('-1')&&
  (macros.test(f.name)||[1,2].some(e=>npt.componentes[f.name.replace(/-1$/,'-'+e)]?.trim()))).map(f=>f.name)))
 const alterar=(name:string,value:string)=>set({dietaNptP6:alterarComponenteNptP6(npt,name,value)})
 const entrada=(name:string,label:string)=><input className={campo} aria-label={label} inputMode="decimal" value={valores[name]||''} onChange={e=>alterar(name,e.target.value)}/>
 const linha=(f:typeof CAMPOS_NPT_PRESCRICAO_P6[number])=>{
  const nome=nomeComponente(f.label),unidade=f.label.endsWith('(amp)')?'amp':f.label.endsWith('(UI)')?'UI':'mL'
  return <tr key={f.name}><th scope="row" className="font-normal">{nome} ({unidade})</th>
   {[1,2].map(etapa=><td className="p-0.5 align-top" key={etapa}>
    {entrada(f.name.replace(/-1$/,'-'+etapa),`${nome} — ${etapa}ª etapa (${unidade})`)}
    {f.name==='np-oligo5ml-1'&&npt.componentes[`np-oligo5-${etapa}`]?.trim()&&<span className="block text-[10px]">Registro anterior: {npt.componentes[`np-oligo5-${etapa}`]} amp. Informe o volume em mL para substituir este registro.</span>}
   </td>)}
  </tr>
 }
 const principais=CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('np-')&&f.name.endsWith('-1')&&!outros.test(f.name)&&visiveis.has(f.name))
 return <>
  <p>Os volumes do padrão são referências editáveis. Confira a composição, os aditivos e os volumes preparados; a estimativa não ajusta nem valida a prescrição.</p>
  <table className="w-full table-fixed text-left">
   <thead><tr><th scope="col" className="w-1/2">Componente</th><th scope="col">1ª etapa</th><th scope="col">2ª etapa</th></tr></thead>
   <tbody>{principais.map(linha)}</tbody>
   <tbody>
    <tr><th colSpan={3} scope="colgroup" className="pt-2 font-semibold">Outros</th></tr>
    {['oligo4','oligo5ml','vitamina-c','complexo-b','outros'].map(id=>CAMPOS_NPT_PRESCRICAO_P6.find(f=>f.name===`np-${id}-1`)!).map(linha)}
   </tbody>
   <tfoot><tr>
    <th scope="row" className="pt-2 font-semibold">Volume total (mL)</th>
    {volumes.map(v=><td key={v.etapa} className="p-0.5 pt-2 align-top">
     {entrada(`volumeTotal-${v.etapa}`,`Volume total — ${v.etapa}ª etapa (mL)`)}
     <span className="block text-[10px]" aria-live="polite">
      {v.erro|| (v.incompleto?'Soma parcial: '+formato.format(v.soma)+' mL; confira o aditivo anterior em ampolas.':npt.componentes[`volumeTotal-${v.etapa}`]?.trim()?'Soma dos componentes: '+formato.format(v.soma)+' mL':'Calculado pela soma dos componentes.')}
     </span>
    </td>)}
   </tr></tfoot>
  </table>
  <div className="grid grid-cols-2 gap-2"><label className="font-semibold">Bolsas por dia{entrada('bolsasDia','Bolsas por dia')}</label></div>
  <details><summary className="cursor-pointer font-semibold">Conferir demais componentes e aditivos</summary><div className="mt-2 grid grid-cols-2 gap-2">
   {CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('np-')&&!outros.test(f.name)&&!legado.test(f.name)&&!visiveis.has(f.name.replace(/-2$/,'-1'))).map(f=><label key={f.name}>{f.label}{entrada(f.name,f.label)}</label>)}
  </div></details>
  <AporteParenteralP6 valores={valores} campos={CAMPOS_NPT_PRESCRICAO_P6} alterar={alterar}/>
 </>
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
