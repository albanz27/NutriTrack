// ─────────────────────────────────────────────────────────────
// TIPI DELL'APPLICAZIONE
// In TypeScript un "type" descrive la forma di un oggetto:
// quali proprietà ha e di che tipo sono. Se sbagli un nome o
// passi un numero dove serve una stringa, l'editor te lo segnala
// prima ancora di avviare l'app.
// ─────────────────────────────────────────────────────────────

/** Sesso biologico: serve solo per la formula del metabolismo basale. */
export type Sex = 'M' | 'F'

/** Livello di attività fisica settimanale. */
export type Activity = 'sedentario' | 'leggero' | 'moderato' | 'attivo' | 'molto_attivo'

/** Cosa vuoi ottenere con la dieta. */
export type Goal = 'dimagrire' | 'mantenere' | 'massa'

/** I 4 valori nutrizionali che tracciamo. */
export type Macros = {
  kcal: number
  protein: number // grammi di proteine
  carbs: number // grammi di carboidrati
  fat: number // grammi di grassi
}

/** Il profilo creato con il questionario iniziale. */
export type Profile = {
  name: string
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  activity: Activity
  goal: Goal
  /** Obiettivi giornalieri calcolati (o modificati a mano). */
  targets: Macros
  updatedAt: string
}

/** Un alimento con i valori riferiti a 100 g (come sulle etichette). */
export type Food = {
  id: string
  name: string
  brand?: string
  per100g: Macros
  /** Porzione tipica in grammi, per proporre un valore di partenza. */
  defaultGrams?: number
  source: 'base' | 'openfoodfacts' | 'ricetta' | 'foto' | 'manuale'
}

export type MealType = 'colazione' | 'pranzo' | 'cena' | 'spuntino'

/** Una riga del diario: "ho mangiato X grammi di Y a pranzo il giorno Z". */
export type Entry = {
  id: string
  date: string // formato AAAA-MM-GG
  meal: MealType
  foodName: string
  grams: number
  /** Valori già calcolati per i grammi mangiati. */
  macros: Macros
  source: Food['source']
  updatedAt: string
  /** Invece di cancellare davvero segniamo "eliminato": serve alla sincronizzazione. */
  deleted?: boolean
}

/** Una pesata, per seguire l'andamento del peso. */
export type WeightLog = {
  id: string
  date: string
  weightKg: number
  updatedAt: string
  deleted?: boolean
}

export type Recipe = {
  id: string
  title: string
  emoji: string
  category: MealType
  minutes: number
  servings: number
  ingredients: string[]
  steps: string[]
  /** Valori per UNA porzione. */
  perServing: Macros
  tags: string[]
}
