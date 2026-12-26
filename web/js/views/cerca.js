// Cerca: "Ce l'ho già?". Si scrive un codice del produttore o un nome e si vede subito
// se il modellino è già nella collezione o tra i desideri (utile in negozio o sui siti).
import { db } from '../store.js';
import { apri } from '../nav.js';
import * as L from '../logic.js';

export const Cerca = {
    template: `
      <Pagina titolo="Cerca" grande>
        <label class="campo-ricerca">
          <Icona nome="ricerca" :dimensione="18"/>
          <input ref="campo" type="search" v-model="testo" placeholder="Codice, marca, modello, colore…" enterkeyhint="search"
                 autocapitalize="off" autocorrect="off" spellcheck="false">
          <button v-if="testo" type="button" class="cancella-ricerca" aria-label="Cancella ricerca" @click="testo = ''; $refs.campo.focus()"><Icona nome="chiudi" :dimensione="14"/></button>
        </label>

        <Vuoto v-if="!testo.trim()" icona="ricerca" titolo="Ce l’ho già?"
               testo="Scrivi il codice del produttore (anche senza spazi) o il nome del modellino: vedi subito se è già nella collezione o tra i desideri."/>

        <template v-else>
          <div class="esito-ricerca" :class="modellini.length ? 'si' : 'no'" role="status">
            <Icona :nome="modellini.length ? 'spuntaCerchio' : 'chiudi'" :dimensione="20"/>
            <div>
              <strong>{{ modellini.length ? 'Ce l’hai già' : 'Non è nella collezione' }}</strong>
              <span>{{ riassunto }}</span>
            </div>
          </div>

          <Gruppo v-if="modellini.length" class="gruppo-modellini">
            <template #intestazione>Nella collezione<span class="conteggio">{{ modellini.length }}</span></template>
            <Riga v-for="m in modellini.slice(0, limite)" :key="m.id" class="riga-modellino" freccia @click="apri({ nome: 'modellino', id: m.id })">
              <template #inizio><Foto :percorso="m.foto?.[0]" piccola/></template>
              <template #titolo>{{ L.nomeModellino(m) }}</template>
              <template #sottotitolo>{{ [m.codice, L.dettaglioModellino(m), m.casa].filter(Boolean).join(' · ') }}</template>
              <template #fine><span class="numero-collezione">{{ m.numero }}</span></template>
            </Riga>
            <button v-if="modellini.length > limite" type="button" class="riga riga-altri" @click="limite += 50">Mostra altri {{ Math.min(50, modellini.length - limite) }}</button>
          </Gruppo>

          <Gruppo v-if="desideri.length">
            <template #intestazione>Tra i desideri<span class="conteggio">{{ desideri.length }}</span></template>
            <Riga v-for="d in desideri" :key="d.id">
              <template #titolo>{{ d.titolo }}</template>
              <template #sottotitolo>{{ [d.stato === 'da prendere' ? 'Da prendere' : 'Interessante', d.codice, d.note].filter(Boolean).join(' · ') }}</template>
            </Riga>
          </Gruppo>
        </template>
      </Pagina>`,
    data() { return { testo: '', limite: 50 }; },
    computed: {
        modellini() {
            return [...L.cercaOvunque(db.modellini, this.testo)].sort((a, b) => L.confrontaNumeri(a.numero, b.numero));
        },
        desideri() { return L.cercaDesideri(db.desideri, this.testo); },
        riassunto() {
            const n = this.modellini.length, d = this.desideri.length;
            const parti = [];
            if (n) parti.push(n === 1 ? '1 modellino' : `${n} modellini`);
            if (d) parti.push(d === 1 ? '1 nei desideri' : `${d} nei desideri`);
            else if (!n) parti.push('e nemmeno tra i desideri');
            return parti.join(' · ');
        }
    },
    watch: { testo() { this.limite = 50; } },
    methods: { apri },
    setup() { return { L }; }
};
