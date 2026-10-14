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

  // Única fonte dos exames: caixa de laboratório corrido; não duplicar histórico.
  const labs: string[] = []
  const numeric=(raw:string)=>{const t=raw.trim();const n=Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t);return Number.isFinite(n)?n:null}
  const source=(s.outrosLaboratorios||'').trim()
  const entries=source.split(/[;,\n\/]+/).map(x=>x.trim()).filter(Boolean)
  for(const entry of entries){
    const match=entry.match(/^(leuc(?:o|ócitos)?|leuc[oó]citos|k|pot[aá]ssio|na|s[oó]dio|cr|creatinina|hb|hemoglobina|plaquetas|plaq|mg|magn[eé]sio|ur|ureia)\s*[:=\-]?\s*(\d+(?:[.,]\d+)?)/i)
    if(!match)continue
    const key=match[1].toLowerCase(),raw=match[2],value=numeric(raw)
    if(value===null)continue
    const emit=(lo:number,hi:number,low:string,high:string,unit:string,v=value)=>{if(v<lo||v>hi)labs.push((v<lo?low:high)+' '+raw+'('+unit+')')}
    if(/^leuc/.test(key)){const v=value<100?value*1000:value;emit(4000,11000,'LEUCOPENIA','LEUCOCITOSE','/mm³',v)}
    else if(key==='k'||key.startsWith('pot'))emit(3.5,5,'HIPOCALEMIA','HIPERCALEMIA','mEq/L')
    else if(key==='na'||key.startsWith('só')||key.startsWith('so'))emit(135,145,'HIPONATREMIA','HIPERNATREMIA','mEq/L')
    else if(key==='cr'||key.startsWith('creat'))emit(0.6,1.3,'CREATININA REDUZIDA','CREATININA ELEVADA','mg/dL')
    else if(key==='hb'||key.startsWith('hemo'))emit(s.sexo==='Feminino'?12:13,s.sexo==='Feminino'?16:17,'ANEMIA','HEMOGLOBINA ELEVADA','g/dL')
    else if(key==='plaq'||key.startsWith('plaquet'))emit(150000,450000,'TROMBOCITOPENIA','TROMBOCITOSE','/mm³',value<100?value*1000:value)
    else if(key==='mg'||key.startsWith('magn'))emit(1.7,2.4,'HIPOMAGNESEMIA','HIPERMAGNESEMIA','mg/dL')
    else if(key==='ur'||key.startsWith('ure'))emit(15,45,'UREIA REDUZIDA','UREIA ELEVADA','mg/dL')
  }
  if(source)sections.push('LABORATÓRIO: '+source.toUpperCase())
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