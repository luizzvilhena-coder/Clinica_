'use client'
import {AporteParenteralP6} from './aporte-parenteral-p6'
import {CAMPOS_NPT_PRESCRICAO_P6,TIPOS_NPT_PRESCRICAO_P6,lerNptPrescricaoP6,selecionarTipoNptPrescricaoP6,valoresNptPrescricaoP6} from '@/lib/npt-prescricao-p6'
import type {LeitoState} from '@/lib/uti'

const macros=/^np-(?:amino10|glicose5|glicose10|glicose50|lip10|lip20|tcm10|tcm20)-[12]$/
const outros=/^np-(?:oligo4|oligo5|vitamina-c|complexo-b|outros)-[12]$/
const nomeComponente=(label:string)=>label.replace(/ — [12]ª etapa \((?:mL|amp)\)$/,'')
 .replace('Oligoelementos (Zn, Cu, Mn, Cr)','Oligoelementos sem selênio')
 .replace('Oligoelementos (Zn, Cu, Mn, Cr, Se)','Oligoelementos com selênio')
const campo='min-w-0 w-full rounded border bg-background px-2 py-1 text-xs'

export function NptPrescricaoP6({s,set}:{s:LeitoState;set:(v:Partial<LeitoState>)=>void}){
 const npt=lerNptPrescricaoP6(s)
 const valores=valoresNptPrescricaoP6(s)
 const alterar=(name:string,value:string)=>{
  if(npt)set({dietaNptP6:{...npt,componentes:{...npt.componentes,[name]:value}}})
 }
 const entrada=(name:string,label:string)=><input className={campo} aria-label={label} inputMode="decimal" value={valores[name]||''} onChange={e=>alterar(name,e.target.value)}/>
 const linha=(f:typeof CAMPOS_NPT_PRESCRICAO_P6[number])=>{
  const nome=nomeComponente(f.label),unidade=f.label.endsWith('(amp)')?'amp':'mL'
  return <tr key={f.name}><th scope="row" className="font-normal">{nome} ({unidade})</th>
   {[1,2].map(etapa=><td className="p-0.5" key={etapa}>{entrada(f.name.replace(/-1$/,'-'+etapa),`${nome} — ${etapa}ª etapa (${unidade})`)}</td>)}
  </tr>
 }
 return <section className="p6-npt-composicao col-span-2 min-w-0 space-y-2 rounded-md border p-2 text-xs normal-case" aria-label="Composição da NPT">
  <label className="block font-semibold">Tipo de NPT<select className={campo} value={npt?.tipo||''} onChange={e=>{
   const tipo=TIPOS_NPT_PRESCRICAO_P6.find(t=>t.id===e.target.value)?.id
   set({dietaNptP6:tipo?selecionarTipoNptPrescricaoP6(s,tipo):undefined})
  }}><option value="">Selecionar tipo</option>{TIPOS_NPT_PRESCRICAO_P6.map(t=><option value={t.id} key={t.id}>{t.nome}</option>)}</select></label>
  {npt&&<>
   <p>Os volumes do padrão são referências editáveis. Confira a composição, os aditivos e os volumes preparados; a estimativa não ajusta nem valida a prescrição.</p>
   <table className="w-full table-fixed text-left">
    <thead><tr><th scope="col" className="w-1/2">Componente</th><th scope="col">1ª etapa</th><th scope="col">2ª etapa</th></tr></thead>
    <tbody>{CAMPOS_NPT_PRESCRICAO_P6.filter(f=>macros.test(f.name)&&f.name.endsWith('-1')).map(linha)}</tbody>
    <tbody>
     <tr><th colSpan={3} scope="colgroup" className="pt-2 font-semibold">Outros</th></tr>
     {['oligo4','oligo5','vitamina-c','complexo-b','outros'].map(id=>CAMPOS_NPT_PRESCRICAO_P6.find(f=>f.name===`np-${id}-1`)!).map(linha)}
    </tbody>
    <tfoot><tr>
     <th scope="row" className="pt-2 font-semibold">Volume total (mL)</th>
     {[1,2].map(etapa=><td key={etapa} className="p-0.5 pt-2">{entrada(`volumeTotal-${etapa}`,`Volume total — ${etapa}ª etapa (mL)`)}</td>)}
    </tr></tfoot>
   </table>
   <div className="grid grid-cols-2 gap-2">
    <label className="font-semibold">Bolsas por dia{entrada('bolsasDia','Bolsas por dia')}</label>
   </div>
   <details><summary className="cursor-pointer font-semibold">Conferir demais componentes e aditivos</summary><div className="mt-2 grid grid-cols-2 gap-2">
    {CAMPOS_NPT_PRESCRICAO_P6.filter(f=>f.name.startsWith('np-')&&!macros.test(f.name)&&!outros.test(f.name)).map(f=><label key={f.name}>{f.label}{entrada(f.name,f.label)}</label>)}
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
