'use client'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, ESPECIALIDADES, PENDENCIAS, SEDATIVOS, condutasAutomaticas, isPendenciaAtiva, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadPlantaoColumnsPdf } from '@/lib/pdf-download'
const preserveCodes=(v:string)=>String(v||'').replace(/\b(svd|tot|tqt|cvc|sng|sne|tev|lamg|aas|atb|atbs|d1|df|hd|trs|rx|tc)\b/gi,m=>m.toUpperCase())
const sentence=(v:string)=>String(v||'').toLocaleLowerCase('pt-BR').replace(/(^|[.!?]\s+)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toLocaleUpperCase('pt-BR'))
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-');return y&&m&&d?`${d.padStart(2,'0')}/${m.padStart(2,'0')}/${y}`:iso}
const ul=(a:string[],vazio='—')=>a.length?'<ul>'+a.map(x=>'<li>'+e(preserveCodes(sentence(x)))+'</li>').join('')+'</ul>':'<p>'+e(preserveCodes(sentence(vazio)))+'</p>'
const dataCurta=(iso:string)=>iso?dataExt(iso):''
const linhaLab=(s:LeitoState,hoje:string)=>{
 const itens=[['HB',s.hb],['HT',s.ht],['LEUCO',s.leuco],['PLAQ',s.plaquetas],['CR',s.creat],['UR',s.ureia],['NA',s.sodio],['K',s.potassio],['MG',s.magnesio],['TP',s.tp],['TTPA',s.ttpa],['INR',s.inr],['TGO',s.tgo],['TGP',s.tgp],['pH',s.gaso.ph],['pCO2',s.gaso.pco2],['HCO3',s.gaso.hco3]].filter(([,v])=>v)
 return [itens.length?`${dataCurta(hoje)} — ${itens.map(([k,v])=>k+' '+v).join(' / ')}`:'',(s.outrosLaboratorios||'').trim()].filter(Boolean).join(' / ')
}
const linhaImagem=(s:LeitoState)=>{
 const tcs=[['TC crânio',s.tc.cranio],['TC tórax',s.tc.torax],['TC abdômen',s.tc.abdomen]].filter(([,r])=>(r as any).on).map(([n,r])=>`${n} ${dataCurta((r as any).data)}`)
 ;(s.tcOutros||[]).filter(x=>x.texto).forEach(x=>tcs.push(`${x.texto} ${dataCurta(x.data)}`))
 if(s.tcLaudo)tcs.push(s.tcLaudo)
 if(s.rxSim)tcs.push(`RX ${dataCurta(s.rxData)}${s.rxAchados?' — '+s.rxAchados:''}`)
 return tcs.join(' / ')
}
function bloco(n:number,s:LeitoState,hoje:string,setor:string){
 const pend=PENDENCIAS.filter(p=>isPendenciaAtiva(s,p,hoje)&&!s.checkout[`pend:${p}`]).map(p=>{
   const data=(v?:string)=>v?' — '+dataExt(v):''
   if(p==='Tomografia')return 'Realizar tomografia de '+(s.pendTcRegiao||'região não especificada')
   if(p==='Exame de imagem')return 'Realizar '+(s.pendImagem||'exame de imagem não especificado')
   if(p==='Resultado de laboratório')return 'Resultado de laboratório — '+(s.pendLaboratorio||'não especificado')
   if(p==='Reacionar especialidade'||p==='Relacionar especialidade')return 'Reacionar '+(s.pendEspecialidade||'especialidade não especificada')
   if(p==='Avaliação do especialista'){const esp=ESPECIALIDADES.filter(x=>s.especialistas?.[x]);return esp.length?'Avaliação de '+esp.join(', '):'Avaliação de especialista'}
   if(p==='Hemodiálise')return 'Pendente realização de HD'
   if(p==='Paliatividade')return 'Definir paliatividade'
   if(p==='Hemoderivados'){const itens=Object.keys(s.hemoderivados||{}).filter(x=>s.hemoderivados[x]);return 'Hemoderivados — '+(itens.join(', ')||'não especificados')}
   if(p==='Procedimentos')return 'Realizar '+(s.procNome||'procedimento não especificado')+data(s.procData)
   if(p==='Implantação de dispositivos')return (s.implantacaoDispositivosTxt||'Dispositivo não especificado')+data((s as any).implantacaoDispositivosData)
   if(p==='Resultado de cultura')return 'Resultado de '+(s.pendCultura||s.resultadoCultura||'cultura não especificada')+(s.culturaColetaData?' solicitado em '+dataExt(s.culturaColetaData):'')
   if(p==='Coleta/Solicitação de cultura')return 'Solicitar '+(s.pendCultura||'cultura não especificada')+data(s.culturaColetaData)
   if(p==='Renovar antibiótico')return 'Renovar antibiótico — preencher dispensação'
   if(p==='Escalonamento de antibiótico'||p==='Troca de antibiótico')return 'Escalonamento de antibiótico — coletar culturas antes da troca, quando indicado; preencher dispensação'
   if(p==='Outras')return (s as any).pendOutrasTexto||'Outras pendências'
   if(p==='Leito de enfermaria'&&s.altaEnfermariaData)return p+' — data solicitada da alta: '+dataExt(s.altaEnfermariaData)
   return p
 })
 if(s.atbSim&&s.atbs.some(a=>a.data&&[7,14].includes(Math.floor((new Date(hoje+'T12:00:00').getTime()-new Date(a.data+'T12:00:00').getTime())/86400000)+1))&&!pend.includes('Renovar antibiótico'))pend.push('Renovar antibiótico')

 
 const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>`${a.nome} — D1 ${dataExt(a.data)}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — D1 '+dataExt(a.data):''}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
 const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];return `${x} — ${dataExt(c.data)}${c.detalhe?' — '+c.detalhe:''}`})
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva?.[d.k];return x&&(x.conc||x.vazao)?[`${d.n}: ${x.conc?x.conc+' '+d.unidade:''}${x.vazao?' · '+x.vazao+' ml/h':''}`]:[]}):[]
 if(s.dvaStop && s.dvaStopData)dva.push('STOP DVA — '+dataExt(s.dvaStopData))
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo?.[f.k]?.on?[`${f.n}${s.sedo[f.k].vazao?' · '+s.sedo[f.k].vazao+' ml/h':''}`]:[]):[]
 if(s.sedoStop && s.sedoStopData)sed.push('STOP SEDAÇÃO — '+dataExt(s.sedoStopData))
 const lab=linhaLab(s,hoje)
 const imagem=linhaImagem(s)
 const troca=(iso:string)=>iso?' · troca '+dataExt(iso):''
 const disp:string[]=[]
 if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'TOT':'TQT'} — ${dataExt(s.viaAereaImplante)}${troca(s.viaAereaTroca)}`)
 if(s.sngSim)disp.push(`SNG/SNE — ${dataExt(s.sngImplante)}${troca(s.sngTroca)}`)
 if(s.svdSim)disp.push(`SVD — ${dataExt(s.svdImplante)}${troca(s.svdTroca)}`)
 if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''} — ${dataExt(s.cvcImplante)}${troca(s.cvcTroca)}`)
 if(s.outrosDispositivosSim)(s.outrosDispositivos||[]).filter(Boolean).forEach(x=>disp.push(x))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}${s.nomeCompleto ? ' — '+e(sentence(s.nomeCompleto)) : ''}</h2><div class="cols">
 <div class="col"><h3>Identificação / Profilaxias</h3><b>HIPÓTESE DIAGNÓSTICA</b><p>${e((s.diag||'—').toLocaleUpperCase('pt-BR'))}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(dataCurta(s.admissaoHospital||'')||'—')}</p><b>Admissão no setor</b><p>${e(dataCurta(s.admissaoSetor||'')||'—')}</p><b>Antecedentes pessoais</b><p>${e(sentence(s.antecedentes||'—'))}</p><b>Alergias</b><p>${e(sentence(s.alergias||'—'))}</p><b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'SIM'):'TEV:SEM',s.lamgSim?'LAMG: '+(s.lamgTxt||'SIM'):'LAMG:SEM'].filter(Boolean),'SEM')}</div>
 <div class="col"><h3>Dieta / Suporte / Dispositivos</h3><b>Dieta</b><p>${e(s.dietaVia?(s.dietaVia==='Zero'?'Dieta zero':s.dietaVia+(s.dietaTipo?' — '+s.dietaTipo:'')+(s.dietaVazao&&['Enteral','Mista','Parenteral Total'].includes(s.dietaVia)?' — '+s.dietaVazao+' ml/h':'')):'—')}</p><b>Sedação</b>${ul(sed,'SEM')}<b>Drogas vasoativas</b>${ul(dva,'SEM')}<b>Dispositivos</b>${ul(disp)}</div>
 <div class="col"><h3>ATB / CULTURAS / EXAMES</h3><b>ATBS ATUAIS</b>${ul(atb,'SEM')}<b>ATBS PRÉVIOS</b>${ul(prev,'SEM')}<b>Culturas</b>${ul(culturas,'SEM')}<b>LABORATÓRIO</b><p class="linha">${e((lab||'—').toLocaleUpperCase('pt-BR'))}</p><b>Tomografias / RX</b><p class="linha">${e(imagem||'—')}</p></div>
 <div class="col"><h3>Pendências / Metas</h3><b>SEGUIMENTO COM ESPECIALISTAS</b>${ul(condutasAutomaticas(s,setor).filter(x=>x.startsWith('EM SEGUIMENTO COM')),'SEM')}<b>Pendências</b>${ul(pend)}<b>Metas</b>${ul((s.metas||[]).filter(Boolean))}</div>
 <div class="col"><h3>Condutas</h3><b>Condutas</b>${ul([...condutasAutomaticas(s,setor),...s.condutas.filter(Boolean)])}</div>
 </div></section>`
}
export function RelatorioPlantaoButton({plantao,hoje,hospital,setor}:{plantao:Plantao;hoje:string;hospital:string;setor:string}){
 const gerar=()=>{
  const beds=Array.from({length:10},(_,i)=>{
   const stored=loadLeito(i+1)
   if(!stored)return null
   const doc=new DOMParser().parseFromString(bloco(i+1,stored.data,hoje,setor),'text/html')
   const columns=Array.from(doc.querySelectorAll('.col')).map(col=>{
    const title=col.querySelector('h3')?.textContent?.trim()||'Dados'
    const entries:{label:string;text:string}[]=[]
    let label=''
    for(const el of Array.from(col.querySelectorAll('b,p,li'))){
     const text=el.textContent?.trim()||''
     if(el.tagName==='B'){label=text;continue}
     if(text){entries.push({label,text});label=''}
    }
    return {title,entries:entries.map(item=>({label:item.label.toLocaleUpperCase('pt-BR'),text:item.label==='HIPÓTESE DIAGNÓSTICA'||item.label==='LABORATÓRIO'?item.text:preserveCodes(sentence(item.text))}))}
   })
   return {title:'Leito '+String(i+1).padStart(2,'0')+(stored.data.nomeCompleto?' — '+sentence(stored.data.nomeCompleto):''),columns}
  }).filter((x):x is {title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}=>x!==null)
  if(!beds.length){alert('Nenhum leito preenchido.');return}
  downloadPlantaoColumnsPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf','PASSAGEM DE PLANTÃO - '+setor.toUpperCase()+' - '+(plantao.turno||'PLANTÃO')+' | '+(hospital||'Hospital não informado')+' | '+dataCurta(plantao.data||hoje),beds)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}
