# Guida: gestire e modificare l'app Modellini

Per chi porta avanti l'app senza programmi installati: basta un browser (Safari o Chrome) e GitHub Copilot.

L'app è fatta di due parti:
- **il codice** (l'aspetto e le funzioni dell'app) sta qui, su GitHub. Ogni modifica salvata su GitHub
  viene pubblicata da sola in circa 2 minuti;
- **i dati** (modellini, foto, persone) stanno su Supabase. Modificare il codice non tocca i dati.

---

## 1. Cosa serve (una volta sola)

1. Un account **GitHub** gratuito (github.com → *Sign up*).
2. L'accesso a questo repository: il proprietario lo aggiunge da *Settings → Collaborators → Add people*.
   Arriva un'email di invito da accettare.
3. **GitHub Copilot** attivo sull'account GitHub (github.com → foto profilo → *Copilot settings*).
   - Il piano gratuito permette di chattare con Copilot sul sito.
   - Per far fare le modifiche **direttamente a Copilot** (il modo consigliato, punto 2) serve un piano che includa
     il *Copilot coding agent*: controlla in *Copilot settings* quale piano è attivo e cosa comprende.
   - Il Copilot di Microsoft (quello di Windows/Office) è un'altra cosa: non è collegato a GitHub e non può modificare l'app.

Copilot legge da solo le regole del progetto nel file `.github/copilot-instructions.md`
(italiano, stile Apple, numeri di versione, aggiornamenti del database): non serve ripeterle ogni volta.

---

## 2. Chiedere una modifica a Copilot (consigliato)

1. Apri il repository su github.com → scheda **Issues** → **New issue**.
2. Titolo breve e descrizione di cosa vuoi, come lo diresti a una persona. Esempi:
   - *"Nella scheda del modellino aggiungi un campo 'Prezzo pagato' (in euro), visibile solo a chi può modificare."*
   - *"Nelle Statistiche aggiungi il conteggio dei modellini per casa e per scaffale."*
   - *"Il pulsante Vetrina su iPhone è troppo piccolo: rendilo più grande."*
3. A destra, in **Assignees**, scegli **Copilot** e salva.
4. Dopo qualche minuto Copilot apre una **Pull request** (scheda *Pull requests*) con la modifica e una spiegazione.
5. Leggi la spiegazione. Se va bene: **Merge pull request → Confirm merge**.
   Se va corretta: scrivi un commento nella pull request che inizi con `@copilot` e spieghi cosa cambiare.
6. Dopo circa 2 minuti la modifica è online: sull'iPad chiudi l'app del tutto e riaprila
   (a volte serve farlo due volte).

**Se la modifica comprende un file `supabase/aggiornamento-NN-….sql`**, prima del *Merge*:
apri supabase.com → progetto → **SQL Editor → New query**, incolla tutto il contenuto del file e premi **Run**.
Questi file si possono rieseguire senza danni.

## 3. Piccole correzioni a mano (testi, parole)

1. Su github.com apri il file (per esempio `web/js/views/collezione.js`), premi la **matita** (*Edit*).
2. Cambia il testo, poi **Commit changes**.
3. Se hai cambiato un file dentro `web/`, cambia anche i **numeri di versione**, altrimenti l'iPad non vede la novità:
   in `web/index.html` aumenta di 1 i due `?v=…` e in `web/sw.js` il numero in `VERSIONE = 'modellini-…'`.

In alternativa, premendo il tasto **.** (punto) nella pagina del repository si apre un editor completo nel browser.

## 4. Se qualcosa si rompe

- Scheda **Pull requests → Closed** → apri l'ultima modifica unita → pulsante **Revert** → poi **Merge**.
  L'app torna com'era; i dati non vengono toccati.
- Oppure apri una nuova issue per Copilot descrivendo il problema ("da ieri la Vetrina non si apre").
- Scheda **Actions**: se la pubblicazione è fallita c'è una crocetta rossa; di solito basta annullare l'ultima modifica.

---

## 5. Gestione di tutti i giorni (senza toccare il codice)

| Cosa | Dove |
|---|---|
| Aggiungere un modellino, foto, categoria | Nell'app: pulsante **+** |
| Dare accesso a una persona | App → **Impostazioni → Persone** (*Sola lettura* o *Può modificare*) |
| Backup | App → **Impostazioni → Backup → Crea il backup** ogni 2–3 mesi, conservalo in iCloud Drive |
| Consultare un backup | App → Impostazioni → **Apri un backup** (sola lettura) |
| Spazio usato | supabase.com → progetto → *Usage* (gratis: 500 MB dati, 1 GB foto) |

Supabase gratuito sospende i progetti fermi da 7 giorni: un'azione automatica del repository
(`risveglio.yml`) lo tiene sveglio due volte a settimana. Se arriva comunque un'email di sospensione,
basta entrare in supabase.com e premere *Restore*.

## 6. Cose da non fare

- Non mettere nel repository (che è pubblico) password, la chiave *secret* / *service_role* di Supabase,
  email o il file Excel della collezione.
- Non cancellare tabelle o colonne dal SQL Editor se non sai cosa fanno.
- Non cambiare `web/js/config.js` salvo cambio di progetto Supabase.

## 7. Per approfondire

- `web/LEGGIMI.md`: come è stata installata l'app (Supabase, GitHub Pages, dispositivi).
- `supabase/schema.sql`: la struttura completa del database.
- `strumenti/`: lo strumento usato una volta per importare l'Excel (serve Python sul Mac, non va usato di solito).
