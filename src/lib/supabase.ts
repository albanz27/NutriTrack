import { createClient } from '@supabase/supabase-js'

// ─────────────────────────────────────────────────────────────
// CONNESSIONE A SUPABASE
// Supabase è un "backend pronto": database + login utenti.
// L'indirizzo e la chiave pubblica arrivano dalle "variabili
// d'ambiente" (file .env in locale, impostazioni su Vercel).
// Le variabili che iniziano con VITE_ finiscono nell'app: va bene
// perché questa chiave è PUBBLICA. I dati restano protetti dalle
// regole di sicurezza (Row Level Security) che creiamo nel database:
// ognuno può leggere e scrivere solo le proprie righe.
// ─────────────────────────────────────────────────────────────

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined

/** null se Supabase non è ancora configurato: l'app funziona lo stesso in locale. */
export const supabase = url && key ? createClient(url, key) : null
