import type {Inputs} from './engine'

/** Ramo exibido a partir de achados explícitos; não presume diagnóstico. */
export function caminhoClinico(tipo:string,d:Inputs):string{
 switch(tipo){
  case 'sca':return d.ecg==='Supra/equivalente'?'ECG com supra/equivalente · avaliar reperfusão':d.ecg==='Infradesnivelamento'?'SCA sem supra · avaliar risco e troponina':d.ecg?'ECG sem supra definido · avaliação seriada':'Aguardando interpretação do ECG'
  case 'tep':return d.shock==='Sim'?'Via instável · suporte e confirmação possível':d.shock==='Não'?'Via estável · probabilidade clínica e imagem conforme risco':'Estabilidade ainda não informada'
  case 'sepse':return d.shock==='Sim'?'Hipoperfusão/choque · primeira hora e reavaliação':d.focus?'Foco '+d.focus.toLowerCase()+' · avaliar disfunção orgânica':'Foco e perfusão ainda não definidos'
  case 'avc':return d.ct==='Isquêmico'?'Via isquêmica · elegibilidade e rede':d.ct==='HSA aneurismática'?'Via HSA · aneurisma e hidrocefalia':d.ct?.startsWith('Hemorragia')?'Via hemorrágica · reversão e neurocirurgia':'Imagem cerebral ainda não classificada'
  case 'choque':return d.bleeding==='Sim'?'Mecanismo hemorrágico possível':d.ve==='Sim'?'Mecanismo cardiogênico possível':d.infection==='Sim'?'Mecanismo distributivo séptico possível':d.pericardium==='Sim'||d.pneumo==='Sim'?'Mecanismo obstrutivo possível':'Mecanismo ainda em avaliação; pode ser misto'
  case 'eme':return d.secondresponse==='Persiste'?'Persistência após segunda linha · avaliar refratariedade':d.seizure==='Persistente'?'Crise persistente · avaliar tempo e terapias já recebidas':'Crise e resposta ainda em avaliação'
  case 'cad':return d.type&&d.type!=='Indefinido'?d.type+' · acompanhar K, cetose, acidemia e osmolalidade':'CAD/EHH ainda não classificada'
  case 'pcr':return d.pcr_rosc==='1'?'RCE · cuidados pós-parada':d.pcr_rhythm==='FV'||d.pcr_rhythm==='TV sem pulso'?'Ritmo chocável':d.pcr_rhythm?'Ritmo não chocável':'Ritmo ainda não informado'
  case 'ira':return d.support?'Suporte atual: '+d.support:'Oxigenação, ventilação e via aérea em avaliação'
  case 'anafilaxia':return d.circulation==='Hipotensão/síncope'||d.breathing==='Estridor'?'Comprometimento circulatório ou respiratório':'Critérios clínicos ainda em avaliação'
  case 'trauma':return d.bleed==='Sim'?'X: hemorragia exsanguinante · controle imediato':'XABCDE · avaliação primária'
  default:return 'Avaliação clínica por etapas'
 }
}
