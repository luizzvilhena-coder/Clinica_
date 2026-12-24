'use client'
import { Clock } from 'lucide-react'

import { useState } from 'react'
import { agruparPacientesHistorico } from '@/lib/historico-pacientes'
import type { LeitoState } from '@/lib/uti'

type Registro = {
  id: string
  numero: number
  nomeCompleto: string
  dataNascimento: string
  prontuario: string
  hospital: string
  salvo_em: string
}
export function ResgatarPaciente({ onResgatado }: { onResgatado: (destino: number, dados: LeitoState) => void }) {
  const [busca, setBusca] = useState('')
  const [registros, setRegistros] = useState<Registro[]>([])
  const [grupoChave, setGrupoChave] = useState('')
  const [id, setId] = useState('')
  const [destino, setDestino] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const grupos = agruparPacientesHistorico(registros)
  const grupo = grupos.find(item => item.chave === grupoChave)
  const selecionado = grupo?.versoes.find(item => item.id === id)

  const buscar = async () => {
    setMensagem('')
    setRegistros([])
    setGrupoChave('')
    setId('')
    if (busca.trim().length < 3) { setMensagem('Digite pelo menos três letras do nome.'); return }
    setOcupado(true)
    try {
      const response = await fetch('/api/resgatar-paciente?q=' + encodeURIComponent(busca.trim()), { cache: 'no-store' })
      const json = await response.json()
      if (!response.ok) throw Error(json.error || 'Falha ao buscar o histórico.')
      setRegistros(Array.isArray(json.registros) ? json.registros : [])
      if (!json.registros?.length) setMensagem('Nenhum prontuário encontrado nos últimos 60 dias.')
    } catch (e) { setMensagem(e instanceof Error ? e.message : 'Falha ao buscar o histórico.') }
    finally { setOcupado(false) }
  }
  const resgatar = async () => {
    if (!selecionado || !destino) return
    const numero = Number(destino)
    if (Array.from({ length: 10 }, (_, i) => i + 1).some(n => localStorage.getItem('uti-painel:pending-' + n) === '1')) {
      setMensagem('Há alterações pendentes no painel. Salve o prontuário dos leitos com alterações antes de resgatar.')
      return
    }
    if (!window.confirm('Resgatar ' + selecionado.nomeCompleto +
      ' (nascimento: ' + (selecionado.dataNascimento || 'não informado') +
      ', prontuário: ' + (selecionado.prontuario || 'não informado') +
      ') para o leito ' + String(numero).padStart(2, '0') +
      '? Confira a identificação e escolha um leito livre.')) return
    setOcupado(true)
    setMensagem('')
    try {
      const response = await fetch('/api/resgatar-paciente', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: selecionado.id, destino: numero }),
      })
      const json = await response.json()
      if (!response.ok || !json.ok) throw Error(json.error || 'O banco não confirmou o resgate.')
      onResgatado(numero, json.dados as LeitoState)
      setMensagem('Paciente confirmado no banco e exibido no leito ' + String(numero).padStart(2, '0') + '.')
      setDestino('')
    } catch (e) { setMensagem(e instanceof Error ? e.message : 'Falha ao resgatar paciente.') }
    finally { setOcupado(false) }
  }
  return <section className="min-w-0 rounded-lg border border-border bg-card px-2 py-2">
    <h2 className="mb-1 text-xs font-bold"><Clock aria-hidden="true" className="p6-historico-icone"/>Resgatar paciente do histórico</h2>
    <p className="mb-2 text-[11px] leading-tight text-muted-foreground">Busque pelo nome, confira o registro e escolha um leito livre. O histórico original permanece disponível.</p>
    <div className="flex min-w-0 flex-wrap gap-1.5" data-p6-acoes="campo">
      <input aria-label="Nome do paciente a resgatar" className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs" placeholder="Nome do paciente" value={busca} onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void buscar() }} />
      <button type="button" disabled={ocupado} onClick={() => void buscar()} className="h-8 rounded-md border px-2 text-xs font-bold disabled:opacity-50" data-p6-acao="secundaria">Buscar</button>
    </div>
    {grupos.length > 0 && <div className="mt-2 space-y-2">
      <label className="block text-xs font-semibold">Paciente
        <select aria-label="Paciente encontrado" className="mt-1 h-8 w-full min-w-0 rounded-md border bg-background px-2 text-xs" value={grupoChave} onChange={e => { const escolhido = grupos.find(item => item.chave === e.target.value); setGrupoChave(e.target.value); setId(escolhido?.identificacaoDivergente ? '' : escolhido?.paciente.id || '') }}>
          <option value="">Selecione o paciente</option>
          {grupos.map(item => <option key={item.chave} value={item.chave}>{item.paciente.nomeCompleto} · {item.versoes.length} registro(s){item.identificacaoDivergente ? ' · conferir identificação' : ''}</option>)}
        </select>
      </label>
      {grupo && <>
        {grupo.identificacaoDivergente && <p role="alert" className="rounded border border-amber-500/50 p-2 text-xs text-amber-800">Este nome tem datas de nascimento ou prontuários diferentes. Selecione o registro correto; nenhum deles será unido ou excluído.</p>}
        <label className="block text-xs font-semibold">Registro a recuperar
          <select aria-label="Registro do paciente" className="mt-1 h-8 w-full min-w-0 rounded-md border bg-background px-2 text-xs" value={id} onChange={e => setId(e.target.value)}>
            <option value="">Selecione a gravação</option>
            {grupo.versoes.map(item => <option key={item.id} value={item.id}>{item.dataNascimento || 'Nascimento não informado'} · leito {item.numero} · {new Date(item.salvo_em).toLocaleString('pt-BR', { timeZone: 'America/Belem' })}</option>)}
          </select>
        </label>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5" data-p6-acoes="campo">
          <select aria-label="Leito de destino do resgate" className="h-8 min-w-0 rounded-md border bg-background px-2 text-xs" value={destino} onChange={e => setDestino(e.target.value)}>
            <option value="">Escolha o leito livre</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map(n => <option key={n} value={n}>Leito {String(n).padStart(2, '0')}</option>)}
          </select>
          <button type="button" disabled={ocupado || !id || !destino} onClick={() => void resgatar()} className="h-8 rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{ocupado ? 'Confirmando...' : 'Resgatar para este leito'}</button>
        </div>
      </>}
    </div>}
    {mensagem && <p role="status" className="mt-2 text-xs font-semibold">{mensagem}</p>}
  </section>
}

