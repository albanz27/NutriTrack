// Piccole funzioni per lavorare con le date in formato AAAA-MM-GG.
// Usiamo l'ora LOCALE (non UTC) così "oggi" è davvero il tuo oggi.

export function toKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const todayKey = () => toKey(new Date())

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return toKey(new Date(y, m - 1, d + n))
}

export function formatDay(key: string): string {
  if (key === todayKey()) return 'Oggi'
  if (key === addDays(todayKey(), -1)) return 'Ieri'
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function shortDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
}
