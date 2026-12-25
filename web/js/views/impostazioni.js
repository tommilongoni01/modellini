// Impostazioni: account, persone che possono entrare, aspetto, backup.
import { db, stato, salva, elimina, esci, puoModificare } from '../store.js';
import { apriDaElenco, cambiaScheda } from '../nav.js';
import { backend } from '../backend.js';
import { creaBackup, apriBackup, salvaFile, segnaBackup, ultimoBackup } from '../backup.js';
import * as f from '../format.js';

export const Impostazioni = {
    template: `
      <Pagina titolo="Impostazioni" grande :con-indietro="false">
        <div class="impostazioni">
        <!-- Scheda del profilo, come l'account in cima alle Impostazioni di iPhone -->
        <section v-if="stato.membro" class="gruppo">
          <div class="gruppo-celle">
            <div class="profilo-impostazioni">
              <span class="avatar">{{ iniziale }}</span>
              <div class="profilo-testi">
                <b>{{ stato.membro.nome || stato.utente?.email }}</b>
                <span v-if="stato.membro.nome">{{ stato.utente?.email }}</span>
                <span class="profilo-ruolo">{{ stato.membro.ruolo === 'editor' ? 'Può modificare' : 'Sola lettura' }}</span>
              </div>
            </div>
            <Riga v-if="puoModificare()" quadrata icona="persone" colore="var(--blu)" titolo="Persone" :valore="db.membri.length" freccia
                  @click="apriDaElenco({ nome: 'persone' })"/>
          </div>
        </section>

        <Gruppo titolo="Aspetto" nota="Automatico segue l’impostazione chiaro/scuro del dispositivo." nota-sempre>
          <div class="riga riga-aspetto">
            <div class="segmenti">
              <button v-for="t in temi" :key="t.valore" type="button" :class="{ attivo: tema === t.valore }" @click="cambiaTema(t.valore)">{{ t.nome }}</button>
            </div>
          </div>
        </Gruppo>

        <Gruppo titolo="Dati">
          <Riga quadrata icona="importa" colore="var(--verde)" titolo="Backup" :valore="testoUltimo" freccia @click="apriDaElenco({ nome: 'backup' })"/>
        </Gruppo>

        <Gruppo v-if="stato.modo === 'prova'" titolo="Modalità prova"
                nota="I dati sono inventati e salvati solo in questo browser. Quando Supabase sarà configurato (config.js), i dati veri saranno condivisi." nota-sempre>
          <Riga distruttiva titolo="Ricomincia con i dati di esempio" @click="azzera"/>
        </Gruppo>

        <Gruppo titolo="Informazioni">
          <Riga titolo="Dati" :valore="{ supabase: stato.copiaDel ? 'Copia sul dispositivo' : 'Condivisi (Supabase)', prova: 'Solo su questo dispositivo', backup: 'Backup (sola lettura)' }[stato.modo]"/>
          <Riga titolo="Modellini" :valore="db.modellini.length"/>
        </Gruppo>

        <Gruppo v-if="stato.modo === 'supabase'">
          <Riga distruttiva titolo="Esci" @click="esciConferma"/>
        </Gruppo>
        </div>
      </Pagina>`,
    data() {
        return {
            tema: localStorage.getItem('modellini.tema') ?? 'automatico',
            temi: [{ valore: 'automatico', nome: 'Automatico' }, { valore: 'chiaro', nome: 'Chiaro' }, { valore: 'scuro', nome: 'Scuro' }]
        };
    },
    computed: {
        iniziale() { return (stato.membro?.nome || stato.utente?.email || '?').slice(0, 1).toUpperCase(); },
        testoUltimo() {
            if (stato.modo === 'backup') return 'Consultazione';
            const u = ultimoBackup();
            return u ? f.dataBreve(u.data) : 'Mai';
        }
    },
    methods: {
        puoModificare, apriDaElenco,
        cambiaTema(v) {
            this.tema = v;
            localStorage.setItem('modellini.tema', v);
            if (v === 'automatico') delete document.documentElement.dataset.tema;
            else document.documentElement.dataset.tema = v;
        },
        async esciConferma() { if (confirm('Vuoi uscire? Per rientrare servirà un nuovo codice via email.')) await esci(); },
        azzera() {
            if (!confirm('Cancellare le modifiche fatte in prova e ripartire dai dati di esempio?')) return;
            backend.azzera();
            location.reload();
        }
    },
    setup() { return { db, stato }; }
};

