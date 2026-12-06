import { useEffect, useMemo, useRef, useState } from 'react'
import { lookupBarcode, searchBase, searchOpenFoodFacts } from '../lib/foodSearch'
import { scaleMacros } from '../lib/nutrition'
import { addEntry, deleteEntry, updateEntry, useStore } from '../lib/store'
import type { Entry, Food, MealType } from '../types'
import { MacroLine, Sheet, toast } from './ui'

export const MEALS: { key: MealType; label: string; emoji: string }[] = [
  { key: 'colazione', label: 'Colazione', emoji: '☕️' },
  { key: 'pranzo', label: 'Pranzo', emoji: '🍝' },
  { key: 'cena', label: 'Cena', emoji: '🍽️' },
  { key: 'spuntino', label: 'Spuntini', emoji: '🍎' },
]

/** Propone il pasto in base all'ora attuale. */
export function guessMeal(): MealType {
  const h = new Date().getHours()
  return h < 11 ? 'colazione' : h < 15 ? 'pranzo' : h < 18 ? 'spuntino' : 'cena'
}

// ─────────────────────────────────────────────────────────────
// FOGLIO "AGGIUNGI ALIMENTO"
// Ha due fasi: 1) scegli l'alimento  2) indichi i grammi.
// ─────────────────────────────────────────────────────────────

export function AddFoodSheet({ date, meal, onClose }: { date: string; meal: MealType; onClose: () => void }) {
  const [selected, setSelected] = useState<Food | null>(null)
  const [mode, setMode] = useState<'search' | 'manual' | 'barcode'>('search')

  if (selected) {
    return (
      <PortionSheet
        food={selected}
        initialMeal={meal}
        onBack={() => setSelected(null)}
        onSave={(grams, m) => {
          addEntry({ date, meal: m, foodName: foodLabel(selected), grams, macros: scaleMacros(selected.per100g, grams), source: selected.source })
          toast('Aggiunto ✓')
          onClose()
        }}
      />
    )
  }

  return (
    <Sheet title="Aggiungi alimento" onClose={onClose}>
      <div className="segmented" style={{ marginBottom: 14 }}>
        <button className={mode === 'search' ? 'on' : ''} onClick={() => setMode('search')}>Cerca</button>
        <button className={mode === 'barcode' ? 'on' : ''} onClick={() => setMode('barcode')}>Codice a barre</button>
        <button className={mode === 'manual' ? 'on' : ''} onClick={() => setMode('manual')}>Manuale</button>
      </div>
      {mode === 'search' && <SearchPanel onPick={setSelected} />}
      {mode === 'barcode' && <BarcodePanel onPick={setSelected} />}
      {mode === 'manual' && <ManualPanel onPick={setSelected} />}
    </Sheet>
  )
}

const foodLabel = (f: Food) => (f.brand ? `${f.name} (${f.brand})` : f.name)

function FoodRow({ f, onPick }: { f: Food; onPick: (f: Food) => void }) {
  return (
    <button className="row" onClick={() => onPick(f)}>
      <div className="row-main">
        <div className="row-title">{f.name}</div>
        <div className="row-sub">{f.brand ? `${f.brand} · ` : ''}per 100 g: <MacroLine m={f.per100g} /></div>
      </div>
      <div className="row-value">{f.per100g.kcal} kcal</div>
    </button>
  )
}

