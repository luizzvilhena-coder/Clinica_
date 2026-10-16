'use client'
import { FileDown } from 'lucide-react'
import { CULTURAS, DVAS, SEDATIVOS, condutasAutomaticas, prescricaoAuto, itemPontualOuCondicional, type LeitoState } from '@/lib/uti'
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
 if(historico.length)return historico.map(x=>dataExt(x.date)+' — '+(x.text||Object.entries(x.values||{}).map(([k,v])=>k+': '+v).join(', '))).join(' / ')
 return (s.outrosLaboratorios||'').trim()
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
 const dieta=s.dietaVia?[s.dietaVia==='Zero'?'Dieta zero':'Dieta '+s.dietaVia]:[]
 const itens=prescricaoAuto(s).filter(x=>!/^Dieta:|^Dieta zero/i.test(x)).map(x=>x.replace(/^Profilaxia (?:TEV|LAMG):\s*/i,'').replace(/^Antibiótico:\s*/i,'').replace(/\s*\(Início:.*?\)/gi,'').trim()).filter(Boolean)
 const manuais=(s.prescManual||[]).filter(Boolean).map(x=>x.trim())
 const hidratacaoVazao=s.hidroMlH?` — Vazão: ${s.hidroMlH} ml/h`:''
 return [...itens.map(x=>/^Hidratação/i.test(x)?x+hidratacaoVazao:x),...manuais].filter(x=>!itemPontualOuCondicional(x))
}
const sinaisResumo=(s:LeitoState)=>{
 const pa=s.pa||'';const fc=s.fc||''
 const tendencia=(v:string)=>/tend[eê]ncia/i.test(v)?'T'+(/hiper|taqui|alta/i.test(v)?'↑':/hipo|bradi|baixa/i.test(v)?'↓':''): /hiper|taqui|alta/i.test(v)?'↑':/hipo|bradi|baixa/i.test(v)?'↓':''
 const du=s.p6Integracoes?.diureseMl||s.svdDebito||''
 const ev=s.evac==='sim'?'✓'+(s.evacAspecto?' '+s.evacAspecto:''):s.evac==='nao'?'✗':'—'
 return ['DU '+(du?du+' mL':'—'),'BH '+(s.balanco||'—'),'PA '+(pa||'—')+' '+tendencia(pa),'FC '+(fc||'—')+' '+tendencia(fc),'GC '+(s.glicemiaValor||s.glicemia||'—'),'EV '+ev].join('  |  ')
}
function bloco(n:number,s:LeitoState,hoje:string,setor:string){
 const pendNovas=(s.p6Pendencias||[]).filter(p=>p.status!=='Concluída').map(p=>[p.nome,p.detalhe?.trim(),p.prazo?'Prazo: '+dataExt(p.prazo):''].filter(Boolean).join(' — '))
 const pendAntigas=Object.entries(s.pendencias||{}).filter(([,ativo])=>ativo===true).map(([nome])=>nome)
 const pend=[...new Set([...pendNovas,...pendAntigas])]
  const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>`${a.nome} — D1 ${dataExt(a.data)}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — D1 '+dataExt(a.data):''}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
  const culturas=CULTURAS.filter(x=>s.culturas?.[x]?.on).map(x=>{const c=s.culturas[x];const detalhe=(c.detalhe||'').trim();const pendente=!detalhe||/^(pendente|aguardando|em andamento|em análise|em analise|sem resultado|não liberado|nao liberado)/i.test(detalhe);return `${x} — coleta ${dataExt(c.data)} — ${pendente?'PENDENTE':detalhe}`})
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
 ;(s.p6Integracoes?.dispositivos||[]).filter(x=>!x.retirado).forEach(x=>disp.push([x.nome,x.local,x.data?dataExt(x.data):'',x.debito?'Débito '+x.debito+' mL':'',x.aspecto].filter(Boolean).join(' — ')))
 return `<section class="leito"><h2>Leito ${String(n).padStart(2,'0')}${s.nomeCompleto ? ' — '+e(sentence(s.nomeCompleto)) : ''}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>HIPÓTESE DIAGNÓSTICA</b><p>${e((s.diag||'—').toLocaleUpperCase('pt-BR'))}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(dataCurta(s.admissaoHospital||'')||'—')}</p><b>Admissão no setor</b><p>${e(dataCurta(s.admissaoSetor||'')||'—')}</p><b>Antecedentes pessoais</b><p>${e(sentence(s.antecedentes||'—'))}</p><b>Alergias</b><p>${e(sentence(s.alergias||'—'))}</p></div>
 <div class="col"><h3>Dieta / Suporte / Dispositivos</h3><b>Dieta</b><p>${e(s.dietaVia?(s.dietaVia==='Zero'?'Dieta zero':s.dietaVia+(s.dietaTipo?' — '+s.dietaTipo:'')+(s.dietaVazao?' — '+s.dietaVazao+' ml/h':'')):'—')}${s.restricaoHidrica&&s.limiteHidrico24h?' — Restrição hídrica: '+e(s.limiteHidrico24h)+' mL/24h':''}</p><b>Sedação</b>${ul(sed,'SEM')}<b>Drogas vasoativas</b>${ul(dva,'SEM')}<b>Dispositivos</b>${ul(disp)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'SIM'):'TEV:SEM',s.lamgSim?'LAMG: '+(s.lamgTxt||'SIM'):'LAMG:SEM'].filter(Boolean),'SEM')}</div>
 <div class="col"><h3>ATB / CULTURAS / EXAMES</h3><b>ATBS ATUAIS</b>${ul(atb,'SEM')}<b>ATBS PRÉVIOS</b>${ul(prev,'SEM')}<b>Culturas</b>${ul(culturas,'SEM')}<b>LABORATÓRIO</b><p class="linha">${e((lab||'—').toLocaleUpperCase('pt-BR'))}</p><b>Exames de imagem (TC / RX / USG / RM)</b><p class="linha">${e(imagem||'—')}</p></div>
 <div class="col"><h3>Pendências / Metas</h3><b>Pendências</b>${ul(pend)}<b>Metas</b>${ul((s.metas||[]).filter(Boolean))}<b>SINAIS VITAIS</b><p class="sv-destaque" style="padding:7px 9px;border:1px solid #b7cce0;border-radius:7px;background:#eff6ff;font-weight:700;line-height:1.65">${e(sinaisResumo(s))}</p></div>
 <div class="col"><h3>Condutas</h3><b>Condutas</b>${ul([...condutasAutomaticas(s,setor).map(t=>s.condutasEditadas?.[t]??t).filter(Boolean),...s.condutas.filter(Boolean)])}<b>Prescrição</b>${ul(resumoPrescricao(s))}</div>
 </div></section>`
}
export type PassagemEditavel={title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}[]
export function montarPassagem(hoje:string,setor:string):PassagemEditavel{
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
    return {title:title.toLocaleUpperCase('pt-BR'),entries:entries.map(item=>({label:item.label.toLocaleUpperCase('pt-BR'),text:item.text.toLocaleUpperCase('pt-BR')}))}
   })
   return {title:('Leito '+String(i+1).padStart(2,'0')+(stored.data.nomeCompleto?' — '+sentence(stored.data.nomeCompleto):'')).toLocaleUpperCase('pt-BR'),columns}
  }).filter((x):x is {title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}=>x!==null)
  return beds
}
export function tituloPassagem(plantao:Plantao,hoje:string,hospital:string,setor:string){return ('PASSAGEM DE PLANTÃO - '+setor.toUpperCase()+' - '+(plantao.turno||'PLANTÃO')+' | '+(hospital||'Hospital não informado')+' | '+dataCurta(plantao.data||hoje)).toLocaleUpperCase('pt-BR')}
export function RelatorioPlantaoButton({plantao,hoje,hospital,setor}:{plantao:Plantao;hoje:string;hospital:string;setor:string}){
 const gerar=()=>{
  const beds=montarPassagem(hoje,setor)
  if(!beds.length){alert('Nenhum leito preenchido.');return}
  downloadPlantaoColumnsPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf',tituloPassagem(plantao,hoje,hospital,setor),beds)
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}
