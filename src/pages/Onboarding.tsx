import { useState } from 'react'
import { ACTIVITY_INFO, GOAL_INFO, bmi, computeTargets } from '../lib/nutrition'
import { AuthForm } from '../components/AuthForm'
import { saveProfile, useStore } from '../lib/store'
import { supabase } from '../lib/supabase'
import type { Activity, Goal, Profile, Sex } from '../types'

// ─────────────────────────────────────────────────────────────
// QUESTIONARIO INIZIALE
// Una domanda alla volta (più facile da usare sul telefono).
// "useState" è il modo in cui un componente React ricorda dei
// valori: quando cambi un valore, React ridisegna lo schermo.
// ─────────────────────────────────────────────────────────────

const STEPS = 5

export default function Onboarding({ initial, onDone }: { initial?: Profile | null; onDone?: () => void }) {
  const [step, setStep] = useState(0)
  const [showLogin, setShowLogin] = useState(false)
  const { userEmail, syncStatus } = useStore()
  const [name, setName] = useState(initial?.name ?? '')
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'M')
  const [age, setAge] = useState(String(initial?.age ?? ''))
  const [height, setHeight] = useState(String(initial?.heightCm ?? ''))
  const [weight, setWeight] = useState(String(initial?.weightKg ?? ''))
  const [activity, setActivity] = useState<Activity>(initial?.activity ?? 'leggero')
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? 'dimagrire')

  const nAge = Number(age), nH = Number(height), nW = Number(weight.replace(',', '.'))
  const bodyOk = nAge >= 14 && nAge <= 100 && nH >= 120 && nH <= 230 && nW >= 30 && nW <= 300

  const calc = bodyOk ? computeTargets({ sex, age: nAge, heightCm: nH, weightKg: nW, activity, goal }) : null

  const canNext = [true, bodyOk, true, true, true][step]

  function finish() {
    if (!calc) return
    saveProfile({
      name: name.trim(),
      sex, age: nAge, heightCm: nH, weightKg: nW, activity, goal,
      targets: { kcal: calc.kcal, protein: calc.protein, carbs: calc.carbs, fat: calc.fat },
    })
    onDone?.()
  }

  return (
    <div className="main" style={{ maxWidth: 520, paddingBottom: 40 }}>
      <div className="progress-dots">
        {Array.from({ length: STEPS }, (_, i) => <span key={i} className={i === step ? 'on' : ''} />)}
      </div>

      {step === 0 && (
        <>
          <div style={{ fontSize: 56, textAlign: 'center' }}>🥗</div>
          <h1 className="large-title" style={{ textAlign: 'center' }}>Benvenuto nel tuo diario</h1>
          <p className="subtitle" style={{ textAlign: 'center' }}>
            Ti faccio qualche domanda per calcolare quante calorie e quanti macronutrienti ti servono ogni giorno.
          </p>
          <label className="field">
            <span>Come ti chiami?</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Il tuo nome" />
          </label>
          <div className="info">
            <b>Cosa sono i macronutrienti?</b> Sono le tre "famiglie" di nutrienti che danno energia:
            <b style={{ color: 'var(--protein)' }}> proteine</b> (costruiscono i muscoli),
            <b style={{ color: 'var(--carbs)' }}> carboidrati</b> (energia rapida) e
            <b style={{ color: 'var(--fat)' }}> grassi</b> (ormoni e vitamine). Bilanciarli bene conta quanto le calorie.
          </div>
          {/* Chi ha già un account (es. nuovo telefono) accede e ritrova tutto, senza rifare il questionario. */}
          {supabase && !initial && (
            <div style={{ marginTop: 20 }}>
              {userEmail ? (
                <p className="caption" style={{ textAlign: 'center' }}>
                  {syncStatus === 'syncing' ? 'Recupero i tuoi dati...' : `Collegato come ${userEmail}. Non hai ancora un piano salvato: compila il questionario.`}
                </p>
              ) : showLogin ? (
                <AuthForm intro="Accedi con il tuo account: se hai già usato NutriTrack su un altro dispositivo ritrovi profilo e diario." />
              ) : (
                <button className="btn secondary" onClick={() => setShowLogin(true)}>Hai già un account? Accedi</button>
              )}
            </div>
          )}
        </>
      )}

      {step === 1 && (
        <>
          <h1 className="large-title">Il tuo corpo</h1>
          <p className="subtitle">Servono per stimare il tuo metabolismo, cioè quanta energia consumi.</p>
          {/* Qui usiamo un <div> e non un <label>: su Safari (iPhone) un <label>
              "inoltra" il tocco al primo pulsante che contiene, quindi toccando
              "Donna" veniva selezionato di nuovo "Uomo". */}
          <div className="field">
            <span id="sesso-label">Sesso biologico</span>
            <div className="segmented" role="radiogroup" aria-labelledby="sesso-label">
              <button type="button" role="radio" aria-checked={sex === 'M'} className={sex === 'M' ? 'on' : ''} onClick={() => setSex('M')}>Uomo</button>
              <button type="button" role="radio" aria-checked={sex === 'F'} className={sex === 'F' ? 'on' : ''} onClick={() => setSex('F')}>Donna</button>
            </div>
          </div>
          <label className="field">
            <span>Età (anni)</span>
            <input className="input" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="es. 28" />
          </label>
          <label className="field">
            <span>Altezza (cm)</span>
            <input className="input" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="es. 178" />
          </label>
          <label className="field">
            <span>Peso (kg)</span>
            <input className="input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="es. 80" />
          </label>
          {bodyOk && (
            <p className="caption" style={{ margin: '0 4px' }}>
              Il tuo indice di massa corporea (BMI) è {bmi(nW, nH).value}: {bmi(nW, nH).label.toLowerCase()}.
            </p>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="large-title">Quanto ti muovi?</h1>
          <p className="subtitle">Pensa a una settimana tipo, sport e lavoro compresi.</p>
          {(Object.keys(ACTIVITY_INFO) as Activity[]).map((a) => (
            <button key={a} className={`choice ${activity === a ? 'on' : ''}`} onClick={() => setActivity(a)}>
              <div><b>{ACTIVITY_INFO[a].label}</b><small>{ACTIVITY_INFO[a].hint}</small></div>
            </button>
          ))}
        </>
      )}

      {step === 3 && (
        <>
          <h1 className="large-title">Il tuo obiettivo</h1>
          <p className="subtitle">Potrai cambiarlo quando vuoi dal profilo.</p>
          {(Object.keys(GOAL_INFO) as Goal[]).map((g) => (
            <button key={g} className={`choice ${goal === g ? 'on' : ''}`} onClick={() => setGoal(g)}>
              <span className="emoji">{GOAL_INFO[g].emoji}</span>
              <div><b>{GOAL_INFO[g].label}</b><small>{GOAL_INFO[g].hint}</small></div>
            </button>
          ))}
        </>
      )}

      {step === 4 && calc && (
        <>
          <h1 className="large-title">Il tuo piano{name ? `, ${name.trim()}` : ''}</h1>
          <p className="subtitle">Ecco cosa ti consiglio di mangiare ogni giorno.</p>
          <div className="card" style={{ textAlign: 'center' }}>
            <div className="caption">Calorie giornaliere</div>
            <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--kcal)', letterSpacing: '-0.03em' }}>{calc.kcal}</div>
            <div className="macro-grid" style={{ textAlign: 'center' }}>
              <div className="macro"><b style={{ color: 'var(--protein)' }}>{calc.protein} g</b>Proteine</div>
              <div className="macro"><b style={{ color: 'var(--carbs)' }}>{calc.carbs} g</b>Carboidrati</div>
              <div className="macro"><b style={{ color: 'var(--fat)' }}>{calc.fat} g</b>Grassi</div>
            </div>
          </div>
          <div className="info" style={{ marginTop: 16 }}>
            <p style={{ margin: '0 0 8px' }}>
              <b>Come l'ho calcolato:</b> a riposo il tuo corpo brucia circa <b>{calc.bmr} kcal</b> (metabolismo basale).
              Con il tuo livello di attività arrivi a circa <b>{calc.tdee} kcal</b> al giorno.
            </p>
            <p style={{ margin: 0 }}>
              {goal === 'dimagrire' && 'Per dimagrire mangi il 20% in meno: perdi circa mezzo chilo a settimana senza fame eccessiva. Le proteine alte proteggono i muscoli.'}
              {goal === 'mantenere' && 'Per mantenere il peso mangi quanto consumi, con abbastanza proteine per restare in forma.'}
              {goal === 'massa' && 'Per mettere massa mangi il 10% in più: abbastanza per costruire muscoli senza accumulare troppo grasso. Ricorda di allenarti con i pesi!'}
            </p>
          </div>
          <p className="caption" style={{ margin: '12px 4px 0' }}>
            Sono stime valide per una persona sana. Per esigenze particolari (patologie, gravidanza, sport agonistico) chiedi a un nutrizionista.
          </p>
        </>
      )}

      <div className="hstack" style={{ marginTop: 28 }}>
        {step > 0 && <button className="btn secondary" onClick={() => setStep(step - 1)}>Indietro</button>}
        {step < STEPS - 1 ? (
          <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>Continua</button>
        ) : (
          <button className="btn" onClick={finish}>Inizia</button>
        )}
      </div>
    </div>
  )
}
