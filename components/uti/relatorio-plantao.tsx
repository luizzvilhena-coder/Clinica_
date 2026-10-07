'use client'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, ESPECIALIDADES, PENDENCIAS, SEDATIVOS, isPendenciaAtiva, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadTextPdf } from '@/lib/pdf-download'
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-').map(Number);return new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d)))}
const ul=(a:string[])=>a.length?'<ul>'+a.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p>—</p>'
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
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo[f.k]?.on?[`${f.n}${s.sedo[f.k].vazao?' · '+s.sedo[f.k].vazao+' ml/h':''}`]:[]):[]
 const disp:string[]=[]; if(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'))disp.push(`${s.o2Interface==='iot'?'IOT':'TQT'} — implementação ${dataExt(s.viaAereaImplante)} · troca ${dataExt(s.viaAereaTroca)}`)
 if(s.sngSim)disp.push(`SNG/SNE — implementação ${dataExt(s.sngImplante)} · troca ${dataExt(s.sngTroca)}`);if(s.svdSim)disp.push(`SVD — implementação ${dataExt(s.svdImplante)} · troca ${dataExt(s.svdTroca)}`);if(s.cvcSim)disp.push(`CVC${s.cvcTxt?' — '+s.cvcTxt:''} — implementação ${dataExt(s.cvcImplante)} · troca ${dataExt(s.cvcTroca)}`);if(s.outrosDispositivosSim)s.outrosDispositivos.filter(Boolean).forEach(x=>disp.push(x))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>Diagnóstico</b><p>${e(s.diag||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Antecedentes pessoais</b><p>${e(s.antecedentes||'—')}</p><b>Alergias</b><p>${e(s.alergias||'—')}</p></div>
 <div class="col"><h3>Suporte / profilaxias</h3><b>Sedação</b>${ul(sed)}<b>Drogas vasoativas</b>${ul(dva)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'sim'):'',s.lamgSim?'LAMG: '+(s.lamgTxt||'sim'):''].filter(Boolean))}</div>
 <div class="col"><h3>Dispositivos / antimicrobianos</h3><b>Dispositivos</b>${ul(disp)}<b>ATB atuais</b>${ul(atb)}<b>ATB prévios</b>${ul(prev)}<b>Culturas</b>${ul(culturas)}</div>
 <div class="col"><h3>Pendências / condutas</h3><b>Avaliação prévia de especialistas</b>${ul(previa)}<b>Pendências não confirmadas</b>${ul(pend.map(x=>x.startsWith('Troca de antibiótico')?x+' — coletar culturas antes da troca, quando indicado':x))}<b>Condutas</b>${ul(s.condutas.filter(Boolean))}</div>\n <div class="col"><h3>Metas</h3>${ul((s.metas||[]).filter(Boolean))}</div>
 </div></section>`
}
export function RelatorioPlantaoButton({plantao,hoje}:{plantao:Plantao;hoje:string}){
 const gerar=()=>{
  const sections=Array.from({length:10},(_,i)=>{const x=loadLeito(i+1);if(!x)return null;const s=x.data;const lines:string[]=[]
   lines.push('Diagnóstico: '+(s.diag||'-'))
   lines.push('Idade: '+(s.idade||'-')+' anos | Antecedentes: '+(s.antecedentes||'-')+' | Alergias: '+(s.alergias||'-'))
   const sed=s.sedoSim?SEDATIVOS.flatMap(f=>s.sedo[f.k]?.on?[f.n+(s.sedo[f.k].vazao?' '+s.sedo[f.k].vazao+' ml/h':'')]:[]):[];if(sed.length)lines.push('Sedação: '+sed.join(', '))
   const dva=s.dvaSim?DVAS.flatMap(d=>{const z=s.dva[d.k];return z&&(z.conc||z.vazao)?[d.n+(z.conc?' '+z.conc+' '+d.unidade:'')+(z.vazao?' '+z.vazao+' ml/h':'')]:[]}):[];if(dva.length)lines.push('DVA: '+dva.join(', '))
   const prof=[s.tevSim?'TEV: '+(s.tevTxt||'sim'):'',s.lamgSim?'LAMG: '+(s.lamgTxt||'sim'):''].filter(Boolean);if(prof.length)lines.push('Profilaxias: '+prof.join(', '))
   const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>a.nome+(a.data?' início '+dataExt(a.data):'')):[];if(atb.length)lines.push('ATB atuais: '+atb.join(', '))
   const pend=PENDENCIAS.filter(p=>isPendenciaAtiva(s,p,hoje)&&!s.checkout[`pend:${p}`]);if(pend.length)lines.push('Pendências: '+pend.join(', '))
   if((s.condutas||[]).filter(Boolean).length)lines.push('Condutas: '+s.condutas.filter(Boolean).join('; '))
   if((s.metas||[]).filter(Boolean).length)lines.push('Metas: '+s.metas.filter(Boolean).join('; '))
   return {heading:'LEITO '+String(i+1).padStart(2,'0')+(s.iniciais?' - '+s.iniciais:''),lines}
  }).filter(Boolean) as {heading:string;lines:string[]}[]
  if(!sections.length)return alert('Nenhum leito preenchido.')
  downloadTextPdf('resumo-uti-'+(plantao.data||hoje)+'.pdf','RESUMO DO PLANTÃO - UTI | '+dataExt(plantao.data||hoje)+' | '+(plantao.turno||''),sections)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>PDF automático de todos os leitos</button>
}