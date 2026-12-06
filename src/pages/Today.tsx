import { useState } from 'react'
import { AddFoodSheet, EditEntrySheet, MEALS } from '../components/AddFood'
import { MacroBars, MacroLine, Ring } from '../components/ui'
import { addDays, formatDay, todayKey } from '../lib/dates'
import { sumMacros } from '../lib/nutrition'
import { useStore } from '../lib/store'
import type { Entry, MealType } from '../types'

// ─────────────────────────────────────────────────────────────
// SCHERMATA "OGGI": il cuore dell'app.
// In alto l'anello delle calorie e le barre dei macro, sotto i
// pasti della giornata con il pulsante + per aggiungere cibi.
// ─────────────────────────────────────────────────────────────

export default function Today() {
  const { profile, entries } = useStore()
  const [date, setDate] = useState(todayKey())
  const [adding, setAdding] = useState<MealType | null>(null)
  const [editing, setEditing] = useState<Entry | null>(null)

  if (!profile) return null
  const target = profile.targets
  const dayEntries = entries.filter((e) => e.date === date && !e.deleted)
  const eaten = sumMacros(dayEntries.map((e) => e.macros))
  const left = target.kcal - eaten.kcal
  const isToday = date === todayKey()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera'

  return (
    <>
      <div className="date-nav">
        <button className="icon-btn" aria-label="Giorno precedente" onClick={() => setDate(addDays(date, -1))}>‹</button>
        <button className="link-btn" style={{ color: 'var(--text-2)' }} onClick={() => setDate(todayKey())}>
          {isToday ? new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Torna a oggi'}
        </button>
        <button className="icon-btn" aria-label="Giorno successivo" disabled={isToday} style={{ opacity: isToday ? 0.3 : 1 }} onClick={() => setDate(addDays(date, 1))}>›</button>
      </div>
      <h1 className="large-title" style={{ textTransform: 'capitalize' }}>
        {isToday ? `${greeting}${profile.name ? `, ${profile.name}` : ''}` : formatDay(date)}
      </h1>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="rings">
          <Ring value={eaten.kcal} max={target.kcal} color="var(--kcal)" size={132} stroke={16}>
            <div>
              <div className="ring-big">{eaten.kcal}</div>
              <div className="ring-label">di {target.kcal} kcal</div>
            </div>
          </Ring>
          <div style={{ flex: 1 }}>
            <div className="caption">{left >= 0 ? 'Ti restano' : 'Hai superato di'}</div>
            <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em', color: left >= 0 ? 'var(--text)' : 'var(--danger)' }}>
              {Math.abs(left)} <span style={{ fontSize: 17, fontWeight: 500 }}>kcal</span>
            </div>
            <p className="caption" style={{ margin: '6px 0 0' }}>{tip(eaten, target, dayEntries.length)}</p>
          </div>
        </div>
        <MacroBars eaten={eaten} target={target} />
      </div>

      {MEALS.map((meal) => {
        const items = dayEntries.filter((e) => e.meal === meal.key)
        const tot = sumMacros(items.map((e) => e.macros))
        return (
          <section key={meal.key}>
            <div className="hstack" style={{ margin: '24px 4px 10px' }}>
              <span style={{ fontSize: 20, fontWeight: 600 }}>{meal.emoji} {meal.label}</span>
              <span className="spacer" />
              {items.length > 0 && <span className="caption">{tot.kcal} kcal</span>}
              <button className="icon-btn" aria-label={`Aggiungi a ${meal.label}`} onClick={() => setAdding(meal.key)}>+</button>
            </div>
            {items.length > 0 ? (
              <div className="list">
                {items.map((e) => (
                  <button key={e.id} className="row" onClick={() => setEditing(e)}>
                    <div className="row-main">
                      <div className="row-title">{e.foodName}</div>
                      <div className="row-sub">{e.source === 'ricetta' ? `${e.grams / 100} porz.` : `${e.grams} g`} ·<MacroLine m={e.macros} /></div>
                    </div>
                    <div className="row-value">{e.macros.kcal} kcal</div>
                  </button>
                ))}
              </div>
            ) : (
              <button className="card row" style={{ color: 'var(--text-3)', justifyContent: 'center' }} onClick={() => setAdding(meal.key)}>
                Tocca per aggiungere
              </button>
            )}
          </section>
        )
      })}

      {adding && <AddFoodSheet date={date} meal={adding} onClose={() => setAdding(null)} />}
      {editing && <EditEntrySheet entry={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

/** Un consiglio breve in base a come sta andando la giornata. */
function tip(eaten: { kcal: number; protein: number }, target: { kcal: number; protein: number }, count: number): string {
  if (count === 0) return 'Registra il primo pasto della giornata.'
  if (eaten.kcal > target.kcal * 1.05) return 'Oggi sei sopra l\'obiettivo: nessun dramma, conta la media della settimana.'
  const pLeft = target.protein - eaten.protein
  if (eaten.kcal > target.kcal * 0.6 && pLeft > target.protein * 0.4)
    return `Ti mancano ${Math.round(pLeft)} g di proteine: punta su carne bianca, pesce, uova o yogurt greco.`
  if (eaten.kcal >= target.kcal * 0.9) return 'Ottimo lavoro, sei in linea con il tuo obiettivo!'
  return 'Stai andando bene, continua così.'
}
