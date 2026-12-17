import {tipoCalcioP6} from './calcio-laboratorio-p6'
import {CATALOGO_SOLICITACOES_P6} from './catalogo-solicitacoes-p6'
import sinonimos from './sinonimos-laboratorio-p6.json'
import type {LabField} from './lab-history'

type ExameImportacaoP6={nome:string;rotulo:string;grupo?:string;campo?:LabField;aliases:readonly string[]}
const normalizar=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[βΒ]/g,'beta').replace(/[αΑ]/g,'alfa').toUpperCase().replace(/[^A-Z0-9]/g,'')
const campos:Record<string,LabField>={
 'Contagem de reticulócitos':'reticulocitos','Tempo de protrombina (TP / INR)':'tp','Tempo de tromboplastina parcial ativada (TTPa)':'ttpa','Fibrinogênio':'fibrinogenio','D-dímero':'dDimero',
 'Ureia':'ureia','Creatinina':'creat','Sódio':'sodio','Potássio':'potassio','Cloro':'cloro','Cálcio total':'calcio','Cálcio iônico (Caion)':'calcioIonico','Cálcio iônico (pH 7,4)':'calcioIonicoPh74','Cálcio iônico corrigido':'calcioIonicoCorrigido','Cálcio corrigido':'calcioCorrigido','Magnésio':'magnesio','Fósforo':'fosforo','Ácido úrico':'acidoUrico',
 'Glicemia':'glicose','Hemoglobina glicada (HbA1c)':'hba1c','AST / TGO':'tgo','ALT / TGP':'tgp','Fosfatase alcalina':'fosfataseAlcalina','Gama-GT':'gamaGt','Albumina':'albumina','Amilase':'amilase','Lipase':'lipase','LDH / DHL':'dhl','Lactato':'lactato',
 'Proteína C reativa (PCR)':'pcr','Procalcitonina':'procalcitonina','Troponina':'troponina','CK total':'ck','CK-MB':'ckmb','Ferritina':'ferritina','TSH':'tsh','T4 livre':'t4Livre',
 'FAN':'fan','Complemento C3':'c3','Complemento C4':'c4','Fator reumatoide':'fatorReumatoide','Urina tipo 1 / EAS':'eas',
}
const rotulos:Record<string,string>={'Colesterol total':'CT','HDL-colesterol':'HDL','LDL-colesterol':'LDL','Triglicerídeos':'TG'}
const grupos=new Map(CATALOGO_SOLICITACOES_P6.map(e=>[e.nome,e.grupo]))
const base=CATALOGO_SOLICITACOES_P6.filter(e=>['Laboratoriais','Culturas e microbiologia','Sorologias e testes infecciosos'].includes(e.grupo)).map(e=>e.nome)
const variacoes=sinonimos as Record<string,string[]>
export const CATALOGO_IMPORTACAO_LABORATORIO_P6:readonly ExameImportacaoP6[]=[...new Set([...base,...Object.keys(variacoes)])].map(nome=>({
 nome,grupo:grupos.get(nome),rotulo:rotulos[nome]||nome.toLocaleUpperCase('pt-BR'),campo:campos[nome],aliases:[nome,nome.replace(/^Dosagem de (?:atividade de )?/i,''),...(variacoes[nome]||[])],
}))
const indice=new Map<string,ExameImportacaoP6|null>()
for(const e of CATALOGO_IMPORTACAO_LABORATORIO_P6)for(const a of e.aliases){
 // A remoção da pontuação de Ca++ ou Ca2+ criaria falsos sinônimos Ca e Ca2.
 if(e.campo==='calcioIonico'&&/[+⁺]/.test(a))continue
 const k=normalizar(a);if(indice.has(k)&&indice.get(k)?.nome!==e.nome)indice.set(k,null);else indice.set(k,e)}
function limparNome(s:string){
 return s.trim().replace(/^(?:dosagem|determina[cç][aã]o|quantifica[cç][aã]o|sorologia)(?:\s+(?:de|da|do|para))?\s+/i,'').replace(/^[.\s*•–-]+/,'').replace(/\s*\((?:mg|g|ng|pg|mEq|mmol|µmol|UI|U)\s*\/\s*(?:dL|mL|L)\)\s*$/i,'').replace(/\s*[,–—-]?\s+(?:soro|plasma|sangue total|s[ée]ric[oa]|plasm[aá]tic[oa])$/i,'').trim()
}
export function reconhecerExameCatalogoP6(nome:string):ExameImportacaoP6|undefined{
 const calcio=tipoCalcioP6(limparNome(nome))
 if(calcio)return CATALOGO_IMPORTACAO_LABORATORIO_P6.find(e=>e.campo===calcio)
 const original=normalizar(nome.trim())
 if(indice.has(original))return indice.get(original)||undefined
 const k=normalizar(limparNome(nome))
 return indice.get(k)||undefined
}

/** Reads literal results, never the reference range or the analyte's digits. */
export function valorResultadoCatalogoP6(valor:string,textoExplicito=false):string|undefined{
 const t=valor.trim().replace(/^[.:=]+\s*/,'')
 if(!t||/^(?:valores? de refer[eê]ncia|refer[eê]ncia|resultados? anteriores?|aguardando|pendente|em processamento|n[aã]o realizad[oa])\b/i.test(t))return
 const qualitativo=/^(?:n[aã]o\s+(?:reagente|reativ[oa]|detect[aá]vel|detectad[oa]s?)|reagente|reativ[oa]|positiv[oa]|negativ[oa]|indeterminad[oa]|detect[aá]vel|detectad[oa]s?|inconclusiv[oa]|ausentes?|presentes?)\b/i.exec(t)
 if(qualitativo){const titulo=/^[\s(]*(?:t[ií]tulo\s*:?\s*)?(\d+\s*:\s*\d+)/i.exec(t.slice(qualitativo[0].length));return qualitativo[0]+(titulo?' ('+titulo[1].replace(/\s/g,'')+')':'')}
 const titulo=/^(\d+\s*:\s*\d+)\b/.exec(t)
 if(titulo)return titulo[1].replace(/\s/g,'')
 const n=/^([<>≤≥]?\s*[+-]?\d+(?:[.,]\d+)*(?:[eE][+-]?\d+|\s*[x×]\s*10\s*\^?\s*[+-]?\d+)?)/.exec(t)
 if(n){if(/^\s*(?:(?:mg\s*\/\s*dL|mEq\s*\/\s*L|%)\s*)?(?:a\s+\d|[-–—]\s*\d)/i.test(t.slice(n[0].length)))return;return n[1].replace(/\s/g,'')}
 if(textoExplicito&&!/^(?:material|amostra|m[eé]todo|coleta|libera[cç][aã]o|resultado)\b/i.test(t))return t.split(/\s+(?:valores? de refer[eê]ncia|resultados? anteriores?)\b/i)[0].trim().slice(0,180)||undefined
}
export function separarExameResultadoCatalogoP6(linha:string){
 if(reconhecerExameCatalogoP6(linha))return
 const limites=[...linha.matchAll(/\s*[:=]\s*|\s+/g)].reverse()
 for(const m of limites){
  const nome=linha.slice(0,m.index).trim(),exame=reconhecerExameCatalogoP6(nome)
  if(!exame)continue
  const resultado=valorResultadoCatalogoP6(linha.slice(m.index!+m[0].length).replace(/^Resultado[\s.:=]+/i,''),exame.grupo==='Culturas e microbiologia')
  if(resultado!==undefined)return {exame,nome,resultado}
 }
}
