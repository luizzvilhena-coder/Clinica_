// Importar apenas na rota autenticada. O cliente recebe o índice e a ficha solicitada.
import { protocolosCondutas } from '../condutas-especificas'
import { fonte, type Fluxo, type Resumo, type Roteiro } from './modelo'
import { paracetamol } from './paracetamol'
import { agentes } from './agentes'
import { toxicologia } from './toxicologia'
import { renal, nefrologia } from './renal'

import { prioridades } from './prioridades'
import { emergencias } from './emergencias'
import { circulacao } from './circulacao'
import { neuroRespiratorio } from './neuro-respiratorio'
import { endocrino } from './endocrino'
import { infeccoes } from './infeccoes'
import { digestivo } from './digestivo'
import { trauma } from './trauma'
import { gestacaoHemato } from './gestacao-hemato'
import { paliativos } from './paliativos'
import { suporte } from './suporte'
const roteiros:Roteiro[] = [...paliativos, ...gestacaoHemato, ...trauma, ...digestivo, ...infeccoes, ...endocrino, ...neuroRespiratorio, ...circulacao, ...prioridades, ...renal, ...toxicologia]
const fichas = new Map(protocolosCondutas.map(p=>[p.id,p]))
function juntar(r:Roteiro):Fluxo {
  const p=fichas.get(r.id)
  if(!p) throw Error('Ficha clínica ausente para '+r.id)
  return {...p,passos:r.passos,fontesFluxo:r.fontesFluxo??[]}
}

const ciatox=fonte('Anvisa · Disque-Intoxicação','https://www.gov.br/anvisa/pt-br/assuntos/agrotoxicos/disque-intoxicacao','Brasil')
const extras: Record<string, ReturnType<typeof fonte>>={
  'hemorragia-pos-parto':fonte('OMS · hemorragia pós-parto','https://www.who.int/publications/i/item/9789240115637','2025'),
  'crise-adrenal':fonte('Society for Endocrinology · crise adrenal','https://www.endocrinology.org/clinical-practice/clinical-guidance/adrenal-crisis/','orientação de emergência'),
  'pcr-adulto':fonte('AHA · suporte avançado em adulto','https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support/','2025'),
  'infeccao-meningite':fonte('OMS · diagnóstico e tratamento da meningite','https://www.who.int/publications/i/item/9789240108042','2025'),
  'infeccao-gram-negativo':fonte('IDSA · Gram-negativos resistentes','https://www.idsociety.org/practice-guideline/amr-guidance/','2026'),
  'infeccao-dengue':fonte('Ministério da Saúde · dengue','https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/svsa/dengue/dengue-diagnostico-e-manejo-clinico-adulto-e-crianca/view','2024'),
  'infeccao-malaria':fonte('Ministério da Saúde · tratamento da malária','https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/svsa/malaria/tratamento/tratamento-de-malaria','Brasil'),
}
export const fluxos:Fluxo[] = [
  ...roteiros.map(juntar), paracetamol, ...agentes, ...suporte, ...emergencias, ...nefrologia,
].map(f=>({...f,fontesFluxo:[
  ...f.fontesFluxo,
  ...(extras[f.id]?[extras[f.id]]:[]),
  ...(['Intoxicações','Animais peçonhentos'].includes(f.categoria)?[ciatox]:[]),
]})).sort((a,b)=>a.titulo.localeCompare(b.titulo,'pt-BR'))
const sinonimos:Record<string,string[]> = {
  'lesao-renal-aguda':['LRA','IRA','insuficiência renal','oligúria','anúria','KDIGO','creatinina','ureia','diurese baixa'],
  'hipercalemia':['hiperpotassemia','hipercaliemia','hiperkalemia','potássio alto','K alto','K+ alto','K'],
  'hipocalemia':['hipopotassemia','hipocaliemia','hipokalemia','potássio baixo','K baixo','K+ baixo','K'],
  'hiponatremia':['sódio baixo','Na baixo','Na','SIADH'], 'hipernatremia':['sódio alto','Na alto','Na','diabetes insípido'],
  'infeccao-sepse':['choque séptico','sepsis'], 'cetoacidose-diabetica':['CAD','DKA'],
  'tep':['embolia pulmonar','TEP'], 'pcr-adulto':['parada','ACLS','RCP'],
  'glomerulonefrite':['hematúria','proteinúria','sedimento ativo','nefrite'],
  'taquiarritmias':['taquicardia','FA','fibrilação atrial','TV','TSV','palpitações','cardioversão'],
  'bradiarritmias':['bradicardia','bloqueio atrioventricular','BAV','marcapasso'],
  'avc-isquemico':['afasia','hemiparesia','déficit focal'], 'avc-hemorragico':['hemiparesia','cefaleia'],
  'hemorragia-subaracnoidea':['cefaleia súbita'], 'estado-mal-epileptico':['convulsão','crise convulsiva','status epilepticus'],
  'insuficiencia-respiratoria':['falta de ar','dispneia','dessaturação','hipoxemia','intubação','VNI'],
  'edema-pulmonar':['falta de ar','dispneia'], 'hda-varicosa':['hematêmese','melena','cirrose'],
  'hda-nao-varicosa':['hematêmese','melena'], 'hemorragia-digestiva-baixa':['hematoquezia','enterorragia'],
  'intoxicacao-exogena':['veneno','overdose','envenenamento','agente desconhecido','chumbinho'],
  'intoxicacao-organofosforados':['agrotóxico','inseticida'], 'intoxicacao-herbicidas':['paraquat','glifosato'],
  'acidente-botropico':['cobra','jararaca','serpente','ofídico'], 'acidente-crotalico':['cobra','cascavel','serpente','ofídico'],
  'acidente-laquetico':['cobra','surucucu','serpente','ofídico'], 'acidente-elapidico':['cobra','coral','serpente','ofídico'],
  'iam-com-supra':['dor torácica','dor no peito','infarto','STEMI'], 'sca-sem-supra':['dor torácica','dor no peito','infarto','NSTEMI'],
  'sdra':['ARDS','ventilação mecânica','prona'], 'intoxicacao-co':['CO','fumaça'],
}
export const indice:Resumo[]=fluxos.map(({id,titulo,categoria,aliases,medicacoes,passos})=>({
  id,titulo,categoria,aliases,termos:[...(sinonimos[id]??[]),...(categoria==='Intoxicações'?['intoxicação','overdose','veneno']:[]),...medicacoes.map(m=>m.nome)],etapas:passos.length,
}))
