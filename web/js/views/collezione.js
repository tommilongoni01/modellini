// Collezione: elenco raggruppato per scaffale o per modello (catalogo), scheda del modellino e foglio per modificarlo.
import { db, stato, salva, elimina, puoModificare, caricaFoto, rimuoviFoto } from '../store.js';
import { apri, indietro } from '../nav.js';
import { preparaFoto } from '../immagini.js';
import * as L from '../logic.js';
import * as C from '../catalogo.js';
import { filtroCategorie, filtraCategorie, nomeCategoria, alternaCategoria, azzeraCategorie, legenda } from '../categorie.js';
import { FoglioCategorie } from './categorie.js';

// Scelte dell'elenco ricordate su questo dispositivo.
const ricorda = (chiave, predefinito) => localStorage.getItem(`modellini.${chiave}`) ?? predefinito;

export const Collezione = {
    template: `
      <Pagina titolo="Collezione" grande :sottotitolo="sottotitolo">
        <template #azioni>
          <button v-if="db.modellini.length" class="pulsante-barra" aria-label="Vetrina" title="Vetrina" @click="apri({ nome: 'vetrina' })"><Icona nome="vetrina"/></button>
          <button v-if="puoModificare()" class="pulsante-barra" aria-label="Nuovo modellino" @click="nuovo = true"><Icona nome="piu"/></button>
        </template>

        <label class="campo-ricerca">
          <Icona nome="ricerca" :dimensione="18"/>
          <input type="search" v-model="testo" placeholder="Cerca marca, modello, colore, codice…" enterkeyhint="search">
          <button v-if="testo" type="button" class="cancella-ricerca" aria-label="Cancella ricerca" @click="testo = ''"><Icona nome="chiudi" :dimensione="14"/></button>
        </label>
        <div class="filtri">
          <div class="segmenti" role="group" aria-label="Casa">
            <button v-for="c in sceltaCase" :key="c.valore" type="button" :class="{ attivo: casa === c.valore }" @click="scegliCasa(c.valore)">{{ c.nome }}</button>
          </div>
          <div class="segmenti" role="group" aria-label="Raggruppa per">
            <button type="button" :class="{ attivo: per === 'scaffale' }" @click="scegliRaggruppamento('scaffale')">Scaffale</button>
            <button type="button" :class="{ attivo: per === 'modello' }" @click="scegliRaggruppamento('modello')">Modello</button>
          </div>
        </div>
        <!-- Categorie scelte (A1 = 911 GT3…): si tolgono una a una o tutte insieme -->
        <div class="filtro-categorie">
          <button type="button" class="pillola-categorie" :class="{ attiva: filtroCategorie.scelte.length }" @click="categorieAperte = true">
            <Icona nome="lista" :dimensione="16"/>{{ filtroCategorie.scelte.length ? 'Categorie (' + filtroCategorie.scelte.length + ')' : 'Categorie' }}
          </button>
          <button v-for="c in filtroCategorie.scelte" :key="c" type="button" class="pillola-categoria" :aria-label="'Togli ' + nomeCategoria(c)" @click="alternaCategoria(c)">
            {{ nomeCategoria(c) }}<Icona nome="chiudi" :dimensione="12"/>
          </button>
          <button v-if="filtroCategorie.scelte.length > 1" type="button" class="pulsante-testo" @click="azzeraCategorie">Mostra tutte</button>
        </div>

        <Vuoto v-if="!db.modellini.length" icona="auto" titolo="Nessun modellino"
               testo="Qui comparirà la collezione, divisa per scaffale." azione="Aggiungi il primo" @azione="nuovo = true"/>
        <Vuoto v-else-if="!gruppi.length" icona="ricerca" titolo="Nessun risultato" compatto
               :testo="testo ? 'Nessun modellino corrisponde a “' + testo + '”.' : (filtroCategorie.scelte.length ? 'Nessun modellino nelle categorie scelte.' : 'Nessun modellino a ' + casa + '.')"/>

        <Gruppo v-for="g in gruppi" :key="g.chiave" class="gruppo-modellini">
          <template #intestazione>{{ g.titolo }}<span class="conteggio">{{ g.modellini.length }}</span></template>
          <Riga v-for="m in g.modellini" :key="m.id" class="riga-modellino" freccia @click="apri({ nome: 'modellino', id: m.id })">
            <template #inizio><Foto :percorso="m.foto?.[0]" piccola/></template>
            <template #titolo>{{ L.nomeModellino(m) }}</template>
            <template #sottotitolo>{{ sottotitoloRiga(m) }}</template>
            <template #fine><span class="numero-collezione">{{ m.numero }}</span></template>
          </Riga>
        </Gruppo>

        <ModellinoFoglio v-if="nuovo" @chiudi="nuovo = false"/>
        <FoglioCategorie v-if="categorieAperte" @chiudi="categorieAperte = false"/>
      </Pagina>`,
    components: { FoglioCategorie },
    data() { return { testo: '', categorieAperte: false, casa: ricorda('casa', 'tutte'), per: ricorda('raggruppa', 'scaffale') === 'modello' ? 'modello' : 'scaffale', nuovo: false }; },
    computed: {
        sceltaCase() { return [{ valore: 'tutte', nome: 'Tutte' }, ...L.CASE]; },
        filtrati() {
            const perCasa = this.casa === 'tutte' ? db.modellini : db.modellini.filter(m => m.casa === this.casa);
            return L.cerca(filtraCategorie(perCasa), this.testo);
        },
        gruppi() {
            if (this.per !== 'modello') return L.raggruppa(this.filtrati);
            // Catalogo: una sezione per generazione, in ordine (911 · 992, 911 · 991… poi le altre linee).
            const sezioni = new Map();
            for (const m of [...this.filtrati].sort(C.confrontaCatalogo)) {
                const c = C.categoria(m), k = C.chiaveSezione(c);
                if (!sezioni.has(k)) sezioni.set(k, { chiave: k, titolo: C.titoloSezione(c), modellini: [] });
                sezioni.get(k).modellini.push(m);
            }
            return [...sezioni.values()];
        },
        sottotitolo() {
            const n = db.modellini.length;
            if (!n) return '';
            const mostrati = this.filtrati.length;
            return mostrati === n ? `${n} modellini` : `${mostrati} di ${n} modellini`;
        }
    },
    methods: {
        puoModificare, apri, alternaCategoria, azzeraCategorie, nomeCategoria,
        scegliCasa(v) { this.casa = v; localStorage.setItem('modellini.casa', v); },
        scegliRaggruppamento(v) { this.per = v; localStorage.setItem('modellini.raggruppa', v); },
        // Nel catalogo ogni riga dice anche la famiglia (GT3, Turbo…) o, per le altre linee, il modello.
        sottotitoloRiga(m) {
            if (this.per !== 'modello') return L.dettaglioModellino(m);
            const c = C.categoria(m);
            const prima = c.famiglia?.nome ?? (c.linea.chiave === 'altre' ? '' : c.generazione.nome);
            return [prima, L.dettaglioModellino(m)].filter(Boolean).join(' · ');
        }
    },
    setup() { return { db, L, filtroCategorie }; }
};

