import type {LeitoState} from './uti'

export const CUIDADOS_PRESCRICAO_P6=[
 {nome:'SINAIS VITAIS',frequencia:'2/2h',padrao:true},
 {nome:'CABECEIRA',frequencia:'Contínuo',observacao:'Salvo contraindicação',padrao:true},
 {nome:'HIGIENE ORAL',frequencia:'12/12h',observacao:'Conforme protocolo institucional',padrao:true},
 {nome:'MUDANÇA DE DECÚBITO',frequencia:'2/2h',observacao:'Conforme tolerância e contraindicações',padrao:true},
 {nome:'BALANÇO HÍDRICO',frequencia:'Por plantão'},
 {nome:'CONTROLE DE DIURESE',frequencia:''},
 {nome:'GLICEMIA CAPILAR',frequencia:''},
 {nome:'PROTEÇÃO DOS CALCANHARES',frequencia:'Contínuo',observacao:'Manter livres de pressão quando indicado'},
 {nome:'MOBILIZAÇÃO',frequencia:'',observacao:'Conforme avaliação e estabilidade clínica'},
 {nome:'AVALIAÇÃO DA DOR',frequencia:'',observacao:'Usar escala adequada e reavaliar após intervenção'},
 {nome:'CUIDADOS COM SONO E ORIENTAÇÃO',frequencia:'',observacao:'Reduzir ruído e luz à noite; favorecer orientação'},
 {nome:'CUIDADOS COM SONDA VESICAL',frequencia:'Contínuo',observacao:'Sistema fechado, fluxo livre e bolsa abaixo da bexiga, quando houver sonda'},
 {nome:'ASPIRAÇÃO DE SECREÇÕES',frequencia:'Se necessário',observacao:'Quando clinicamente indicada, conforme protocolo'},
]
export const itemPrescricaoCuidadoP6=(item:{texto:string;sourceText?:string})=>/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:/i.test(item.sourceText||item.texto)
export function adicionarCuidadoPrescricaoP6(s:LeitoState,nome:string,frequencia='',observacao=''){
 const texto='CUIDADO: '+nome.replace(/^CUIDADOS?\s*:\s*/i,'').trim().toLocaleUpperCase('pt-BR')
 if(!nome.trim())return s
 const lista=[...s.prescManual],index=lista.findIndex(v=>!v.trim()),i=index<0?lista.length:index
 lista[i]=texto;if(!lista.some(v=>!v.trim()))lista.push('')
 return {...s,prescManual:lista,prescManualDetalhes:{...s.prescManualDetalhes,[i]:{aprazamento:frequencia,modoAdministracao:observacao,camposAdministracaoSeparados:true}},prescManualMarcadores:{...s.prescManualMarcadores,[i]:{sos:false,acm:false}}}
}

export const cuidadoCabeceiraP6=(nome:string)=>/^CABECEIRA\b/i.test(nome.replace(/^CUIDADOS?\s*:\s*/i,'').trim())
export const grausCuidadoCabeceiraP6=(nome:string)=>nome.match(/(\d+(?:[.,]\d+)?)\s*(?:°|GRAUS)/i)?.[1]||''
export const nomeCuidadoCabeceiraP6=(graus:string)=>'CABECEIRA'+(graus?' '+graus+'°':'')
export const sugestaoCabeceiraPrescricaoP6=(s?:Pick<LeitoState,'cabeceiraGraus'>)=>s?.cabeceiraGraus||'45'
/** Mantém o prefixo internamente para ordenação e cor; o PDF só exibe nome e frequência. */
export function textoCuidadoPdfP6(texto:string){
 const partes=texto.replace(/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:\s*/i,'').split(/\s*·\s*/)
 const nome=cuidadoCabeceiraP6(partes[0])?nomeCuidadoCabeceiraP6(grausCuidadoCabeceiraP6(partes[0])):partes[0]
 const complemento=partes[1]||''
 const observacao=CUIDADOS_PRESCRICAO_P6.some(c=>c.observacao?.toLocaleUpperCase('pt-BR')===complemento.toLocaleUpperCase('pt-BR'))
 return [nome,observacao?'':complemento].filter(Boolean).join(' · ')
}
