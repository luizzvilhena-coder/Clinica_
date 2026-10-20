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
 const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — DI '+dataExt(a.data):''}`):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — DI '+dataExt(a.data):''}${a.fim?' — término '+dataExt(a.fim):''}`):[]
 const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];return `${x} — ${dataExt(c.data)}${c.detalhe?' — '+c.detalhe:''}`});
 (s.outrasCulturas||[]).filter(x=>x.texto).forEach(x=>culturas.push(x.texto+(x.data?' — '+dataExt(x.data):'')))
 if(s.pendencias['Resultado de cultura']&&(s.resultadoCultura||s.resultadoCulturaData))culturas.push(`Resultado de cultura — ${dataExt(s.resultadoCulturaData)}${s.resultadoCultura?' — '+s.resultadoCultura:''}`)
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva[d.k];return x&&(x.conc||x.vazao)?[`${d.n}: ${x.conc?x.conc+' '+d.unidade:''}${x.vazao?' · '+x.vazao+' ml/h':''}`]:[]}):[]
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo[f.k]?.on?[`${f.n}${s.sedo[f.k].vazao?' · '+s.sedo[f.k].vazao+' ml/h':''}`]:[]):[]
 const lab=linhaLab(s,hoje)
 const imagem=linhaImagem(s)
 const disp:string[]=[]; if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'IOT':'TQT'}${s.viaAereaImplante?' — '+dataExt(s.viaAereaImplante):''}${s.viaAereaTroca?' · troca '+dataExt(s.viaAereaTroca):''}`)
 if(s.sngSim)disp.push(`SNG/SNE${s.sngImplante?' — '+dataExt(s.sngImplante):''}${s.sngTroca?' · troca '+dataExt(s.sngTroca):''}`);if(s.svdSim)disp.push(`SVD${s.svdImplante?' — '+dataExt(s.svdImplante):''}${s.svdTroca?' · troca '+dataExt(s.svdTroca):''}`);if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''}${s.cvcImplante?' — '+dataExt(s.cvcImplante):''}${s.cvcTroca?' · troca '+dataExt(s.cvcTroca):''}`);if(s.outrosDispositivosSim)s.outrosDispositivos.forEach((x,i)=>{if(x)disp.push(x+(s.outrosDispositivosDatas?.[i]?' — '+dataExt(s.outrosDispositivosDatas[i]):''))})
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')} — ${e(s.nomeCompleto||s.iniciais||'Paciente não identificado')}${s.prontuario?' · PEP '+e(s.prontuario):''}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>Diagnóstico</b><p>${e(s.diag||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(s.dataAdmissaoHospital?dataExt(s.dataAdmissaoHospital):'—')}</p><b>Admissão no setor</b><p>${e(s.dataAdmissaoSetor?dataExt(s.dataAdmissaoSetor):'—')}</p><b>Antecedentes pessoais</b><p>${e(s.antecedentes||'—')}</p><b>Alergias</b><p>${e(s.alergias||'—')}</p></div>
 <div class="col"><h3>Suporte / profilaxias</h3><b>Sedação</b>${ul(sed)}<b>Drogas vasoativas</b>${ul(dva)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'sim'):'',s.lamgSim?'LAMG: '+(s.lamgTxt||'sim'):''].filter(Boolean))}</div>
 <div class="col"><h3>Dispositivos / antimicrobianos</h3><b>Dispositivos</b>${ul(disp)}<b>ATB atuais</b>${ul(atb)}<b>ATB prévios</b>${ul(prev)}<b>Culturas</b>${ul(culturas)}</div>
 <div class="col"><h3>Laboratório / imagem</h3><b>Laboratório</b><p class="linha">${e(lab||'—')}</p><b>Tomografias / RX</b><p class="linha">${e(imagem||'—')}</p><h3 class="sub">Pendências / condutas</h3><b>Avaliação prévia de especialistas</b>${ul(previa)}<b>Pendências não confirmadas</b>${ul(pend.map(x=>x.startsWith('Troca de antibiótico')?x+' — coletar culturas antes da troca, quando indicado':x))}<b>Condutas</b>${ul(s.condutas.filter(Boolean))}</div>\n <div class="col"><h3>Metas</h3>${ul((s.metas||[]).filter(Boolean))}</div>
 </div></section>`
}
export function RelatorioPlantaoButton({plantao,hoje}:{plantao:Plantao;hoje:string}){
 const gerar=()=>{const html=Array.from({length:10},(_,i)=>{const x=loadLeito(i+1);return x?bloco(i+1,x.data,hoje):''}).join('');if(!html)return alert('Nenhum leito preenchido.');const w=window.open('','_blank');if(!w){downloadTextPdf(`passagem-plantao-${plantao.data||hoje}.pdf`,'Passagem de Plantao - UTI',Array.from({length:10},(_,i)=>{const x=loadLeito(i+1);return x?{heading:`Leito ${i+1}`,lines:[`Diagnostico: ${x.data.diag||'-'}`,`Idade: ${x.data.idade||'-'}`,`Dieta: ${x.data.dietaVia||'-'}`,`Condutas: ${(x.data.condutas||[]).filter(Boolean).join('; ')||'-'}`,`Metas: ${(x.data.metas||[]).filter(Boolean).join('; ')||'-'}`]}:null}).filter((x):x is {heading:string;lines:string[]}=>x!==null));return;}w.document.write(`<!doctype html><html><head><title>Passagem de Plantão — UTI</title><style>@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;font-size:8.6px;background:#fff}h1{font-size:18px;margin:0 0 2px;color:#0f3d66}.leito{page-break-inside:avoid;border:1.5px solid #94a3b8;border-radius:9px;margin:0 0 8px;padding:9px;background:#fff}h2{font-size:18px;margin:0 0 7px;color:#0f3d66;border-bottom:2px solid #dbeafe;padding-bottom:4px}.cols{display:grid;grid-template-columns:.95fr 1fr 1.12fr 1.25fr .85fr;gap:8px}.col{border-right:1px solid #e2e8f0;padding-right:7px;min-width:0}.col:last-child{border:0}h3{font-size:10.5px;margin:0 0 5px;color:#1d4ed8;text-transform:uppercase;letter-spacing:.02em}.sub{margin-top:8px;padding-top:6px;border-top:1px solid #e2e8f0}b{font-size:8px;color:#475569;text-transform:uppercase}p{margin:1px 0 5px;line-height:1.3}.linha{font-weight:600;color:#0f172a;word-break:break-word}ul{margin:1px 0 6px;padding-left:13px}li{margin-bottom:1px}</style></head><body><h1>Passagem de Plantão — UTI</h1><p>Data: ${dataExt(plantao.data||hoje)} · ${e(plantao.turno||'Turno não informado')}</p>${html}<script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></body></html>`);w.document.close()}
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}

