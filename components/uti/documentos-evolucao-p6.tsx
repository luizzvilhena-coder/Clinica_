'use client'
import type {LeitoState} from '@/lib/uti'
import {DVAS,SEDATIVOS,doseDva,PROBLEMAS,condutasAutomaticas} from '@/lib/uti'
import {downloadTextPdf} from '@/lib/pdf-download'
import {pendenciasVisiveisP6} from './pendencias-alertas-p6'
type Extra=LeitoState&{textoImportadoP6?:string;prescManual?:string[];hdaP6?:string;admissoesP6?:{local:string;data:string;texto:string}[];evolucoesEstruturadasP6?:{data:string;hda:string;evolucao:string;exameFisico:string}[];evolucoesClinicasP6?:{data:string;texto:string}[]}
type Sec={heading:string;lines:string[]}
const val=(x:unknown)=>String(x??'').trim()
const fmt=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d
export function montarEvolucaoP6(s:LeitoState,hoje:string,setor:string):Sec[]{
 const x=s as Extra,ultima=x.evolucoesEstruturadasP6?.at(-1),secoes:Sec[]=[]
 secoes.push({heading:'EVOLUÇÃO MÉDICA - '+(setor||'SALA VERMELHA').toLocaleUpperCase('pt-BR')+' - '+((s as unknown as {turno?:string}).turno||'DIURNO').toLocaleUpperCase('pt-BR')+' - '+fmt(hoje),lines:[]})
 const add=(heading:string,...lines:string[])=>{const validas=lines.map(val).filter(Boolean);if(validas.length)secoes.push({heading,lines:validas})}
 add('IDENTIFICAÇÃO', [s.nomeCompleto||s.iniciais,s.idade&&s.idade+' ANOS',s.prontuario&&'PRONTUÁRIO '+s.prontuario,''].filter(Boolean).join(' | '))
 add('HIPÓTESES DIAGNÓSTICAS',s.diag,s.diagSecundaria||'')
 add('ANTECEDENTES',s.antecedentes)
 add('ALERGIAS',s.alergias)
 add('HDA',ultima?.hda||x.hdaP6||'')
 for(const a of x.admissoesP6||[])add('ADMISSÃO — '+a.local+' — '+a.data,a.texto)
 add('EVOLUÇÃO CLÍNICA',ultima?.evolucao||x.evolucoesClinicasP6?.at(-1)?.texto||'')
 add('EXAME FÍSICO',ultima?.exameFisico||'')
 const dva=DVAS.flatMap(d=>{const v=s.dva?.[d.k];if(!s.dvaSim||!v||( !v.conc&&!v.vazao))return [];const dose=doseDva(d.k,v.conc,v.vazao,s.peso);return [d.n.toUpperCase()+': '+(dose===null?'DOSE NÃO CALCULÁVEL':Number(dose.toFixed(4)).toLocaleString('pt-BR')+(d.k==='vasopressina'?' UI/MIN':' MCG/KG/MIN'))]})
 add('DROGAS VASOATIVAS',...dva)
 add('SEDOANALGESIA',...(s.sedoSim?SEDATIVOS.filter(d=>s.sedo?.[d.k]?.on).map(d=>d.n.toUpperCase()+': '+(s.sedo[d.k].vazao||'VAZÃO NÃO INFORMADA')+' ML/H'):[]),s.sedoSim&&s.rass?'RASS '+s.rass:'')
 add('SUPORTE VENTILATÓRIO',s.o2Sim?[s.o2Interface==='iot'?'IOT':s.o2Interface==='tqt'?'TQT':s.o2Interface,s.o2Interface==='iot'||s.o2Interface==='tqt'?(s.viaAereaImplante?fmt(s.viaAereaImplante):''):s.o2Litros?s.o2Litros+' L/MIN':'',(s.o2Interface==='iot'||s.o2Interface==='tqt')?s.vmModo:'',(s.o2Interface==='iot'||s.o2Interface==='tqt')?s.vmParams:'',(s.o2Interface==='iot'||s.o2Interface==='tqt')&&s.vmAcoplado?'ACOPLADO':'',(s.o2Interface==='iot'||s.o2Interface==='tqt')&&s.vmSincronico?'SINCRÔNICO':''].filter(Boolean).join(' | '):'AR AMBIENTE')
 add('DISPOSITIVOS',s.cvcSim?['CVC',s.cvcTxt,fmt(s.cvcImplante||'')].filter(Boolean).join(' '):'',s.svdSim?['SVD',fmt(s.svdImplante||'')].filter(Boolean).join(' '):'',s.sngSim?['SNG',fmt(s.sngImplante||'')].filter(Boolean).join(' '):'',...(s.p6Integracoes?.dispositivos||[]).filter(d=>!d.retirado).map(d=>[d.nome,d.local,fmt(d.data||'')].filter(Boolean).join(' ')))
 add('ANTIBIÓTICOS ATUAIS',...(s.atbSim?s.atbs:[]).filter(a=>a.nome).map(a=>a.nome+' | D1 '+a.data))
 add('ANTIBIÓTICOS PRÉVIOS',...(s.atbPrevSim?s.atbsPrev:[]).filter(a=>a.nome).map(a=>a.nome+' | '+a.data+(a.fim?' A '+a.fim:'')))
 add('CULTURAS',...Object.entries(s.culturas||{}).filter(([,c])=>c.on).map(([nome,c])=>{return [nome+':',c.solicitacao?'SOLICITADA '+fmt(c.solicitacao):'',c.data?'COLETADA '+fmt(c.data):'AGUARDA COLETA',c.detalhe?'RESULTADO'+(c.resultadoData?' ('+fmt(c.resultadoData)+')':'')+': '+c.detalhe:(c.coletaConfirmada||c.data)?'AGUARDA RESULTADO':'',c.sensibilidade?'SENSIBILIDADE: '+c.sensibilidade:''].filter(Boolean).join(' · ')}),...(s.outrasCulturas||[]).filter(c=>c.texto).map(c=>c.texto))
 const labsRecentes=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2)
 add('LABORATÓRIO',...labsRecentes.map(h=>[fmt(h.date)+':',h.text||Object.entries(h.values||{}).filter(([,v])=>String(v||'').trim()).map(([k,v])=>k.toUpperCase()+' '+v).join('; ')].filter(Boolean).join(' ')),...(labsRecentes.length?[]:[s.outrosLaboratorios,[s.hb&&'HB '+s.hb,s.leuco&&'LEUCO '+s.leuco,s.creat&&'CR '+s.creat,s.ureia&&'UR '+s.ureia,s.sodio&&'NA '+s.sodio,s.potassio&&'K '+s.potassio].filter(Boolean).join(' | ')]))
 add('EXAMES DE IMAGEM',...(s.examesImagem||[]).filter(e=>e.laudo).map(e=>e.tipo+(e.data?' ('+fmt(e.data)+')':'')+': '+e.laudo),s.rxSim?'RX'+(s.rxData?' ('+fmt(s.rxData)+')':'')+': '+s.rxAchados:'')
 add('SEGUIMENTO COM ESPECIALISTAS',...Object.entries(s.avaliacaoPreviaDetalhes||{}).filter(([,v])=>v.conduta?.trim()).map(([nome,v])=>nome+': '+(v.data?'('+fmt(v.data)+') ':'')+v.conduta))
 add('PROBLEMAS ATIVOS',...(s.p6Problemas||[]).filter(p=>p.status!=='manejado').map(p=>[p.nome,p.detalhe].filter(Boolean).join(' — ')),...PROBLEMAS.filter(p=>s.probOverride?.[p.k]&&!s.probResolvido?.[p.k]).map(p=>p.label))
 const pendencias=pendenciasVisiveisP6(s); const vistos=new Set<string>(); const unicas=pendencias.filter(p=>{const chave=p.nome.toUpperCase().replace(/\s+/g,' ').trim();if(vistos.has(chave))return false;vistos.add(chave);return true})
 add('PENDÊNCIAS',...unicas.map(p=>[p.nome,p.prazo?'SOLICITADA EM '+p.prazo:'',p.detalhe].filter(Boolean).join(' — ')),...(s.pendOutrasTexto||'').split(/\r?\n/).filter(Boolean))
 add('CONDUTAS',...condutasAutomaticas(s,setor).map(t=>s.condutasEditadas?.[t]??t).filter(Boolean),...(s.condutas||[]))
 return secoes.map(sec=>({heading:sec.heading.toLocaleUpperCase('pt-BR'),lines:sec.lines.map(line=>'- '+line.split(/\r?\n/).map(t=>t.trim().replace(/^[-•]\s*/, '')).filter(Boolean).join(' ').toLocaleUpperCase('pt-BR'))}))
}
export function DocumentosEvolucaoP6({s,hoje,numero,premium,setor}:{s:LeitoState;hoje:string;numero:number;premium:boolean;setor:string}){
 const sections=()=>montarEvolucaoP6(s,hoje,setor)
 const copiar=async()=>{const texto=sections().map(sec=>sec.heading+'\n'+sec.lines.join('\n')).join('\n\n');try{await navigator.clipboard.writeText(texto);alert('EVOLUÇÃO COPIADA COM ESPAÇAMENTO ENTRE TÓPICOS')}catch{alert('NÃO FOI POSSÍVEL COPIAR. VERIFIQUE A PERMISSÃO DA ÁREA DE TRANSFERÊNCIA.')}}
 const copiarPrescricao=async()=>{const texto=(s as Extra).prescManual?.filter(Boolean).join('\\n')||'';if(!texto){alert('NÃO HÁ PRESCRIÇÃO IMPORTADA NESTE LEITO.');return}try{await navigator.clipboard.writeText(texto);alert('PRESCRIÇÃO COPIADA')}catch{alert('NÃO FOI POSSÍVEL COPIAR.')}}
 const copiarImportado=async()=>{const texto=(s as Extra).textoImportadoP6||'';if(!texto){alert('NÃO HÁ TEXTO IMPORTADO NESTE LEITO.');return}try{await navigator.clipboard.writeText(texto);alert('TEXTO DO PRONTUÁRIO COPIADO')}catch{alert('NÃO FOI POSSÍVEL COPIAR.')}}
 const pdf=()=>downloadTextPdf('evolucao-leito-'+numero+'-'+hoje+'.pdf','EVOLUÇÃO MÉDICA — LEITO '+numero,sections())
 return <div className="mb-3 rounded-lg border p-3"><strong className="text-sm">DOCUMENTOS DO PRONTUÁRIO — LEITO {String(numero).padStart(2,'0')}</strong><div className="mt-2 grid grid-cols-2 gap-2"><button type="button" className="col-span-2 rounded-md bg-primary px-3 py-2 text-xs font-bold text-primary-foreground" onClick={()=>void copiar()}>COPIAR EVOLUÇÃO COMPLETA</button><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={pdf}>BAIXAR PDF DA EVOLUÇÃO {premium?'PREMIUM':'NORMAL'}</button><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>void copiarPrescricao()}>COPIAR PRESCRIÇÃO</button><button type="button" className="col-span-2 rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>void copiarImportado()}>COPIAR TEXTO DO PRONTUÁRIO IMPORTADO</button></div></div>
}
