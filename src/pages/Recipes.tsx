import { useState } from 'react'
import { MEALS, guessMeal } from '../components/AddFood'
import { MacroLine, Sheet, toast } from '../components/ui'
import { RECIPES } from '../data/recipes'
import { todayKey } from '../lib/dates'
import { sumMacros } from '../lib/nutrition'
import { addEntry, useStore } from '../lib/store'
import type { MealType, Recipe } from '../types'

// ─────────────────────────────────────────────────────────────
// SCHERMATA "RICETTE"
// Filtri per pasto, in evidenza le ricette che stanno nelle calorie
// che ti restano oggi, e un tocco per registrare una porzione.
// ─────────────────────────────────────────────────────────────

export default function Recipes() {
  const { profile, entries } = useStore()
  const [filter, setFilter] = useState<MealType | 'tutte' | 'adatte'>('tutte')
  const [open, setOpen] = useState<Recipe | null>(null)

  const eaten = sumMacros(entries.filter((e) => e.date === todayKey() && !e.deleted).map((e) => e.macros))
  const left = (profile?.targets.kcal ?? 0) - eaten.kcal

  const list = RECIPES.filter((r) =>
    filter === 'tutte' ? true : filter === 'adatte' ? r.perServing.kcal <= left : r.category === filter,
  )

  return (
    <>
      <h1 className="large-title">Ricette fit</h1>
      <p className="subtitle">Idee semplici per quando non sai cosa mangiare.</p>
      <div className="chips">
        <button className={`chip ${filter === 'tutte' ? 'on' : ''}`} onClick={() => setFilter('tutte')}>Tutte</button>
        <button className={`chip ${filter === 'adatte' ? 'on' : ''}`} onClick={() => setFilter('adatte')}>✨ Stanno in {Math.max(left, 0)} kcal</button>
        {MEALS.map((m) => (
          <button key={m.key} className={`chip ${filter === m.key ? 'on' : ''}`} onClick={() => setFilter(m.key)}>{m.emoji} {m.label}</button>
        ))}
      </div>

      {list.length === 0 && <p className="empty">Nessuna ricetta in questa categoria.</p>}
      <div className="grid-cards">
        {list.map((r) => (
          <button key={r.id} className="card recipe-card" onClick={() => setOpen(r)}>
            <span className="emoji">{r.emoji}</span>
            <b style={{ fontSize: 16 }}>{r.title}</b>
            <span className="caption">⏱ {r.minutes} min · {r.perServing.kcal} kcal</span>
            <span className="caption"><MacroLine m={r.perServing} /></span>
          </button>
        ))}
      </div>

      {open && <RecipeSheet r={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function RecipeSheet({ r, onClose }: { r: Recipe; onClose: () => void }) {
  const [meal, setMeal] = useState<MealType>(r.category === 'spuntino' ? 'spuntino' : guessMeal())
  return (
    <Sheet title="Ricetta" onClose={onClose}>
      <div style={{ fontSize: 56 }}>{r.emoji}</div>
      <h2 style={{ fontSize: 26, margin: '4px 0', letterSpacing: '-0.02em' }}>{r.title}</h2>
      <p className="caption" style={{ marginTop: 0 }}>
        ⏱ {r.minutes} min · {r.servings} {r.servings === 1 ? 'porzione' : 'porzioni'} · {r.tags.join(' · ')}
      </p>
      <div className="card">
        <div className="caption">Per porzione</div>
        <div className="hstack" style={{ marginTop: 4 }}>
          <b style={{ fontSize: 24, color: 'var(--kcal)' }}>{r.perServing.kcal} kcal</b>
          <span className="spacer" />
          <span className="caption"><MacroLine m={r.perServing} /></span>
        </div>
      </div>
      <h3 className="section-title" style={{ fontSize: 17 }}>Ingredienti {r.servings > 1 && <span className="caption">(per {r.servings})</span>}</h3>
      <div className="card"><ul className="ingredients">{r.ingredients.map((i) => <li key={i}>{i}</li>)}</ul></div>
      <h3 className="section-title" style={{ fontSize: 17 }}>Preparazione</h3>
      <div className="card"><ol className="steps">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>

      <h3 className="section-title" style={{ fontSize: 17 }}>L'ho mangiata a</h3>
      <div className="segmented" style={{ marginBottom: 14 }}>
        {MEALS.map((m) => <button key={m.key} className={meal === m.key ? 'on' : ''} onClick={() => setMeal(m.key)}>{m.label}</button>)}
      </div>
      <button
        className="btn"
        onClick={() => {
          addEntry({ date: todayKey(), meal, foodName: r.title, grams: 100, macros: r.perServing, source: 'ricetta' })
          toast('Ricetta aggiunta al diario ✓')
          onClose()
        }}
      >Aggiungi 1 porzione a oggi</button>
    </Sheet>
  )
}
