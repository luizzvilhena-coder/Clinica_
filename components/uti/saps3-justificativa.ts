'use client'
import type { JustificativaSaps3, LeitoState } from '@/lib/uti'
import { pontuacaoSaps3 } from './sections/saps3'

export function sapsRequerJustificativa(dados: LeitoState | undefined, setor: string) {
  if (!dados || setor === 'Pediatria' || setor === 'Enfermaria') return false
  return Boolean(dados.nomeCompleto?.trim() || dados.iniciais?.trim() || dados.prontuario?.trim() || dados.diag?.trim() || dados.admissaoHospital?.trim() || dados.fc?.trim() || dados.pa?.trim() || dados.temp?.trim()) && pontuacaoSaps3(dados) === null
}

export function identidadeSaps(dados: LeitoState) {
  return JSON.stringify([dados.nomeCompleto, dados.iniciais, dados.prontuario, dados.dataNascimento, dados.admissaoHospital])
}

type Escolha = { tipo: 'justificar'; registro: JustificativaSaps3 } | { tipo: 'abrir' } | { tipo: 'cancelar' }

export function perguntarSaps(numero: number, profissional: string, acao: JustificativaSaps3['acao']): Promise<Escolha> {
  return new Promise(resolve => {
    if (document.querySelector('dialog[data-saps-justificar]')) { resolve({ tipo: 'cancelar' }); return }
    const dialog = document.createElement('dialog')
    dialog.dataset.sapsJustificar = ''
    dialog.className = 'm-auto max-h-[90dvh] w-[min(94vw,32rem)] overflow-auto rounded-xl border border-sky-200 bg-white p-5 text-slate-950 shadow-2xl backdrop:bg-slate-950/55 dark:bg-slate-900 dark:text-white'
    const titulo = document.createElement('h2')
    titulo.id = 'saps-justificativa-titulo'
    titulo.className = 'mb-2 text-lg font-bold'
    titulo.textContent = 'SAPS 3 pendente no leito ' + String(numero).padStart(2, '0')
    dialog.setAttribute('aria-labelledby', titulo.id)
    const explicacao = document.createElement('p')
    explicacao.className = 'mb-4 text-sm'
    explicacao.textContent = 'Abra o SAPS 3 para preencher ou registre uma justificativa para continuar.'
    const form = document.createElement('form')
    form.className = 'space-y-3'
    const nome = document.createElement('input')
    nome.className = 'mt-1 block w-full rounded-md border border-slate-400/60 bg-transparent px-3 py-2'
    nome.value = profissional.trim()
    nome.readOnly = Boolean(nome.value)
    nome.required = true
    nome.maxLength = 120
    const motivo = document.createElement('textarea')
    motivo.className = nome.className
    motivo.required = true
    motivo.rows = 3
    motivo.maxLength = 2000
    for (const [texto, campo] of [['Profissional', nome], ['Justificativa', motivo]] as const) {
      const rotulo = document.createElement('label')
      rotulo.className = 'block text-sm font-semibold'
      rotulo.append(texto, campo)
      form.append(rotulo)
    }
    const botoes = document.createElement('div')
    botoes.className = 'flex flex-wrap gap-2'
    const criarBotao = (texto: string, classe: string, tipo: 'button' | 'submit' = 'button') => {
      const botao = document.createElement('button')
      botao.type = tipo
      botao.className = 'rounded-md px-3 py-2 text-sm font-bold ' + classe
      botao.textContent = texto
      botoes.append(botao)
      return botao
    }
    const sair = criarBotao('Cancelar', 'border border-slate-400')
    const abrir = criarBotao('Abrir SAPS 3', 'bg-blue-700 text-white')
    criarBotao('Justificar e continuar', 'bg-emerald-700 text-white', 'submit')
    let escolha: Escolha = { tipo: 'cancelar' }
    sair.onclick = () => dialog.close()
    abrir.onclick = () => { escolha = { tipo: 'abrir' }; dialog.close() }
    form.onsubmit = event => {
      event.preventDefault()
      if (!nome.value.trim() || !motivo.value.trim()) {
        const campo = !nome.value.trim() ? nome : motivo
        campo.value = ''
        campo.reportValidity()
        campo.focus()
        return
      }
      escolha = { tipo: 'justificar', registro: { id: crypto.randomUUID(), profissional: nome.value.trim(), texto: motivo.value.trim(), dataHora: new Date().toISOString(), acao } }
      dialog.close()
    }
    form.append(botoes)
    dialog.append(titulo, explicacao, form)
    dialog.addEventListener('close', () => { dialog.remove(); resolve(escolha) }, { once: true })
    document.body.append(dialog)
    dialog.showModal()
  })
}

export function abrirSapsDoLeito(numero: number) {
  window.dispatchEvent(new CustomEvent('uti:abrir-saps3', { detail: numero }))
}
