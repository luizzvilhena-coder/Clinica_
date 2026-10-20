'use client'

import { useState } from 'react'
import type { LeitoState } from '@/lib/uti'
import { downloadModeloOficialPdf } from '@/lib/pdf-download'
import { montarEvolucaoP6 } from './documentos-evolucao-p6'

type Props = { s: LeitoState; update: (fn: (s: LeitoState) => LeitoState) => void; numero: number; hoje: string }
const value = (s: LeitoState, key: string) => String((s as unknown as Record<string, unknown>)[key] ?? '')
function first(text: string, patterns: RegExp[]) { for (const pattern of patterns) { const found = text.match(pattern)?.[1]?.trim(); if (found) return found } return '' }
function parseClinicalText(text: string): Partial<LeitoState> {
  const normalized = text.replace(/\r/g, ''), result: Record<string, string> = {}
  const fields: Array<[string, RegExp[]]> = [
    ['nomeCompleto', [/nome(?: completo)?\s*(?:do paciente)?\s*[:=-]\s*([^\n]+)/i, /paciente\s*[:=-]\s*([^\n]+)/i]],
    ['prontuario', [/(?:prontuário|prontuario|pep)\s*[:=-]\s*([^\n|]+)/i]],
    ['dataNascimento', [/(?:data de nascimento|nascimento|dn)\s*[:=-]\s*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}-\d{2}-\d{2})/i]],
    ['admissaoHospital', [/(?:admissão no hospital|admissao hospitalar|data de admissão)\s*[:=-]\s*([^\n|]+)/i]],
    ['admissaoSetor', [/(?:admissão no setor|admissao no setor|entrada na uti)\s*[:=-]\s*([^\n|]+)/i]],
    ['diag', [/(?:hipótese diagnóstica|hipotese diagnostica|diagnóstico|diagnostico|hd)\s*[:=-]\s*([^\n]+)/i]],
    ['diagSecundaria', [/(?:diagnóstico secundário|diagnostico secundario|hd secundária)\s*[:=-]\s*([^\n]+)/i]],
    ['antecedentes', [/(?:antecedentes|amp)\s*[:=-]\s*([^\n]+)/i]], ['alergias', [/(?:alergias|alergia)\s*[:=-]\s*([^\n]+)/i]],
    ['peso', [/(?:peso)\s*[:=-]\s*([\d,\.]+)\s*(?:kg)?/i]], ['idade', [/(?:idade)\s*[:=-]\s*(\d{1,3})\s*anos?/i]],
    ['cid', [/(?:cid(?:-10)?|código cid|codigo cid)\s*[:=-]\s*([^\n|]+)/i]],
    ['procedimento', [/(?:código do procedimento|codigo do procedimento|procedimento)\s*[:=-]\s*([^\n|]+)/i]],
  ]
  for (const [key, patterns] of fields) { const found = first(normalized, patterns); if (found) result[key] = found }
  return result as Partial<LeitoState>
}
function documentSections(s: LeitoState, type: 'AIH' | 'APAC', numero: number, hoje: string) { return [
  { heading: type === 'AIH' ? 'AUTORIZAÇÃO DE INTERNAÇÃO HOSPITALAR — MODELO P6' : 'APAC — MODELO P6', lines: [] },
  { heading: 'IDENTIFICAÇÃO DO PACIENTE', lines: [`Nome: ${value(s, 'nomeCompleto') || value(s, 'iniciais') || 'NÃO INFORMADO'}`, `Prontuário: ${value(s, 'prontuario') || 'NÃO INFORMADO'}`, `Data de nascimento: ${value(s, 'dataNascimento') || 'NÃO INFORMADA'}`, `Idade: ${value(s, 'idade') || 'NÃO INFORMADA'}`, `Leito: ${String(numero).padStart(2, '0')}`, `Setor: UTI`, `Data do plantão: ${hoje}`] },
  { heading: 'DIAGNÓSTICO / PROCEDIMENTO', lines: [`Hipótese diagnóstica: ${value(s, 'diag') || 'NÃO INFORMADA'}`, `Diagnóstico secundário: ${value(s, 'diagSecundaria') || 'NÃO INFORMADO'}`, `Procedimento / justificativa: ${value(s, 'procedimento') || 'PREENCHER'}`, `CID-10: ${value(s, 'cid') || 'PREENCHER'}`] },
  { heading: 'DADOS ADMINISTRATIVOS', lines: [`Admissão hospitalar: ${value(s, 'admissaoHospital') || 'NÃO INFORMADA'}`, `Admissão no setor: ${value(s, 'admissaoSetor') || 'NÃO INFORMADA'}`, 'Profissional: LUIZ CARLOS VILHENA BATALHA FILHO — CRM-PA 20344', 'Campos restantes: preencher e conferir antes de enviar.'] },
] }
export function ImportadorExtratorP6({ s, update }: { s: LeitoState; update: Props['update'] }) {
  const [texto, setTexto] = useState(''), [mensagem, setMensagem] = useState('')
  const extrair = () => { const patch = parseClinicalText(texto); const encontrados = Object.keys(patch).filter(key => String((patch as Record<string, unknown>)[key] || '').trim()); if (!encontrados.length) { setMensagem('Nenhum campo reconhecido. Use rótulos como Nome, DN, PEP, HD, alergias.'); return } update(prev => ({ ...prev, ...patch }) as LeitoState); setMensagem(encontrados.length + ' campo(s) extraído(s). Confira no tópico Identificação.') }
  return <section className="mb-3 rounded-lg border border-primary/35 bg-primary/5 p-3"><div className="mb-1 text-sm font-bold">EXTRATOR DE DADOS DO LEITO</div><p className="mb-2 text-xs text-muted-foreground">Cole texto corrido de admissão, evolução, prescrição ou parecer. Os dados identificados entram no leito e os anteriores são preservados.</p><textarea aria-label="Texto clínico para extração" value={texto} onChange={e => { setTexto(e.target.value); setMensagem('') }} rows={5} className="w-full rounded-md border bg-background p-2 text-sm" placeholder="Cole aqui qualquer documento ou texto clínico..." /><div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" disabled={!texto.trim()} onClick={extrair}>Extrair e preencher leito</button><button type="button" className="rounded-md border px-3 py-2 text-sm font-semibold" onClick={() => { setTexto(''); setMensagem('') }}>Limpar caixa</button>{mensagem && <span role="status" className="text-xs text-muted-foreground">{mensagem}</span>}</div></section>
}
export function DocumentosProntuarioP6({ s, update, numero, hoje }: Props) {
  const gerar = async (tipo: 'AIH' | 'APAC') => {
    await downloadModeloOficialPdf(tipo.toLowerCase() + '-oficial-leito-' + numero + '-' + hoje + '.pdf', tipo, {
      nomeCompleto: value(s, 'nomeCompleto') || value(s, 'iniciais'),
      idade: value(s, 'idade'),
      prontuario: value(s, 'prontuario'),
      dataNascimento: value(s, 'dataNascimento'),
      admissaoHospital: value(s, 'admissaoHospital'),
      admissaoSetor: value(s, 'admissaoSetor') || 'UTI',
      diag: value(s, 'diag'),
      diagSecundaria: value(s, 'diagSecundaria'),
      cid: value(s, 'cid'),
      procedimento: value(s, 'procedimento'),
      sexo: value(s, 'sexo'),
      alergias: value(s, 'alergias'),
      prescritor: 'LUIZ CARLOS VILHENA BATALHA FILHO',
      conselho: 'CRM-PA 20344',
      emissao: hoje,
      setor: 'UTI',
    }, numero, hoje)
  }
  const copiarEvolucao = async () => { const texto = montarEvolucaoP6(s, hoje, 'UTI').map(sec => sec.heading + '\n' + sec.lines.join('\n')).join('\n\n'); try { await navigator.clipboard.writeText(texto); window.alert('EVOLUÇÃO COMPLETA COPIADA'); } catch { window.alert('Não foi possível copiar a evolução.') } }
  return <section className="mb-3 rounded-lg border border-border bg-card p-3"><div className="text-sm font-bold">DOCUMENTOS DO PRONTUÁRIO</div><p className="mt-1 text-xs text-muted-foreground">Modelos com identificação preenchida automaticamente.</p><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"><label className="text-xs font-semibold">CID-10<input className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm" value={value(s, 'cid')} onChange={e => update(old => ({ ...old, cid: e.target.value }) as LeitoState)} placeholder="Ex.: J18.9" /></label><label className="text-xs font-semibold">Código do procedimento<input className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm" value={value(s, 'procedimento')} onChange={e => update(old => ({ ...old, procedimento: e.target.value }) as LeitoState)} placeholder="Código / procedimento" /></label></div><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5"><button type="button" className="rounded-md bg-primary px-2 py-2 text-center text-xs font-semibold text-primary-foreground" onClick={() => void copiarEvolucao()}>Copiar evolução completa</button><a className="rounded-md border px-2 py-2 text-center text-xs font-semibold" href="/documentos/receituario-modelo.png" target="_blank" rel="noreferrer">Ver receituário</a><a className="rounded-md border px-2 py-2 text-center text-xs font-semibold" href="/documentos/evolucao-modelo.png" target="_blank" rel="noreferrer">Ver evolução</a><a className="rounded-md border border-primary/50 px-2 py-2 text-center text-xs font-semibold" href="/documentos/aih-original.svg" target="_blank" rel="noreferrer">Ver AIH oficial</a><a className="rounded-md border border-primary/50 px-2 py-2 text-center text-xs font-semibold" href="/documentos/apac-original.svg" target="_blank" rel="noreferrer">Ver APAC oficial</a><button type="button" className="rounded-md border px-2 py-2 text-xs font-semibold" onClick={() => void gerar('AIH')}>Gerar AIH oficial</button><button type="button" className="rounded-md border px-2 py-2 text-xs font-semibold" onClick={() => void gerar('APAC')}>Gerar APAC oficial</button></div><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"><img src="/documentos/aih-original.svg" alt="Modelo oficial AIH do NextPep" className="max-h-72 w-full rounded-md border object-contain object-top" /><img src="/documentos/apac-original.svg" alt="Modelo oficial APAC do NextPep" className="max-h-72 w-full rounded-md border object-contain object-top" /><img src="/documentos/receituario-modelo.png" alt="Modelo de receituário médico" className="max-h-52 w-full rounded-md border object-contain object-top" /><img src="/documentos/evolucao-modelo.png" alt="Modelo de evolução médica" className="max-h-52 w-full rounded-md border object-contain object-top" /></div></section>
}
