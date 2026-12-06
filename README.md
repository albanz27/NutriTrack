# NutriTrack 🥗

Webapp per registrare cosa mangi ogni giorno e controllare calorie e macronutrienti
(proteine, carboidrati, grassi). Funziona su PC e telefono e si può installare
sulla schermata Home come un'app (PWA).

## Cosa fa

- **Questionario iniziale**: calcola il fabbisogno calorico (formula Mifflin-St Jeor) e la divisione dei macro in base al tuo obiettivo.
- **Diario**: cerca gli alimenti (lista di base italiana + Open Food Facts), scansiona il codice a barre, o inserisci i valori a mano.
- **Andamento**: grafico delle calorie a 7/30 giorni, medie dei macro, serie di giorni, grafico del peso.
- **Ricette fit**: 14 ricette con i valori per porzione, aggiungibili al diario con un tocco.
- **Sincronizzazione**: con Supabase i dati sono gli stessi su tutti i dispositivi.

## Come è fatto il progetto

```
src/
  main.tsx            punto di partenza: monta l'app nella pagina
  App.tsx             schede e navigazione
  index.css           tutto lo stile (stile Apple, tema chiaro/scuro)
  types.ts            i "tipi" TypeScript: la forma dei dati
  lib/
    nutrition.ts      formule: metabolismo, fabbisogno, macro
    store.ts          dove vivono i dati + sincronizzazione con Supabase
    supabase.ts       connessione a Supabase
    foodSearch.ts     ricerca alimenti e codici a barre
    dates.ts          funzioni per le date
  data/
    baseFoods.ts      ~95 alimenti base con valori per 100 g
    recipes.ts        le ricette fit
  components/
    ui.tsx            anelli, barre, fogli modali, icone
    AddFood.tsx       il foglio "Aggiungi alimento"
  pages/              le 4 schermate + il questionario
supabase/schema.sql   le tabelle del database
```

## Comandi utili

Serve [Node.js](https://nodejs.org) installato. Poi, nella cartella del progetto:

```bash
npm install       # scarica le librerie (solo la prima volta)
npm run dev       # avvia l'app in locale su http://localhost:5173
npm run build     # crea la versione pronta da pubblicare nella cartella dist/
```

## Collegare Supabase

1. Crea un progetto gratuito su [supabase.com](https://supabase.com).
2. Apri **SQL Editor → New query**, incolla il contenuto di `supabase/schema.sql` e premi **Run**.
3. In **Project Settings → API** copia *Project URL* e la chiave *publishable* (o *anon*).
4. Copia `.env.example` in `.env` e incolla i due valori (su Vercel/Netlify vanno nelle variabili d'ambiente).

## Pubblicazione

L'app è pubblicata su Vercel, collegato a questo repository: ogni `git push` sul ramo `main`
ricostruisce e pubblica automaticamente la nuova versione.
