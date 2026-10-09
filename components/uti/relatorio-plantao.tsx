'use client'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, ESPECIALIDADES, PENDENCIAS, SEDATIVOS, isPendenciaAtiva, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadTextPdf } from '@/lib/pdf-download'
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-').map(Number);return new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d)))}
const ul=(a:string[])=>a.length?'<ul>'+a.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p>—</p>'
const dataCurta=(iso:string)=>iso?iso.split('-').slice(1).reverse().join('/'):''
const linhaLab=(s:LeitoState,hoje:string)=>{
 const itens=[['HB',s.hb],['HT',s.ht],['LEUCO',s.leuco],['PLAQ',s.plaquetas],['CR',s.creat],['UR',s.ureia],['NA',s.sodio],['K',s.potassio],['MG',s.magnesio],['TP',s.tp],['TTPA',s.ttpa],['INR',s.inr],['TGO',s.tgo],['TGP',s.tgp],['pH',s.gaso.ph],['pCO2',s.gaso.pco2],['HCO3',s.gaso.hco3]].filter(([,v])=>v)
 return itens.length?`${dataCurta(hoje)} — ${itens.map(([k,v])=>k+' '+v).join(' / ')}`:''
}
const linhaImagem=(s:LeitoState)=>{
 const tcs=[['TC crânio',s.tc.cranio],['TC tórax',s.tc.torax],['TC abdômen',s.tc.abdomen]].filter(([,r])=>(r as any).on).map(([n,r])=>`${n} ${dataCurta((r as any).data)}`)
 ;(s.tcOutros||[]).filter(x=>x.texto).forEach(x=>tcs.push(`${x.texto} ${dataCurta(x.data)}`))
 if(s.tcLaudo)tcs.push(s.tcLaudo)
 if(s.rxSim)tcs.push(`RX ${dataCurta(s.rxData)}${s.rxAchados?' — '+s.rxAchados:''}`)
 return tcs.join(' / ')
}
function bloco(n:number,s:LeitoState,hoje:string){
 const pend=PENDENCIAS.filter(p=>isPendenciaAtiva(s,p,hoje)&&!s.checkout[`pend:${p}`]).map(p=>{
   if(p==='Avaliação do especialista'){const esp=ESPECIALIDADES.filter(x=>s.especialistas?.[x]);return esp.length?`${p} — ${esp.join(', ')}`:p}
   if(p==='Coleta/Solicitação de cultura')return s.pendCultura?`${p} — ${s.pendCultura}`:p
   if(p==='Resultado de cultura')return [p,s.resultadoCultura,dataExt(s.resultadoCulturaData)].filter(x=>x&&x!=='—').join(' — ')
   if(p==='Leito de enfermaria'&&s.altaEnfermariaData)return `${p} — data solicitada da alta: ${dataExt(s.altaEnfermariaData)}`
   if(p==='Implantação de dispositivos'&&s.implantacaoDispositivosTxt)return `${p} — ${s.implantacaoDispositivosTxt}`
   return p
 })
 const previa=ESPECIALIDADES.filter(x=>s.avaliacaoPreviaEspecialistas?.[x]).map(x=>{const d=s.avaliacaoPreviaDetalhes?.[x];return `${x}${d?.data?' — '+dataExt(d.data):''}${d?.conduta?' — '+d.conduta:''}`})
 const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>`${a.nome} — início ${dataExt(a.data)}`):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome} — ${dataExt(a.data)} a ${dataExt(a.fim||'')}`):[]
 const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];return `${x} — ${dataExt(c.data)}${c.detalhe?' — '+c.detalhe:''}`})
 if(s.pendencias['Resultado de cultura']&&(s.resultadoCultura||s.resultadoCulturaData))culturas.push(`Resultado de cultura — ${dataExt(s.resultadoCulturaData)}${s.resultadoCultura?' — '+s.resultadoCultura:''}`)
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva[d.k];return x&&(x.conc||x.vazao)?[`${d.n}: ${x.conc?x.conc+' '+d.unidade:''}${x.vazao?' · '+x.vazao+' ml/h':''}`]:[]}):[]
 if(s.dvaStop && s.dvaStopData)dva.push('STOP DVA — '+dataExt(s.dvaStopData))
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo[f.k]?.on?[`${f.n}${s.sedo[f.k].vazao?' · '+s.sedo[f.k].vazao+' ml/h':''}`]:[]):[]
 if(s.sedoStop && s.sedoStopData)sed.push('STOP SEDAÇÃO — '+dataExt(s.sedoStopData))
 const lab=linhaLab(s,hoje)
 const imagem=linhaImagem(s)
 const disp:string[]=[]; if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'IOT':'TQT'} — implementação ${dataExt(s.viaAereaImplante)} · troca ${dataExt(s.viaAereaTroca)}`)
 if(s.sngSim)disp.push(`SNG/SNE — implementação ${dataExt(s.sngImplante)} · troca ${dataExt(s.sngTroca)}`);if(s.svdSim)disp.push(`SVD — implementação ${dataExt(s.svdImplante)} · troca ${dataExt(s.svdTroca)}`);if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''} — implementação ${dataExt(s.cvcImplante)} · troca ${dataExt(s.cvcTroca)}`);if(s.outrosDispositivosSim)s.outrosDispositivos.filter(Boolean).forEach(x=>disp.push(x))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>Diagnóstico</b><p>${e(s.diag||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Antecedentes pessoais</b><p>${e(s.antecedentes||'—')}</p><b>Alergias</b><p>${e(s.alergias||'—')}</p></div>
 <div class="col"><h3>Suporte / profilaxias</h3><b>Sedação</b>${ul(sed)}<b>Drogas vasoativas</b>${ul(dva)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'sim'):'',s.lamgSim?'LAMG: '+(s.lamgTxt||'sim'):''].filter(Boolean))}</div>
 <div class="col"><h3>Dispositivos / antimicrobianos</h3><b>Dispositivos</b>${ul(disp)}<b>ATB atuais</b>${ul(atb)}<b>ATB prévios</b>${ul(prev)}<b>Culturas</b>${ul(culturas)}</div>
 <div class="col"><h3>Laboratório / imagem</h3><b>Laboratório</b><p class="linha">${e(lab||'—')}</p><b>Tomografias / RX</b><p class="linha">${e(imagem||'—')}</p><h3 class="sub">Pendências / condutas</h3><b>Avaliação prévia de especialistas</b>${ul(previa)}<b>Pendências não confirmadas</b>${ul(pend.map(x=>x.startsWith('Troca de antibiótico')?x+' — coletar culturas antes da troca, quando indicado':x))}<b>Condutas</b>${ul(s.condutas.filter(Boolean))}</div>\n <div class="col"><h3>Metas</h3>${ul((s.metas||[]).filter(Boolean))}</div>
 </div></section>`
}
export function RelatorioPlantaoButton({plantao,hoje}:{plantao:Plantao;hoje:string}){
 const gerar=()=>{
  const sections=Array.from({length:10},(_,i)=>{
    const stored=loadLeito(i+1)
    if(!stored)return null
    const html=bloco(i+1,stored.data,hoje)
    const doc=new DOMParser().parseFromString(html,'text/html')
    const lines=Array.from(doc.querySelectorAll('.col')).flatMap(col=>{
      const heading=col.querySelector('h3')?.textContent?.trim()||'Dados'
      const contents=Array.from(col.querySelectorAll('b,p,li')).map(el=>el.textContent?.trim()||'').filter(Boolean)
      return [heading.toUpperCase(),...contents]
    })
    return {heading:'Leito '+String(i+1).padStart(2,'0'),lines}
  }).filter((x):x is {heading:string;lines:string[]}=>x!==null)
  if(!sections.length){alert('Nenhum leito preenchido.');return}
  downloadTextPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf','PASSAGEM DE PLANTAO - UTI - '+(plantao.turno||'PLANTAO'),sections)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}
