import { useState } from 'react'
import { Sheet, toast } from '../components/ui'
import { ACTIVITY_INFO, GOAL_INFO, bmi } from '../lib/nutrition'
import { markAllPending, resetLocal, saveProfile, sync, useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import type { Macros } from '../types'
import Onboarding from './Onboarding'

// ─────────────────────────────────────────────────────────────
// SCHERMATA "PROFILO": dati personali, obiettivi, sincronizzazione.
// ─────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { profile, syncStatus, userEmail } = useStore()
  const [redo, setRedo] = useState(false)
  const [editTargets, setEditTargets] = useState(false)

  if (!profile) return null
  if (redo) return <Onboarding initial={profile} onDone={() => { setRedo(false); toast('Piano aggiornato ✓') }} />

  const b = bmi(profile.weightKg, profile.heightCm)
  const t = profile.targets

  return (
    <>
      <h1 className="large-title">Profilo</h1>
      <p className="subtitle">{profile.name || 'Il tuo profilo'}</p>

      <div className="list">
        <Row label="Obiettivo" value={`${GOAL_INFO[profile.goal].emoji} ${GOAL_INFO[profile.goal].label}`} />
        <Row label="Peso" value={`${profile.weightKg} kg`} />
        <Row label="Altezza" value={`${profile.heightCm} cm`} />
        <Row label="Età" value={`${profile.age} anni`} />
        <Row label="Attività" value={ACTIVITY_INFO[profile.activity].label} />
        <Row label="BMI" value={`${b.value} · ${b.label}`} />
      </div>
      <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setRedo(true)}>Rifai il questionario</button>

      <h2 className="section-title">Obiettivi giornalieri</h2>
      <div className="list">
        <Row label="Calorie" value={`${t.kcal} kcal`} />
        <Row label="Proteine" value={`${t.protein} g`} />
        <Row label="Carboidrati" value={`${t.carbs} g`} />
        <Row label="Grassi" value={`${t.fat} g`} />
      </div>
      <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => setEditTargets(true)}>Modifica a mano</button>

      <h2 className="section-title">Sincronizzazione</h2>
      <SyncCard status={syncStatus} email={userEmail} />

      <h2 className="section-title">Installa sul telefono</h2>
      <div className="card info" style={{ background: 'var(--card)' }}>
        <p style={{ marginTop: 0 }}><b>iPhone (Safari):</b> tocca il pulsante Condividi <span aria-hidden>⬆️</span> e poi "Aggiungi alla schermata Home".</p>
        <p style={{ marginBottom: 0 }}><b>Android (Chrome):</b> tocca il menu ⋮ e poi "Installa app" o "Aggiungi a schermata Home".</p>
      </div>

      <h2 className="section-title">Dati</h2>
      <button
        className="btn danger"
        onClick={() => {
          if (confirm('Cancellare tutti i dati salvati su questo dispositivo? I dati nel cloud restano.')) resetLocal()
        }}
      >Cancella i dati da questo dispositivo</button>

      {editTargets && <TargetsSheet initial={t} onClose={() => setEditTargets(false)} onSave={(targets) => { saveProfile({ ...profile, targets }); setEditTargets(false) }} />}
    </>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="row">
      <div className="row-main"><div className="row-title">{label}</div></div>
      <div className="row-value">{value}</div>
    </div>
  )
}

function TargetsSheet({ initial, onSave, onClose }: { initial: Macros; onSave: (m: Macros) => void; onClose: () => void }) {
  const [v, setV] = useState({ protein: String(initial.protein), carbs: String(initial.carbs), fat: String(initial.fat) })
  const n = (s: string) => Math.max(0, Math.round(Number(s) || 0))
  // Le calorie si ricavano dai macro: 4 kcal per g di proteine e carboidrati, 9 per i grassi.
  const kcal = n(v.protein) * 4 + n(v.carbs) * 4 + n(v.fat) * 9
  return (
    <Sheet title="Obiettivi" onClose={onClose}>
      <p className="caption" style={{ marginTop: 0 }}>Se un nutrizionista ti ha dato dei valori, inseriscili qui. Le calorie si calcolano da sole.</p>
      {([['protein', 'Proteine (g)'], ['carbs', 'Carboidrati (g)'], ['fat', 'Grassi (g)']] as const).map(([k, label]) => (
        <label className="field" key={k}>
          <span>{label}</span>
          <input className="input" inputMode="numeric" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
        </label>
      ))}
      <div className="card" style={{ textAlign: 'center', marginBottom: 16 }}>
        <div className="caption">Totale</div>
        <b style={{ fontSize: 28, color: 'var(--kcal)' }}>{kcal} kcal</b>
      </div>
      <button className="btn" onClick={() => onSave({ kcal, protein: n(v.protein), carbs: n(v.carbs), fat: n(v.fat) })}>Salva</button>
    </Sheet>
  )
}

function SyncCard({ status, email }: { status: string; email: string | null }) {
  const [mail, setMail] = useState('')
  const [pwd, setPwd] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  if (!supabase) {
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>☁️ La sincronizzazione non è ancora configurata.</p>
        <p className="caption" style={{ marginBottom: 0 }}>Per ora i dati sono salvati solo su questo dispositivo. Quando collegherai Supabase potrai vederli anche sugli altri.</p>
      </div>
    )
  }

  if (email) {
    const label = { syncing: 'Sincronizzazione in corso...', error: 'Errore, riproverò a breve', idle: 'Tutto sincronizzato ✓', off: '' }[status]
    return (
      <div className="card stack">
        <div><div className="caption">Collegato come</div><b>{email}</b></div>
        <div className="caption">{label}</div>
        <div className="hstack">
          <button className="btn small secondary" onClick={() => void sync()}>Sincronizza ora</button>
          <button className="btn small danger" onClick={() => void supabase!.auth.signOut()}>Esci</button>
        </div>
      </div>
    )
  }

  async function go(kind: 'in' | 'up') {
    setBusy(true)
    setMsg(null)
    const creds = { email: mail.trim(), password: pwd }
    const { data, error } = kind === 'in' ? await supabase!.auth.signInWithPassword(creds) : await supabase!.auth.signUp(creds)
    setBusy(false)
    if (error) return setMsg(translate(error.message))
    if (kind === 'up' && !data.session) return setMsg('Ti ho inviato una email: conferma l\'indirizzo e poi accedi qui.')
    // Al primo accesso carichiamo nel cloud i dati già presenti su questo dispositivo.
    markAllPending()
    void sync()
    toast('Collegato ✓')
  }

  return (
    <div className="card">
      <p className="caption" style={{ marginTop: 0 }}>Accedi con lo stesso account su PC e telefono per avere gli stessi dati ovunque.</p>
      <label className="field"><span>Email</span><input className="input" style={{ background: 'var(--fill)', boxShadow: 'none' }} type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} /></label>
      <label className="field"><span>Password (almeno 6 caratteri)</span><input className="input" style={{ background: 'var(--fill)', boxShadow: 'none' }} type="password" autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} /></label>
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
  return m
}