// ---------------------------------------------------------------------
// Backup: crea il file ZIP con dati e foto, oppure apre un backup salvato in sola lettura.
// ---------------------------------------------------------------------
export const BackupPagina = {
    template: `
      <Pagina titolo="Backup">
        <template v-if="stato.modo === 'backup'">
          <Gruppo nota="Stai consultando un backup: tutto è in sola lettura e non serve internet. Chiudendolo torni ai dati condivisi." nota-sempre>
            <Riga icona="importa" titolo="Backup aperto" :valore="f.dataOra(stato.backup.creato)"/>
            <Riga v-if="stato.backup.autore" icona="persona" titolo="Creato da" :valore="stato.backup.autore"/>
          </Gruppo>
          <Gruppo><Riga azione icona="chiudi" titolo="Chiudi il backup" @click="chiudi"/></Gruppo>
        </template>

        <template v-else>
          <div class="backup-testa">
            <span class="backup-icona"><Icona nome="importa" :dimensione="30"/></span>
            <h2>Copia di sicurezza</h2>
            <p>Un unico file ZIP con tutti i dati della collezione e tutte le foto. Conservalo sul Mac o in iCloud Drive: se Supabase smettesse di funzionare, lo riapri qui e vedi tutto, anche senza internet.</p>
          </div>

          <Gruppo :nota="notaUltimo" nota-sempre>
            <Riga icona="calendario" titolo="Ultimo backup" :valore="ultimo ? f.dataBreve(ultimo.data) : 'Mai'" :sottotitolo="ultimo?.autore ? 'da ' + ultimo.autore : ''"/>
          </Gruppo>

          <Gruppo v-if="!pronto" nota="Può volerci qualche minuto: si scaricano anche tutte le foto. Con molte foto conviene farlo dal Mac." nota-sempre>
            <Riga azione icona="importa" :titolo="avanzamento || 'Crea il backup'" :disabilitata="!!avanzamento" @click="crea"/>
          </Gruppo>
          <template v-else>
            <Gruppo :nota="notaPronto" nota-sempre>
              <Riga icona="spuntaCerchio" colore="var(--verde)" :titolo="pronto.nome" :sottotitolo="f.dimensioneFile(pronto.blob.size) + ' · ' + pronto.file + ' file'"/>
              <Riga azione icona="importa" titolo="Salva il backup" @click="salvaPronto"/>
            </Gruppo>
            <Gruppo v-if="pronto.mancanti.length" titolo="Foto non scaricate">
              <Riga v-for="m in pronto.mancanti" :key="m" icona="avviso" colore="var(--arancione)" :titolo="m.split('/').pop()" :sottotitolo="m"/>
            </Gruppo>
          </template>
        </template>

        <Gruppo titolo="Consulta un backup" nota="Apri un file di backup salvato in precedenza: i dati si vedono in sola lettura, senza toccare quelli condivisi." nota-sempre>
          <label class="riga toccabile azione"><span class="riga-icona"><Icona nome="libro"/></span>
            <span class="riga-testi"><span class="riga-titolo">{{ apertura || 'Apri un backup…' }}</span></span>
            <input type="file" accept=".zip,application/zip" hidden @change="e => apri(e.target.files[0])">
          </label>
        </Gruppo>
      </Pagina>`,
    data() { return { avanzamento: '', pronto: null, apertura: '' }; },
    computed: {
        ultimo() { return ultimoBackup(); },
        notaUltimo() {
            if (!this.ultimo) return 'Non è ancora stato fatto nessun backup.';
            const giorni = f.giorniTrascorsi(this.ultimo.data);
            return giorni > 60 ? `Sono passati ${giorni} giorni: è il momento di farne uno nuovo.` : 'Conviene farne uno ogni due o tre mesi, o dopo aver aggiunto molti modellini.';
        },
        notaPronto() {
            return /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
                ? 'Tocca “Salva il backup” e scegli “Salva su File” (es. iCloud Drive).'
                : 'Il file finisce nella cartella Download.';
        }
    },
    methods: {
        async crea() {
            try { this.pronto = await creaBackup(t => { this.avanzamento = t; }); }
            catch (e) { alert('Backup non riuscito: ' + e.message); }
            finally { this.avanzamento = ''; }
        },
        async salvaPronto() {
            if (!await salvaFile(this.pronto.blob, this.pronto.nome)) return;
            if (puoModificare()) try { await segnaBackup(); } catch (e) { console.warn(e); }
        },
        async apri(file) {
            if (!file) return;
            this.apertura = 'Apertura…';
            try { await apriBackup(file); cambiaScheda('collezione'); }
            catch (e) { alert(e.message); }
            finally { this.apertura = ''; }
        },
        chiudi() { location.reload(); }
    },
    setup() { return { stato, f }; }
};