// ---------------------------------------------------------------------
// Scheda del modellino
// ---------------------------------------------------------------------
export const ModellinoPagina = {
    props: { id: String },
    template: `
      <Pagina :titolo="m ? L.nomeModellino(m) : 'Modellino'">
        <template #azioni>
          <button v-if="m && puoModificare()" class="pulsante-barra" style="font-weight:600" @click="inModifica = true">Modifica</button>
        </template>
        <Vuoto v-if="!m" icona="auto" titolo="Modellino non trovato" testo="Potrebbe essere stato eliminato."/>
        <div v-else class="scheda-modellino">
          <!-- Foto: si scorrono di lato come nell'app Foto; un tocco le apre a tutto schermo -->
          <div class="galleria" :class="{ singola: (m.foto?.length ?? 0) < 2 }">
            <button v-for="(p, i) in fotoMostrate" :key="p || i" type="button" class="galleria-foto" :disabled="!p"
                    :aria-label="'Foto ' + (i + 1)" @click="aperta = p"><Foto :percorso="p" :alt="L.nomeModellino(m)"/></button>
          </div>

          <div class="testa-modellino">
            <h1>{{ L.nomeModellino(m) }}</h1>
            <p v-if="L.dettaglioModellino(m)">{{ L.dettaglioModellino(m) }}</p>
            <div class="etichette">
              <span class="etichetta forte">n° {{ m.numero || '–' }}</span>
              <span v-if="m.genere" class="etichetta" :class="m.genere">{{ m.genere === 'corsa' ? 'Corsa' : 'Stradale' }}</span>
              <span v-if="m.tiratura" class="etichetta">Limitata {{ m.tiratura }}</span>
              <span v-if="m.natale" class="etichetta natale">Natale</span>
              <span v-if="m.scatola" class="etichetta">Con scatola</span>
              <span v-if="m.modificata" class="etichetta modificata">Modificata</span>
            </div>
          </div>

          <Gruppo titolo="Dove si trova">
            <Riga titolo="Casa" :valore="m.casa || '–'"/>
            <Riga titolo="Posto" :valore="L.nomePosto(m.scaffale)"/>
            <Riga v-if="m.cod" titolo="Categoria" :valore="nomeCategoria(m.cod)"/>
          </Gruppo>

          <Gruppo titolo="Auto">
            <Riga titolo="Catalogo" :valore="C.titoloCategoria(C.categoria(m))"/>
            <Riga v-for="r in righeAuto" :key="r.titolo" :titolo="r.titolo" :valore="r.valore"/>
          </Gruppo>

          <Gruppo titolo="Modellino">
            <Riga v-for="r in righeModellino" :key="r.titolo" :titolo="r.titolo" :valore="r.valore"/>
          </Gruppo>

          <Gruppo v-if="m.note" titolo="Note"><div class="riga testo-lungo">{{ m.note }}</div></Gruppo>
          <Gruppo v-if="m.descrizione" titolo="Storia"><div class="riga testo-lungo">{{ m.descrizione }}</div></Gruppo>
        </div>

        <ModellinoFoglio v-if="inModifica" :modellino="m" @chiudi="inModifica = false"/>
        <Teleport to="body">
          <div v-if="aperta" class="visore-foto" role="dialog" aria-label="Foto" @click="aperta = ''">
            <button type="button" class="visore-chiudi" aria-label="Chiudi"><Icona nome="chiudi"/></button>
            <Foto :percorso="aperta"/>
          </div>
        </Teleport>
      </Pagina>`,
    data() { return { inModifica: false, aperta: '' }; },
    computed: {
        m() { return db.modellini.find(x => x.id === this.id); },
        fotoMostrate() { return this.m.foto?.length ? this.m.foto : ['']; },
        righeAuto() {
            const m = this.m;
            return [
                { titolo: 'Marca', valore: m.marca }, { titolo: 'Modello', valore: m.modello }, { titolo: 'Tipo', valore: m.tipo },
                { titolo: 'Versione', valore: m.versione }, { titolo: 'Colore', valore: m.colore }, { titolo: 'Anno', valore: m.anno }
            ].filter(r => r.valore !== null && r.valore !== undefined && r.valore !== '');
        },
        righeModellino() {
            const m = this.m;
            return [
                { titolo: 'Scala', valore: m.scala }, { titolo: 'Produttore', valore: m.produttore }, { titolo: 'Codice', valore: m.codice },
                { titolo: 'Tiratura', valore: m.tiratura }, { titolo: 'Scatola originale', valore: m.scatola ? 'Sì' : 'No' },
                ...(m.natale ? [{ titolo: 'Edizione di Natale', valore: 'Sì' }] : []),
                ...(m.modificata ? [{ titolo: 'Modificata', valore: 'Sì' }] : [])
            ].filter(r => r.valore);
        }
    },
    methods: { puoModificare, nomeCategoria },
    setup() { return { db, L, C }; }
};

