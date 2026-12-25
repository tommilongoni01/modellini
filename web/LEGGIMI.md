# Modellini – web app

Archivio della collezione di modellini. Si apre dal browser e si installa sulla Home di iPhone e iPad ("Aggiungi a Home"); è gratuita e non scade.

- **Dati e foto:** [Supabase](https://supabase.com) (piano gratuito: database, accesso via email, spazio per le foto).
- **Pubblicazione:** [GitHub Pages](https://pages.github.com) (gratuito).
- **Finché Supabase non è configurato** (`js/config.js` vuoto) l'app funziona in *modalità prova*, con dati inventati salvati solo nel browser.

## Provarla subito sul Mac

```bash
cd ~/Documents/Modellini/web && python3 -m http.server 8765
```
Apri http://127.0.0.1:8765 in Safari. Chiudi con Ctrl+C.

---

## 1. Supabase (dati e accesso) – circa 10 minuti

1. Crea un account gratuito su **supabase.com** → **New project**.
   Nome: `modellini` · Regione: *Central EU (Frankfurt)* · scegli una password del database e conservala.
2. **SQL Editor → New query**: incolla tutto [`supabase/schema.sql`](../supabase/schema.sql) e premi **Run**.
3. Sempre nel SQL Editor registra la prima persona che potrà modificare, poi **Run**:
   ```sql
   insert into membri (email, nome, ruolo) values ('tua.email@esempio.it', 'Nome', 'editor');
   ```
4. Email con il codice di accesso. Supabase permette di cambiare il testo delle email solo con un server email proprio; si usa Gmail, gratis:
   - Sull'account Google attiva la *Verifica in due passaggi*, poi apri **myaccount.google.com/apppasswords**, crea una password per l'app "Supabase" e copia le 16 lettere.
   - Su Supabase: **Authentication → Emails → SMTP Settings → Enable custom SMTP**:
     Sender email = l'indirizzo Gmail · Sender name = `Modellini` · Host = `smtp.gmail.com` · Port = `587` · Username = l'indirizzo Gmail · Password = le 16 lettere senza spazi → **Save**.
   - In **Authentication → Emails → Templates → Magic Link** sostituisci il testo con questo (sulle app installate sulla Home i link di accesso non funzionano, serve il codice):
     ```html
     <h2>Modellini</h2>
     <p>Il tuo codice di accesso è:</p>
     <h1 style="letter-spacing:4px">{{ .Token }}</h1>
     <p>Scade tra un'ora.</p>
     ```
     Fai lo stesso nel modello **Confirm signup** (serve al primo accesso di ogni persona).
5. Copia indirizzo e chiave del progetto in [`js/config.js`](js/config.js):
   - **Project URL**: pulsante **Connect** in alto (o **Settings → Data API**), del tipo `https://xxxxxxxx.supabase.co`.
   - **Publishable key**: **Settings → API Keys**, inizia con `sb_publishable_`. **Non** usare la *Secret key*.
   La chiave *publishable* è pubblica per natura: i dati sono protetti dalle regole del database (solo le persone registrate leggono, solo gli editor modificano).

## 2. GitHub (pubblicazione) – circa 10 minuti

1. Crea un repository **pubblico** su github.com, per esempio `modellini` (i dati restano privati in Supabase; nel repository non ci sono dati della collezione).
2. Dal Terminale, nella cartella `Modellini`:
   ```bash
   git remote add origin https://github.com/TUO-NOME/modellini.git
   git push -u origin main
   ```
3. Nel repository: **Settings → Pages → Source: GitHub Actions**. Dopo un paio di minuti l'app è su `https://TUO-NOME.github.io/modellini/`.
4. Su Supabase → **Authentication → URL Configuration** imposta **Site URL** con quell'indirizzo.

L'azione `risveglio.yml` fa una piccola richiesta due volte a settimana: Supabase gratuito sospende i progetti dopo 7 giorni senza attività.

## 3. Sui dispositivi

Apri l'indirizzo in Safari → **Condividi** → **Aggiungi alla schermata Home**. Al primo avvio si inserisce la propria email e il codice ricevuto; poi si resta collegati.
Le altre persone si aggiungono da **Impostazioni → Persone** (*Sola lettura* o *Può modificare*).

## Importazione dall'Excel (una tantum, dal Mac)

1. Prepara i dati (il file Excel e lo ZIP non vanno mai nel repository):
   ```bash
   cd ~/Documents/Modellini
   python3 strumenti/prepara-importazione.py "percorso/del/file.xlsx" importazione/importazione.zip
   python3 -m http.server 8765
   ```
2. In Safari apri http://127.0.0.1:8765/web/ ed entra con la tua email (serve il ruolo *Può modificare*).
3. Apri http://127.0.0.1:8765/strumenti/importa.html, scegli `importazione/importazione.zip` e premi **Importa**.
   Si può ripetere: aggiorna gli stessi modellini e non ricarica le foto già presenti.

## Offline

L'app si apre anche senza rete: mostra i dati dell'ultimo caricamento e le foto già viste, in sola lettura (striscia grigia in alto). Tornata la rete, si aggiorna da sola.

## Backup

**Impostazioni → Backup → Crea il backup** scarica un file ZIP con tutti i dati (`dati.json` e un foglio CSV per tabella, apribile con Numbers o Excel) e tutte le foto. Conservalo in iCloud Drive ogni due o tre mesi.
Se Supabase non funzionasse più: **Apri un backup** (in Impostazioni o nella schermata di accesso) mostra tutto in sola lettura, anche offline.

## Modifiche all'app

1. Si modificano i file della cartella `web/` e si provano sul Mac (vedi sopra).
2. **Versioni:** a ogni modifica aumenta di uno `?v=` di `css/app.css` e di `js/main.js` in `index.html` e `VERSIONE` in `sw.js`, altrimenti i telefoni continuano a usare i file vecchi.
3. **Database:** le modifiche arrivano come `supabase/aggiornamento-NN-….sql`, da eseguire una volta nel SQL Editor **prima** di pubblicare. Sono sempre riportate anche in `schema.sql`, che resta la struttura completa.
4. **Pubblica:** `git push`. Al successivo avvio tutti hanno la nuova versione.

## Limiti del piano gratuito

| Servizio | Limite | Per la collezione |
|---|---|---|
| Supabase database | 500 MB | Ampiamente sufficiente (testi) |
| Supabase file | 1 GB | Le foto sono ridotte a circa 300 KB (+ 20 KB di miniatura): circa 3.000 foto |
| Email di accesso (Gmail) | 500 al giorno | Si entra una volta per dispositivo |
| GitHub Pages | 1 GB, 100 GB di traffico al mese | Ampiamente sufficiente |