// ---------------------------------------------------------------------
// Persone che possono entrare (tabella "membri") e cosa possono fare.
// ---------------------------------------------------------------------
export const Persone = {
    template: `
      <Pagina titolo="Persone">
        <template #azioni>
          <button class="pulsante-barra" @click="nuovo = { email: '', nome: '', ruolo: 'lettore' }" aria-label="Aggiungi persona"><Icona nome="piu"/></button>
        </template>
        <Gruppo nota="Chi è in questo elenco può entrare nell’app con la propria email. Chi “può modificare” aggiunge e cambia i modellini." nota-sempre>
          <Riga v-for="m in membri" :key="m.email" icona="persona" :titolo="m.nome || m.email" :sottotitolo="m.nome ? m.email : ''"
                :valore="m.ruolo === 'editor' ? 'Può modificare' : 'Sola lettura'" freccia @click="modifica = { ...m }"/>
        </Gruppo>
        <Foglio v-if="nuovo || modifica" :titolo="nuovo ? 'Nuova persona' : 'Modifica persona'"
                :conferma-disabilitata="!/^\\S+@\\S+\\.\\S+$/.test((nuovo || modifica).email.trim())"
                @annulla="nuovo = modifica = null" @conferma="salvaMembro">
          <Gruppo>
            <CampoTesto v-if="nuovo" v-model="nuovo.email" segnaposto="Email" tipo="email"/>
            <Riga v-else titolo="Email" :valore="modifica.email"/>
            <CampoTesto v-model="(nuovo || modifica).nome" segnaposto="Nome"/>
            <CampoScelta v-model="(nuovo || modifica).ruolo" etichetta="Ruolo" :opzioni="ruoli"/>
          </Gruppo>
          <Gruppo v-if="modifica && modifica.email !== stato.utente.email"><Riga distruttiva titolo="Togli l’accesso" @click="rimuovi"/></Gruppo>
        </Foglio>
      </Pagina>`,
    data() {
        return { nuovo: null, modifica: null,
                 ruoli: [{ valore: 'lettore', nome: 'Sola lettura' }, { valore: 'editor', nome: 'Può modificare' }] };
    },
    computed: { membri() { return db.membri.slice().sort((a, b) => (a.nome || a.email).localeCompare(b.nome || b.email)); } },
    methods: {
        async salvaMembro() {
            const m = this.nuovo ?? this.modifica;
            if (this.modifica?.email === stato.utente.email && m.ruolo !== 'editor' && !confirm('Togli a te stesso la possibilità di modificare?')) return;
            await salva('membri', { email: m.email.trim().toLowerCase(), nome: m.nome.trim(), ruolo: m.ruolo });
            this.nuovo = this.modifica = null;
        },
        async rimuovi() {
            if (!confirm(`Togliere l’accesso a ${this.modifica.email}?`)) return;
            await elimina('membri', this.modifica.email);
            this.modifica = null;
        }
    },
    setup() { return { stato }; }
};
