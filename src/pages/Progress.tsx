import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MACRO_META, toast } from '../components/ui'
import { addDays, shortDay, todayKey } from '../lib/dates'
import { round1, sumMacros } from '../lib/nutrition'
import { logWeight, useStore } from '../lib/store'

// ─────────────────────────────────────────────────────────────
// SCHERMATA "ANDAMENTO"
// Grafici delle calorie giorno per giorno, medie dei macro e
// andamento del peso. Usiamo la libreria "Recharts" per i grafici.
// ─────────────────────────────────────────────────────────────

const axis = { fontSize: 11, fill: 'var(--text-2)' }
const tooltipStyle = {
  contentStyle: { background: 'var(--card)', border: 'none', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,.15)', fontSize: 13 },
  labelStyle: { color: 'var(--text-2)' },
  cursor: { fill: 'var(--fill)' },
}

export default function Progress() {
  const { profile, entries, weights } = useStore()
  const [range, setRange] = useState<7 | 30>(7)
  const [w, setW] = useState('')

  // Costruiamo un elenco di giorni con i totali di ciascuno.
  const days = useMemo(() => {
    const today = todayKey()
    return Array.from({ length: range }, (_, i) => {
      const date = addDays(today, i - range + 1)
      const list = entries.filter((e) => e.date === date && !e.deleted)
      return { date, label: shortDay(date), logged: list.length > 0, ...sumMacros(list.map((e) => e.macros)) }
    })
  }, [entries, range])

  const weightData = useMemo(
    () => weights.filter((x) => !x.deleted).sort((a, b) => a.date.localeCompare(b.date)).slice(-60).map((x) => ({ label: shortDay(x.date), kg: x.weightKg })),
    [weights],
  )

  if (!profile) return null
  const t = profile.targets
  const logged = days.filter((d) => d.logged)
  const avg = logged.length
    ? { kcal: Math.round(logged.reduce((s, d) => s + d.kcal, 0) / logged.length), protein: round1(logged.reduce((s, d) => s + d.protein, 0) / logged.length), carbs: round1(logged.reduce((s, d) => s + d.carbs, 0) / logged.length), fat: round1(logged.reduce((s, d) => s + d.fat, 0) / logged.length) }
    : null
  const onTarget = logged.filter((d) => Math.abs(d.kcal - t.kcal) <= t.kcal * 0.1).length

  // Giorni consecutivi con almeno un pasto registrato (la "serie").
  let streak = 0
  for (let d = todayKey(); entries.some((e) => e.date === d && !e.deleted); d = addDays(d, -1)) streak++

  const firstW = weightData[0]?.kg
  const lastW = weightData[weightData.length - 1]?.kg

  return (
    <>
      <h1 className="large-title">Andamento</h1>
      <p className="subtitle">Conta la costanza, non il singolo giorno.</p>

      <div className="segmented" style={{ marginBottom: 16 }}>
        <button className={range === 7 ? 'on' : ''} onClick={() => setRange(7)}>7 giorni</button>
        <button className={range === 30 ? 'on' : ''} onClick={() => setRange(30)}>30 giorni</button>
      </div>

      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card"><div className="caption">Media kcal</div><div style={{ fontSize: 24, fontWeight: 700 }}>{avg?.kcal ?? '–'}</div><div className="caption">obiettivo {t.kcal}</div></div>
        <div className="card"><div className="caption">Giorni in linea</div><div style={{ fontSize: 24, fontWeight: 700 }}>{onTarget}<span className="caption"> / {logged.length}</span></div><div className="caption">entro ±10%</div></div>
        <div className="card"><div className="caption">Serie</div><div style={{ fontSize: 24, fontWeight: 700 }}>{streak} 🔥</div><div className="caption">giorni di fila</div></div>
      </div>

      <h2 className="section-title">Calorie</h2>
      <div className="card" style={{ paddingLeft: 4 }}>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={days} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--separator)" />
            <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} interval={range === 7 ? 0 : 'preserveStartEnd'} minTickGap={16} />
            <YAxis tick={axis} axisLine={false} tickLine={false} width={44} domain={[0, (max: number) => Math.ceil(Math.max(max, t.kcal * 1.15) / 500) * 500]} />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v} kcal`, 'Calorie']} />
            <ReferenceLine y={t.kcal} stroke="var(--text-2)" strokeDasharray="4 4" label={{ value: 'obiettivo', position: 'insideTopRight', fontSize: 11, fill: 'var(--text-2)' }} />
            <Bar dataKey="kcal" fill="var(--kcal)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h2 className="section-title">Media macronutrienti</h2>
      <div className="card">
        {avg ? (
          MACRO_META.map((m) => {
            const pct = Math.min((avg[m.key] / t[m.key]) * 100, 100)
            return (
              <div key={m.key} style={{ marginBottom: 12 }}>
                <div className="hstack"><span>{m.label}</span><span className="spacer" /><b>{avg[m.key]} g</b><span className="caption">/ {t[m.key]} g</span></div>
                <div className="bar"><div style={{ width: `${pct}%`, background: m.color }} /></div>
              </div>
            )
          })
        ) : (
          <p className="empty">Registra qualche pasto per vedere le medie.</p>
        )}
      </div>

      <h2 className="section-title">Peso</h2>
      <div className="card">
        <div className="hstack">
          <input className="input" style={{ background: 'var(--fill)', boxShadow: 'none' }} inputMode="decimal" placeholder={`Peso di oggi (kg) · ultimo ${profile.weightKg}`} value={w} onChange={(e) => setW(e.target.value)} />
          <button
            className="btn small"
            disabled={!(Number(w.replace(',', '.')) > 30)}
            onClick={() => {
              logWeight(todayKey(), Number(w.replace(',', '.')))
              setW('')
              toast('Peso salvato ✓')
            }}
          >Salva</button>
        </div>
        <p className="caption" style={{ margin: '8px 4px 0' }}>Pesati la mattina, a digiuno, 1-2 volte a settimana.</p>
        {weightData.length >= 2 ? (
          <>
            <p style={{ margin: '14px 4px 4px' }}>
              {lastW! < firstW! ? '📉' : lastW! > firstW! ? '📈' : '➖'} {lastW! - firstW! > 0 ? '+' : ''}{round1(lastW! - firstW!)} kg dalla prima pesata
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={weightData} margin={{ top: 10, right: 12, bottom: 0, left: -8 }}>
                <CartesianGrid vertical={false} stroke="var(--separator)" />
                <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis tick={axis} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} width={44} />
                <Tooltip {...tooltipStyle} cursor={{ stroke: 'var(--separator)' }} formatter={(v) => [`${v} kg`, 'Peso']} />
                <Line type="monotone" dataKey="kg" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: 'var(--card)' }} />
              </LineChart>
            </ResponsiveContainer>
          </>
        ) : (
          <p className="caption" style={{ margin: '12px 4px 0' }}>Il grafico comparirà dopo almeno due pesate.</p>
        )}
      </div>
    </>
  )
}
