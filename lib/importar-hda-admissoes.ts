export type AdmissaoImportada={local:string;data:string;texto:string}
export type RegistroImportado={nome:string;data:string;texto:string}
export type ImportacaoProntuario={hda:string;admissoes:AdmissaoImportada[];imagens:RegistroImportado[];especialistas:RegistroImportado[];evolucao:string;exameFisico:string}

const setores='SALA\\s+VERMELHA|SALA\\s+AMARELA|UTI(?:\\s+ADULTO)?|CTI|SV|SA|ENFERMARIA|PRONTO[ -]SOCORRO'
const dataFonte='(?:\\d{1,2}\\s*(?:[/.-]|DO|DE)\\s*\\d{1,2}(?:\\s*[/.-]\\s*\\d{2,4})?|\\d{4})'
const regioes='CR[AÂ]NIO|T[OÓ]RAX|ABD[OÔ]ME(?:N)?(?: TOTAL)?|PELVE|COLUNA(?: CERVICAL| TOR[AÁ]CICA| LOMBAR)?|VIAS URIN[AÁ]RIAS'
const imagem=`(?:TC|TOMOGRAFIA(?: COMPUTADORIZADA)?|RX|RADIOGRAFIA|RM|RESSON[AÂ]NCIA|USG|ULTRASSONOGRAFIA|ECOCARDIOGRAMA|DOPPLER)(?:[ \\t]+(?:DE[ \\t]+)?(?:${regioes}))?`
const especialidade='NEFROLOGIA|NEFRO|CARDIOLOGIA|CARDIO|NEUROCIRURGIA|NEUROLOGIA|NEURO|VASCULAR|INFECTOLOGIA|INFECTO|PNEUMOLOGIA|PNEUMO|CIRURGIA(?: GERAL| VASCULAR| TOR[AÁ]CICA| CARD[IÍ]ACA)?|CIR[UÚ]RGICA|NUTRI[CÇ][AÃ]O|FISIOTERAPIA|FONOAUDIOLOGIA|GASTROENTEROLOGIA|ENDOCRINOLOGIA|ORTOPEDIA|UROLOGIA|HEMATOLOGIA|ONCOLOGIA|PSIQUIATRIA|CUIDADOS PALIATIVOS'
const parecer=`(?:(?:AVALIA[CÇ][AÃ]O|PARECER)(?:[ \\t]+D[AO])?[ \\t]+)?(?:${especialidade})`
const titulo=`H\\.?\\s*D\\.?\\s*A\\.?|HIST[OÓ]RIA DA DOEN[CÇ]A ATUAL|ADMISS[AÃ]O(?:[ \\t]+(?:NO?\\s+|NA\\s+)?(?:${setores}|HOSPITALAR))?|${setores}|${imagem}|${parecer}|EVOLU[CÇ][AÃ]O(?:[ \\t]+(?:CL[IÍ]NICA|DI[AÁ]RIA))?|EXAME[ \\t]+F[IÍ]SICO|E\\.F\\.?`
const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase()
function dataISO(valor:string,ano:number){
 const v=valor.replace(/\s*(?:DO|DE)\s*/gi,'/').replace(/\s/g,'')
 const m=/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/.exec(v)||/^(\d{2})(\d{2})$/.exec(v);if(!m)return ''
 const a=m[3]?(m[3].length===2?2000+Number(m[3]):Number(m[3])):ano,d=new Date(Date.UTC(a,Number(m[2])-1,Number(m[1])))
 return d.getUTCFullYear()===a&&d.getUTCMonth()===Number(m[2])-1&&d.getUTCDate()===Number(m[1])?`${a}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''
}
function setorLocal(nome:string){let x=nome.replace(/^ADMISSAO\s*/,'').replace(/^(?:NO|NA|N)\s+/,'');return x==='SV'?'SALA VERMELHA':x==='SA'?'SALA AMARELA':x==='HOSPITALAR'?'HOSPITAL':x}
export function extrairHdaAdmissoes(texto:string,ano=new Date().getFullYear()):ImportacaoProntuario|null{
 const raw=texto.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ')
 // Aceita títulos em linha, após #/colchetes e formatos como [08/11 CTI].
 const normalizado=raw.replace(/[\[\](){}]/g,' ').replace(/(^|[ \t])([0-3]?\d)\s*(?:DO|DE|[/.-])\s*([01]?\d)\s+(SV|SA|CTI|UTI|SALA VERMELHA|SALA AMARELA)(?=\s*[:：–—-]|\s|$)/gim,'$1$4 $2/$3')
 // A data pode vir colada ao título ou depois de dois-pontos/hífen:
 // "CTI 08/11", "CTI - 08/11", "CTI: 08/11" e "[8 do 11 CTI]".
 const re=new RegExp(`(^|[\\n#•][ \\t]*|[ \\t]+)(${titulo})(?![A-Za-zÀ-ÿ])(?:[ \\t]*(?:[:：–—-][ \\t]*)?\\[?(${dataFonte})\\]?)?[ \\t]*([:：–—-]?[ \\t]*)`,'gim')
 const encontrados=[...normalizado.matchAll(re)].filter(m=>{
  const nome=normalizar(m[2]),prefixo=m[1],inicio=(m.index||0)+prefixo.length,linha=prefixo.includes('\n')||inicio===0,marcado=/[#•]/.test(prefixo),data=!!m[3],pontuado=/[:：–—-]/.test(m[4])
  const setor=new RegExp(`^(?:${setores})$`,'i').test(nome),ehImagem=new RegExp(`^(?:${imagem})$`,'i').test(m[2]),ehParecer=new RegExp(`^(?:${parecer})$`,'i').test(m[2]);
  const proximo=normalizado.slice((m.index||0)+m[0].length)
  const inicioBloco=linha||marcado||/[.;:!?]\s*$/.test(normalizado.slice(0,m.index||0))
  return setor?(marcado||data||inicioBloco&&pontuado||linha&&proximo.startsWith('\n')):ehImagem?(marcado||data||inicioBloco&&pontuado||linha&&/^\s*\n/.test(proximo)):ehParecer?(linha||marcado||data):(linha||marcado||pontuado||data)
 })
 const vazio={hda:'',admissoes:[],imagens:[],especialistas:[],evolucao:'',exameFisico:''} as ImportacaoProntuario
 if(!encontrados.length)return raw.trim()?{...vazio,hda:raw.trim()}:null
 const out={...vazio,hda:normalizado.slice(0,encontrados[0].index).trim()}
 for(let i=0;i<encontrados.length;i++){
  const m=encontrados[i],nome=normalizar(m[2]),fim=encontrados[i+1]?.index??normalizado.length,corpo=normalizado.slice((m.index||0)+m[0].length,fim).trim();if(!corpo)continue
  if(/^(HDA|HISTORIA DA DOENCA ATUAL)$/.test(nome))out.hda=[out.hda,corpo].filter(Boolean).join('\n\n')
  else if(/^EVOLUCAO/.test(nome))out.evolucao=[out.evolucao,corpo].filter(Boolean).join('\n\n')
  else if(/^(EXAME FISICO|E\.F\.?)/.test(nome))out.exameFisico=[out.exameFisico,corpo].filter(Boolean).join('\n\n')
  else if(new RegExp(`^(?:${imagem})$`,'i').test(m[2]))out.imagens.push({nome:normalizar(m[2]).replace(/^TOMOGRAFIA(?: COMPUTADORIZADA)?/,'TC'),data:dataISO(m[3]||'',ano),texto:corpo})
  else if(new RegExp(`^(?:${parecer})$`,'i').test(m[2])){const n=nome.replace(/^(?:AVALIACAO|PARECER)(?: D[AO])?\s+/,'');const aliases:Record<string,string>={NEFRO:'Nefrologia',CARDIO:'Cardiologia',NEURO:'Neurologia',VASCULAR:'Vascular','CIRURGIA VASCULAR':'Vascular',INFECTO:'Infectologia',PNEUMO:'Pneumologia',CIRURGICA:'Cirurgia Geral'};out.especialistas.push({nome:aliases[n]||n,data:dataISO(m[3]||'',ano),texto:corpo})}
  else out.admissoes.push({local:setorLocal(nome),data:dataISO(m[3]||'',ano),texto:corpo})
 }
 return out
}

