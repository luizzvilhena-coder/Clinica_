'use client'

import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, SEDATIVOS, glasgowTotal, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { imprimirEvolucoes } from '@/lib/print-documentos'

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

  if (s.dvaSim) {
    const drogas=DVAS.flatMap(d=>{const x=s.dva[d.k];return x&&(x.conc||x.vazao)?[d.n.toUpperCase()+(x.conc?' '+x.conc+' '+d.unidade.toUpperCase():'')+(x.vazao?' A '+x.vazao+' ML/H':'')]:[]})
    sections.push('DROGAS VASOATIVAS: ' + (drogas.length ? drogas.join(', ') : 'EM USO, DOSE NÃO INFORMADA'))
  } else sections.push('DROGAS VASOATIVAS: NÃO EM USO')
  sections.push('SEDOANALGESIA / NEUROLÓGICO: '+sedationText(s))
  sections.push('SUPORTE RESPIRATÓRIO: '+respiratoryText(s))

  const dispositivos:string[]=[]
  if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))dispositivos.push((s.o2Interface==='iot'?'IOT':'TQT')+(s.viaAereaImplante?' DESDE '+s.viaAereaImplante:''))
  if(s.sngSim)dispositivos.push('SNG/SNE'+(s.sngImplante?' DESDE '+s.sngImplante:''))
  if(s.svdSim)dispositivos.push('SVD'+(s.svdImplante?' DESDE '+s.svdImplante:''))
  if(s.cvcSim)dispositivos.push('CVC'+(s.cvcTxt?' '+s.cvcTxt:'')+(s.cvcImplante?' DESDE '+s.cvcImplante:''))
  if(s.outrosDispositivosSim)dispositivos.push(...s.outrosDispositivos.filter(Boolean))
  if(s.drenoSim)dispositivos.push(...s.drenos.filter(Boolean))
  if(s.hdSim&&s.hdTxt)dispositivos.push('HEMODIÁLISE: '+s.hdTxt)
  if(dispositivos.length)sections.push('DISPOSITIVOS: '+dispositivos.join('; '))

  const dateShort=(value?:string)=>value&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('/'):value||''
  const atbAtuais=s.atbSim?s.atbs.filter(a=>a.nome.trim()).map(a=>a.nome.toUpperCase()+(a.conc?' '+a.conc:'')+(a.vazao?' A '+a.vazao:'')+(a.data?' — DI '+dateShort(a.data):'')):[]
  if(atbAtuais.length)sections.push('ANTIBIÓTICOS ATUAIS: '+atbAtuais.join('; '))
  const atbPrevios=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome.trim()).map(a=>a.nome.toUpperCase()+(a.data?' — '+dateShort(a.data):'')+(a.fim?' A '+dateShort(a.fim):'')):[]
  if(atbPrevios.length)sections.push('ANTIBIÓTICOS PRÉVIOS: '+atbPrevios.join('; '))
  const culturas=CULTURAS.filter(nome=>s.culturas?.[nome]?.on).map(nome=>{const c=s.culturas[nome];return nome.toUpperCase()+(c.data?' — '+dateShort(c.data):'')+(c.detalhe?' — '+c.detalhe:'')})
  culturas.push(...(s.outrasCulturas||[]).filter(c=>c.texto.trim()).map(c=>c.texto+(c.data?' — '+dateShort(c.data):'')))
  if(culturas.length)sections.push('CULTURAS: '+culturas.join('; '))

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

  const labs: string[] = []
  const addLab = (label: string, value?: string, unit = '') => {
    if (String(value ?? '').trim()) labs.push(label + ' ' + String(value).trim() + unit)
  }
  addLab('HEMOGLOBINA', s.hb, ' G/DL')
  addLab('HEMATÓCRITO', s.ht, ' %')
  addLab('LEUCÓCITOS', s.leuco, ' /MM³' + (s.padraoLeuco ? ' (' + s.padraoLeuco.toUpperCase() + ')' : ''))
  addLab('PLAQUETAS', s.plaquetas, ' /MM³')
  addLab('SÓDIO', s.sodio, ' MEQ/L')
  addLab('POTÁSSIO', s.potassio, ' MEQ/L')
  addLab('MAGNÉSIO', s.magnesio, ' MG/DL')
  addLab('TP', s.tp, ' S')
  addLab('TTPA', s.ttpa, ' S')
  addLab('INR', s.inr)
  addLab('TGO', s.tgo, ' U/L')
  addLab('TGP', s.tgp, ' U/L')
  addLab('CREATININA', s.creat, ' MG/DL')
  addLab('UREIA', s.ureia, ' MG/DL')
  const gas = gasometryText(s)
  if (gas) labs.push(gas)
  if (s.outrosLaboratorios?.trim()) labs.push('OUTROS EXAMES: ' + s.outrosLaboratorios.trim())
  if (labs.length) sections.push('AO LABORATÓRIO: ' + labs.join(', '))

  return concordancia(sections.join('\n'),s.sexo)
}

export function EvolucaoPlantaoButton({ plantao }: { plantao: Plantao }) {
  const gerar = () => {
    const rows=Array.from({length:10},(_,index)=>{const stored=loadLeito(index+1);if(!stored)return null;return {n:index+1,s:stored.data,texto:evolutionText(stored.data)}}).filter(Boolean) as {n:number;s:LeitoState;texto:string}[]
    if(!rows.length)return alert('Nenhum leito preenchido.')
    imprimirEvolucoes(rows,plantao,localStorage.getItem('uti-painel:hospital')||'')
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
