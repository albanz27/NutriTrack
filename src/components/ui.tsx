import { useEffect, useState, type ReactNode } from 'react'
import type { Macros } from '../types'

// ─────────────────────────────────────────────────────────────
// COMPONENTI RIUTILIZZABILI
// Un "componente" React è una funzione che riceve delle "props"
// (parametri) e restituisce un pezzo di interfaccia (JSX, l'HTML
// dentro il codice). Li scriviamo una volta e li usiamo ovunque.
// ─────────────────────────────────────────────────────────────

/** Anello di progresso circolare, come quelli di Apple Watch. */
export function Ring({ value, max, color, size = 120, stroke = 14, children }: {
  value: number
  max: number
  color: string
  size?: number
  stroke?: number
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(value / max, 1) : 0
  // Partiamo da 0 e animiamo fino al valore vero, per un effetto più "vivo".
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - shown)}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        {children}
      </div>
    </div>
  )
}

export const MACRO_META = [
  { key: 'protein', label: 'Proteine', color: 'var(--protein)' },
  { key: 'carbs', label: 'Carboidrati', color: 'var(--carbs)' },
  { key: 'fat', label: 'Grassi', color: 'var(--fat)' },
] as const

/** Tre barre orizzontali per proteine, carboidrati e grassi. */
export function MacroBars({ eaten, target }: { eaten: Macros; target: Macros }) {
  return (
    <div className="macro-grid">
      {MACRO_META.map((m) => {
        const pct = target[m.key] ? Math.min((eaten[m.key] / target[m.key]) * 100, 100) : 0
        return (
          <div className="macro" key={m.key}>
            <span className="muted">{m.label}</span>
            <b>
              {Math.round(eaten[m.key])}
              <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}> / {target[m.key]} g</span>
            </b>
            <div className="bar"><div style={{ width: `${pct}%`, background: m.color }} /></div>
          </div>
        )
      })}
    </div>
  )
}

/** Riga compatta "P 20 · C 30 · G 10" con i pallini colorati. */
export function MacroLine({ m }: { m: Macros }) {
  return (
    <span>
      <span className="dot" style={{ background: 'var(--protein)' }} />P {Math.round(m.protein)}
      {'  '}
      <span className="dot" style={{ background: 'var(--carbs)', marginLeft: 8 }} />C {Math.round(m.carbs)}
      {'  '}
      <span className="dot" style={{ background: 'var(--fat)', marginLeft: 8 }} />G {Math.round(m.fat)}
    </span>
  )
}

/** Foglio modale che sale dal basso. Si chiude toccando fuori o con Esc. */
export function Sheet({ title, onClose, children, right }: {
  title: string
  onClose: () => void
  children: ReactNode
  right?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // Blocchiamo lo scorrimento della pagina sotto il foglio.
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <button className="link-btn" onClick={onClose}>Chiudi</button>
          <h2>{title}</h2>
          <div style={{ minWidth: 52, textAlign: 'right' }}>{right}</div>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Messaggio temporaneo in basso ("Aggiunto!"). */
let showToastFn: ((msg: string) => void) | null = null
export function toast(msg: string) {
  showToastFn?.(msg)
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    showToastFn = (m) => {
      setMsg(m)
      clearTimeout(t)
      t = setTimeout(() => setMsg(null), 1800)
    }
    return () => {
      showToastFn = null
    }
  }, [])
  return msg ? <div className="toast">{msg}</div> : null
}

/** Icone in stile SF Symbols disegnate in SVG. */
export const Icons = {
  today: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" /><path d="M4 19a2 2 0 0 1 2-2h13" />
    </svg>
  ),
  person: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </svg>
  ),
}
