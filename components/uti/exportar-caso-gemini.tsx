'use client'

import { useState } from 'react'
import type { LeitoState } from '@/lib/uti'

// Apenas leitura: não modifica s nem chama as rotinas de salvamento.
const grupos: Array<[string, string[]]> = [
  ['Hipóteses e antecedentes', ['diag', 'diagSecundaria', 'cid', 'antecedentes', 'alergias', 'estadoGeralP6']],
  ['História, admissões e evoluções', ['hdaP6', 'hdaHistoricoP6', 'admissoesP6', 'evolucoesEstruturadasP6', 'evolucoesClinicasP6', 'examesFisicosP6', 'evolucaoRascunhoP6']],
  ['Problemas ativos e condutas', ['p6Problemas', 'probOverride', 'probResolvido', 'condutas', 'condutasEditadas', 'metas', 'metasHistoricoP6']],
  ['Sinais vitais e balanço', ['pa', 'fc', 'fr', 'spo2', 'temp', 'glicemia', 'glicemiaValor', 'tec', 'lactato', 'balanco', 'svdDebito', 'sngDebito', 'p6ControlesHistorico', 'fcAfericoes', 'paAfericoes', 'p6Integracoes']],
  ['Exames laboratoriais e culturas', ['hb', 'ht', 'leuco', 'padraoLeuco', 'plaquetas', 'magnesio', 'creat', 'ureia', 'sodio', 'potassio', 'tp', 'ttpa', 'inr', 'tgo', 'tgp', 'gaso', 'labTexto', 'outrosLabs', 'outrosLaboratorios', 'labHistory', 'culturas', 'outrasCulturas', 'resultadoCultura', 'resultadoCulturaData']],
  ['Imagem', ['rxAchados', 'rxData', 'tcLaudo', 'tc', 'tcOutros', 'examesImagem']],
  ['Antibióticos e profilaxias', ['atbs', 'atbsPrev', 'atbSim', 'atbPrevSim', 'tevTxt', 'tevSim', 'lamgTxt', 'lamgSim', 'acaoAntibiotico']],
  ['Suporte e dispositivos', ['o2Sim', 'o2Interface', 'o2Litros', 'vmModo', 'vmParams', 'vmParametrosP6', 'vmHistoricoP6', 'rass', 'bps', 'glasgowOcular', 'glasgowVerbal', 'glasgowMotora', 'neuroDescricao', 'pupilas', 'camIcu', 'sedo', 'dva', 'dvaSim', 'sedoSim', 'viaAereaImplante', 'viaAereaTroca', 'cvcTxt', 'cvcSim', 'svdSim', 'sngSim', 'outrosDispositivos', 'drenos', 'hdSim', 'hdTxt']],
  ['Prescrições e cuidados', ['prescManual', 'prescEditados', 'prescManualDetalhes', 'prescEditadosDetalhes', 'prescricaoAcrescimos', 'prescricaoHistorico', 'dietaVia', 'dietaTipo', 'dietaVazao', 'hidroVia', 'hidroSol', 'hidroVol', 'hidroMlH']],
  ['Especialistas e pendências', ['avaliacaoPreviaDetalhes', 'avaliacoesEspecialistasP6', 'avaliacaoPreviaOutros', 'p6Pendencias', 'pendencias', 'pendCultura', 'pendImagem', 'pendLaboratorio', 'pendEspecialidade', 'pendOutrasTexto']],
]

// Identificadores diretos nunca são incluídos, nem dentro de objetos aninhados.
const identificadores = /^(?:nome|nomeCompleto|iniciais|prontuario|dataNascimento|cpf|cns|cartaoSus|telefone|email|endereco|hospital|setor|leito|numero|profissional|autor|usuario|userId|pacienteId)$/i
function limpar(valor: unknown, profundidade = 0): unknown {
  if (profundidade > 10 || valor == null) return undefined
  if (typeof valor === 'string') return valor.trim() || undefined
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : undefined
  if (typeof valor === 'boolean') return valor ? true : undefined
  if (Array.isArray(valor)) {
    const itens = valor.map(v => limpar(v, profundidade + 1)).filter(v => v !== undefined)
    return itens.length ? itens : undefined
  }
  if (typeof valor === 'object') {
    const saida: Record<string, unknown> = {}
    for (const [chave, dado] of Object.entries(valor as Record<string, unknown>)) {
      if (identificadores.test(chave) || /(?:paciente|profissional|usuario|autor|criadoPor|salvoPor|identificacao)/i.test(chave)) continue
      const limpo = limpar(dado, profundidade + 1)
      if (limpo !== undefined) saida[chave] = limpo
    }
    return Object.keys(saida).length ? saida : undefined
  }
  return undefined
}

