'use client'

import { FileDown } from 'lucide-react'
import { DVAS, SEDATIVOS, glasgowTotal, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadTextPdf } from '@/lib/pdf-download'

function esc(value: string) {
  return String(value || '').replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }
    return map[char] || char
  })
}

function informed(value?: string, fallback = 'NÃO INFORMADO') {
  const text = String(value || '').trim()
  return text || fallback
}

function concordancia(value: string, sexo: LeitoState['sexo']) {
  const fem=sexo==='Feminino'
  const pares:[string,string][]=[['NORMOCÁRDICO','NORMOCÁRDICA'],['TAQUICÁRDICO','TAQUICÁRDICA'],['BRADICÁRDICO','BRADICÁRDICA'],['NORMOTENSO','NORMOTENSA'],['HIPOTENSO','HIPOTENSA'],['HIPERTENSO','HIPERTENSA'],['EUGLICÊMICO','EUGLICÊMICA'],['HIPERGLICÊMICO','HIPERGLICÊMICA'],['HIPOGLICÊMICO','HIPOGLICÊMICA'],['EUPNEICO','EUPNEICA'],['ACOPLADO','ACOPLADA'],['SINCRÔNICO','SINCRÔNICA'],['ANÚRICO','ANÚRICA']]
  let result=value.toUpperCase()
  for(const [masc,mulher] of pares) result=result.replaceAll(masc,fem?mulher:masc).replaceAll(mulher,fem?mulher:masc)
  return result.replaceAll('(A)','').replaceAll('[A]','')
}

function tendency(value?: string) {
  const map: Record<string, string> = {
    'Tendência a Taqui': 'TENDENDO A TAQUICARDIA',
    'Tendência a Bradi': 'TENDENDO A BRADICARDIA',
    'Tendência a Hipo': 'TENDENDO A HIPOTENSÃO',
    'Tendência a Hiper': 'TENDENDO A HIPERTENSÃO',
    'Tendendo a taquicardia': 'TENDENDO A TAQUICARDIA',
    'Tendendo a bradicardia': 'TENDENDO A BRADICARDIA',
    'Tendendo a hipotensão': 'TENDENDO A HIPOTENSÃO',
    'Tendendo a hipertensão': 'TENDENDO A HIPERTENSÃO',
  }
  const text = String(value || '').trim()
  return (map[text] || text || 'NÃO INFORMADO').toUpperCase()
}

function respiratoryText(s: LeitoState) {
  if (!s.o2Sim) return 'EUPNEICO(A) EM AR AMBIENTE'

  const interfaceName = String(s.o2Interface || '').toLowerCase()
  if (interfaceName !== 'iot' && interfaceName !== 'tqt') {
    return 'EM SUPORTE DE O2 POR ' + informed(s.o2Interface).toUpperCase()
  }

  const parts: string[] = []
  parts.push(interfaceName === 'iot' ? 'EM IOT + VM' : 'EM TQT + VM')
  if (s.vmAcoplado) parts.push('ACOPLADO(A)')
  if (s.vmSincronico) parts.push('SINCRÔNICO(A)')
  if (s.vmModo) parts.push('MODO ' + s.vmModo.toUpperCase())
  if (s.vmParams) parts.push(s.vmParams.toUpperCase())
  return parts.join(', ')
}

function sedationText(s: LeitoState) {
  const pupilas = s.pupilas ? ', PUPILAS ' + s.pupilas.toUpperCase() : ''
  if (!s.sedoSim) {
    const g = glasgowTotal(s)
    return (g !== null ? 'GLASGOW ' + g : 'GLASGOW NÃO INFORMADO') + (s.neuroDescricao ? ', ' + s.neuroDescricao.toUpperCase() : '') + pupilas
  }
  const drugs = SEDATIVOS.filter((item) => s.sedo[item.k]?.on).map((item) => {
    const rate=s.sedo[item.k]?.vazao
    return item.n + (rate ? ' ' + rate + ' ML/H' : '')
  })
  return 'EM SEDOANALGESIA' + (drugs.length ? ' COM ' + drugs.join(', ').toUpperCase() : '') + (s.rass ? ', RASS ' + s.rass.split(' ')[0] : '') + (s.bps ? ', BPS ' + s.bps : '') + pupilas
}

