import { useSyncExternalStore } from 'react'
import type { Entry, Profile, WeightLog } from '../types'
import { supabase } from './supabase'

// ─────────────────────────────────────────────────────────────
// LO "STORE": DOVE VIVONO I DATI
// Strategia "local-first":
//  1. ogni modifica viene salvata SUBITO nel browser (localStorage),
//     così l'app funziona anche offline e in un istante;
//  2. se sei collegato a Supabase, in background inviamo le modifiche
//     al cloud e scarichiamo quelle fatte dagli altri dispositivi.
// Se lo stesso elemento cambia su due dispositivi vince il più recente
// (confrontiamo il campo updatedAt).
// ─────────────────────────────────────────────────────────────

type State = {
  profile: Profile | null
  entries: Entry[]
  weights: WeightLog[]
  /** Elementi modificati in locale e non ancora inviati al cloud. */
  pending: { profile: boolean; entries: string[]; weights: string[] }
  /** Ultimo momento (orario del server) in cui abbiamo scaricato dati. */
  lastPull: string | null
  syncStatus: 'off' | 'idle' | 'syncing' | 'error'
  userEmail: string | null
  /**
   * A quale account appartengono i dati salvati su questo dispositivo.
   * null = dati creati senza aver fatto l'accesso.
   * Serve per i dispositivi condivisi: se accede un'altra persona,
   * non deve ritrovarsi i dati di chi c'era prima.
   */
  ownerId: string | null
}

const STORAGE_KEY = 'diario-alimentare-v1'

function load(): State {
  const empty: State = {
    profile: null,
    entries: [],
    weights: [],
    pending: { profile: false, entries: [], weights: [] },
    lastPull: null,
    syncStatus: 'off',
    userEmail: null,
    ownerId: null,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...empty, ...JSON.parse(raw), syncStatus: 'off' } : empty
  } catch {
    return empty
  }
}

let state: State = load()
const listeners = new Set<() => void>()

/** Aggiorna lo stato, lo salva e avvisa i componenti React che devono ridisegnarsi. */
function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  const { syncStatus: _s, ...toSave } = state
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  listeners.forEach((l) => l())
}

/**
 * Hook React: un componente chiama useStore() e riceve i dati.
 * Quando i dati cambiano, React lo ridisegna in automatico.
 */
export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

const now = () => new Date().toISOString()
export const newId = () => crypto.randomUUID()

// ── Azioni: le uniche funzioni che modificano i dati ─────────

export function saveProfile(p: Omit<Profile, 'updatedAt'>) {
  setState({ profile: { ...p, updatedAt: now() }, pending: { ...state.pending, profile: true } })
  scheduleSync()
}

export function addEntry(e: Omit<Entry, 'id' | 'updatedAt'>) {
  const entry: Entry = { ...e, id: newId(), updatedAt: now() }
  setState({
    entries: [...state.entries, entry],
    pending: { ...state.pending, entries: [...state.pending.entries, entry.id] },
  })
  scheduleSync()
}

export function updateEntry(id: string, patch: Partial<Entry>) {
  setState({
    entries: state.entries.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now() } : e)),
    pending: { ...state.pending, entries: [...state.pending.entries, id] },
  })
  scheduleSync()
}

export function deleteEntry(id: string) {
  updateEntry(id, { deleted: true })
}

export function logWeight(date: string, weightKg: number) {
  // Una sola pesata al giorno: se esiste già la sostituiamo.
  const existing = state.weights.find((w) => w.date === date && !w.deleted)
  const w: WeightLog = existing
    ? { ...existing, weightKg, updatedAt: now() }
    : { id: newId(), date, weightKg, updatedAt: now() }
  setState({
    weights: [...state.weights.filter((x) => x.id !== w.id), w],
    pending: { ...state.pending, weights: [...state.pending.weights, w.id] },
  })
  if (state.profile) saveProfile({ ...state.profile, weightKg })
  scheduleSync()
}

/** Cancella tutti i dati di questo dispositivo (non quelli nel cloud). */
export function resetLocal() {
  localStorage.removeItem(STORAGE_KEY)
  state = load()
  listeners.forEach((l) => l())
}

// ── Sincronizzazione con Supabase ────────────────────────────

let timer: ReturnType<typeof setTimeout> | undefined
/** Aspettiamo 1,5 secondi: se fai più modifiche di fila le inviamo insieme. */
function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(() => void sync(), 1500)
}

/** Unisce due liste: per ogni id tiene la versione con updatedAt più recente. */
function merge<T extends { id: string; updatedAt: string }>(local: T[], remote: T[]): T[] {
  const map = new Map(local.map((x) => [x.id, x]))
  for (const r of remote) {
    const l = map.get(r.id)
    if (!l || r.updatedAt > l.updatedAt) map.set(r.id, r)
  }
  return [...map.values()]
}

