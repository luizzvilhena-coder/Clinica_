import { createLeito, type LeitoState } from '@/lib/uti'

type Stored = { data: LeitoState; savedAt: number }

const keyFor = (numero: number) => { const setor=typeof localStorage!=='undefined'?(localStorage.getItem('uti-painel:setor')||'UTI'):'UTI';return setor==='UTI'?`uti-painel:leito-${numero}`:`uti-painel:${setor}:leito-${numero}` }

export function loadLeito(numero: number): Stored | null {
  try {
    const raw = localStorage.getItem(keyFor(numero))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Stored
    if (typeof parsed.savedAt !== 'number' || !parsed.data || typeof parsed.data !== 'object') return null
    const legacy = parsed.data as LeitoState & { dietaSim?: boolean }
    if (legacy.dietaSim === false) legacy.dietaVia = ''
    delete legacy.dietaSim
    const defaults = createLeito()
    return {
      savedAt: parsed.savedAt,
      data: {
        ...defaults,
        ...legacy,
        desfecho: { ...defaults.desfecho, ...(legacy.desfecho ?? {}) },
        pendencias: { ...defaults.pendencias, ...(legacy.pendencias ?? {}) },
        especialistas: { ...defaults.especialistas, ...(legacy.especialistas ?? {}) },
        avaliacaoPreviaEspecialistas: { ...defaults.avaliacaoPreviaEspecialistas, ...(legacy.avaliacaoPreviaEspecialistas ?? {}) },
        avaliacaoPreviaDetalhes: { ...defaults.avaliacaoPreviaDetalhes, ...(legacy.avaliacaoPreviaDetalhes ?? {}) },
        hemoderivados: { ...defaults.hemoderivados, ...(legacy.hemoderivados ?? {}) },
        checkout: { ...defaults.checkout, ...(legacy.checkout ?? {}) },
        probOverride: { ...defaults.probOverride, ...(legacy.probOverride ?? {}) },
        probResolvido: { ...defaults.probResolvido, ...(legacy.probResolvido ?? {}) },
        dva: { ...defaults.dva, ...(legacy.dva ?? {}) },
        sedo: { ...defaults.sedo, ...(legacy.sedo ?? {}) },
        culturas: { ...defaults.culturas, ...(legacy.culturas ?? {}) },
        outrasCulturas: Array.isArray(legacy.outrasCulturas) && legacy.outrasCulturas.length ? legacy.outrasCulturas : [{ texto: '', data: '' }],
        outrosDispositivos: Array.isArray(legacy.outrosDispositivos) && legacy.outrosDispositivos.length ? legacy.outrosDispositivos : [''],
        outrosDispositivosDatas: Array.isArray(legacy.outrosDispositivosDatas) && legacy.outrosDispositivosDatas.length ? legacy.outrosDispositivosDatas : [''],
      },
    }
  } catch {
    return null
  }
}

export type Plantao = { data: string; turno: '' | 'Diurno' | 'Noturno' }

const PLANTAO_KEY = 'uti-painel:plantao'

export function loadPlantao(): Plantao | null {
  try {
    const raw = localStorage.getItem(PLANTAO_KEY)
    return raw ? (JSON.parse(raw) as Plantao) : null
  } catch {
    return null
  }
}

export function savePlantao(p: Plantao) {
  try {
    localStorage.setItem(PLANTAO_KEY, JSON.stringify(p))
  } catch {}
}

export function saveLeito(numero: number, data: LeitoState, savedAt: number) {
  try {
    localStorage.setItem(keyFor(numero), JSON.stringify({ data, savedAt }))
  } catch {
    // Storage full or blocked (e.g. private mode): keep working in memory.
  }
}

export function removeLeito(numero: number) {
  try {
    localStorage.removeItem(keyFor(numero))
  } catch {}
}

export function removeAllLeitos() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('uti-painel:leito-') || k.startsWith('uti-painel:'+ (localStorage.getItem('uti-painel:setor')||'UTI') + ':leito-'))
      .forEach((k) => localStorage.removeItem(k))
  } catch {}
}

export function formatRemaining(ms: number) {
  const totalMin = Math.max(0, Math.ceil(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}min`
}