function SearchPanel({ onPick }: { onPick: (f: Food) => void }) {
  const { entries } = useStore()
  const [q, setQ] = useState('')
  const [online, setOnline] = useState<Food[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  // "useMemo" ricalcola il valore solo quando cambiano le sue dipendenze.
  // Qui ricaviamo gli alimenti usati di recente dal diario.
  const recent = useMemo(() => {
    const seen = new Map<string, Food>()
    for (const e of [...entries].reverse()) {
      if (e.deleted || seen.has(e.foodName) || e.grams <= 0) continue
      const f = 100 / e.grams
      seen.set(e.foodName, {
        id: `recent-${e.id}`,
        name: e.foodName,
        per100g: {
          kcal: Math.round(e.macros.kcal * f),
          protein: e.macros.protein * f,
          carbs: e.macros.carbs * f,
          fat: e.macros.fat * f,
        },
        defaultGrams: e.grams,
        source: e.source,
      })
      if (seen.size >= 15) break
    }
    return [...seen.values()]
  }, [entries])

  const base = useMemo(() => searchBase(q), [q])

  // "useEffect" esegue codice quando qualcosa cambia: qui, quando cambia
  // la ricerca, aspettiamo 400 ms (così non facciamo una richiesta a ogni
  // lettera) e poi interroghiamo Open Food Facts.
  useEffect(() => {
    const query = q.trim()
    if (query.length < 3) {
      setOnline([])
      return
    }
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      setLoading(true)
      setError(false)
      try {
        setOnline(await searchOpenFoodFacts(query, ctrl.signal))
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError(true)
      } finally {
        setLoading(false)
      }
    }, 400)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [q])

  return (
    <>
      <input className="search" autoFocus placeholder="Cerca: pasta, yogurt, mela..." value={q} onChange={(e) => setQ(e.target.value)} />
      {!q && recent.length > 0 && (
        <>
          <div className="section-title" style={{ fontSize: 15 }}>Usati di recente</div>
          <div className="list">{recent.map((f) => <FoodRow key={f.id} f={f} onPick={onPick} />)}</div>
        </>
      )}
      {!q && recent.length === 0 && (
        <p className="empty">Scrivi il nome di un cibo. Trovi sia alimenti semplici (frutta, carne, pasta) sia prodotti di marca.</p>
      )}
      {base.length > 0 && (
        <>
          <div className="section-title" style={{ fontSize: 15 }}>Alimenti base</div>
          <div className="list">{base.slice(0, 12).map((f) => <FoodRow key={f.id} f={f} onPick={onPick} />)}</div>
        </>
      )}
      {q.trim().length >= 3 && (
        <>
          <div className="section-title" style={{ fontSize: 15 }}>
            Prodotti confezionati {loading && <span className="caption">· ricerca...</span>}
          </div>
          {error && <p className="empty">Non riesco a contattare Open Food Facts. Controlla la connessione.</p>}
          {!loading && !error && online.length === 0 && <p className="empty">Nessun prodotto trovato.</p>}
          {online.length > 0 && <div className="list">{online.map((f) => <FoodRow key={f.id} f={f} onPick={onPick} />)}</div>}
        </>
      )}
    </>
  )
}

// BarcodeDetector è un'API del browser non ancora presente nei tipi
// standard di TypeScript, quindi descriviamo noi la parte che usiamo.
type Detector = { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> }
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector
  }
}

function BarcodePanel({ onPick }: { onPick: (f: Food) => void }) {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const supported = typeof window !== 'undefined' && !!window.BarcodeDetector

  async function find(c: string) {
    setStatus('Cerco il prodotto...')
    try {
      const f = await lookupBarcode(c.trim())
      if (f) onPick(f)
      else setStatus('Prodotto non trovato. Prova a cercarlo per nome o inseriscilo a mano.')
    } catch {
      setStatus('Errore di connessione.')
    }
  }

  useEffect(() => {
    if (!scanning || !window.BarcodeDetector) return
    let stream: MediaStream | null = null
    let stop = false
    const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        const v = videoRef.current!
        v.srcObject = stream
        await v.play()
        while (!stop) {
          const codes = await detector.detect(v).catch(() => [])
          if (codes[0]) {
            stop = true
            setScanning(false)
            setCode(codes[0].rawValue)
            void find(codes[0].rawValue)
            break
          }
          await new Promise((r) => setTimeout(r, 250))
        }
      } catch {
        setStatus('Non riesco ad accedere alla fotocamera.')
        setScanning(false)
      }
    })()
    return () => {
      stop = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [scanning])

  return (
    <div className="stack">
      {supported ? (
        scanning ? (
          <video ref={videoRef} playsInline muted style={{ width: '100%', borderRadius: 16, background: '#000' }} />
        ) : (
          <button className="btn" onClick={() => { setStatus(null); setScanning(true) }}>📷 Inquadra il codice a barre</button>
        )
      ) : (
        <p className="caption">Il tuo browser non supporta la scansione dalla fotocamera (succede su iPhone). Scrivi le cifre sotto il codice a barre.</p>
      )}
      <div className="hstack">
        <input className="input" inputMode="numeric" placeholder="es. 8001234567890" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        <button className="btn small" disabled={code.length < 8} onClick={() => find(code)}>Cerca</button>
      </div>
      {status && <p className="caption">{status}</p>}
    </div>
  )
}

