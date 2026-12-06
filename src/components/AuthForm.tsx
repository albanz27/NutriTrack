import { useState } from 'react'
import { sync } from '../lib/store'
import { supabase } from '../lib/supabase'
import { toast } from './ui'

// ─────────────────────────────────────────────────────────────
// MODULO DI ACCESSO / REGISTRAZIONE
// Lo usiamo in due punti: nel Profilo e all'inizio del questionario
// (per chi ha già un account e apre l'app su un nuovo dispositivo).
// ─────────────────────────────────────────────────────────────

export function AuthForm({ intro }: { intro?: string }) {
  const [mail, setMail] = useState('')
  const [pwd, setPwd] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  if (!supabase) return null

  async function go(kind: 'in' | 'up') {
    setBusy(true)
    setMsg(null)
    const creds = { email: mail.trim(), password: pwd }
    const { data, error } = kind === 'in' ? await supabase!.auth.signInWithPassword(creds) : await supabase!.auth.signUp(creds)
    setBusy(false)
    if (error) return setMsg(translate(error.message))
    if (kind === 'up' && !data.session) return setMsg('Ti ho inviato una email: conferma l\'indirizzo e poi accedi qui.')
    // La sincronizzazione decide da sola cosa fare con i dati già presenti
    // sul dispositivo (vedi store.ts → syncOnce).
    void sync()
    toast('Collegato ✓')
  }

  const fieldStyle = { background: 'var(--fill)', boxShadow: 'none' }
  return (
    <div className="card">
      {intro && <p className="caption" style={{ marginTop: 0 }}>{intro}</p>}
      <label className="field"><span>Email</span><input className="input" style={fieldStyle} type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} /></label>
      <label className="field"><span>Password (almeno 6 caratteri)</span><input className="input" style={fieldStyle} type="password" autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} /></label>
      {msg && <p className="caption" style={{ color: 'var(--danger)' }}>{msg}</p>}
      <div className="hstack">
        <button className="btn" disabled={busy || !mail || pwd.length < 6} onClick={() => go('in')}>Accedi</button>
        <button className="btn secondary" disabled={busy || !mail || pwd.length < 6} onClick={() => go('up')}>Crea account</button>
      </div>
    </div>
  )
}

function translate(m: string): string {
  if (/invalid login/i.test(m)) return 'Email o password sbagliate.'
  if (/already registered/i.test(m)) return 'Esiste già un account con questa email: usa "Accedi".'
  if (/not confirmed/i.test(m)) return 'Devi prima confermare l\'email (controlla la posta).'
  if (/password/i.test(m) && /6/.test(m)) return 'La password deve avere almeno 6 caratteri.'
  return m
}