function construirCaso(s: LeitoState): string {
  const dados = s as unknown as Record<string, unknown>
  const partes = [
    'CASO CLÍNICO PARA DISCUSSÃO — REVISAR IDENTIFICADORES ANTES DO ENVIO',
    'Interprete criticamente o caso como apoio à decisão médica. Apresente síntese e linha temporal, hipóteses diferenciais com evidências, problemas prioritários, avaliação das condutas e antibióticos, riscos, exames adicionais úteis e dúvidas relevantes. Não invente dados ausentes; explicite incertezas e contraindicações. A decisão clínica permanece com o médico.',
    '',
    'IDADE: ' + (s.idade?.trim() || 'não informada'),
    'SEXO: ' + (s.sexo || 'não informado'),
    'PESO: ' + (s.peso?.trim() || 'não informado'),
  ]
  for (const [titulo, campos] of grupos) {
    const secao: Record<string, unknown> = {}
    for (const chave of campos) {
      const valor = limpar(dados[chave])
      if (valor !== undefined) secao[chave] = valor
    }
    if (Object.keys(secao).length) partes.push('', '## ' + titulo, JSON.stringify(secao, null, 2))
  }
  return partes.join('\n')
}

export function ExportarCasoGemini({ s }: { s: LeitoState }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [revisado, setRevisado] = useState(false)
  const preparar = () => { setTexto(construirCaso(s)); setRevisado(false); setAberto(true) }
  const baixar = () => {
    if (!revisado) return
    const arquivo = new Blob([texto], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = 'caso-clinico-revisado.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section aria-label="Gemini — interpretação clínica do leito" className="my-4 rounded-xl border-2 border-violet-500 bg-violet-500/10 p-4 shadow-md">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><strong className="text-base font-extrabold text-violet-800 dark:text-violet-200">✦ INTERPRETAR CASO NO GEMINI</strong><p className="text-xs text-muted-foreground">Área Premium • Um arquivo clínico completo • Sem alterar ou salvar no prontuário.</p></div>
      <button type="button" className="min-h-12 w-full rounded-lg bg-violet-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-violet-800 sm:w-auto" onClick={preparar}>✦ PREPARAR CASO PARA O GEMINI</button>
    </div>
    {aberto && <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Os campos de identificação são omitidos, mas HDA, evolução e outros textos livres podem conter nomes, datas, locais ou detalhes que identifiquem o paciente. Revise e remova esses dados antes de utilizar um serviço externo. Só a idade não garante anonimização.</p>
      <textarea aria-label="Revisar caso antes de enviar ao Gemini" className="h-64 w-full rounded-md border bg-background p-2 font-mono text-xs" value={texto} onChange={e => { setTexto(e.target.value); setRevisado(false) }} />
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={revisado} onChange={e => setRevisado(e.target.checked)}/> Revisei e retirei dados identificáveis e confirmei que posso compartilhar esse conteúdo com o serviço externo.</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!revisado} onClick={baixar} className="rounded-md bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-40">Baixar arquivo único</button>
        <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-2 text-xs font-bold">Abrir Gemini</a>
        <button type="button" className="rounded-md border px-3 py-2 text-xs" onClick={()=>{setAberto(false);setRevisado(false)}}>Fechar</button>
      </div>
      <p className="text-[11px] text-muted-foreground">Anexe o arquivo ao Gemini. O navegador não permite anexar automaticamente arquivos ao site do Gemini sem uma integração oficial.</p>
    </div>}
  </section>
}