// ---------------------------------------------------------------------
// Foglio per aggiungere o modificare un modellino
// ---------------------------------------------------------------------
/// Colonne della tabella "modellini" che l'app scrive (vedi supabase/schema.sql): si salva solo questo.
const COLONNE = ['id', 'numero', 'casa', 'scaffale', 'cod', 'marca', 'modello', 'tipo', 'versione', 'genere', 'colore', 'anno',
    'scala', 'produttore', 'codice', 'tiratura', 'natale', 'scatola', 'modificata', 'note', 'descrizione', 'foto'];

export const ModellinoFoglio = {
    props: { modellino: Object },
    emits: ['chiudi'],
    template: `
      <Foglio :titolo="modellino ? 'Modifica modellino' : 'Nuovo modellino'" :conferma="modellino ? 'Fine' : 'Aggiungi'"
              :conferma-disabilitata="!valido || !!preparazione" @annulla="annulla" @conferma="conferma">
        <Gruppo titolo="Foto" :nota="preparazione || 'La prima foto è quella che si vede negli elenchi.'" nota-sempre>
          <div class="riga foto-modifica">
            <div v-for="(f, i) in foto" :key="f.chiave" class="foto-miniatura">
              <img v-if="f.anteprima" :src="f.anteprima" alt="">
              <Foto v-else :percorso="f.percorso" piccola/>
              <button type="button" class="foto-togli" aria-label="Togli la foto" @click="togli(i)"><Icona nome="chiudi" :dimensione="12"/></button>
              <button v-if="i > 0" type="button" class="foto-prima" @click="mettiPrima(i)">Prima</button>
            </div>
            <label class="foto-aggiungi" :class="{ disabilitato: !!preparazione }">
              <Icona nome="foto" :dimensione="22"/><span>Aggiungi</span>
              <input type="file" accept="image/*" multiple hidden :disabled="!!preparazione" @change="aggiungi">
            </label>
          </div>
        </Gruppo>

        <Gruppo titolo="Dove si trova">
          <CampoTesto v-model="m.numero" etichetta="Numero" segnaposto="es. 42A"/>
          <CampoScelta v-model="m.casa" etichetta="Casa" :opzioni="opzioniCase"/>
          <CampoTesto v-model="m.scaffale" etichetta="Posto" segnaposto="1–5, sala, camera…" :suggerimenti="posti"/>
          <CampoTesto v-model="m.cod" etichetta="Categoria" segnaposto="es. A1" :suggerimenti="categorie"/>
        </Gruppo>

        <Gruppo titolo="Auto">
          <CampoTesto v-model="m.marca" etichetta="Marca" segnaposto="es. Porsche" :suggerimenti="usati('marca')"/>
          <CampoTesto v-model="m.modello" etichetta="Modello" segnaposto="es. 911" :suggerimenti="usati('modello')"/>
          <CampoTesto v-model="m.tipo" etichetta="Tipo" segnaposto="es. 992.1" :suggerimenti="usati('tipo')"/>
          <CampoTesto v-model="m.versione" etichetta="Versione" segnaposto="es. GT3 RS" :suggerimenti="usati('versione')"/>
          <CampoScelta v-model="m.genere" etichetta="Stradale o corsa" :opzioni="opzioniGeneri"/>
          <CampoTesto v-model="m.colore" etichetta="Colore"/>
          <CampoNumero v-model="m.anno" etichetta="Anno" segnaposto="es. 2024"/>
        </Gruppo>

        <Gruppo titolo="Modellino">
          <CampoTesto v-model="m.scala" etichetta="Scala" :suggerimenti="scale"/>
          <CampoTesto v-model="m.produttore" etichetta="Produttore" segnaposto="es. Spark" :suggerimenti="usati('produttore')"/>
          <CampoTesto v-model="m.codice" etichetta="Codice" segnaposto="codice di catalogo"/>
          <CampoTesto v-model="m.tiratura" etichetta="Tiratura" segnaposto="es. 0744/1.000"/>
          <Interruttore v-model="m.scatola" etichetta="Scatola originale"/>
          <Interruttore v-model="m.natale" etichetta="Edizione di Natale"/>
          <Interruttore v-model="m.modificata" etichetta="Modificata"/>
        </Gruppo>

        <Gruppo titolo="Note"><CampoTesto v-model="m.note" multilinea segnaposto="Edizione, pilota, squadra…"/></Gruppo>
        <Gruppo titolo="Storia"><CampoTesto v-model="m.descrizione" multilinea segnaposto="Storia dell’auto vera (facoltativa)"/></Gruppo>

        <Gruppo v-if="modellino"><Riga distruttiva titolo="Elimina modellino" @click="eliminaModellino"/></Gruppo>
      </Foglio>`,
    data() {
        const base = this.modellino ? JSON.parse(JSON.stringify(this.modellino)) : { numero: L.prossimoNumero(db.modellini) };
        const m = L.nuovoModellino(base);
        return {
            m,
            // Foto del foglio: già salvate { percorso } oppure appena scelte { nuova, anteprima } (si caricano solo con Fine).
            foto: (m.foto ?? []).map(p => ({ chiave: p, percorso: p })),
            preparazione: ''
        };
    },
    computed: {
        valido() { return [this.m.marca, this.m.modello, this.m.versione].some(t => (t ?? '').trim()); },
        opzioniCase() { return [...L.CASE.map(c => ({ valore: c.valore, nome: c.nome })), { valore: '', nome: 'Non indicata' }]; },
        opzioniGeneri() { return [...L.GENERI, { valore: '', nome: 'Non indicato' }]; },
        // Codici della legenda e già usati, per i suggerimenti mentre si scrive.
        categorie() { return [...new Set([...Object.keys(legenda()), ...L.valoriUsati(db.modellini, 'cod')])].sort((a, b) => a.localeCompare(b, 'it', { numeric: true })); },
        posti() { return [...new Set([...L.POSTI, ...L.valoriUsati(db.modellini, 'scaffale')])]; },
        scale() { return [...new Set([...L.SCALE, ...L.valoriUsati(db.modellini, 'scala')])]; }
    },
    methods: {
        usati(campo) { return L.valoriUsati(db.modellini, campo); },
        async aggiungi(evento) {
            const file = [...evento.target.files];
            evento.target.value = '';
            for (const [i, f] of file.entries()) {
                this.preparazione = file.length > 1 ? `Preparazione foto ${i + 1} di ${file.length}…` : 'Preparazione della foto…';
                try {
                    const nuova = await preparaFoto(f);
                    this.foto.push({ chiave: crypto.randomUUID?.() ?? String(Math.random()), nuova, nome: f.name, anteprima: URL.createObjectURL(nuova.piccola) });
                } catch (e) { alert(e.message); }
            }
            this.preparazione = '';
        },
        togli(i) { const [f] = this.foto.splice(i, 1); if (f.anteprima) URL.revokeObjectURL(f.anteprima); },
        mettiPrima(i) { this.foto.unshift(...this.foto.splice(i, 1)); },
        annulla() {
            for (const f of this.foto) if (f.anteprima) URL.revokeObjectURL(f.anteprima);
            this.$emit('chiudi');
        },
        async conferma() {
            // Prima si caricano le foto nuove, poi si salva il modellino, infine si cancellano quelle tolte.
            const percorsi = [];
            for (const [i, f] of this.foto.entries()) {
                if (f.percorso) { percorsi.push(f.percorso); continue; }
                this.preparazione = `Caricamento foto ${i + 1} di ${this.foto.length}…`;
                try { f.percorso = await caricaFoto(f.nuova, f.nome); percorsi.push(f.percorso); }
                finally { this.preparazione = ''; }
            }
            const record = {};
            for (const c of COLONNE) if (c in this.m) record[c] = typeof this.m[c] === 'string' ? this.m[c].trim() : this.m[c];
            record.anno = Number.isInteger(this.m.anno) ? this.m.anno : null;
            record.foto = percorsi;
            const salvato = await salva('modellini', record);
            const tolte = (this.modellino?.foto ?? []).filter(p => !percorsi.includes(p));
            for (const p of tolte) await rimuoviFoto(p).catch(e => console.warn('Foto non eliminata', e));
            this.annulla();
            if (!this.modellino) apri({ nome: 'modellino', id: salvato.id });
        },
        async eliminaModellino() {
            if (!confirm(`Eliminare “${L.nomeModellino(this.modellino)}”? Si cancellano anche le sue foto.`)) return;
            // Copie prese prima: dopo l'eliminazione la pagina non ha più il modellino.
            const { id, foto = [] } = this.modellino;
            try {
                await elimina('modellini', id);
                for (const p of foto) await rimuoviFoto(p).catch(e => console.warn('Foto non eliminata', e));
                this.$emit('chiudi');
                indietro();
            } catch (e) { alert('Eliminazione non riuscita: ' + e.message); }
        }
    },
    setup() { return { stato }; }
};
