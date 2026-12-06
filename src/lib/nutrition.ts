import type { Activity, Goal, Macros, Sex } from '../types'

// ─────────────────────────────────────────────────────────────
// CALCOLI NUTRIZIONALI
// Tutto parte dal "metabolismo basale" (BMR): le calorie che il
// corpo brucia a riposo. Lo moltiplichiamo per il livello di
// attività e otteniamo il fabbisogno totale (TDEE). Poi lo
// aggiustiamo in base all'obiettivo.
// ─────────────────────────────────────────────────────────────

/** Formula di Mifflin-St Jeor, la più precisa per la popolazione generale. */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return sex === 'M' ? base + 5 : base - 161
}

/** Moltiplicatori standard del livello di attività. */
export const ACTIVITY_INFO: Record<Activity, { factor: number; label: string; hint: string }> = {
  sedentario: { factor: 1.2, label: 'Sedentario', hint: 'Lavoro alla scrivania, poco movimento' },
  leggero: { factor: 1.375, label: 'Leggero', hint: 'Sport 1-3 volte a settimana o tanto camminare' },
  moderato: { factor: 1.55, label: 'Moderato', hint: 'Sport 3-5 volte a settimana' },
  attivo: { factor: 1.725, label: 'Attivo', hint: 'Sport 6-7 volte a settimana' },
  molto_attivo: { factor: 1.9, label: 'Molto attivo', hint: 'Lavoro fisico + allenamenti intensi' },
}

export const GOAL_INFO: Record<Goal, { label: string; emoji: string; hint: string }> = {
  dimagrire: { label: 'Dimagrire', emoji: '🔥', hint: 'Perdere grasso mantenendo i muscoli' },
  mantenere: { label: 'Mantenere', emoji: '⚖️', hint: 'Restare in forma al peso attuale' },
  massa: { label: 'Aumentare massa', emoji: '💪', hint: 'Costruire muscoli con un piccolo surplus' },
}

export function tdee(bmrValue: number, activity: Activity): number {
  return bmrValue * ACTIVITY_INFO[activity].factor
}

/**
 * Calcola gli obiettivi giornalieri.
 * - Dimagrire: -20% calorie (deficit moderato, circa 0,5 kg a settimana)
 * - Massa: +10% calorie (surplus leggero, per limitare il grasso)
 * - Proteine: 2 g/kg se dimagrisci o metti massa, 1,6 g/kg per mantenere
 * - Grassi: 0,9 g/kg (servono per ormoni e vitamine)
 * - Carboidrati: tutto quello che resta
 * Ricorda: 1 g di proteine o carboidrati = 4 kcal, 1 g di grassi = 9 kcal.
 */
export function computeTargets(p: {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  activity: Activity
  goal: Goal
}): Macros & { bmr: number; tdee: number } {
  const b = bmr(p.sex, p.weightKg, p.heightCm, p.age)
  const t = tdee(b, p.activity)
  const adj = p.goal === 'dimagrire' ? 0.8 : p.goal === 'massa' ? 1.1 : 1
  // Non scendiamo mai sotto il metabolismo basale: sarebbe troppo drastico.
  const kcal = Math.max(Math.round((t * adj) / 10) * 10, Math.round(b))
  const protein = Math.round(p.weightKg * (p.goal === 'mantenere' ? 1.6 : 2))
  const fat = Math.round(p.weightKg * 0.9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { kcal, protein, carbs, fat, bmr: Math.round(b), tdee: Math.round(t) }
}

/** Indice di massa corporea, con una spiegazione leggibile. */
export function bmi(weightKg: number, heightCm: number): { value: number; label: string } {
  const v = weightKg / (heightCm / 100) ** 2
  const label = v < 18.5 ? 'Sottopeso' : v < 25 ? 'Normopeso' : v < 30 ? 'Sovrappeso' : 'Obesità'
  return { value: Math.round(v * 10) / 10, label }
}

/** Valori per X grammi partendo dai valori per 100 g. */
export function scaleMacros(per100g: Macros, grams: number): Macros {
  const f = grams / 100
  return {
    kcal: Math.round(per100g.kcal * f),
    protein: round1(per100g.protein * f),
    carbs: round1(per100g.carbs * f),
    fat: round1(per100g.fat * f),
  }
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      protein: round1(acc.protein + m.protein),
      carbs: round1(acc.carbs + m.carbs),
      fat: round1(acc.fat + m.fat),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )
}

export const round1 = (n: number) => Math.round(n * 10) / 10
