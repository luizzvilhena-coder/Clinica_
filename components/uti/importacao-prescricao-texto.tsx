'use client'
import {lerCamposOrdemHospitalar,adicionarOrdemHospitalar} from '@/lib/prescricao-hospitalar-colada'
import {estruturarPrescricaoImportada,seccionarPrescricao} from '@/lib/seccionar-prescricao'
import {useState} from 'react'
import type {ItemPrescricaoTexto} from '@/lib/importar-prescricao-texto'
import {lerPrescricaoImportada} from '@/lib/leitor-prescricao-importada'
import {camposIdentificacaoDivergentes,camposIdentificacaoProntuario} from '@/lib/identidade-prontuario'
import {lerPrescricaoHospitalarColada} from '@/lib/prescricao-hospitalar-colada'
import {ImportarProntuarioP6} from './importar-prontuario-p6'
import {atualizarPrescricaoManual} from '@/lib/uti'
import {aplicarProfilaxiasPrescritas} from '@/lib/profilaxias-prescricao'
import {aplicarOrdemBundle,reconhecerOrdemBundle,limparOrdensManuaisEspelhadas} from '@/lib/importacao-bundle-prescricao'
import type {SectionProps} from './types'

export function ImportacaoPrescricaoTexto({s,update,confirmarSalvamento,onClose}:Pick<SectionProps,'s'|'update'|'confirmarSalvamento'>&{onClose:()=>void}){
 const [texto,setTexto]=useState(''),[itens,setItens]=useState<(ItemPrescricaoTexto&{incluir:boolean})[]>([]),[restantes,setRestantes]=useState<string[]>([]),[aviso,setAviso]=useState(''),[busy,setBusy]=useState(false)
 const [identidadeLida,setIdentidadeLida]=useState<ReturnType<typeof lerPrescricaoImportada>['identificacao']>({})
 const [identidadeConferida,setIdentidadeConferida]=useState(false)
 const divergencias=camposIdentificacaoDivergentes(s,identidadeLida)
 const [leituraHospitalar,setLeituraHospitalar]=useState<{texto:string;trechos:NonNullable<ReturnType<typeof lerPrescricaoHospitalarColada>>;tempoMs:number}|null>(null)
 const ler=()=>{
  const inicio=performance.now(),hospitalar=lerPrescricaoHospitalarColada(texto)
  if(hospitalar&&camposIdentificacaoProntuario.some(c=>new Set(hospitalar.filter(x=>x.destino===c).map(x=>x.valor)).size>1)){setAviso('O texto contém identificações diferentes. Cole apenas a prescrição de um paciente.');setItens([]);return}
  if(hospitalar){setLeituraHospitalar({texto,trechos:hospitalar,tempoMs:performance.now()-inicio});setItens([]);return}
  const leitura=lerPrescricaoImportada(texto)
  setIdentidadeLida(leitura.identificacao);setIdentidadeConferida(false)

  // Ter múltiplos ATBs atuais é esperado. Apenas a mesma substância repetida
  // na colagem ou a mesma ordem já presente na prescrição é duplicidade.
  const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/\s+/g,' ').trim()
  const atuais=(s.prescManual||[]).map((texto,i)=>s.prescManualDetalhes?.[String(i)]?.textoOriginal||texto).filter(Boolean).map(norm)
  const atbsLidos=new Set<string>()
  setItens(leitura.itens.map(item=>{
    const ordem=reconhecerOrdemBundle(item.texto)
    const atb=ordem?.tipo==='atb'?norm(ordem.nome):''
    const repetidoNaColagem=atb?atbsLidos.has(atb):false
    if(atb)atbsLidos.add(atb)
    const duplicada=item.duplicada||atuais.includes(norm(item.texto))||repetidoNaColagem
    return {...item,duplicada,incluir:!duplicada&&!item.revisar}
  }))
  setRestantes(leitura.naoClassificados)
  setAviso(leitura.itens.length?`${leitura.itens.length} item(ns) separado(s) em ${(performance.now()-inicio).toFixed(1)} ms. Confira os textos completos, inclusive doses, diluições e condições SOS/ACM.`:'Nenhum item de prescrição reconhecido. Cole uma prescrição ou uma admissão contendo uma seção identificada como Prescrição; confira os trechos não classificados.')
 }
 const confirmar=async()=>{
  const selecionados=itens.filter(x=>x.incluir&&x.texto.trim());if(!selecionados.length)return
  if(divergencias.length&&!identidadeConferida){setAviso('Confirme que o documento pertence ao paciente deste leito.');return}
  setBusy(true)
  const id=crypto.randomUUID(),importadoEm=new Date().toISOString()
  const manuais=selecionados.filter(x=>!['dieta','hidratacao'].includes(reconhecerOrdemBundle(x.texto)?.tipo||'')).map(x=>x.texto)
  update(old=>{
   let estado=old
   for(const item of selecionados)if(!lerCamposOrdemHospitalar(item.texto))estado=aplicarOrdemBundle(estado,item.texto).estado
   estado=limparOrdensManuaisEspelhadas(estado,selecionados.map(x=>x.texto))
   const lista=estado.prescManual.filter(x=>x.trim())
   for(const item of manuais.filter(x=>!lerCamposOrdemHospitalar(x))){
    const tipo=reconhecerOrdemBundle(item)
    const index=tipo?.tipo==='atb'?lista.findIndex(x=>{const atual=reconhecerOrdemBundle(x);return atual?.tipo==='atb'&&atual.nome===tipo.nome}):-1
    if(index>=0)lista[index]=item
    else if(!lista.some(x=>x.toLocaleUpperCase('pt-BR').trim()===item.toLocaleUpperCase('pt-BR').trim()))lista.push(item)
   }
   estado=aplicarProfilaxiasPrescritas(atualizarPrescricaoManual(estado,[...lista,'']),manuais)
   estado=estruturarPrescricaoImportada(estado,manuais.filter(x=>!lerCamposOrdemHospitalar(x)))
   for(const item of manuais.filter(x=>lerCamposOrdemHospitalar(x)))estado=adicionarOrdemHospitalar(estado,item)
   return {...estado,importacoesOriginaisP6:[...(old.importacoesOriginaisP6||[]),{id,importadoEm,texto}]}
  })
  try{
   const ok=await confirmarSalvamento?.(atual=>Boolean(atual.importacoesOriginaisP6?.some(x=>x.id===id))&&manuais.every(x=>atual.prescManual.some((nome,i)=>nome===seccionarPrescricao(x).nome&&atual.prescManualDetalhes?.[String(i)]?.textoOriginal===x)))
   setAviso(ok?'Prescrição importada e confirmada no banco.':'Itens adicionados ao leito. A confirmação no banco ainda está pendente.')
   setItens(prev=>prev.map(x=>({...x,incluir:false})))
  }catch{setAviso('Itens adicionados ao leito; confira a conexão para confirmar o salvamento.')}
  finally{setBusy(false)}
 }
 if(leituraHospitalar)return <section className="space-y-2"><div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1" onClick={()=>setLeituraHospitalar(null)} data-p6-acao="secundaria">Voltar à colagem</button><button type="button" className="rounded border px-2 py-1" onClick={onClose} data-p6-acao="secundaria">Fechar importação</button></div><ImportarProntuarioP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} leituraInicial={leituraHospitalar} somentePrescricao/></section>
 return <section aria-label="Importar prescrição em texto" className="space-y-2 rounded-md border border-primary p-2" data-p6-acoes="bloco">
  <div className="flex items-center justify-between gap-2"><strong>Importar prescrição em texto</strong><button type="button" className="rounded border px-2 py-1" onClick={onClose} data-p6-acao="secundaria">Fechar importação</button></div>
  <textarea aria-label="Colar prescrição hospitalar em texto" value={texto} onChange={e=>{setTexto(e.target.value);setItens([]);setRestantes([]);setAviso('');setIdentidadeLida({});setIdentidadeConferida(false)}} rows={7} className="w-full resize-y rounded border bg-background p-2 text-xs" placeholder="Cole o texto copiado da prescrição: medicamento, posologia, via, frequência, diluição e observações. Pode colar a tabela inteira ou a admissão completa: só serão sugeridos itens da seção de prescrição."/>
  <button type="button" disabled={!texto.trim()||busy} onClick={ler} className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="secundaria">Ler prescrição rapidamente</button>
  {aviso&&<p role="status" className="text-xs">{aviso}</p>}
  {divergencias.length>0&&<section className="rounded border p-2 text-xs"><p>Confira o cabeçalho. A identificação não será alterada.</p>{divergencias.map(k=><p key={k}>{k==='nomeCompleto'?'Nome':k==='prontuario'?'Prontuário':'Nascimento'}: {s[k]} / {identidadeLida[k]}</p>)}<label className="flex gap-2"><input type="checkbox" checked={identidadeConferida} onChange={e=>setIdentidadeConferida(e.target.checked)}/>Confirmo que a prescrição pertence ao paciente deste leito.</label></section>}
  {itens.map((item,index)=><article key={item.id} className="space-y-1 rounded border p-2"><label className="flex items-start gap-2"><input type="checkbox" checked={item.incluir} onChange={e=>setItens(prev=>prev.map(x=>x.id===item.id?{...x,incluir:e.target.checked}:x))}/><strong>Item {index+1}{item.duplicada?' · possível duplicidade':item.revisar?' · conferir alternativa':''}{(()=>{const tipo=reconhecerOrdemBundle(item.texto);return tipo?' · '+(tipo.tipo==='atb'?'ATB atual':tipo.tipo==='dieta'?'Bundle: dieta':'Bundle: hidratação'):''})()}</strong></label><textarea aria-label={'Texto completo do item '+(index+1)} rows={3} value={item.texto} onChange={e=>setItens(prev=>prev.map(x=>x.id===item.id?{...x,texto:e.target.value}:x))} className="w-full rounded border bg-background p-2 text-xs"/></article>)}
  {restantes.length>0&&<details className="rounded border p-2"><summary>Trechos não classificados / dispensação para conferir ({restantes.length})</summary><pre className="whitespace-pre-wrap break-words p-2 text-xs font-sans">{restantes.join('\n')}</pre></details>}
  {itens.length>0&&<button type="button" disabled={busy||!itens.some(x=>x.incluir)||(divergencias.length>0&&!identidadeConferida)} onClick={()=>void confirmar()} className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{busy?'Confirmando…':'Adicionar itens selecionados à prescrição'}</button>}
 </section>
}
