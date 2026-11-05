'use client'
import { pendenciasVisiveisP6 } from './pendencias-alertas-p6'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, SEDATIVOS, PROBLEMAS, isProblemaAtivo, detalheLaboratorialProblema, PENDENCIAS, isPendenciaAtiva, calcTfg, condutasAutomaticas, prescricaoAuto, itemPontualOuCondicional, doseDva, pendenciasAutomaticasP6, type LeitoState } from '@/lib/uti'
import { LAB_FIELDS, currentLab, labTrend, parseLabText } from '@/lib/lab-history'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadPlantaoColumnsPdf } from '@/lib/pdf-download'
const preserveCodes=(v:string)=>String(v||'').replace(/\b(svd|tot|tqt|cvc|sng|sne|tev|lamg|aas|atb|atbs|d1|df|hd|trs|rx|tc)\b/gi,m=>m.toUpperCase())
const sentence=(v:string)=>String(v||'').toLocaleLowerCase('pt-BR').replace(/(^|[.!?]\s+)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toLocaleUpperCase('pt-BR'))
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-');return y&&m&&d?`${d.padStart(2,'0')}/${m.padStart(2,'0')}/${y}`:iso}
const ul=(a:string[],vazio='—')=>a.length?'<ul>'+a.map(x=>'<li>'+e(preserveCodes(sentence(x)))+'</li>').join('')+'</ul>':'<p>'+e(preserveCodes(sentence(vazio)))+'</p>'
const dataCurta=(iso:string)=>iso?dataExt(iso):''
const linhaLab=(s:LeitoState,_hoje:string)=>{
 const historico=[...(s.labHistory||[])].filter(x=>x.date).sort((a,b)=>b.date.localeCompare(a.date))
 if(historico.length){const x=historico[0];return dataExt(x.date)+' — '+(x.text||Object.entries(x.values||{}).map(([k,v])=>k+': '+v).join(', '))}
 return (s.outrosLaboratorios||'').trim()
}
const linhaLabOrganizada=(s:LeitoState)=>{
 const historico=[...(s.labHistory||[])].filter(x=>x.date).sort((a,b)=>b.date.localeCompare(a.date))
 const atual={...currentLab(s),...(historico[0]?.text?parseLabText(historico[0].text):{}),...(historico[0]?.values||{})}
 const anterior=historico[1]?.values||{}
 const itens=LAB_FIELDS.map(([key,label])=>{
  const valor=atual[key]
  if(!valor)return ''
  const tendencia=labTrend(valor,anterior[key])
  return label+' '+valor+(tendencia==='up'?' ↑':tendencia==='down'?' ↓':'')
 }).filter(Boolean)
 return itens.join(' / ') || linhaLab(s,'')
}
const linhaImagem=(s:LeitoState)=>{
 const tcs=[['TC crânio',s.tc.cranio],['TC tórax',s.tc.torax],['TC abdômen',s.tc.abdomen]].filter(([,r])=>(r as any).on).map(([n,r])=>`${n} ${dataCurta((r as any).data)}`)
 ;(s.tcOutros||[]).filter(x=>x.texto).forEach(x=>tcs.push(`${x.texto} ${dataCurta(x.data)}`))
 if(s.tcLaudo)tcs.push(s.tcLaudo)
 if(s.rxSim)tcs.push(`RX ${dataCurta(s.rxData)}${s.rxAchados?' — '+s.rxAchados:''}`)
 ;(s.examesImagem||[]).filter(x=>x.laudo||x.tipo).forEach(x=>tcs.push([x.tipo,dataCurta(x.data),x.laudo].filter(Boolean).join(' — ')))
 return tcs.join(' / ')
}
const resumoPrescricao=(s:LeitoState)=>{
 const auto=prescricaoAuto(s)
 const manuais=(s.prescManual||[]).filter(Boolean).map(x=>x.trim())
 const escolhas=s.prescEscolhas||{}
 const pares=auto.flatMap((a,i)=>manuais.map((m,j)=>({a,m,i,j})).filter(p=>p.a.toLowerCase().split(':').pop()?.trim().split(' ')[0]===p.m.toLowerCase().trim().split(' ')[0]&&p.a!==p.m))
 const omitAuto=new Set(pares.filter(p=>escolhas[p.i+'-'+p.j]==='prescricao').map(p=>p.a))
 const omitManual=new Set(pares.filter(p=>escolhas[p.i+'-'+p.j]==='topico').map(p=>p.m))
 const itens=[...auto.filter(x=>!omitAuto.has(x)),...manuais.filter(x=>!omitManual.has(x))]
 // Na prescrição da passagem, ATB vem dos campos estruturados, sem datas nem diluentes.
 const atbsPrescricao=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>[a.nome,a.conc,a.vazao||'EV',a.aprazamento].filter(Boolean).join(' — ')):[]
 const nomesAtb=s.atbs.filter(a=>a.nome).map(a=>a.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase())
 const ehAtb=(v:string)=>{const n=v.replace(/^Antibiótico:\s*/i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();return nomesAtb.some(nome=>n.startsWith(nome)&&(!n[nome.length]||/[^A-Z]/.test(n[nome.length])))}
 const itensPassagem=[...itens.filter(v=>!ehAtb(v)),...atbsPrescricao]

 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
 const limpar=(v:string)=>{
  let t=v.replace(/^(?:Profilaxia (?:TEV|LAMG)|Antibiótico|Hidratação (?:Venosa|Oral\/Gavagem)):\s*/i,'').replace(/\s*\(Início:\s*[^)]*\)/gi,'').replace(/\s*—\s*(?:Concentração|Vazão):/gi,' — ').trim()
  if(/^Dieta/i.test(v))return t
  // Conservar o volume total de hidratação, mas não diluentes de medicamentos.
  if(/^(?:Hidratação|SF\s*0[,\.]9|SG\s*\d|Ringer|Água livre)/i.test(v))return t
  if(/\b(?:INSULINA|REGULAR|NPH)\b/i.test(t)&&/\b(?:CONFORME\s+(?:DEXTRO|GLICEMIA)|ESCALA\s+(?:M[ÓO]VEL|DE\s+CORRE[CÇ][AÃ]O))\b/i.test(t))return ''
  t=t.replace(/\s*\bD1\s*[:\-]?\s*(?:\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/gi,'').replace(/\s*\bDF\s*[:\-]?\s*(?:\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/gi,'')
  t=t.replace(/\s*\+\s*\d+(?:[,.]\d+)?\s*(?:ML\s*)?(?:SF\s*0[,\.]9%|SG\s*\d+%|SORO FISIOL[ÓO]GICO)(?:\s*\[[^\]]*\])?/gi,'')
    .replace(/\s*\+\s*DILUENTE\s*(?:EV|IV)?/gi,'')
    .replace(/\s*\b(?:1\s*AMP\s*\+\s*)?DILUENTE\b/gi,'')
    .replace(/\b(ONDANSETRONA)\s+\d+(?:[,.]\d+)?\s*MG\s*\/\s*ML\b/gi,'$1 1 ampola')
    .replace(/\b(DIPIRONA)\s+1\s*AMP(?:OLA)?\b/gi,'$1 1 g')
    .replace(/\b(DIPIRONA)\s+\d+(?:[,.]\d+)?\s*MG\s*\/\s*ML\s*[-–—]?\s*1\s*AMP(?:OLA)?\b/gi,'$1 1 g')
    .replace(/\b(\d+(?:[,.]\d+)?\s*(?:MG|G|MCG|UI))\s*[-–—]?\s*1\s*AMP(?:OLA)?\b/gi,'$1')
    .replace(/\s*[-–—]\s*[-–—]\s*/g,' — ').replace(/\s{2,}/g,' ').replace(/\s*[-–—+]\s*$/,'').trim()
  return t
 }
 const prioridade=(v:string)=>{
  if(/^Dieta/i.test(v))return 0
  if(/^Hidrata[cç][aã]o/i.test(v)||/^(?:[ÁA]gua livre|SF\s*0[,\.]9|Ringer|SG\s*\d)/i.test(v))return 1
  if(/^Antibi[oó]tico/i.test(v)||s.atbs.some(a=>a.nome&&normal(v).startsWith(normal(a.nome))))return 2
  if(/^Profilaxia/i.test(v)||[s.tevTxt,s.lamgTxt].some(t=>t&&normal(v).startsWith(normal(t).split(' ')[0])))return 3
  if(SEDATIVOS.some(d=>normal(v).startsWith(normal(d.n))))return 4
  if(DVAS.some(d=>normal(v).startsWith(normal(d.n))))return 5
  return 6
 }
 const seen=new Set<string>()
 return itensPassagem.filter(v=>!itemPontualOuCondicional(v)).map((v,i)=>({v,i})).sort((a,b)=>prioridade(a.v)-prioridade(b.v)||a.i-b.i).map(x=>limpar(x.v)).filter(v=>{
  const key=normal(v)
  if(!key||seen.has(key))return false
  seen.add(key);return true
 })
}
const tabelaSinaisVazios=()=>`<table class="tabela-sinais-vazios"><thead><tr><th>CONTROLE</th><th>MÍNIMA</th><th>MÁXIMA</th></tr></thead><tbody>${['FREQUÊNCIA CARDÍACA','PRESSÃO ARTERIAL','SATURAÇÃO DE O₂','FREQUÊNCIA RESPIRATÓRIA','GLICEMIA','DIURESE','BALANÇO HÍDRICO','HEMODIÁLISE (SIM/NÃO)','SNE / SNG','DRENOS — DÉBITO','SONDA — DÉBITO'].map(nome=>`<tr><td>${nome}</td><td></td><td></td></tr>`).join('')}</tbody></table>`
const sinaisResumo=(s:LeitoState)=>{
 const estados=(v:string)=>{
  const t=v.toLocaleLowerCase('pt-BR')
  const alta=/hiper|taqui|alta|picos hipertens|picos taquic/i.test(t)
  const baixa=/hipo|bradi|baixa|picos hipotens|picos bradic/i.test(t)
  const oscil=/oscilante/i.test(t)
  const tende=/tend[eê]n/i.test(t)
  return oscil||alta&&baixa?'↑↓':tende&&alta?'T↑':tende&&baixa?'T↓':alta?'↑':baixa?'↓':''
 }
 const picos=(values:number[],low:number,high:number)=>{
  if(!values.length)return ''
  const baixos=values.filter(v=>v<low),altos=values.filter(v=>v>high)
  return [baixos.length?Math.min(...baixos)+'↓':'',altos.length?Math.max(...altos)+'↑':''].filter(Boolean).join(' / ')
 }
 const paPicos=(s.paAfericoes||[]).flatMap(x=>Number.isFinite(x.pas)?[x.pas]:[])
 const paExtra=picos(paPicos,90,140)
 const fcExtra=picos(s.fcAfericoes||[],60,100)
 const pa=[s.pa||'—',estados(s.pa||''),paExtra].filter(Boolean).join(' ')
 const fc=[s.fc||'—',estados(s.fc||''),fcExtra].filter(Boolean).join(' ')
 const tax=s.temp? s.temp+' °C'+(s.hipotermiaSim?' ↓':s.febreSim?' ↑':''):(s.hipotermiaSim?'Hipotermia ↓':s.febreSim?'Febre ↑':'—')
 const gc=(s.glicemiaValor||'—')+(s.glicemiaValor?' mg/dL':'')+' '+estados(s.glicemia||'')
 const du=s.p6Integracoes?.diureseMl||s.svdDebito||''
 const ev=s.evac==='sim'?'✓ '+(s.evacAspecto||'Registrada'):s.evac==='nao'?'✗'+(s.evacUltima?' Última: '+dataExt(s.evacUltima):''):'—'
 return [['PA',pa],['TAX',tax],['FC',fc],['FR',s.fr?s.fr+' irpm':'—'],['SpO₂',s.spo2?s.spo2+'%':'—'],['DU',du?du+' mL':'—'],['GC',gc.trim()],['BH',s.balanco||'—'],['EVAC',ev]] as Array<[string,string]>
}
function bloco(n:number,s:LeitoState,hoje:string,setor:string,premium=false){
 const especialistas=Object.entries(s.avaliacaoPreviaDetalhes||{}).filter(([nome,v])=>s.avaliacaoPreviaEspecialistas?.[nome]&&!!v.conduta?.trim()).map(([nome,v])=>[nome.toLocaleUpperCase('pt-BR'),v.data?dataExt(v.data):'',v.conduta.trim()].filter(Boolean).join(' — '))
 const pend=pendenciasVisiveisP6(s).map(p=>[p.nome,p.detalhe?.trim(),p.prazo?'Prazo: '+dataExt(p.prazo):''].filter(Boolean).join(' — '))
 const metas=[...(s.metas||[]).filter(Boolean),...(s.metasHistoricoP6||[]).map(m=>[m.categoria,m.descricao,m.status?'Status: '+m.status:'',m.indicador?'Indicador: '+m.indicador:'',m.alvo?'Alvo: '+m.alvo+(m.unidade?' '+m.unidade:''):'',m.valorAtual?'Atual: '+m.valorAtual+(m.unidade?' '+m.unidade:''):'',m.prazo?'Reavaliar: '+dataExt(m.prazo):'',m.plano,m.observacoes].filter(Boolean).join(' — ')).filter(Boolean)]
  const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>[a.nome,a.data?'D1 '+dataExt(a.data):'',a.fim?'DF '+dataExt(a.fim):''].filter(Boolean).join(' — ')):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — D1 '+dataExt(a.data):''}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
  const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];const detalhe=(c.detalhe||'').trim();const pendente=!detalhe||/^(pendente|aguardando|em andamento|em análise|em analise|sem resultado|não liberado|nao liberado)/i.test(detalhe);return `${x} — coleta ${dataExt(c.data)} — ${pendente?'PENDENTE':detalhe}`})
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva?.[d.k];if(!x?.vazao)return [];const dose=doseDva(d.k,x.conc,x.vazao,s.peso);return [d.n+': '+(dose!==null?Number(dose.toFixed(3)).toLocaleString('pt-BR')+(d.k==='vasopressina'?' UI/min':' mcg/kg/min'):x.vazao+' mL/h')]}):[]
 if(s.dvaStop)dva.push('STOP DVA'+(s.dvaStopData?' — '+dataExt(s.dvaStopData):''))
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>{const x=s.sedo?.[f.k];if(!x?.on)return [];const c=Number((x.conc||'').replace(',','.')),v=Number((x.vazao||'').replace(',','.')),p=Number((s.peso||'').replace(',','.'));let dose='';if(c>0&&v>0&&p>0){const mgKgH=c*v/p;const mcgKgMin=c*v*1000/60/p;if(f.k==='ketamina'||f.k==='midazolam'||f.k==='propofol'||f.k==='morfina')dose=Number(mgKgH.toFixed(3)).toLocaleString('pt-BR')+' mg/kg/h';else if(f.k==='fentanil'||f.k==='precedex')dose=Number(mcgKgMin.toFixed(3)).toLocaleString('pt-BR')+' mcg/kg/min'}return [f.n+': '+(dose|| (x.vazao?x.vazao+' mL/h':'vazão pendente'))]}):[]
 if(s.sedoStop)sed.push('STOP SEDAÇÃO'+(s.sedoStopData?' — '+dataExt(s.sedoStopData):''))
 const lab=linhaLabOrganizada(s)
 const clcr=calcTfg(s)
 const imagem=linhaImagem(s)
 const troca=(iso:string)=>iso?' · troca '+dataExt(iso):''
 const disp:string[]=[]
 if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'TOT':'TQT'} — ${dataExt(s.viaAereaImplante)}${troca(s.viaAereaTroca)}`)
 if(s.sngSim)disp.push(`SNG/SNE — ${dataExt(s.sngImplante)}${troca(s.sngTroca)}`)
 if(s.svdSim)disp.push(`SVD — ${dataExt(s.svdImplante)}${troca(s.svdTroca)}`)
 if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''} — ${dataExt(s.cvcImplante)}${troca(s.cvcTroca)}`)
 if(s.outrosDispositivosSim)(s.outrosDispositivos||[]).filter(Boolean).forEach(x=>disp.push(x))
 ;(s.p6Integracoes?.dispositivos||[]).filter(x=>!x.retirado).forEach(x=>disp.push([x.nome,x.local,x.data?dataExt(x.data):'',x.debito?'Débito '+x.debito+' mL':'',x.aspecto].filter(Boolean).join(' — ')))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}${s.nomeCompleto ? ' — '+e(sentence(s.nomeCompleto)) : ''}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>HIPÓTESE DIAGNÓSTICA</b><p>${e([s.diag,s.diagSecundaria].filter(Boolean).join(' / ').toLocaleUpperCase('pt-BR')||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(dataCurta(s.admissaoHospital||'')||'—')}</p><b>Admissão no setor</b><p>${e(dataCurta(s.admissaoSetor||'')||'—')}</p><b>Antecedentes pessoais</b><p>${e(sentence(s.antecedentes||'—'))}</p><b>Alergias</b><p>${e(sentence(s.alergias||'—'))}</p></div>
 <div class="col"><h3>Dieta / Suporte / Dispositivos</h3><b>Dieta</b><p>${e(s.dietaVia?(s.dietaVia==='Zero'?'Dieta zero':s.dietaVia+(s.dietaTipo?' — '+s.dietaTipo:'')+(s.dietaVazao?' — '+s.dietaVazao+' ml/h':'')):'—')}${s.restricaoHidrica&&s.limiteHidrico24h?' — Restrição hídrica: '+e(s.limiteHidrico24h)+' mL/24h':''}</p><b>Sedação</b>${ul(sed,'SEM')}<b>Drogas vasoativas</b>${ul(dva,'SEM')}<b>Dispositivos</b>${ul(disp)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'SIM'):'TEV:SEM',s.lamgSim?'LAMG: '+(s.lamgTxt||'SIM'):'LAMG:SEM'].filter(Boolean),'SEM')}</div>
 <div class="col"><h3>ATB / CULTURAS / EXAMES</h3><b>ATBS ATUAIS</b>${ul(atb,'SEM')}<b>ATBS PRÉVIOS</b>${ul(prev,'SEM')}<b>Culturas</b>${ul(culturas,'SEM')}<b>LABORATÓRIO</b><p class="linha">${e((lab||'—').toLocaleUpperCase('pt-BR'))}</p><b>CLCR COCKCROFT-GAULT</b><p class="linha">${clcr===null?'IDADE, PESO OU CREATININA PENDENTES':e(clcr.toFixed(1).replace('.',',')+' mL/min (estimativa)')}</p><b>Exames de imagem (TC / RX / USG / RM)</b><p class="linha">${e(imagem||'—')}</p></div>
 <div class="col"><h3>Pendências / Metas</h3><b>Especialidades</b>${ul(especialistas)}<b>Pendências</b>${ul(pend)}<b>Plano de cuidado</b>${ul(metas)}<b>Sinais vitais</b>${tabelaSinaisVazios()}</div>
 <div class="col"><h3>Condutas</h3><b>Condutas</b>${ul([...condutasAutomaticas(s,setor).map(t=>s.condutasEditadas?.[t]??t).filter(Boolean),...s.condutas.filter(Boolean)])}${premium?`<b>Prescrição</b>${ul(resumoPrescricao(s))}<b>Problemas ativos</b>${ul([...PROBLEMAS.filter(p=>isProblemaAtivo(s,p.k)).map(p=>[p.label,detalheLaboratorialProblema(s,p.k)].filter(Boolean).join(' — ')),...(s.p6Problemas||[]).filter(p=>!['manejado','resolvido'].includes((p.status||'').toLocaleLowerCase('pt-BR'))).map(p=>[p.nome,p.detalhe].filter(Boolean).join(' — '))],'SEM PROBLEMAS ATIVOS')}`:""}</div>
 </div></section>`
}
export type PassagemEditavel={title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}[]
export function montarPassagem(hoje:string,setor:string,premium=false,states?:Record<number,LeitoState>):PassagemEditavel{
  const beds=Array.from({length:10},(_,i)=>{
   const data=states?states[i+1]??null:loadLeito(i+1)?.data??null
   if(!data)return null
   const doc=new DOMParser().parseFromString(bloco(i+1,data,hoje,setor,premium),'text/html')
   const columns=Array.from(doc.querySelectorAll('.col')).map(col=>{
    const title=col.querySelector('h3')?.textContent?.trim()||'Dados'
    const entries:{label:string;text:string}[]=[]
    const tabela=col.querySelector('table.tabela-sinais-vazios')
    if(tabela){
      const rows=Array.from(tabela.querySelectorAll('tbody tr')).map(row=>Array.from(row.querySelectorAll('th,td')).map(cell=>cell.textContent?.trim()||''))
      entries.push({label:'__TABELA_SINAIS_VAZIOS__',text:JSON.stringify(rows)})
    }
    let label=''
    for(const el of Array.from(col.querySelectorAll('b,p,li'))){
     const text=el.textContent?.trim()||''
     if(el.tagName==='B'){label=text;continue}
     if(text){entries.push({label,text});label=''}
    }
    return {title:title.toLocaleUpperCase('pt-BR'),entries:entries.map(item=>({label:item.label.toLocaleUpperCase('pt-BR'),text:item.text.toLocaleUpperCase('pt-BR')}))}
   })
   return {title:('Leito '+String(i+1).padStart(2,'0')+(stored.data.nomeCompleto?' — '+sentence(stored.data.nomeCompleto):'')).toLocaleUpperCase('pt-BR'),columns}
  }).filter((x):x is {title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}=>x!==null)
  return beds
}
export function tituloPassagem(plantao:Plantao,hoje:string,hospital:string,setor:string){return ('PASSAGEM DE PLANTÃO - '+setor.toUpperCase()+' - '+(plantao.turno||'PLANTÃO')+' | '+(hospital||'Hospital não informado')+' | '+dataCurta(plantao.data||hoje)).toLocaleUpperCase('pt-BR')}
export function RelatorioPlantaoButton({plantao,hoje,hospital,setor,premium=false}:{plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean}){
 const gerar=()=>{
  const beds=montarPassagem(hoje,setor,premium)
  if(!beds.length){alert('Nenhum leito preenchido.');return}
  downloadPlantaoColumnsPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf',tituloPassagem(plantao,hoje,hospital,setor),beds)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}

