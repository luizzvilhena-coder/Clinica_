'use client'

import { useEffect, useState } from 'react'
import { extrairEstoque, extrairPacientes, identidadeImportada, type ItemEstoqueFarmacia, type PacienteImportado } from '@/lib/importacao-planilha'
import { extrairTabelas, extrairTextoCorrido, validarLeitura, type PacientePlanilha } from '@/lib/importacao-clinica-planilha'

const ESTOQUE_KEY = 'uti-painel:estoque-farmacia-v1'
const LINK_CENSO_KEY = 'uti-painel:link-planilha'
const LINK_FARMACIA_KEY = 'uti-painel:link-farmacia'
const LEITOS = Array.from({ length: 10 }, (_, i) => i + 1)

function linhasDaTabela(texto: string) {
  return texto.trim().replace(/\r/g, '').split('\n').filter(Boolean).map(linha => {
    const separador = linha.includes('\t') ? '\t' : linha.includes(';') ? ';' : ','
    return linha.split(separador).map(celula => celula.trim().replace(/^"|"$/g, ''))
  })
}

export function ImportacaoCensoFarmacia({ onSaved }: { onSaved: () => void }) {
  const [linkCenso, setLinkCenso] = useState('')
  const [linkFarmacia, setLinkFarmacia] = useState('')
  const [censoColado, setCensoColado] = useState('')
  const [novoTexto, setNovoTexto] = useState('')
  const [farmaciaColada, setFarmaciaColada] = useState('')
  const [pacientes, setPacientes] = useState<PacienteImportado[]>([])
  const [leitos, setLeitos] = useState<Record<number, number>>({})
  const [estoqueCount, setEstoqueCount] = useState(0)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [aberto, setAberto] = useState(false)
  const [extensao, setExtensao] = useState<PacientePlanilha[]>([])
  const [extAvisos, setExtAvisos] = useState<string[]>([])

  useEffect(() => {
    setLinkCenso(localStorage.getItem(LINK_CENSO_KEY) || '')
    setLinkFarmacia(localStorage.getItem(LINK_FARMACIA_KEY) || '')
    try { setEstoqueCount((JSON.parse(localStorage.getItem(ESTOQUE_KEY) || '[]') as ItemEstoqueFarmacia[]).length) } catch { setEstoqueCount(0) }
  }, [])

  useEffect(() => {
    const receber = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin || event.data?.type !== 'P6_PLANILHA_IMPORTAR') return
      let ok = false; let error = ''
      try {
        const leitura = validarLeitura(event.data.payload)
        const resultado = extrairTabelas(leitura.tabelas)
        setExtensao(resultado.pacientes); setExtAvisos([...leitura.avisos, ...resultado.avisos]); setAberto(true); setErro('')
        setAviso(`${resultado.pacientes.length} pacientes recebidos da extensão. Revise os leitos antes de aplicar.`); ok = true
      } catch (e) { error = e instanceof Error ? e.message : 'Leitura inválida.'; setErro(error) }
      window.postMessage({ type: 'P6_PLANILHA_RECEBIDA', nonce: event.data.nonce, ok, error }, window.location.origin)
    }
    window.addEventListener('message', receber)
    return () => window.removeEventListener('message', receber)
  }, [])

  const abrirPlanilha = (url: string) => {
    try {
      const parsed = new URL(url)
      if (!['docs.google.com', 'drive.google.com'].includes(parsed.hostname)) throw new Error('Use um link válido do Google Sheets.')
      window.open(parsed.href, '_blank', 'noopener,noreferrer')
      setAviso('Planilha aberta. No Google Sheets, copie a tabela inteira com os cabeçalhos e volte para colar aqui.')
      setErro('')
    } catch (e) { setErro(e instanceof Error ? e.message : 'Link inválido.') }
  }

  const lerCenso = (adicionar = false) => {
    const textoCompleto = adicionar ? [censoColado, novoTexto].filter(Boolean).join('\n\n') : censoColado
    const rows = linhasDaTabela(textoCompleto)
    const resultadoTexto = extrairTextoCorrido(textoCompleto)
    const resultadoTabela = extrairTabelas([{ titulo: 'Tabela colada', gid: '', linhas: rows }])
    const encontrados = resultadoTexto.pacientes.length ? resultadoTexto.pacientes : resultadoTabela.pacientes
    if (!encontrados.length) { setErro('Não encontrei pacientes. Cole a tabela inteira, incluindo o cabeçalho com a coluna de nome do paciente.'); return }
    setPacientes(encontrados)
    if (adicionar) { setCensoColado(textoCompleto); setNovoTexto('') }
    setLeitos(Object.fromEntries(encontrados.map((p, i) => [i, p.leitoSugerido || LEITOS[i % LEITOS.length]])))
    setErro('')
    setAviso(`${encontrados.length} pacientes identificados. Revise os leitos antes de preencher.`)
  }

  const importarPaciente = (p: PacienteImportado, numero: number, dadosExtra?: Partial<import('@/lib/uti').LeitoState>) => {
    const importado = (p as PacientePlanilha).dados || {}
    const identidade = p.nomeCompleto && p.nomeCompleto !== 'Texto importado' ? identidadeImportada(p) : {}
    const detail: any = { numero, dados: { ...identidade, ...importado, ...dadosExtra } }
    window.dispatchEvent(new CustomEvent('uti:importar-identificacao', { detail }))
    if (detail.resultado?.ok === false) setErro(`Leito ${numero}: ${detail.resultado.erro}`)
  }

  const importarTodos = () => {
    const ocupados = new Set<number>()
    for (const [i, paciente] of pacientes.entries()) {
      const numero = leitos[i] || paciente.leitoSugerido || LEITOS[i % LEITOS.length]
      if (ocupados.has(numero)) { setErro(`Há mais de um paciente associado ao leito ${numero}. Ajuste os leitos antes de importar.`); return }
      ocupados.add(numero)
    }
    for (const [i, paciente] of pacientes.entries()) importarPaciente(paciente, leitos[i] || paciente.leitoSugerido || LEITOS[i % LEITOS.length])
    setAviso(`Censo enviado para ${pacientes.length} leitos. Confira os dados importados em cada identificação.`)
    setErro('')
  }

  const importarEstoque = () => {
    const estoque = extrairEstoque(linhasDaTabela(farmaciaColada))
    if (!estoque.length) { setErro('A tabela da farmácia precisa ter cabeçalhos de medicamento e quantidade/estoque.'); return }
    localStorage.setItem(ESTOQUE_KEY, JSON.stringify(estoque))
    setEstoqueCount(estoque.length)
    window.dispatchEvent(new CustomEvent('uti:estoque-farmacia', { detail: { estoque } }))
    setAviso(`${estoque.length} itens da farmácia importados neste navegador.`)
    setErro('')
  }

  return <section data-p6-importador="v1" className="rounded-xl border border-primary/40 bg-card p-3 shadow-sm sm:p-4">
    <button type="button" aria-expanded={aberto} onClick={() => setAberto(v => !v)} className="flex w-full items-center gap-3 text-left">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-lg font-black text-primary-foreground">↥</span>
      <span className="min-w-0 flex-1"><strong className="block text-base font-extrabold text-foreground sm:text-lg">IMPORTAR DADOS DO PAINEL</strong><span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">Censo de pacientes e estoque da farmácia {estoqueCount ? `· ${estoqueCount} itens carregados` : ''}</span></span>
      <span className="text-primary">{aberto ? '−' : '+'}</span>
    </button>
    {aberto && <div className="mt-3 space-y-4 border-t pt-3">
      <div className="rounded-md border border-primary/30 bg-primary/5 p-2 text-xs">No iPhone/iPad: abra o link, faça login no Google, selecione e copie a tabela inteira. Volte ao P6, cole abaixo e toque em <b>Ler todos os pacientes</b>. O conteúdo só é aplicado depois da sua conferência.</div>
      {extensao.length > 0 && <div className="space-y-2 rounded-md border border-primary/40 p-2"><div className="flex items-center justify-between gap-2"><b className="text-sm">Importação da extensão · {extensao.length} pacientes</b><button type="button" onClick={() => { extensao.forEach((p, i) => importarPaciente(p, p.leitoSugerido || i + 1, p.dados)); setAviso(`${extensao.length} pacientes enviados aos leitos. Confira cada identificação.`); setExtensao([]) }} className="min-h-9 rounded-md bg-primary px-3 text-xs font-bold text-primary-foreground">Aplicar dados reconhecidos</button></div>{extAvisos.length > 0 && <p className="text-xs text-muted-foreground">{extAvisos.join(' · ')}</p>}{extensao.map((p, i) => <div key={`${p.nomeCompleto}-${i}`} className="flex items-center justify-between gap-2 rounded border p-2 text-xs"><span><b>{p.nomeCompleto}</b><span className="ml-2 text-muted-foreground">{p.fonte} · {p.camposEncontrados.join(', ')}</span></span><span>Leito {p.leitoSugerido || 'revisar'}</span></div>)}</div>}
      <div className="space-y-2">
        <h3 className="text-sm font-bold">Leitura automática do texto clínico</h3>
        <div className="flex flex-col gap-2 sm:flex-row"><input type="url" value={linkCenso} onChange={e => { setLinkCenso(e.target.value); localStorage.setItem(LINK_CENSO_KEY, e.target.value) }} placeholder="Cole o link da planilha do Google" className="min-h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"/><button type="button" onClick={() => abrirPlanilha(linkCenso)} disabled={!linkCenso.trim()} className="min-h-10 rounded-md border border-primary px-3 text-sm font-bold text-primary disabled:opacity-50">Abrir / entrar</button></div>
        <p className="text-xs text-muted-foreground">Cole aqui texto corrido do prontuário, evolução ou planilha. O P6 identifica os rótulos, mostra o que encontrou e preserva o restante para conferência.</p>
        <textarea value={censoColado} onChange={e => setCensoColado(e.target.value)} rows={7} placeholder="Ex.: Nome: Maria da Silva\nProntuário: 12345\nLeito: 3\nDiagnóstico: Sepse\nAlergias: Nega\nPeso: 70 kg\nEvolução: ..." className="min-h-32 w-full rounded-md border bg-background p-2 text-sm"/>
        <button type="button" onClick={() => lerCenso(false)} disabled={!censoColado.trim()} className="min-h-10 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Ler e mostrar prévia</button>
        <div className="rounded-md border border-primary/30 p-2"><label className="mb-1 block text-xs font-bold">ADICIONAR OUTRO TEXTO SEM APAGAR O ANTERIOR</label><textarea value={novoTexto} onChange={e => setNovoTexto(e.target.value)} rows={4} placeholder="Cole aqui outra evolução, prescrição ou informação do mesmo paciente" className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"/><button type="button" onClick={() => lerCenso(true)} disabled={!novoTexto.trim()} className="mt-2 min-h-10 rounded-md border border-primary px-4 text-sm font-bold text-primary disabled:opacity-50">Adicionar e atualizar leitura</button><p className="mt-1 text-[11px] text-muted-foreground">O texto anterior permanece guardado nesta leitura até você aplicar.</p></div>
        {pacientes.length > 0 && <div className="space-y-2 rounded-md border p-2"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{pacientes.length} pacientes encontrados</b><button type="button" onClick={importarTodos} className="min-h-9 rounded-md bg-primary px-3 text-xs font-bold text-primary-foreground">Preencher todos os leitos</button></div>{pacientes.map((p, i) => <div key={`${p.nomeCompleto}-${i}`} className="flex flex-wrap items-center gap-2 rounded border p-2"><span className="min-w-40 flex-1 text-sm font-semibold">{p.nomeCompleto}<small className="block font-normal text-muted-foreground">{[p.prontuario && `PEP ${p.prontuario}`, p.diag, p.camposEncontrados.join(', ')].filter(Boolean).join(' · ')}</small></span><label className="text-xs">Leito <select value={leitos[i] || 1} onChange={e => setLeitos(v => ({ ...v, [i]: Number(e.target.value) }))} className="ml-1 h-9 rounded border bg-background px-2">{LEITOS.map(n => <option key={n} value={n}>{n}</option>)}</select></label><button type="button" onClick={() => importarPaciente(p, leitos[i] || 1)} className="min-h-9 rounded-md border border-primary px-3 text-xs font-bold text-primary">Só este</button></div>)}</div>}
      </div>
      <div className="space-y-2 border-t pt-3">
        <h3 className="text-sm font-bold">Planilha da farmácia</h3>
        <div className="flex flex-col gap-2 sm:flex-row"><input type="url" value={linkFarmacia} onChange={e => { setLinkFarmacia(e.target.value); localStorage.setItem(LINK_FARMACIA_KEY, e.target.value) }} placeholder="Link da planilha da farmácia" className="min-h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"/><button type="button" onClick={() => abrirPlanilha(linkFarmacia)} disabled={!linkFarmacia.trim()} className="min-h-10 rounded-md border border-primary px-3 text-sm font-bold text-primary disabled:opacity-50">Abrir / entrar</button></div>
        <p className="text-xs text-muted-foreground">Copie a tabela com medicamento, apresentação/dose e quantidade; o estoque fica salvo neste navegador e aparece na prescrição.</p>
        <textarea value={farmaciaColada} onChange={e => setFarmaciaColada(e.target.value)} rows={2} placeholder="Medicamento    Apresentação/dose    Quantidade" className="min-h-16 w-full rounded-md border bg-background p-2 text-xs"/>
        <button type="button" onClick={importarEstoque} disabled={!farmaciaColada.trim()} className="min-h-10 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Importar estoque</button>
      </div>
      {(erro || aviso) && <p role={erro ? 'alert' : 'status'} className={`text-xs ${erro ? 'text-destructive' : 'text-primary'}`}>{erro || aviso}</p>}
    </div>}
  </section>
}