function glucoseText(s: LeitoState) {
  if (s.glicemia === 'Sem registro de glicemias') return 'SEM REGISTRO DE GLICEMIAS'
  if (!s.glicemia) return 'GLICEMIA NÃO INFORMADA'

  let text = s.glicemia.toUpperCase()
  if (s.glicemiaValor) text += ' (' + s.glicemiaValor + ' MG/DL)'
  return text
}

function gasometryText(s: LeitoState) {
  const values: string[] = []
  if (s.gaso?.ph) values.push('PH ' + s.gaso.ph)
  if (s.gaso?.pco2) values.push('PCO2 ' + s.gaso.pco2)
  if (s.gaso?.po2) values.push('PO2 ' + s.gaso.po2)
  if (s.gaso?.hco3) values.push('HCO3 ' + s.gaso.hco3)
  if (s.gaso?.be) values.push('BE ' + s.gaso.be)
  return values.length ? 'GASOMETRIA: ' + values.join(', ') : ''
}

function evolutionText(s: LeitoState) {
  const sections: string[] = []

  sections.push(respiratoryText(s))
  sections.push(sedationText(s))
  if (s.dvaSim) {
    const drogas=DVAS.flatMap(d=>{const x=s.dva[d.k];return x&&(x.conc||x.vazao)?[d.n.toUpperCase()+(x.conc?' '+x.conc+' '+d.unidade.toUpperCase():'')+(x.vazao?' A '+x.vazao+' ML/H':'')]:[]})
    sections.push('EM USO DE DROGAS VASOATIVAS' + (drogas.length ? ': ' + drogas.join(', ') : ''))
  } else sections.push('HEMODINAMICAMENTE ESTÁVEL, SEM USO DE DROGAS VASOATIVAS')

  const controls: string[] = [tendency(s.fc), tendency(s.pa)]
  if (s.febreSim) {
    controls.push('FEBRIL, TEMPERATURA MÁXIMA ' + informed(s.temp) + '°C')
  } else if (s.temp) {
    controls.push('AFEBRIL, TÁXIMA ' + s.temp + '°C')
  } else {
    controls.push('SEM REGISTRO DE FEBRE')
  }
  sections.push('AOS CONTROLES: ' + controls.join(', '))

  let urine = 'DIURESE NÃO INFORMADA'
  if (s.svdSim) {
    urine = 'DIURESE POR SVD'
    if (s.svdDebito) urine += ' DE ' + s.svdDebito + ' ML'
  } else if (s.diureseSemSvd === 'anurico') {
    urine = 'DIURESE AUSENTE (ANÚRICO[A])'
  } else if (s.diureseSemSvd === 'fralda') {
    urine = 'DIURESE EM FRALDA'
  }
  if (s.balanco) urine += ', BH ' + s.balanco + ' ML'
  sections.push(urine)

  const nutrition: string[] = []
  nutrition.push(s.dietaVia ? 'EM DIETA ' + s.dietaVia.toUpperCase() : 'DIETA NÃO INFORMADA')
  nutrition.push(glucoseText(s))
  if (s.evac === 'sim') nutrition.push('EVACUAÇÕES PRESENTES')
  else if (s.evac === 'nao') nutrition.push('SEM REGISTRO DE EVACUAÇÕES NO PERÍODO')
  else nutrition.push('EVACUAÇÕES NÃO INFORMADAS')
  sections.push(nutrition.join(', '))

  // Adult reference intervals are approximate; interpret with local lab ranges and clinical context.
  const labs: string[] = []
  const numeric=(raw?:string)=>{const v=String(raw||'').trim().replace(/\s/g,'');if(!v)return null;const normalized=v.includes(',')?v.replace(/\./g,'').replace(',','.'):v;const n=Number(normalized);return Number.isFinite(n)?n:null}
  const abnormal=(raw:string|undefined,low:number,high:number,below:string,above:string,code:string,unit:string,scale=1)=>{
    const n=numeric(raw);if(n===null)return
    const v=n*scale
    if(v<low||v>high)labs.push((v<low?below:above)+' '+code+' '+String(raw).trim()+' '+unit)
  }
  abnormal(s.hb,s.sexo==='Feminino'?12:13,s.sexo==='Feminino'?16:17,'ANEMIA','HEMOGLOBINA ELEVADA','HB','G/DL')
  abnormal(s.ht,s.sexo==='Feminino'?36:40,s.sexo==='Feminino'?46:52,'HEMATÓCRITO BAIXO','HEMATÓCRITO ELEVADO','HT','%')
  // Leukocytes/platelets may be entered in thousands (e.g. 12.5) or absolute count (12500).
  const count=(raw?:string)=>{const n=numeric(raw);return n===null?null:n<100?n*1000:n}
  const leuco=count(s.leuco)
  if(leuco!==null&&(leuco<4000||leuco>11000))labs.push((leuco<4000?'LEUCOPENIA':'LEUCOCITOSE')+' LEUCO '+s.leuco+' /MM³'+(s.padraoLeuco?' ('+s.padraoLeuco.toUpperCase()+')':''))
  const plaq=count(s.plaquetas)
  if(plaq!==null&&(plaq<150000||plaq>450000))labs.push((plaq<150000?'TROMBOCITOPENIA':'TROMBOCITOSE')+' PLAQ '+s.plaquetas+' /MM³')
  abnormal(s.sodio,135,145,'HIPONATREMIA','HIPERNATREMIA','NA','MEQ/L')
  abnormal(s.potassio,3.5,5.0,'HIPOCALEMIA','HIPERCALEMIA','K','MEQ/L')
  abnormal(s.magnesio,1.7,2.4,'HIPOMAGNESEMIA','HIPERMAGNESEMIA','MG','MG/DL')
  abnormal(s.creat,0.6,1.3,'CREATININA REDUZIDA','CREATININA ELEVADA','CR','MG/DL')
  abnormal(s.ureia,15,45,'UREIA REDUZIDA','UREIA ELEVADA','UR','MG/DL')
  abnormal(s.inr,0.8,1.2,'INR REDUZIDO','INR ELEVADO','INR','')
  abnormal(s.tgo,0,40,'TGO REDUZIDA','TGO ELEVADA','TGO','U/L')
  abnormal(s.tgp,0,41,'TGP REDUZIDA','TGP ELEVADA','TGP','U/L')
  // TP/TTPA are omitted here: ranges depend strongly on reagent and anticoagulant therapy.
  const ph=numeric(s.gaso?.ph)
  if(ph!==null&&(ph<7.35||ph>7.45))labs.push((ph<7.35?'ACIDEMIA':'ALCALEMIA')+' PH '+s.gaso.ph)
  const hco=numeric(s.gaso?.hco3)
  if(hco!==null&&(hco<22||hco>26))labs.push((hco<22?'BICARBONATO REDUZIDO':'BICARBONATO ELEVADO')+' HCO3 '+s.gaso.hco3+' MMOL/L')
  if(s.outrosLaboratorios?.trim())labs.push('OUTROS EXAMES: '+s.outrosLaboratorios.trim().toUpperCase())
  if(labs.length)sections.push('ALTERAÇÕES LABORATORIAIS: '+labs.join(', '))
  // Normal measurements are intentionally omitted from the narrative.

  return concordancia(sections.join('. ') + '.',s.sexo)
}

export function EvolucaoPlantaoButton({ plantao }: { plantao: Plantao }) {
  const gerar = () => {
    const sections=Array.from({length:10},(_,index)=>{const stored=loadLeito(index+1);if(!stored)return null;return {heading:'LEITO '+String(index+1).padStart(2,'0')+(stored.data.iniciais?' - '+stored.data.iniciais:''),lines:[evolutionText(stored.data)]}}).filter(Boolean) as {heading:string;lines:string[]}[]
    if(!sections.length)return alert('Nenhum leito preenchido.')
    downloadTextPdf('evolucoes-'+(plantao.data||'plantao')+'.pdf','EVOLUÇÕES UTI - '+(plantao.turno||'PLANTÃO'),sections)
  }

  return (
    <button
      type="button"
      onClick={gerar}
      className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary"
    >
      <FileDown className="size-4" />
      PDF de evoluções por leito
    </button>
  )
}