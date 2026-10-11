'use client'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, ESPECIALIDADES, PENDENCIAS, SEDATIVOS, condutasAutomaticas, isPendenciaAtiva, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadPlantaoColumnsPdf } from '@/lib/pdf-download'
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-');return y&&m&&d?`${d.padStart(2,'0')}/${m.padStart(2,'0')}/${y}`:iso}
const ul=(a:string[])=>a.length?'<ul>'+a.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p>—</p>'
const dataCurta=(iso:string)=>iso?dataExt(iso):''
const linhaLab=(s:LeitoState,hoje:string)=>{
 const itens=[['HB',s.hb],['HT',s.ht],['LEUCO',s.leuco],['PLAQ',s.plaquetas],['CR',s.creat],['UR',s.ureia],['NA',s.sodio],['K',s.potassio],['MG',s.magnesio],['TP',s.tp],['TTPA',s.ttpa],['INR',s.inr],['TGO',s.tgo],['TGP',s.tgp],['pH',s.gaso.ph],['pCO2',s.gaso.pco2],['HCO3',s.gaso.hco3]].filter(([,v])=>v)
 const livre=(s.outrosLaboratorios||'').trim()
 return [itens.length?`${dataCurta(hoje)} — ${itens.map(([k,v])=>k+' '+v).join(' / ')}`:'',livre].filter(Boolean).join(' / ')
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
   if(p==='Exame de imagem')return `${p} — ${s.pendImagem||'não especificado'}`
   if(p==='Resultado de laboratório')return `${p} — ${s.pendLaboratorio||'não especificado'}`
   if(p==='Relacionar especialidade')return `${p} — ${s.pendEspecialidade||'não especificada'}`
   if(p==='Procedimentos')return `${p} — ${s.procNome||'não especificado'}${s.procData?' — '+dataExt(s.procData):''}`
   if(p==='Implantação de dispositivos')return `${p} — ${s.implantacaoDispositivosTxt||'não especificado'}`
   if(p==='Hemoderivados'){const itens=['Plaquetas','Concentrado de hemácias','PFC'].filter(h=>s.hemoderivados?.[h]).map(h=>h+(s.hemoderivadosQuantidade?.[h]?' — '+s.hemoderivadosQuantidade[h]+' un.':''));return `${p} — ${itens.join(', ')||'não especificados'}`}
   if(p==='Avaliação do especialista'){const esp=ESPECIALIDADES.filter(x=>s.especialistas?.[x]);return esp.length?`${p} — ${esp.join(', ')}`:p}
   if(p==='Coleta/Solicitação de cultura')return [p,s.pendCultura,s.culturaColetaData?'coleta '+dataExt(s.culturaColetaData):''].filter(Boolean).join(' — ')
   if(p==='Resultado de cultura')return [p,s.resultadoCultura,dataExt(s.culturaColetaData||'')].filter(x=>x&&x!=='—').join(' — ')
   if(p==='Leito de enfermaria'&&s.altaEnfermariaData)return `${p} — data solicitada da alta: ${dataExt(s.altaEnfermariaData)}`
   if(p==='Implantação de dispositivos'&&s.implantacaoDispositivosTxt)return `${p} — ${s.implantacaoDispositivosTxt}`
   return p
 })
 const previa=ESPECIALIDADES.filter(x=>s.avaliacaoPreviaEspecialistas?.[x]).map(x=>{const d=s.avaliacaoPreviaDetalhes?.[x];return `${x}${d?.data?' — '+dataExt(d.data):''}${d?.conduta?' — '+d.conduta:''}`})
 const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>`${a.nome} — início ${dataExt(a.data)}`):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome} — ${dataExt(a.data)} a ${dataExt(a.fim||'')}`):[]
 const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];return `${x} — ${dataExt(c.data)}${c.detalhe?' — '+c.detalhe:''}`})
 if(s.pendencias['Resultado de cultura']&&(s.resultadoCultura||s.culturaColetaData))culturas.push(`Resultado de cultura — coleta ${dataExt(s.culturaColetaData||'')}${s.resultadoCultura?' — '+s.resultadoCultura:''}`)
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva[d.k];return x&&(x.conc||x.vazao)?[`${d.n}: ${x.conc?x.conc+' '+d.unidade:''}${x.vazao?' · '+x.vazao+' ml/h':''}`]:[]}):[]
 if(s.dvaStop && s.dvaStopData)dva.push('STOP DVA — '+dataExt(s.dvaStopData))
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo[f.k]?.on?[`${f.n}${s.sedo[f.k].vazao?' · '+s.sedo[f.k].vazao+' ml/h':''}`]:[]):[]
 if(s.sedoStop && s.sedoStopData)sed.push('STOP SEDAÇÃO — '+dataExt(s.sedoStopData))
 const lab=linhaLab(s,hoje)
 const imagem=linhaImagem(s)
 const disp:string[]=[]; if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'IOT':'TQT'} — ${dataExt(s.viaAereaImplante)} · troca ${dataExt(s.viaAereaTroca)}`)
 if(s.sngSim)disp.push(`SNG/SNE — ${dataExt(s.sngImplante)} · troca ${dataExt(s.sngTroca)}`);if(s.svdSim)disp.push(`SVD — ${dataExt(s.svdImplante)} · troca ${dataExt(s.svdTroca)}`);if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''} — ${dataExt(s.cvcImplante)} · troca ${dataExt(s.cvcTroca)}`);if(s.outrosDispositivosSim)s.outrosDispositivos.filter(Boolean).forEach(x=>disp.push(x))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}</h2><div class="cols">
 <div class="col"><h3>Identificação / Profilaxias</h3><b>Diagnóstico</b><p>${e(s.diag||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(dataCurta(s.admissaoHospital||'')||'—')}</p><b>Admissão no setor</b><p>${e(dataCurta(s.admissaoSetor||'')||'—')}</p><b>Antecedentes pessoais</b><p>${e(s.antecedentes||'—')}</p><b>Alergias</b><p>${e(s.alergias||'—')}</p><b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'sim'):'',s.lamgSim?'LAMG: '+(s.lamgTxt||'sim'):''].filter(Boolean))}</div>
 <div class="col"><h3>Dieta / Suporte / Dispositivos</h3><b>Dieta</b><p>${e(s.dietaVia?(s.dietaVia==='Zero'?'Dieta zero':s.dietaVia+(s.dietaTipo?' — '+s.dietaTipo:'')+(s.dietaVazao&&['Enteral','Mista','Parenteral Total'].includes(s.dietaVia)?' — '+s.dietaVazao+' ml/h':'')):'—')}</p><b>Sedação</b>${ul(sed)}<b>Drogas vasoativas</b>${ul(dva)}<b>Dispositivos</b>${ul(disp)}</div>
 <div class="col"><h3>ATB / Culturas / Exames</h3><b>ATB atuais</b>${ul(atb)}<b>ATB prévios</b>${ul(prev)}<b>Culturas</b>${ul(culturas)}<b>Laboratório</b><p class="linha">${e(lab||'—')}</p><b>Tomografias / RX</b><p class="linha">${e(imagem||'—')}</p></div>
 <div class="col"><h3>Pendências / Metas</h3><b>Avaliação prévia de especialistas</b>${ul(previa)}<b>Pendências não confirmadas</b>${ul(pend.map(x=>x.startsWith('Troca de antibiótico')?x+' — coletar culturas antes da troca, quando indicado':x))}<b>Metas</b>${ul((s.metas||[]).filter(Boolean))}</div>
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
    return {title,entries}
   })
   return {title:'Leito '+String(i+1).padStart(2,'0'),columns}
  }).filter((x):x is {title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}=>x!==null)
  if(!beds.length){alert('Nenhum leito preenchido.');return}
  downloadPlantaoColumnsPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf','PASSAGEM DE PLANTÃO - '+setor.toUpperCase()+' - '+(plantao.turno||'PLANTÃO')+' | '+(hospital||'Hospital não informado')+' | '+dataCurta(plantao.data||hoje),beds)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}
