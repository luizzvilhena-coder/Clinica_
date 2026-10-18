import { createLeito, type LeitoState } from '@/lib/uti'

export const TTL_MS = 24 * 60 * 60 * 1000

type Stored = { data: LeitoState; savedAt: number }

const keyFor = (numero: number) => `uti-painel:leito-${numero}`

export function loadLeito(numero: number): Stored | null {
  try {
    const raw = localStorage.getItem(keyFor(numero))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Stored
    if (typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt >= TTL_MS) {
      localStorage.removeItem(keyFor(numero))
      return null
    }
    const legacy = parsed.data as LeitoState & { dietaSim?: boolean }
    if (legacy.dietaSim === false) legacy.dietaVia = ''
    delete legacy.dietaSim
    const defaults = createLeito()
    return {
      savedAt: parsed.savedAt,
      data: normalizeLeito(legacy),
    }
  } catch {
    return null
  }
}

/** Normaliza dados externos sem modificar o registro original no banco. */
export function normalizeLeito(input: unknown): LeitoState {
  const defaults = createLeito()
  if (!input || typeof input !== 'object' || Array.isArray(input)) return defaults
  const raw = input as Record<string, unknown>
  const output: Record<string, unknown> = { ...defaults }
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = raw[key]
    if (value === undefined || value === null) continue
    if (Array.isArray(fallback)) {
      if (Array.isArray(value)) output[key] = value.filter(v => v !== null && v !== undefined).map(v =>
        typeof v === 'object' && !Array.isArray(v) ? v : typeof fallback[0] === 'string' ? String(v) : fallback[0]
      )
    } else if (typeof fallback === 'string') {
      output[key] = typeof value === 'string' ? value : typeof value === 'number' ? String(value) : fallback
    } else if (typeof fallback === 'boolean') {
      output[key] = typeof value === 'boolean' ? value : fallback
    } else if (fallback && typeof fallback === 'object' && typeof value === 'object' && !Array.isArray(value)) {
      const base = fallback as Record<string, unknown>
      const incoming = value as Record<string, unknown>
      const merged: Record<string, unknown> = { ...base }
      for (const [subkey, subvalue] of Object.entries(incoming)) {
        const expected = base[subkey]
        if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
          merged[subkey] = subvalue && typeof subvalue === 'object' && !Array.isArray(subvalue)
            ? { ...expected, ...subvalue } : expected
        } else if (typeof expected === 'string') {
          merged[subkey] = typeof subvalue === 'string' ? subvalue : typeof subvalue === 'number' ? String(subvalue) : expected
        } else if (typeof expected === 'boolean') {
          merged[subkey] = typeof subvalue === 'boolean' ? subvalue : expected
        } else if (expected === undefined) {
          merged[subkey] = subvalue
        }
      }
      output[key] = merged
    }
  }
  return output as LeitoState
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
      .filter((k) => k.startsWith('uti-painel:'))
      .forEach((k) => localStorage.removeItem(k))
  } catch {}
}

export function formatRemaining(ms: number) {
  const totalMin = Math.max(0, Math.ceil(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}min`
}
