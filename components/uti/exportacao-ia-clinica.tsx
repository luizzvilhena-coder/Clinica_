'use client'

import { useMemo, useState } from 'react'
import type { LeitoState } from '@/lib/uti'

/** Exportação somente no navegador. Não envia nem altera dados do prontuário. */
function prepararCaso(s: LeitoState): string {
  const partes: string[] = [
    'DISCUSSÃO CLÍNICA — CASO SEM IDENTIFICAÇÃO DIRETA',
    'Analise criticamente os dados abaixo como apoio à decisão do médico. Não presuma dados ausentes. Apresente resumo, hipóteses diferenciais com evidências a favor/contra, problemas prioritários, avaliação terapêutica e riscos, exames/avaliações úteis e perguntas clínicas. Indique incertezas, interações e contraindicações relevantes. Não substitui avaliação presencial.',
    '',
    'IDADE: ' + (s.idade?.trim() || 'não informada'),
  ]
  const add = (titulo: string, valor: unknown) => {
    if (valor === null || valor === undefined || valor === false) return
    const texto = typeof valor === 'string' ? valor.trim() : Array.isArray(valor) ? valor.filter(Boolean).map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('; ') : typeof valor === 'object' ? JSON.stringify(valor) : String(valor)
    if (texto && texto !== '{}' && texto !== '[]') partes.push('\n' + titulo.toUpperCase() + ':\n' + texto)
  }
  // Lista positiva: nunca incluir nome, iniciais, prontuário, nascimento, hospital ou leito.
  add('Diagnósticos', s.diag)
  add('Sexo', s.sexo)
  add('Peso kg', s.peso)
  add('Antecedentes', s.antecedentes)
  add('Alergias', s.alergias)
  add('Sinais vitais', {pa:s.pa,fc:s.fc,temp:s.temp,glicemia:s.glicemiaValor,tec:s.tec,lactato:s.lactato})
  add('Balanço/diurese', {balanco:s.balanco,svd:s.svdDebito,sonda:s.sngDebito})
  add('Estado neurológico', {glasgow:[s.glasgowOcular,s.glasgowVerbal,s.glasgowMotora],pupilas:s.pupilas,descricao:s.neuroDescricao,rass:s.rass,bps:s.bps})
  add('Oxigênio e ventilação', {suporte:s.o2Sim,interface:s.o2Interface,fluxo:s.o2Litros,modo:s.vmModo,parametros:s.vmParams})
  add('Drogas vasoativas', s.dvaSim ? s.dva : null)
  add('Sedação', s.sedoSim ? s.sedo : null)
  add('Antibióticos atuais', s.atbSim ? s.atbs : null)
  add('Antibióticos prévios', s.atbPrevSim ? s.atbsPrev : null)
  add('Profilaxia TEV', s.tevSim ? s.tevTxt : null)
  add('Profilaxia LAMG', s.lamgSim ? s.lamgTxt : null)
  add('Culturas', s.culturas)
  add('Outras culturas', s.outrasCulturas)
  add('Resultados de culturas', s.resultadoCultura)
  add('Laboratório', {hb:s.hb,ht:s.ht,leuco:s.leuco,plaquetas:s.plaquetas,mg:s.magnesio,creatinina:s.creat,ureia:s.ureia,na:s.sodio,k:s.potassio,tp:s.tp,ttpa:s.ttpa,inr:s.inr,tgo:s.tgo,tgp:s.tgp,gasometria:s.gaso,outros:s.outrosLaboratorios})
  add('Imagem', {rx:s.rxAchados,tc:s.tcLaudo,outros:s.tcOutros})
  add('Dispositivos', {cvc:s.cvcSim?s.cvcTxt:null,svd:s.svdSim,sng:s.sngSim,drenos:s.drenos,outros:s.outrosDispositivos,hemodialise:s.hdSim?s.hdTxt:null})
  add('Avaliações de especialistas', s.avaliacaoPreviaDetalhes)
  add('Outras avaliações', s.avaliacaoPreviaOutros)
  add('Prescrição', s.prescManual)
  add('Problemas registrados', Object.entries(s.probOverride).filter(([,ativo])=>ativo).map(([k])=>k))
  add('Condutas', s.condutas)
  add('Metas', s.metas)
  add('Pendências', Object.entries(s.pendencias).filter(([,ativo])=>ativo).map(([k])=>k))
  add('Outras observações',s.outrosSim?s.outrosTxt:null)
  partes.push('\nATENÇÃO: O texto original pode conter identificadores escritos em campos livres. Revisar e remover manualmente antes de anexar ao Gemini.')
  return partes.join('\n')
}

export function ExportacaoIaClinica({s}: {s:LeitoState}) {
  const [aberto,setAberto]=useState(false)
  const [revisado,setRevisado]=useState(false)
  const [textoEditado,setTextoEditado]=useState<string|null>(null)
  const textoBase=useMemo(()=>prepararCaso(s),[s])
  const texto=textoEditado??textoBase
  const baixar=()=>{
    const arquivo=new Blob([texto],{type:'text/plain;charset=utf-8'})
    const url=URL.createObjectURL(arquivo)
    const a=document.createElement('a')
    a.href=url
    a.download='caso-clinico-revisado.txt'
    a.click()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section className="rounded-lg border border-primary/40 bg-card p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-sm font-bold">IA Clínica — Exportar para Gemini</h3><p className="text-xs text-muted-foreground">Sem API e sem cobrança adicional. Usa os dados deste leito, sem alterar o prontuário.</p></div>
      <button type="button" onClick={()=>setAberto(v=>!v)} className="rounded-md border border-primary px-3 py-2 text-xs font-semibold">{aberto?'Fechar revisão':'Preparar caso completo'}</button>
    </div>
    {aberto&&<div className="mt-3 space-y-3">
      <p className="text-xs text-amber-700 dark:text-amber-300">O P6 omite os campos diretos de identificação, mas nomes, datas, locais e outros identificadores podem existir em textos livres. Revise e apague também detalhes que possam reidentificar o paciente. Apenas a idade não garante anonimização.</p>
      <textarea aria-label="Revisar e editar caso clínico antes de exportar" className="min-h-72 w-full rounded-md border bg-background p-3 font-mono text-xs" value={texto} onChange={e=>{setTextoEditado(e.target.value);setRevisado(false)}} />
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={revisado} onChange={e=>setRevisado(e.target.checked)} /> Revisei o texto e retirei dados que possam identificar o paciente; avaliei se o envio ao serviço externo é permitido.</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!revisado} onClick={baixar} className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">Baixar caso revisado (.txt)</button>
        <button type="button" onClick={()=>window.open('https://gemini.google.com/app','_blank','noopener,noreferrer')} className="rounded-md border px-3 py-2 text-xs font-semibold">Abrir Gemini</button>
        <button type="button" onClick={()=>{setTextoEditado(null);setRevisado(false)}} className="rounded-md border px-3 py-2 text-xs">Atualizar com dados do leito</button>
      </div>
      <p className="text-xs text-muted-foreground">No Gemini, anexe o único arquivo baixado. O P6 não envia dados automaticamente ao Google.</p>
    </div>}
  </section>
}
