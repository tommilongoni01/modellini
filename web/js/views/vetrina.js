// Vetrina: i modellini uno alla volta, a tutto schermo, in ordine di catalogo (911 · 992 → … → altre marche).
// Si scorrono di lato come la scelta dell'auto in un videogioco; in alto si salta a una generazione.
import { db } from '../store.js';
import { apri, indietro } from '../nav.js';
import * as L from '../logic.js';
import * as C from '../catalogo.js';
import { filtraCategorie } from '../categorie.js';

const CHIAVE_POSIZIONE = 'modellini.vetrina';

export const Vetrina = {
    // Teleport: la vetrina copre tutto lo schermo, anche la barra delle schede in basso.
    template: `
      <Teleport to="body">
      <div class="vetrina" tabindex="-1" ref="vetrina" @keydown="tasto">
        <header class="vetrina-testa">
          <button type="button" class="vetrina-pulsante" aria-label="Chiudi la vetrina" @click="indietro"><Icona nome="chiudi" :dimensione="18"/></button>
          <div class="vetrina-conteggio">{{ elenco.length ? indice + 1 : 0 }} / {{ elenco.length }}</div>
          <button type="button" class="vetrina-pulsante" aria-label="Apri la scheda" :disabled="!attuale" @click="apriScheda"><Icona nome="lista" :dimensione="18"/></button>
        </header>

        <!-- Generazioni: un tocco porta al primo modellino della sezione -->
        <nav class="vetrina-sezioni" ref="sezioni">
          <button v-for="s in sezioni" :key="s.chiave" type="button" :class="{ attiva: s.chiave === sezioneAttuale }"
                  :data-sezione="s.chiave" @click="vai(s.inizio)">{{ s.titolo }}<span>{{ s.quanti }}</span></button>
        </nav>

        <div class="vetrina-pista" ref="pista" @scroll.passive="scorri">
          <div v-for="(m, i) in elenco" :key="m.id" class="vetrina-carta" :class="{ attiva: i === indice }" @click="i === indice ? apriScheda() : vai(i)">
            <div class="vetrina-palco">
              <Foto v-if="Math.abs(i - indice) <= 3" :percorso="m.foto?.[0]" :alt="L.nomeModellino(m)" :piccola="false"/>
            </div>
          </div>
        </div>

        <button type="button" class="vetrina-freccia sinistra" aria-label="Precedente" :disabled="indice === 0" @click="vai(indice - 1)"><Icona nome="indietro"/></button>
        <button type="button" class="vetrina-freccia destra" aria-label="Successivo" :disabled="indice >= elenco.length - 1" @click="vai(indice + 1)"><Icona nome="avanti"/></button>

        <section v-if="attuale" class="vetrina-targa" :key="attuale.id">
          <p class="vetrina-categoria">{{ C.titoloCategoria(categoria) }}</p>
          <h1>{{ L.nomeModellino(attuale) }}</h1>
          <div class="vetrina-dati">
            <div><small>Anno</small><strong>{{ attuale.anno || '–' }}</strong></div>
            <div><small>Scala</small><strong>{{ attuale.scala || '–' }}</strong></div>
            <div><small>Produttore</small><strong>{{ attuale.produttore || '–' }}</strong></div>
            <div><small>N°</small><strong>{{ attuale.numero || '–' }}</strong></div>
          </div>
          <div class="etichette">
            <span v-if="attuale.genere" class="etichetta" :class="attuale.genere">{{ attuale.genere === 'corsa' ? 'Corsa' : 'Stradale' }}</span>
            <span v-if="attuale.colore" class="etichetta">{{ attuale.colore }}</span>
            <span v-if="attuale.casa" class="etichetta">{{ attuale.casa }}</span>
            <span v-if="attuale.tiratura" class="etichetta">Limitata {{ attuale.tiratura }}</span>
            <span v-if="attuale.scatola" class="etichetta">Con scatola</span>
          </div>
        </section>
      </div>
      </Teleport>`,
    data() { return { indice: 0 }; },
    computed: {
        // Stesse scelte dell'elenco: casa (Tutte / Dolonne / Milano) e categorie.
        elenco() {
            const casa = localStorage.getItem('modellini.casa') ?? 'tutte';
            const scelti = filtraCategorie(casa === 'tutte' ? db.modellini : db.modellini.filter(m => m.casa === casa));
            return [...scelti].sort(C.confrontaCatalogo);
        },
        sezioni() {
            const sezioni = [];
            this.elenco.forEach((m, i) => {
                const c = C.categoria(m), k = C.chiaveSezione(c);
                if (sezioni.at(-1)?.chiave === k) sezioni.at(-1).quanti++;
                else sezioni.push({ chiave: k, titolo: C.titoloSezione(c), inizio: i, quanti: 1 });
            });
            return sezioni;
        },
        attuale() { return this.elenco[this.indice]; },
        categoria() { return this.attuale ? C.categoria(this.attuale) : null; },
        sezioneAttuale() { return this.categoria ? C.chiaveSezione(this.categoria) : ''; }
    },
    watch: {
        // Cambiando categorie o casa l'elenco si accorcia: si riparte dal primo.
        elenco(nuovo) { if (this.indice >= nuovo.length) this.$nextTick(() => this.vai(0, false)); },
        indice(i) {
            if (this.attuale) sessionStorage.setItem(CHIAVE_POSIZIONE, this.attuale.id);
            this.$nextTick(() => this.$refs.sezioni?.querySelector('.attiva')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }));
        }
    },
    mounted() {
        // Riparte dall'ultimo modellino guardato.
        const id = sessionStorage.getItem(CHIAVE_POSIZIONE);
        const i = Math.max(0, this.elenco.findIndex(m => m.id === id));
        this.$nextTick(() => { this.vai(i, false); this.$refs.vetrina.focus({ preventScroll: true }); });
    },
    methods: {
        indietro,
        larghezzaCarta() { return this.$refs.pista?.querySelector('.vetrina-carta')?.offsetWidth || 1; },
        scorri() {
            const i = Math.round(this.$refs.pista.scrollLeft / this.larghezzaCarta());
            this.indice = Math.min(Math.max(i, 0), this.elenco.length - 1);
        },
        vai(i, animato = true) {
            if (i < 0 || i >= this.elenco.length) return;
            this.indice = i;
            this.$refs.pista?.scrollTo({ left: i * this.larghezzaCarta(), behavior: animato ? 'smooth' : 'instant' });
        },
        tasto(e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); this.vai(this.indice + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); this.vai(this.indice - 1); }
            else if (e.key === 'Escape') indietro();
            else if (e.key === 'Enter') this.apriScheda();
        },
        apriScheda() { if (this.attuale) apri({ nome: 'modellino', id: this.attuale.id }); }
    },
    setup() { return { L, C }; }
};