function ManualPanel({ onPick }: { onPick: (f: Food) => void }) {
  const [name, setName] = useState('')
  const [v, setV] = useState({ kcal: '', protein: '', carbs: '', fat: '' })
  const n = (s: string) => Number(s.replace(',', '.')) || 0
  const ok = name.trim() && n(v.kcal) > 0
  return (
    <>
      <p className="caption" style={{ marginTop: 0 }}>Copia i valori "per 100 g" dall'etichetta del prodotto.</p>
      <label className="field"><span>Nome</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="macro-grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 0 }}>
        {([['kcal', 'Calorie (kcal)'], ['protein', 'Proteine (g)'], ['carbs', 'Carboidrati (g)'], ['fat', 'Grassi (g)']] as const).map(([k, label]) => (
          <label className="field" key={k}>
            <span>{label}</span>
            <input className="input" inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <button
        className="btn" disabled={!ok}
        onClick={() => onPick({ id: 'manual', name: name.trim(), per100g: { kcal: n(v.kcal), protein: n(v.protein), carbs: n(v.carbs), fat: n(v.fat) }, defaultGrams: 100, source: 'manuale' })}
      >Continua</button>
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// SCELTA DELLA PORZIONE (usato anche per modificare una voce)
// ─────────────────────────────────────────────────────────────

function PortionSheet({ food, initialMeal, initialGrams, onBack, onSave, onDelete, title = 'Quanto ne hai mangiato?' }: {
  food: Food
  initialMeal: MealType
  initialGrams?: number
  onBack: () => void
  onSave: (grams: number, meal: MealType) => void
  onDelete?: () => void
  title?: string
}) {
  const [grams, setGrams] = useState(String(initialGrams ?? food.defaultGrams ?? 100))
  const [meal, setMeal] = useState<MealType>(initialMeal)
  const g = Number(grams.replace(',', '.')) || 0
  const m = scaleMacros(food.per100g, g)
  const quick = [...new Set([food.defaultGrams ?? 100, 50, 100, 150, 200])].sort((a, b) => a - b)

  return (
    <Sheet title={title} onClose={onBack}>
      <div className="card">
        <div style={{ fontSize: 18, fontWeight: 600 }}>{food.name}</div>
        {food.brand && <div className="caption">{food.brand}</div>}
        <div className="hstack" style={{ marginTop: 16, alignItems: 'flex-end' }}>
          <label className="field" style={{ flex: 1, marginBottom: 0 }}>
            <span>Grammi (o ml)</span>
            <input className="input" style={{ fontSize: 28, fontWeight: 600, background: 'var(--fill)', boxShadow: 'none' }} inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} />
          </label>
          <div style={{ textAlign: 'right', paddingBottom: 8 }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--kcal)' }}>{m.kcal}</div>
            <div className="caption">kcal</div>
          </div>
        </div>
        <div className="chips" style={{ marginTop: 10, marginBottom: 6 }}>
          {quick.map((q) => (
            <button key={q} className={`chip ${g === q ? 'on' : ''}`} style={{ boxShadow: 'none', background: g === q ? undefined : 'var(--fill)' }} onClick={() => setGrams(String(q))}>{q} g</button>
          ))}
        </div>
        <div className="caption"><MacroLine m={m} /></div>
      </div>

      <div className="section-title" style={{ fontSize: 15 }}>Pasto</div>
      <div className="segmented" style={{ marginBottom: 20 }}>
        {MEALS.map((x) => (
          <button key={x.key} className={meal === x.key ? 'on' : ''} onClick={() => setMeal(x.key)}>{x.label}</button>
        ))}
      </div>
      <button className="btn" disabled={g <= 0} onClick={() => onSave(g, meal)}>{onDelete ? 'Salva' : 'Aggiungi al diario'}</button>
      {onDelete && <button className="btn danger" style={{ marginTop: 10 }} onClick={onDelete}>Elimina</button>}
    </Sheet>
  )
}

/** Modifica di una voce già registrata. */
export function EditEntrySheet({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const f = entry.grams > 0 ? 100 / entry.grams : 0
  const food: Food = {
    id: entry.id,
    name: entry.foodName,
    per100g: { kcal: entry.macros.kcal * f, protein: entry.macros.protein * f, carbs: entry.macros.carbs * f, fat: entry.macros.fat * f },
    source: entry.source,
  }
  return (
    <PortionSheet
      title="Modifica"
      food={food}
      initialMeal={entry.meal}
      initialGrams={entry.grams}
      onBack={onClose}
      onSave={(grams, meal) => {
        updateEntry(entry.id, { grams, meal, macros: scaleMacros(food.per100g, grams) })
        onClose()
      }}
      onDelete={() => {
        deleteEntry(entry.id)
        toast('Eliminato')
        onClose()
      }}
    />
  )
}
