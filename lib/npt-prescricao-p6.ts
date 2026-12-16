import {calcularAporteParenteralP6,volumesEtapasParenteralP6} from './aporte-parenteral-p6'
import modelos from './documentos-adicionados-p6.json'
import {aplicarPadraoParenteralP6,PADROES_PARENTERAL_P6,type ComposicaoParenteralP6} from './padroes-parenteral-p6'
import {KABIVEN_1026} from './kabiven-1026-p6'
import {identidadeCondutas} from './identidade-condutas'
import type {LeitoState} from './uti'

export type TipoNptPrescricaoP6=ComposicaoParenteralP6
export type NptPrescricaoP6={pacienteChave:string;tipo:TipoNptPrescricaoP6;componentes:Record<string,string>}
export const CAMPOS_NPT_PRESCRICAO_P6=[
 ...modelos.parenteral.fields.filter(({name})=>name.startsWith('np-')||name.startsWith('volumeTotal-')||name==='bolsasDia'),
 ...(['vitamina-c','complexo-b'] as const).flatMap(id=>[1,2].map(etapa=>({
  name:`np-${id}-${etapa}`,
  label:`${id==='vitamina-c'?'Vitamina C':'Complexo B'} — ${etapa}ª etapa (mL)`,
 }))),
 ...[1,2].map(etapa=>({name:`np-oligo5ml-${etapa}`,label:`Oligoelementos com selênio (Zn, Cu, Mn, Cr, Se) — ${etapa}ª etapa (mL)`})),
]
export const TIPOS_NPT_PRESCRICAO_P6=[...PADROES_PARENTERAL_P6,KABIVEN_1026,{id:'individual',nome:'Composição individual'}] as const
export const viaCentralNptP6=(via:string)=>/\bcentral\b/i.test(via)&&!/perif/i.test(via)
export const viaNptPrescricaoP6=(via:string)=>/\b(?:parenteral|npt)\b/i.test(via||'')

export function limparNptPorMudancaDeViaP6(viaAnterior:string,novaVia:string):Partial<LeitoState>{
 return viaAnterior!==novaVia&&(viaNptPrescricaoP6(viaAnterior)||viaNptPrescricaoP6(novaVia))
  ?{dietaNptP6:undefined,dietaVazao:''}
  :{}
}

export function lerNptPrescricaoP6(s:LeitoState){
 const npt=s.dietaNptP6
 return viaNptPrescricaoP6(s.dietaVia)&&npt?.pacienteChave===identidadeCondutas(0,'',s)?npt:undefined
}

export function selecionarTipoNptPrescricaoP6(s:LeitoState,tipo:TipoNptPrescricaoP6):NptPrescricaoP6{
 const atual=lerNptPrescricaoP6(s)
 if(atual?.tipo===tipo)return atual
 if(tipo===KABIVEN_1026.id)return {pacienteChave:identidadeCondutas(0,'',s),tipo,componentes:{}}
 // O padrão é apenas um preenchimento de referência; trocar de padrão não
 // reaproveita volumes ou densidades personalizadas da composição anterior.
 const proximo=tipo==='individual'?atual?.componentes||{}:aplicarPadraoParenteralP6({},tipo,CAMPOS_NPT_PRESCRICAO_P6.map(f=>f.name))
 const componentes=Object.fromEntries(Object.entries(proximo).filter(([campo,valor])=>valor&&(campo.startsWith('np-')||campo.startsWith('volumeTotal-')||campo==='bolsasDia'||campo.startsWith('npt-kcal-'))))
 return {pacienteChave:identidadeCondutas(0,'',s),tipo,componentes}
}

export function valoresNptPrescricaoP6(s:LeitoState):Record<string,string>{
 const npt=lerNptPrescricaoP6(s)
 if(npt?.tipo===KABIVEN_1026.id)return {padraoParenteral:npt.tipo,gotejamento:s.dietaVazao||'',viaPeriferica:viaCentralNptP6(s.dietaVia)?'':'Yes'}
 const valores={...npt?.componentes,gotejamento:s.dietaVazao||''} as Record<string,string>
 for(const v of volumesEtapasParenteralP6(valores,CAMPOS_NPT_PRESCRICAO_P6)){
  if(!valores[`volumeTotal-${v.etapa}`]?.trim()&&v.preenchido&&!v.incompleto&&!v.erro)valores[`volumeTotal-${v.etapa}`]=String(v.soma).replace('.',',')
 }
 return valores
}

export function alterarComponenteNptP6(npt:NptPrescricaoP6,name:string,value:string):NptPrescricaoP6{
 if(npt.tipo===KABIVEN_1026.id)return npt
 const componentes={...npt.componentes,[name]:value}
 const etapa=/^np-oligo5ml-([12])$/.exec(name)?.[1]
 // Registros antigos eram em ampolas. Só o preenchimento explícito em mL os substitui.
 if(etapa)delete componentes[`np-oligo5-${etapa}`]
 return {...npt,componentes}
}

export function revisarNptPrescricaoP6(s:LeitoState){
 return calcularAporteParenteralP6(valoresNptPrescricaoP6(s),CAMPOS_NPT_PRESCRICAO_P6)
}

export function rotuloNptPrescricaoP6(s:LeitoState){
 const npt=lerNptPrescricaoP6(s)
 if(!npt||!revisarNptPrescricaoP6(s).total)return ''
 return TIPOS_NPT_PRESCRICAO_P6.find(t=>t.id===npt.tipo)?.nome||''
}
