import {aplicarAliasesLaboratorioP6,type AliasClinicoP6} from './dicionario-clinico-p6'
import {separarLabGasoP6,temResultadosLabGasoP6,textoResumoLabGasoP6,type BlocoLabGasoP6} from './laboratorio-gasometria-p6'
import {CAMPOS_HEMOGRAMA} from './laudo-laboratorio-pontilhado'
import type {LabField} from './lab-history'

// Uma colagem com uma única coleta é revisada e salva como um único laboratório,
// inclusive quando o cabeçalho do hemograma foi cortado. Controles continuam separados.
function reunirHemogramaBioquimica(blocos:BlocoLabGasoP6[]){
 const partes=blocos.filter(b=>!b.gasometrias?.length)
 const datas=[...new Set(partes.map(b=>b.date).filter(Boolean))]
 const horas=[...new Set(partes.map(b=>b.horaColeta).filter(Boolean))]
 if(partes.length<2||datas.length>1||horas.length>1)return blocos
 const temHemo=partes.some(b=>Object.keys(b.values).some(k=>CAMPOS_HEMOGRAMA.has(k as LabField)))
 const temOutros=partes.some(b=>Object.keys(b.values).some(k=>k!=='observacaoHemograma'&&!CAMPOS_HEMOGRAMA.has(k as LabField)))
 if(!temHemo||!temOutros)return blocos
 const vistos=new Set<string>()
 for(const b of partes){
  for(const [campo,valor] of Object.entries(b.values)){
   if(!valor)continue
   const chaves=campo==='outrosExames'?(b.values.outrosExames||[]).map(e=>'extra:'+e.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()):[campo]
   for(const chave of chaves){if(vistos.has(chave))return blocos;vistos.add(chave)}
  }
 }
 const unico:BlocoLabGasoP6={...partes[0],date:datas[0]||'',horaColeta:horas[0]||'',values:{},rotulos:{},pendencias:[...new Set(partes.flatMap(b=>b.pendencias||[]))]}
 for(const b of partes){
  const extras=[...(unico.values.outrosExames||[]),...(b.values.outrosExames||[])]
  unico.values={...unico.values,...b.values,...(extras.length?{outrosExames:extras}:{})}
  unico.rotulos={...unico.rotulos,...b.rotulos}
 }
 unico.text=textoResumoLabGasoP6(unico,true)
 return blocos.flatMap(b=>b===partes[0]?[unico]:partes.includes(b)?[]:[b])
}

export function pareceLaudoLaboratorialLocalP6(texto:string){
 if(/^\s*(?:#\s*)?(?:HDA|EVOLU[CÇ][AÃ]O|ADMISS[AÃ]O|CONDUTAS?)\s*:/im.test(texto))return false
 return /\b(?:coleta|libera[cç][aã]o|valores? de refer[êe]ncia)\b/i.test(texto)&&/\b(?:hemograma|hemoglobina|creatinina|gasometria|leuc[oó]citos|ureia|resultado)\b/i.test(texto)
  ||/^[ \t]*[A-ZÀ-Ý][^:\n]{1,99}\n(?:[ \t]*\n)*[ \t]*resultado[ \t.:=]+/im.test(texto)
}

/** Leitura no próprio app: sem chave, cobrança ou envio do laudo a serviços de IA. */
export function lerLaboratorioLocalP6(original:string,aliases:readonly AliasClinicoP6[]=[],ano?:number){
 if(!original.trim())throw Error('Cole o laudo antes de ler os exames.')
 if(original.length>100000)throw Error('O laudo excede 100.000 caracteres. Divida-o em partes.')
 const texto=aplicarAliasesLaboratorioP6(original,aliases)
 const coletas=separarLabGasoP6(texto,ano??Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Belem'}).format(new Date())))
 const pendencias=[...new Set(coletas.flatMap(b=>b.pendencias||[]))]
 const blocos=reunirHemogramaBioquimica(coletas.filter(temResultadosLabGasoP6))
 if(!blocos.length)throw Error('Nenhum resultado do paciente foi reconhecido. O texto original foi preservado; confira os nomes e resultados antes de tentar novamente.')
 return {blocos,pendencias}
}
