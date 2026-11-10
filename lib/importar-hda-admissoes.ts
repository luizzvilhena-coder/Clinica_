export type AdmissaoImportada = {local:string;data:string;texto:string}
export type RegistroImportado = {nome:string;data:string;texto:string}
export type ImportacaoProntuario = {hda:string;admissoes:AdmissaoImportada[];imagens:RegistroImportado[];especialistas:RegistroImportado[];evolucao:string;exameFisico:string}

const setores = 'SALA\\s+VERMELHA|SALA\\s+AMARELA|UTI(?:\\s+ADULTO)?|CTI|SV|SA|ENFERMARIA|PRONTO[ -]SOCORRO'
const dataFonte = '(?:\\d{1,2}\\s*(?:[/.-]|DO|DE)\\s*\\d{1,2}(?:\\s*[/.-]\\s*\\d{2,4})?|\\d{4})'
const regioes='CR[AÂ]NIO|T[OÓ]RAX|ABD[OÔ]ME(?:N)?(?: TOTAL)?|PELVE|COLUNA(?: CERVICAL| TOR[AÁ]CICA| LOMBAR)?|SEIOS DA FACE|VIAS URIN[AÁ]RIAS|MEMBROS? (?:SUPERIORES?|INFERIORES?)'
const imagem=`(?:ANGIOTOMOGRAFIA|TOMOGRAFIA(?: COMPUTADORIZADA)?|TC|RADIOGRAFIA|RX|RESSON[AÂ]NCIA(?: MAGN[EÉ]TICA)?|RM|ULTRASSONOGRAFIA|ULTRASSOM|USG)(?:[ \\t]+(?:DE[ \\t]+)?(?:${regioes})(?:[ \\t]+E[ \\t]+(?:${regioes}))*)?|ECOCARDIOGRAMA(?: TRANSTOR[AÁ]CICO| TRANSESOF[AÁ]GICO)?|DOPPLER(?: VENOSO| ARTERIAL)?`
const especialidade='CIRURGIA (?:GERAL|VASCULAR|TOR[AÁ]CICA|CARD[IÍ]ACA)|NEUROCIRURGIA|NEFROLOGIA|NEFRO|CARDIOLOGIA|CARDIO|NEUROLOGIA|NEURO|INFECTOLOGIA|INFECTO|PNEUMOLOGIA|PNEUMO|GASTROENTEROLOGIA|GASTRO|ENDOCRINOLOGIA|ENDOCRINO|ORTOPEDIA|UROLOGIA|HEMATOLOGIA|ONCOLOGIA|REUMATOLOGIA|PSIQUIATRIA|GERIATRIA|NUTROLOGIA|NUTRI[CÇ][AÃ]O|FISIOTERAPIA|FONOAUDIOLOGIA|CUIDADOS PALIATIVOS|CIR[UÚ]RGICA|CIRURGIA'
const parecer=`(?:(?:AVALIA[CÇ][AÃ]O|PARECER)(?:[ \\t]+D[AO])?[ \\t]+)?(?:${especialidade})`
const titulo = `${imagem}|${parecer}|H\\.?\\s*D\\.?\\s*A\\.?|HIST[OÓ]RIA DA DOEN[CÇ]A ATUAL|ADMISS[AÃ]O(?:\\s+(?:NO?\\s+|NA\\s+)?(?:${setores}|HOSPITALAR))?|${setores}|EVOLU[CÇ][AÃ]O(?:\\s+(?:CL[IÍ]NICA|DI[AÁ]RIA))?|EXAME\\s+F[IÍ]SICO|E\\.F\\.?`
const normalizar = (v:string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase()

function dataISO(valor:string,ano:number){
 const v=valor.replace(/\s*(?:DO|DE)\s*/gi,'/').replace(/\s/g,'')
 const m=/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/.exec(v)||/^(\d{2})(\d{2})$/.exec(v)
 if(!m)return ''
 const a=m[3]?(m[3].length===2?2000+Number(m[3]):Number(m[3])):ano
 const d=new Date(Date.UTC(a,Number(m[2])-1,Number(m[1])))
 return d.getUTCFullYear()===a&&d.getUTCMonth()===Number(m[2])-1&&d.getUTCDate()===Number(m[1])?`${a}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''
}

/** Só separa por títulos reconhecíveis; mencionar um setor no corpo não abre admissão. */
export function extrairHdaAdmissoes(texto:string,ano=new Date().getFullYear()):ImportacaoProntuario|null{
 const raw=texto.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ')
 const re=new RegExp(`(^|[\\n#•][ \\t]*|[ \\t]+)(${titulo})(?![A-Za-zÀ-ÿ])(?:[ \\t]*\\(?(${dataFonte})\\)?)?[ \\t]*([:：–—-]?[ \\t]*)`,'gim')
 const encontrados=[...raw.matchAll(re)].filter(m=>{
  const nome=normalizar(m[2]),prefixo=m[1],inicio=(m.index||0)+prefixo.length
  const linha=prefixo.includes('\n')||inicio===0||raw.slice(0,inicio).trim()===''
  const marcado=/[#•]/.test(prefixo),data=!!m[3],pontuado=/[:：–—-]/.test(m[4])
  const setor=new RegExp(`^(?:${setores})$`,'i').test(nome)
  if(setor)return marcado||data||linha&&(pontuado||raw.slice(inicio+m[0].length-prefixo.length).startsWith('\n')||inicio+m[0].length-prefixo.length===raw.length)
  return linha||marcado||pontuado||data
 })
 if(!encontrados.length)return raw.trim()?{hda:raw.trim(),admissoes:[],imagens:[],especialistas:[],evolucao:'',exameFisico:''}:null
 const out:ImportacaoProntuario={hda:raw.slice(0,encontrados[0].index).trim(),admissoes:[],imagens:[],especialistas:[],evolucao:'',exameFisico:''}
 for(let i=0;i<encontrados.length;i++){
  const m=encontrados[i],nome=normalizar(m[2]),fim=encontrados[i+1]?.index??raw.length
  const corpo=raw.slice((m.index||0)+m[0].length,fim).trim()
  if(!corpo)continue
  if(/^(H\.?\s*D\.?\s*A\.?|HISTORIA DA DOENCA ATUAL)$/.test(nome))out.hda=[out.hda,corpo].filter(Boolean).join('\n\n')
  else if(/^EVOLUCAO/.test(nome))out.evolucao=[out.evolucao,corpo].filter(Boolean).join('\n\n')
  else if(/^(EXAME FISICO|E\.F\.?)$/.test(nome))out.exameFisico=[out.exameFisico,corpo].filter(Boolean).join('\n\n')
  else if(new RegExp(`^(?:${imagem})$`,'i').test(m[2]))out.imagens.push({nome:normalizar(m[2]).replace(/^TOMOGRAFIA(?: COMPUTADORIZADA)?/,'TC'),data:dataISO(m[3]||'',ano),texto:corpo})
  else if(new RegExp(`^(?:${parecer})$`,'i').test(m[2])){
   const original=nome.replace(/^(?:AVALIACAO|PARECER)(?: D[AO])?\s+/,'')
   const aliases:Record<string,string>={NEFRO:'Nefrologia',CARDIO:'Cardiologia',NEURO:'Neurologia',INFECTO:'Infectologia',PNEUMO:'Pneumologia',GASTRO:'Gastroenterologia',ENDOCRINO:'Endocrinologia',CIRURGICA:'Cirurgia Geral',CIRURGIA:'Cirurgia Geral'}
   out.especialistas.push({nome:aliases[original]||original,data:dataISO(m[3]||'',ano),texto:corpo})
  }
  else{
   let local=nome.replace(/^ADMISSAO\s*/,'').replace(/^(?:NO|NA|N)\s+/,'')
   local=local==='SV'?'SALA VERMELHA':local==='SA'?'SALA AMARELA':local==='HOSPITALAR'?'HOSPITAL':local
   out.admissoes.push({local,data:dataISO(m[3]||'',ano),texto:corpo})
  }
 }
 return out
}
