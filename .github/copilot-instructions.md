# Istruzioni per Copilot – web app "Modellini"

Archivio di una collezione di modellini d'auto. Chi chiede le modifiche non è un programmatore:
rispondi in italiano semplice, spiega cosa cambia per chi usa l'app, e fai modifiche piccole e mirate
(cambia solo ciò che è richiesto).

## Come è fatta
- **Nessun passaggio di build, niente npm/Vite/framework nuovi.** HTML + CSS + JavaScript (moduli ES).
  Vue 3 è caricato da file locale (`web/vendor/vue.esm-browser.prod.js`), i template sono stringhe.
  Nei template non usare `\'`: per l'apostrofo usa ’.
- **Pubblicazione:** GitHub Pages pubblica la cartella `web/` a ogni modifica su `main`
  (`.github/workflows/pubblica.yml`).
- **Dati:** Supabase (piano gratuito). Indirizzo e chiave *publishable* in `web/js/config.js` (sono pubbliche
  per natura). La sicurezza è nelle regole RLS del database (`supabase/schema.sql`), non nel codice:
  leggono solo le persone nella tabella `membri`, modificano solo quelle con ruolo `editor`.
- **Modalità prova:** se `config.js` è vuoto l'app usa dati inventati nel browser (`web/js/prova.js`).
- **PWA:** installata sulla Home di iPad/iPhone, funziona offline in lettura (`web/sw.js`).

## File principali (`web/js/`)
| File | Cosa contiene |
|---|---|
| `main.js` | avvio, schede in basso / barra laterale, elenco delle pagine |
| `nav.js` | navigazione (schede e pagine) |
| `store.js` | dati condivisi, salvataggio, foto |
| `backend.js` | collegamento a Supabase, modalità prova e backup |
| `logic.js` | calcoli sui modellini (nomi, ordinamenti, ricerca) |
| `catalogo.js` | categorizzazione automatica 911 → generazione → famiglia |
| `categorie.js` | categorie A1, A2… con la legenda e il filtro (anche Xmas) |
| `components.js` | componenti dell'interfaccia in stile iOS (righe, gruppi, fogli, campi) |
| `views/*.js` | le pagine: collezione, vetrina, cerca, statistiche, impostazioni, accesso |
| `css/app.css` | tutto lo stile (chiaro/scuro automatico) |

## Regole da rispettare sempre
1. **Tutto in italiano:** interfaccia, nomi di variabili e funzioni, commenti, messaggi dei commit.
2. **Stile Apple (app di sistema iOS):** elenchi raggruppati, fogli dal basso, chiaro/scuro automatico.
   Riusa i componenti e le classi CSS che esistono già.
3. **Versioni:** dopo ogni modifica ai file in `web/` aumenta di 1 i numeri `?v=` di `css/app.css` e
   `js/main.js` in `web/index.html` e `VERSIONE` in `web/sw.js`. Senza questo gli iPad continuano a usare i file vecchi.
4. **Database:** ogni modifica è un nuovo file `supabase/aggiornamento-NN-descrizione.sql` (NN = numero
   successivo), ripetibile senza danni (`if not exists`, `create or replace`…), e va riportata anche in
   `supabase/schema.sql`. Va eseguito a mano nel SQL Editor di Supabase **prima** di pubblicare: dillo chiaramente.
   Non cancellare mai colonne o dati senza una richiesta esplicita.
5. **Niente segreti nel repository (è pubblico):** mai password, chiavi *secret* o *service_role*, email o dati
   della collezione. Mai dati veri negli esempi o nelle prove: usa dati inventati come in `prova.js`.
6. **Niente librerie esterne da CDN o npm:** se serve qualcosa, scrivilo in poche righe.
7. **Un commit per ogni modifica completata**, con un messaggio che spiega cosa cambia per chi usa l'app.
