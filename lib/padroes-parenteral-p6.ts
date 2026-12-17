import {KABIVEN_1026,fichaKabivenP6,sairDaKabivenP6} from './kabiven-1026-p6'

/** Transcrição da tabela WEBFORM PARENTERAL fornecida pelo usuário. Não calcula doses. */
export const PADROES_PARENTERAL_P6=[{id:'padrao21',nome:'Padrão 2:1'},{id:'padrao31',nome:'Padrão 3:1'},{id:'nefro',nome:'Renal / Nefro'},{id:'diabete',nome:'Diabético / Diabete'}] as const
export type PadraoParenteralP6=typeof PADROES_PARENTERAL_P6[number]['id']
export type ComposicaoParenteralP6=PadraoParenteralP6|typeof KABIVEN_1026.id|'individual'
type Etapas=readonly [string,string]
const comum:Record<string,Etapas>={fosfato2:['10','10'],nacl10:['10','10'],kcl10:['10','10'],mg10:['10','10'],calcio10:['','10']}
export const VOLUMES_PARENTERAL_P6:Record<PadraoParenteralP6,Record<string,Etapas>>={
 padrao21:{...comum,amino10:['500','500'],glicose50:['500','500']},
 padrao31:{...comum,amino10:['500','500'],glicose50:['350','350'],lip20:['150','150']},
 nefro:{...comum,amino10:['250','250'],glicose50:['500','500'],glicose10:['150','150'],lip20:['100','100']},
 diabete:{...comum,amino10:['500','500'],glicose50:['300','300'],glicose5:['100','100'],lip20:['100','100'],insulina:['10','10']},
}
export const PENDENCIAS_PADRAO_PARENTERAL_P6=[
 'Complexo B / vitaminas B — modelo antigo: ampola de 2 mL; referência de 2 mL na 1ª etapa. Novo modelo: Frutovitam (polivitamínico A, B, C, D e E; ampola de 10 mL). As apresentações são diferentes.',
 'Vitamina C: 5 mL na 1ª etapa. O novo formulário não tem uma linha específica.',
 'Oligoelementos — modelo antigo: ampola de 2 mL; referência de 2 mL na 2ª etapa, sem composição informada. Novo modelo: Zn, Cu, Mn e Cr em mL, ou Zn, Cu, Mn, Cr e Se em ampolas. As apresentações e as unidades não são as mesmas.',
]
export function aplicarPadraoParenteralP6(valores:Record<string,string>,padrao:ComposicaoParenteralP6|'',campos:string[]){
 if(padrao===KABIVEN_1026.id)return fichaKabivenP6(valores,false)
 const proximo:Record<string,string>={...sairDaKabivenP6(valores),padraoParenteral:padrao}
 if(!padrao||padrao==='individual'){proximo.referenciaPadrao=padrao?'Composição individual.':proximo.referenciaPadrao||'';return proximo}
 const volumes=VOLUMES_PARENTERAL_P6[padrao]
 proximo.volumeFinal=''
 proximo.bolsasDia=''
 for(const campo of Object.keys(proximo))if(campo.startsWith('npt-kcal-'))delete proximo[campo]
 for(const campo of campos)if(campo.startsWith('np-')||campo.startsWith('volumeTotal-')||campo==='outrosDescricao')proximo[campo]=''
 for(const [item,etapas]of Object.entries(volumes))for(const [i,volume]of etapas.entries())proximo['np-'+item+'-'+(i+1)]=volume
 proximo.referenciaPadrao='Referência: '+PADROES_PARENTERAL_P6.find(p=>p.id===padrao)!.nome+'. Conferir complexo B, vitamina C e oligoelementos.'
 return proximo
}
