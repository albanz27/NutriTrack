import type { Food } from '../types'

// ─────────────────────────────────────────────────────────────
// ALIMENTI BASE ITALIANI
// Valori medi per 100 g, ricavati dalle tabelle di composizione
// degli alimenti (CREA / USDA). Servono per i cibi "sfusi" che
// non hanno un codice a barre: frutta, verdura, carne, pasta...
// Formato compatto: [nome, kcal, proteine, carboidrati, grassi, porzione tipica in g]
// ─────────────────────────────────────────────────────────────

type Row = [string, number, number, number, number, number]

const rows: Row[] = [
  // Cereali e derivati
  ['Pasta di semola (cruda)', 353, 12.5, 72, 1.5, 80],
  ['Pasta integrale (cruda)', 335, 13.5, 64, 2.5, 80],
  ['Pasta cotta', 155, 5.5, 31, 0.7, 180],
  ['Riso bianco (crudo)', 350, 7, 79, 0.6, 80],
  ['Riso basmati (crudo)', 352, 8, 78, 0.8, 80],
  ['Riso cotto', 130, 2.7, 28, 0.3, 180],
  ['Pane comune', 270, 8.5, 55, 1.5, 50],
  ['Pane integrale', 245, 9, 46, 2.5, 50],
  ['Fette biscottate', 410, 11, 75, 6, 20],
  ['Fiocchi d\'avena', 370, 13, 60, 7, 40],
  ['Gallette di riso', 385, 8, 81, 3, 10],
  ['Cornflakes', 375, 7, 84, 0.9, 30],
  ['Patate (crude)', 77, 2, 17, 0.1, 200],
  ['Patate dolci (crude)', 86, 1.6, 20, 0.1, 200],
  ['Pizza margherita', 260, 11, 33, 9, 300],
  ['Piadina', 320, 8, 50, 9, 100],
  ['Couscous (crudo)', 360, 12.5, 72, 1.5, 80],
  ['Quinoa (cruda)', 368, 14, 64, 6, 70],
  // Carne e pesce
  ['Petto di pollo (crudo)', 110, 23, 0, 1.5, 150],
  ['Petto di tacchino (crudo)', 107, 24, 0, 1, 150],
  ['Manzo magro (crudo)', 130, 21, 0, 5, 150],
  ['Carne macinata di manzo 10%', 176, 20, 0, 10, 120],
  ['Lonza di maiale (cruda)', 145, 21, 0, 6.5, 150],
  ['Prosciutto crudo', 250, 26, 0, 16, 50],
  ['Prosciutto cotto', 130, 19, 1, 5, 50],
  ['Bresaola', 151, 32, 0.4, 2.6, 50],
  ['Salmone (crudo)', 185, 20, 0, 12, 150],
  ['Tonno al naturale (sgocciolato)', 105, 25, 0, 0.8, 80],
  ['Tonno sott\'olio (sgocciolato)', 190, 25, 0, 10, 80],
  ['Merluzzo (crudo)', 80, 18, 0, 0.7, 200],
  ['Gamberi (crudi)', 85, 18, 0.9, 1, 150],
  ['Uova intere', 140, 12.5, 0.5, 10, 60],
  ['Albume', 48, 11, 0.7, 0.2, 100],
  // Latte e derivati
  ['Latte parzialmente scremato', 46, 3.4, 5, 1.6, 200],
  ['Latte intero', 64, 3.3, 4.9, 3.6, 200],
  ['Bevanda di soia', 40, 3.3, 1.5, 2, 200],
  ['Yogurt greco 0%', 57, 10, 3.5, 0.2, 150],
  ['Yogurt greco intero', 120, 7, 4, 9, 150],
  ['Yogurt bianco magro', 40, 4, 5, 0.2, 125],
  ['Skyr', 63, 11, 4, 0.2, 150],
  ['Mozzarella', 250, 18, 1, 19.5, 100],
  ['Mozzarella light', 165, 20, 1.5, 9, 100],
  ['Parmigiano Reggiano', 392, 33, 0, 28, 10],
  ['Ricotta vaccina', 145, 9, 3.5, 10.5, 100],
  ['Fiocchi di latte', 98, 12, 3, 4.3, 150],
  // Legumi
  ['Ceci in scatola (sgocciolati)', 120, 7, 16, 2.5, 120],
  ['Fagioli in scatola (sgocciolati)', 95, 6.5, 13, 0.5, 120],
  ['Lenticchie (secche)', 325, 23, 51, 1, 60],
  ['Lenticchie cotte', 116, 9, 20, 0.4, 150],
  ['Tofu', 120, 13, 1.5, 7, 100],
  ['Edamame', 122, 11, 9, 5, 100],
  // Verdura
  ['Insalata mista', 17, 1.3, 2.5, 0.2, 80],
  ['Pomodori', 18, 1, 3.5, 0.2, 150],
  ['Zucchine', 17, 1.2, 3, 0.3, 200],
  ['Broccoli', 34, 2.8, 7, 0.4, 200],
  ['Spinaci', 23, 2.9, 3.6, 0.4, 200],
  ['Carote', 41, 0.9, 10, 0.2, 100],
  ['Peperoni', 26, 1, 6, 0.3, 150],
  ['Melanzane', 25, 1, 6, 0.2, 200],
  ['Funghi champignon', 22, 3.1, 3.3, 0.3, 150],
  ['Fagiolini', 31, 1.8, 7, 0.2, 150],
  // Frutta
  ['Mela', 52, 0.3, 14, 0.2, 180],
  ['Banana', 89, 1.1, 23, 0.3, 120],
  ['Arancia', 47, 0.9, 12, 0.1, 200],
  ['Fragole', 32, 0.7, 7.7, 0.3, 150],
  ['Mirtilli', 57, 0.7, 14, 0.3, 100],
  ['Kiwi', 61, 1.1, 15, 0.5, 80],
  ['Pera', 57, 0.4, 15, 0.1, 180],
  ['Uva', 69, 0.7, 18, 0.2, 150],
  ['Ananas', 50, 0.5, 13, 0.1, 150],
  ['Avocado', 160, 2, 9, 15, 70],
  // Frutta secca e condimenti
  ['Mandorle', 600, 22, 9, 52, 30],
  ['Noci', 654, 15, 14, 65, 30],
  ['Burro di arachidi', 590, 25, 20, 50, 15],
  ['Olio extravergine d\'oliva', 899, 0, 0, 99.9, 10],
  ['Burro', 717, 0.9, 0.1, 81, 10],
  ['Miele', 304, 0.3, 82, 0, 15],
  ['Cioccolato fondente 70%', 580, 8, 36, 43, 20],
  ['Marmellata', 250, 0.4, 60, 0.1, 20],
  ['Zucchero', 400, 0, 100, 0, 5],
  ['Proteine whey (polvere)', 390, 78, 7, 6, 30],
  // Bevande
  ['Caffè espresso (senza zucchero)', 2, 0.1, 0, 0, 30],
  ['Cappuccino', 45, 2.5, 4, 2, 150],
  ['Birra', 43, 0.5, 3.6, 0, 330],
  ['Vino rosso', 85, 0.1, 2.6, 0, 125],
  ['Succo d\'arancia', 45, 0.7, 10, 0.2, 200],
  ['Coca-Cola', 42, 0, 10.6, 0, 330],
  // Dolci e snack
  ['Cornetto vuoto', 410, 7, 45, 22, 50],
  ['Biscotti secchi', 440, 7, 72, 13, 30],
  ['Gelato alla crema', 210, 3.5, 25, 11, 100],
  ['Patatine in busta', 540, 6, 52, 34, 25],
  ['Barretta proteica', 360, 30, 35, 12, 50],
]

export const BASE_FOODS: Food[] = rows.map(([name, kcal, protein, carbs, fat, g], i) => ({
  id: `base-${i}`,
  name,
  per100g: { kcal, protein, carbs, fat },
  defaultGrams: g,
  source: 'base',
}))
