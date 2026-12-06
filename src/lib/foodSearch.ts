import { BASE_FOODS } from '../data/baseFoods'
import type { Food } from '../types'

// ─────────────────────────────────────────────────────────────
// RICERCA ALIMENTI
// Cerchiamo prima nella nostra lista di alimenti base (istantaneo,
// funziona offline) e poi su Open Food Facts, un database libero
// con milioni di prodotti confezionati di tutto il mondo.
// ─────────────────────────────────────────────────────────────

/** Toglie accenti e maiuscole: "Caffè" e "caffe" diventano uguali. */
const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function searchBase(query: string): Food[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return BASE_FOODS.filter((f) => words.every((w) => normalize(f.name).includes(w)))
}

/** La forma (parziale) dei dati che Open Food Facts ci restituisce. */
type OffProduct = {
  code?: string
  product_name?: string
  product_name_it?: string
  brands?: string | string[]
  serving_quantity?: number | string
  nutriments?: Record<string, number | string | undefined>
}

const num = (v: unknown) => (typeof v === 'number' ? v : parseFloat(String(v ?? '')) || 0)

/** Converte un prodotto di Open Food Facts nel nostro tipo Food. */
function fromOff(p: OffProduct): Food | null {
  const n = p.nutriments ?? {}
  const name = p.product_name_it || p.product_name
  let kcal = num(n['energy-kcal_100g'])
  if (!kcal && n['energy_100g']) kcal = num(n['energy_100g']) / 4.184 // da kJ a kcal
  if (!name || !kcal) return null
  const brand = Array.isArray(p.brands) ? p.brands[0] : p.brands?.split(',')[0]
  return {
    id: `off-${p.code ?? name}`,
    name,
    brand: brand?.trim(),
    per100g: {
      kcal: Math.round(kcal),
      protein: num(n['proteins_100g']),
      carbs: num(n['carbohydrates_100g']),
      fat: num(n['fat_100g']),
    },
    defaultGrams: num(p.serving_quantity) || 100,
    source: 'openfoodfacts',
  }
}

const FIELDS = 'code,product_name,product_name_it,brands,nutriments,serving_quantity'

/**
 * Cerca su Open Food Facts. "async" significa che la funzione
 * richiede tempo (una richiesta via internet): chi la chiama usa
 * "await" per aspettare il risultato senza bloccare l'app.
 */
export async function searchOpenFoodFacts(query: string, signal?: AbortSignal): Promise<Food[]> {
  const url =
    'https://world.openfoodfacts.org/cgi/search.pl?' +
    new URLSearchParams({
      search_terms: query,
      search_simple: '1',
      json: '1',
      page_size: '25',
      lc: 'it',
      cc: 'it',
      fields: FIELDS,
    })
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Open Food Facts non risponde')
  const data = (await res.json()) as { products?: OffProduct[] }
  return (data.products ?? []).map(fromOff).filter((f): f is Food => f !== null)
}

/** Cerca un prodotto dal codice a barre (EAN). */
export async function lookupBarcode(code: string): Promise<Food | null> {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`)
  if (!res.ok) return null
  const data = (await res.json()) as { status?: number; product?: OffProduct }
  return data.status === 1 && data.product ? fromOff({ ...data.product, code }) : null
}
