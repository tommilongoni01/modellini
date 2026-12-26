// Elenco delle categorie da toccare per filtrare: nella barra laterale (schermi larghi) e nel foglio "Categorie".
import { db } from '../store.js';
import { filtroCategorie, elencoCategorie, alternaCategoria, azzeraCategorie, nomeCategoria, NATALE } from '../categorie.js';

export const ElencoCategorie = {
    emits: ['scelta'],
    template: `
      <div class="elenco-categorie" role="group" aria-label="Categorie">
        <button type="button" class="voce-categoria" :class="{ attiva: !filtroCategorie.scelte.length }" @click="azzeraCategorie(); $emit('scelta')">
          <span class="codice-categoria tutte">★</span>
          <span class="nome-categoria">Tutte</span>
          <span class="quanti-categoria">{{ db.modellini.length }}</span>
        </button>
        <button v-if="quantiNatale" type="button" class="voce-categoria" :class="{ attiva: filtroCategorie.scelte.includes(NATALE) }"
                :aria-pressed="filtroCategorie.scelte.includes(NATALE)" title="Edizioni di Natale" @click="alternaCategoria(NATALE); $emit('scelta')">
          <span class="codice-categoria natale">🎄</span>
          <span class="nome-categoria">Xmas</span>
          <span class="quanti-categoria">{{ quantiNatale }}</span>
        </button>
        <button v-for="c in categorie" :key="c.codice" type="button" class="voce-categoria"
                :class="{ attiva: filtroCategorie.scelte.includes(c.codice) }" :aria-pressed="filtroCategorie.scelte.includes(c.codice)"
                :title="c.codice ? c.codice + ' = ' + (c.descrizione || 'senza descrizione') : 'Senza categoria'"
                @click="alternaCategoria(c.codice); $emit('scelta')">
          <span class="codice-categoria">{{ c.codice || '–' }}</span>
          <span class="nome-categoria">{{ c.descrizione || 'Categoria ' + c.codice }}</span>
          <span class="quanti-categoria">{{ c.quanti }}</span>
        </button>
      </div>`,
    computed: {
        categorie() { return elencoCategorie(db.modellini); },
        quantiNatale() { return db.modellini.filter(m => m.natale).length; }
    },
    methods: { alternaCategoria, azzeraCategorie },
    setup() { return { db, filtroCategorie, NATALE }; }
};

/// Foglio dal basso con lo stesso elenco (iPhone e iPad in verticale). Si possono scegliere più categorie.
export const FoglioCategorie = {
    components: { ElencoCategorie },
    emits: ['chiudi'],
    template: `
      <Foglio titolo="Categorie" solo-chiudi @annulla="$emit('chiudi')">
        <p class="nota-categorie">Tocca una o più categorie per vedere solo quei modellini.</p>
        <ElencoCategorie class="in-foglio"/>
      </Foglio>`
};

/// Campo "Categoria" del foglio di modifica: un tocco apre la legenda (A1 · GT3, A2 · GT3 Cup…) e si sceglie.
export const SceltaCategoria = {
    props: { modelValue: String },
    emits: ['update:modelValue'],
    template: `
      <div class="campo campo-categoria" role="button" tabindex="0" :aria-expanded="aperto"
           @click="aperto = !aperto" @keydown.enter.prevent="aperto = !aperto" @keydown.space.prevent="aperto = !aperto">
        <span class="campo-etichetta">Categoria</span>
        <span class="valore-categoria" :class="{ nessuna: !modelValue }">{{ modelValue ? nomeCategoria(modelValue) : 'Nessuna' }}</span>
        <Icona :nome="aperto ? 'chiudi' : 'avanti'" :dimensione="14"/>
      </div>
      <div v-if="aperto" class="campo legenda-categorie" role="listbox" aria-label="Legenda delle categorie">
        <button v-for="c in categorie" :key="c.codice" type="button" class="voce-categoria" role="option"
                :class="{ attiva: c.codice === (modelValue || '') }" :aria-selected="c.codice === (modelValue || '')" @click="scegli(c.codice)">
          <span class="codice-categoria">{{ c.codice || '–' }}</span>
          <span class="nome-categoria">{{ c.descrizione || 'Categoria ' + c.codice }}</span>
          <span class="quanti-categoria">{{ c.quanti }}</span>
        </button>
      </div>`,
    data() { return { aperto: false }; },
    computed: {
        // Tutte le categorie della legenda, più "Nessuna" in fondo.
        categorie() {
            return [...elencoCategorie(db.modellini).filter(c => c.codice), { codice: '', descrizione: 'Nessuna categoria', quanti: '' }];
        }
    },
    methods: {
        nomeCategoria,
        scegli(cod) { this.$emit('update:modelValue', cod); this.aperto = false; }
    }
};