// Evitiamo due sincronizzazioni nello stesso momento: se ne arriva una
// mentre l'altra è in corso, la rifacciamo subito dopo.
let running: Promise<void> | null = null
let again = false
export async function sync(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncOnce()
    } while (again)
  })()
  try {
    await running
  } finally {
    running = null
  }
}

async function syncOnce(): Promise<void> {
  if (!supabase) return
  const { data: sessionData } = await supabase.auth.getSession()
  const user = sessionData.session?.user
  if (!user) {
    setState({ syncStatus: 'off', userEmail: null })
    return
  }

  // ── Di chi sono i dati su questo dispositivo? ──
  if (state.ownerId && state.ownerId !== user.id) {
    // Erano di un'altra persona: li togliamo e scarichiamo solo quelli di chi è entrato.
    wipeData()
  }
  if (!state.ownerId) {
    // Dati creati prima di fare l'accesso (es. il questionario appena compilato):
    // li assegnamo a questo account e li inviamo al cloud.
    setState({
      ownerId: user.id,
      lastPull: null,
      pending: {
        profile: !!state.profile,
        entries: state.entries.map((e) => e.id),
        weights: state.weights.map((w) => w.id),
      },
    })
  }

  setState({ syncStatus: 'syncing', userEmail: user.email ?? null })
  try {
    // 1) INVIO: mandiamo al cloud ciò che è cambiato qui.
    const { pending } = state
    if (pending.profile && state.profile) {
      const { error } = await supabase
        .from('profiles')
        .upsert({ user_id: user.id, data: state.profile, updated_at: state.profile.updatedAt })
      if (error) throw error
    }
    for (const [table, ids, list] of [
      ['entries', pending.entries, state.entries],
      ['weights', pending.weights, state.weights],
    ] as const) {
      const rows = list
        .filter((x) => ids.includes(x.id))
        .map((x) => ({ id: x.id, user_id: user.id, data: x, updated_at: x.updatedAt }))
      if (rows.length) {
        const { error } = await supabase.from(table).upsert(rows)
        if (error) throw error
      }
    }
    setState({ pending: { profile: false, entries: [], weights: [] } })

    // 2) RICEZIONE: scarichiamo ciò che è cambiato dall'ultima volta.
    // "synced_at" è l'orario del SERVER: così non dipendiamo dall'orologio
    // dei singoli dispositivi, che potrebbe essere sbagliato.
    const since = state.lastPull ?? '1970-01-01T00:00:00Z'
    const [prof, ent, wei] = await Promise.all([
      supabase.from('profiles').select('data, synced_at').gt('synced_at', since),
      supabase.from('entries').select('data, synced_at').gt('synced_at', since),
      supabase.from('weights').select('data, synced_at').gt('synced_at', since),
    ])
    const err = prof.error ?? ent.error ?? wei.error
    if (err) throw err

    const all = [...(prof.data ?? []), ...(ent.data ?? []), ...(wei.data ?? [])]
    const maxSynced = all.reduce((m, r) => (r.synced_at > m ? r.synced_at : m), since)

    const remoteProfile = prof.data?.[0]?.data as Profile | undefined
    const profile =
      remoteProfile && (!state.profile || remoteProfile.updatedAt > state.profile.updatedAt)
        ? remoteProfile
        : state.profile

    setState({
      profile,
      entries: merge(state.entries, (ent.data ?? []).map((r) => r.data as Entry)),
      weights: merge(state.weights, (wei.data ?? []).map((r) => r.data as WeightLog)),
      lastPull: maxSynced,
      syncStatus: 'idle',
    })
  } catch (e) {
    console.error('Errore di sincronizzazione', e)
    setState({ syncStatus: 'error' })
  }
}

/** Svuota i dati di questo dispositivo (quelli nel cloud restano). */
function wipeData() {
  setState({
    profile: null,
    entries: [],
    weights: [],
    pending: { profile: false, entries: [], weights: [] },
    lastPull: null,
    ownerId: null,
  })
}

/**
 * Esci dall'account: prima inviamo al cloud le ultime modifiche,
 * poi cancelliamo i dati dal dispositivo, così chi lo usa dopo
 * parte da zero.
 */
export async function signOut(): Promise<boolean> {
  if (!supabase) return false
  await sync()
  const p = state.pending
  if (p.profile || p.entries.length || p.weights.length) {
    // Qualcosa non è partito (es. niente internet): non cancelliamo nulla.
    return false
  }
  await supabase.auth.signOut()
  wipeData()
  setState({ syncStatus: 'off', userEmail: null })
  return true
}

// Sincronizza all'avvio, quando torni sull'app e quando torna la connessione.
if (supabase) {
  supabase.auth.onAuthStateChange((event) => {
    // setTimeout: Supabase sconsiglia di chiamare altre sue funzioni
    // direttamente dentro questo "ascoltatore", quindi rimandiamo di un istante.
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => void sync(), 0)
    if (event === 'SIGNED_OUT') setState({ syncStatus: 'off', userEmail: null })
  })
  window.addEventListener('online', () => void sync())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void sync()
  })
}
